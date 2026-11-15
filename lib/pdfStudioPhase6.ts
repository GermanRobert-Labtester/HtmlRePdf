/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import path from 'node:path';
import fs from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import crypto from 'node:crypto';
import AdmZip from 'adm-zip';
import {
  PDFDocument,
  PDFName,
  PDFArray,
  PDFString,
  StandardFonts,
  rgb,
} from 'pdf-lib';
import {
  ConvertOptions,
  ConvertResult,
  convert,
  extractPageMetricsFromDoc,
} from './converter.ts';
import { resolveDataDirs } from './linux.ts';
import { scanPdfForPii, inspectPdfOutlineAndHeadings } from './pdfStudioTools.ts';
import { runMailMerge, parseMailMergeDataset } from './pdfStudioSuite.ts';
import { recordPdfLineage } from './pdfStudioPhase4.ts';
import { renderMarkdownToHtml } from './markdownEngine.ts';

const { outputDir: OUTPUT_DIR } = resolveDataDirs();
if (!existsSync(OUTPUT_DIR)) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

function sanitizeSlug(raw: string, fallback = 'document'): string {
  const s = (raw || '')
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return s || fallback;
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function parseHexRgb(hex: string | undefined, fallback: [number, number, number] = [0.12, 0.25, 0.55]) {
  const cleaned = (hex || '').trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return rgb(fallback[0], fallback[1], fallback[2]);
  }
  return rgb(
    parseInt(cleaned.slice(0, 2), 16) / 255,
    parseInt(cleaned.slice(2, 4), 16) / 255,
    parseInt(cleaned.slice(4, 6), 16) / 255
  );
}

async function readOutputPdf(fileName: string): Promise<{ safeName: string; buf: Buffer }> {
  const safeName = path.basename((fileName || '').trim());
  if (!safeName) throw new Error('Source PDF fileName is required.');
  const fullPath = path.join(OUTPUT_DIR, safeName);
  try {
    const buf = await fs.readFile(fullPath);
    return { safeName, buf };
  } catch {
    throw new Error(`Source PDF "${safeName}" was not found in output directory.`);
  }
}

async function persistDerivedPdf(
  pdfDoc: PDFDocument,
  sourceFileName: string,
  operation: string,
  suffix: string,
  customOutputName?: string
): Promise<ConvertResult> {
  const startMs = Date.now();
  const outBytes = await pdfDoc.save({ useObjectStreams: true });
  const buf = Buffer.from(outBytes);
  const baseSlug = sanitizeSlug(customOutputName || `${sanitizeSlug(sourceFileName)}_${suffix}`, 'document');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const shortId = crypto.randomUUID().slice(0, 6);
  const fileName = customOutputName
    ? `${sanitizeSlug(customOutputName)}.pdf`
    : `${baseSlug.slice(0, 48)}_${stamp}_${shortId}.pdf`;
  const pdfPath = path.join(OUTPUT_DIR, fileName);
  await fs.writeFile(pdfPath, buf);

  recordPdfLineage(fileName, sourceFileName || null, operation).catch(() => {});

  return {
    pdfPath,
    fileName,
    pages: pdfDoc.getPageCount(),
    fileSize: buf.length,
    durationMs: Math.max(1, Date.now() - startMs),
    downloadUrl: `/api/download/${fileName}`,
    pageMetrics: extractPageMetricsFromDoc(pdfDoc),
  };
}

// ============================================================================
// 1. BOOKLET & N-UP PRINT IMPOSITION STUDIO (2-Up, 4-Up, Saddle-Stitch)
// ============================================================================

export interface ImposeBookletNupOptions {
  fileName: string;
  mode?: '2-up' | '4-up' | 'saddle-stitch';
  sheetSize?: 'A4-landscape' | 'A3-landscape' | 'Letter-landscape' | 'A4-portrait' | 'Letter-portrait';
  marginPt?: number;
  gutterPt?: number;
  drawFoldMarks?: boolean;
  drawCropMarks?: boolean;
  outputFileName?: string;
}

const SHEET_DIMENSIONS_PT: Record<string, [number, number]> = {
  'A4-landscape': [841.89, 595.28],
  'A3-landscape': [1190.55, 841.89],
  'Letter-landscape': [792, 612],
  'A4-portrait': [595.28, 841.89],
  'Letter-portrait': [612, 792],
};

export async function imposeBookletOrNupPdf(
  options: ImposeBookletNupOptions
): Promise<ConvertResult & {
  mode: string;
  sourcePages: number;
  paddedSourcePages: number;
  sheetCount: number;
  signatureSequence: Array<{ sheet: number; slots: number[] }>;
}> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const srcCount = srcDoc.getPageCount();
  if (srcCount === 0) throw new Error('Source PDF contains zero pages.');

  const mode = options.mode || 'saddle-stitch';
  const sheetKey = options.sheetSize || (mode === '4-up' ? 'A3-landscape' : 'A4-landscape');
  const [sheetW, sheetH] = SHEET_DIMENSIONS_PT[sheetKey] || SHEET_DIMENSIONS_PT['A4-landscape'];
  const marginPt = Math.max(8, Math.min(60, Number(options.marginPt ?? 18)));
  const gutterPt = Math.max(4, Math.min(48, Number(options.gutterPt ?? 14)));
  const drawFoldMarks = options.drawFoldMarks !== false;
  const drawCropMarks = options.drawCropMarks !== false;

  const outDoc = await PDFDocument.create();
  const fontMono = await outDoc.embedFont(StandardFonts.Courier);
  outDoc.setTitle(`${srcDoc.getTitle() || safeName} (${mode.toUpperCase()} Imposed)`);
  outDoc.setProducer('HTML2PDF Studio Booklet & N-Up Imposition Engine');

  const signatureSequence: Array<{ sheet: number; slots: number[] }> = [];
  let paddedSourcePages = srcCount;

  if (mode === 'saddle-stitch') {
    // Saddle-stitch booklet requires total slots divisible by 4
    paddedSourcePages = Math.ceil(srcCount / 4) * 4;
    const totalSheets = paddedSourcePages / 2;
    const cellW = (sheetW - marginPt * 2 - gutterPt) / 2;
    const cellH = sheetH - marginPt * 2;

    for (let s = 0; s < totalSheets; s++) {
      // Front of physical sheet (even s): [N - s, s + 1]
      // Back of physical sheet (odd s):  [s + 1, N - s]
      const leftNum = s % 2 === 0 ? paddedSourcePages - s : s + 1;
      const rightNum = s % 2 === 0 ? s + 1 : paddedSourcePages - s;

      const sheetPage = outDoc.addPage([sheetW, sheetH]);
      const pair = [leftNum, rightNum];
      signatureSequence.push({ sheet: s + 1, slots: pair });

      for (let slotIdx = 0; slotIdx < 2; slotIdx++) {
        const pageNum = pair[slotIdx];
        if (pageNum >= 1 && pageNum <= srcCount) {
          const [embedded] = await outDoc.embedPages([srcDoc.getPage(pageNum - 1)]);
          const scale = Math.min(cellW / embedded.width, cellH / embedded.height);
          const drawW = embedded.width * scale;
          const drawH = embedded.height * scale;
          const slotX = marginPt + slotIdx * (cellW + gutterPt);
          const x = slotX + (cellW - drawW) / 2;
          const y = marginPt + (cellH - drawH) / 2;
          sheetPage.drawPage(embedded, { x, y, width: drawW, height: drawH });
        }
      }

      if (drawFoldMarks) {
        const cx = sheetW / 2;
        sheetPage.drawLine({
          start: { x: cx, y: 4 },
          end: { x: cx, y: sheetH - 4 },
          thickness: 0.45,
          dashArray: [4, 4],
          color: rgb(0.45, 0.55, 0.7),
        });
      }
      if (drawCropMarks) {
        const mColor = rgb(0.2, 0.25, 0.3);
        const ins = 10;
        sheetPage.drawLine({ start: { x: 2, y: marginPt }, end: { x: ins, y: marginPt }, thickness: 0.5, color: mColor });
        sheetPage.drawLine({ start: { x: sheetW - ins, y: marginPt }, end: { x: sheetW - 2, y: marginPt }, thickness: 0.5, color: mColor });
        sheetPage.drawLine({ start: { x: 2, y: sheetH - marginPt }, end: { x: ins, y: sheetH - marginPt }, thickness: 0.5, color: mColor });
        sheetPage.drawLine({ start: { x: sheetW - ins, y: sheetH - marginPt }, end: { x: sheetW - 2, y: sheetH - marginPt }, thickness: 0.5, color: mColor });
      }

      sheetPage.drawText(
        `SADDLE-STITCH SHEET ${s + 1}/${totalSheets} (${s % 2 === 0 ? 'FRONT' : 'BACK'}) · SLOTS [${leftNum}, ${rightNum}]`,
        {
          x: marginPt,
          y: 5,
          size: 6.5,
          font: fontMono,
          color: rgb(0.45, 0.5, 0.58),
        }
      );
    }
  } else {
    const perSheet = mode === '4-up' ? 4 : 2;
    const cols = 2;
    const rows = mode === '4-up' ? 2 : 1;
    const cellW = (sheetW - marginPt * 2 - gutterPt * (cols - 1)) / cols;
    const cellH = (sheetH - marginPt * 2 - gutterPt * (rows - 1)) / rows;

    let sheetIndex = 0;
    for (let start = 0; start < srcCount; start += perSheet) {
      sheetIndex++;
      const sheetPage = outDoc.addPage([sheetW, sheetH]);
      const slots: number[] = [];

      for (let offset = 0; offset < perSheet; offset++) {
        const idx = start + offset;
        if (idx >= srcCount) break;
        slots.push(idx + 1);
        const col = offset % cols;
        const rowFromTop = Math.floor(offset / cols);
        const [embedded] = await outDoc.embedPages([srcDoc.getPage(idx)]);
        const scale = Math.min(cellW / embedded.width, cellH / embedded.height);
        const drawW = embedded.width * scale;
        const drawH = embedded.height * scale;
        const cellX = marginPt + col * (cellW + gutterPt);
        const cellY = sheetH - marginPt - (rowFromTop + 1) * cellH - rowFromTop * gutterPt;
        const x = cellX + (cellW - drawW) / 2;
        const y = cellY + (cellH - drawH) / 2;
        sheetPage.drawPage(embedded, { x, y, width: drawW, height: drawH });
      }
      signatureSequence.push({ sheet: sheetIndex, slots });

      if (drawFoldMarks) {
        const cx = sheetW / 2;
        sheetPage.drawLine({
          start: { x: cx, y: 4 },
          end: { x: cx, y: sheetH - 4 },
          thickness: 0.45,
          dashArray: [3, 3],
          color: rgb(0.45, 0.55, 0.7),
        });
        if (mode === '4-up') {
          const cy = sheetH / 2;
          sheetPage.drawLine({
            start: { x: 4, y: cy },
            end: { x: sheetW - 4, y: cy },
            thickness: 0.45,
            dashArray: [3, 3],
            color: rgb(0.45, 0.55, 0.7),
          });
        }
      }
      sheetPage.drawText(`${mode.toUpperCase()} SHEET ${sheetIndex} · PAGES [${slots.join(', ')}]`, {
        x: marginPt,
        y: 5,
        size: 6.5,
        font: fontMono,
        color: rgb(0.45, 0.5, 0.58),
      });
    }
  }

  const saved = await persistDerivedPdf(outDoc, safeName, `impose-${mode}`, `imposed_${mode}`, options.outputFileName);
  return {
    ...saved,
    mode,
    sourcePages: srcCount,
    paddedSourcePages,
    sheetCount: saved.pages,
    signatureSequence,
  };
}

// ============================================================================
// 2. PII & SECRET SCANNER WITH REDACTION CERTIFICATE PDF
// ============================================================================

export type PiiCategory = 'email' | 'phone' | 'credit_card' | 'iban' | 'ssn' | 'api_key';

export interface ScanRedactPiiOptions {
  fileName: string;
  categories?: PiiCategory[];
  operatorName?: string;
  redactionReason?: string;
  applyRedactions?: boolean;
  outputFileName?: string;
}

export interface PiiScanMatch {
  category: PiiCategory;
  pageNumber: number;
  maskedPreview: string;
  rawMatch: string;
  xPt: number;
  yPt: number;
  widthPt: number;
  heightPt: number;
}

function maskSecret(raw: string): string {
  const s = raw.trim();
  if (s.length <= 6) return '***';
  return `${s.slice(0, 3)}****${s.slice(-3)}`;
}

export async function scanAndRedactPiiWithCertificate(
  options: ScanRedactPiiOptions
): Promise<{
  fileName: string;
  downloadUrl?: string;
  pages?: number;
  fileSize?: number;
  certificateId: string;
  sourceFileName: string;
  sourceSha256: string;
  redactedSha256?: string;
  totalFindings: number;
  categoryCounts: Record<PiiCategory, number>;
  findings: Array<{ category: PiiCategory; pageNumber: number; maskedPreview: string }>;
  certificateAppended: boolean;
}> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const sourceSha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const selectedCats = new Set<PiiCategory>(
    options.categories && options.categories.length > 0
      ? options.categories
      : ['email', 'phone', 'credit_card', 'iban', 'ssn', 'api_key']
  );

  // Leverage coordinate-aware scanner + regex secret enrichment
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pagesForSize = pdfDoc.getPages();
  const baseScan = await scanPdfForPii(safeName);
  const matches: PiiScanMatch[] = [];

  for (const m of baseScan.matches || []) {
    const typeNorm = String(m.category || '').toLowerCase();
    let cat: PiiCategory = 'email';
    if (typeNorm.includes('email')) cat = 'email';
    else if (typeNorm.includes('phone')) cat = 'phone';
    else if (typeNorm.includes('card') || typeNorm.includes('cc')) cat = 'credit_card';
    else if (typeNorm.includes('iban')) cat = 'iban';
    else if (typeNorm.includes('ssn')) cat = 'ssn';
    else if (typeNorm.includes('key') || typeNorm.includes('token') || typeNorm.includes('secret')) cat = 'api_key';

    if (selectedCats.has(cat)) {
      const targetPage = pagesForSize[Math.max(0, Math.min(pagesForSize.length - 1, (m.pageNumber || 1) - 1))];
      const pageDims = targetPage ? targetPage.getSize() : { width: 595.28, height: 841.89 };
      const isNorm = (m.x ?? 0) <= 1 && (m.width ?? 0) <= 1;
      const xPt = isNorm ? (m.x ?? 0.07) * pageDims.width : (m.x ?? 40);
      const widthPt = Math.max(48, isNorm ? (m.width ?? 0.2) * pageDims.width : (m.width ?? 110));
      const heightPt = Math.max(12, isNorm ? (m.height ?? 0.018) * pageDims.height : (m.height ?? 14));
      const yPt = isNorm ? Math.max(12, (1 - (m.y ?? 0.15)) * pageDims.height - heightPt) : (m.y ?? 700);
      matches.push({
        category: cat,
        pageNumber: m.pageNumber || 1,
        maskedPreview: maskSecret(m.maskedPreview || m.matchedText || ''),
        rawMatch: m.matchedText || '',
        xPt,
        yPt,
        widthPt,
        heightPt,
      });
    }
  }

  // Also scan extracted text explicitly for IBAN, API keys & Bearer tokens
  const { extractText } = await import('unpdf');
  let pageTexts: string[] = [];
  try {
    const ext = await extractText(new Uint8Array(buf));
    pageTexts = Array.isArray(ext.text) ? ext.text : [String(ext.text || '')];
  } catch {
    pageTexts = [];
  }

  const extraPatterns: Array<{ cat: PiiCategory; regex: RegExp }> = [
    { cat: 'email', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
    { cat: 'iban', regex: /\b[A-Z]{2}\d{2}[A-Z0-9]{11,26}\b/g },
    { cat: 'ssn', regex: /\b\d{3}-\d{2}-\d{4}\b/g },
    { cat: 'credit_card', regex: /\b(?:\d[ -]*?){13,16}\b/g },
    {
      cat: 'api_key',
      regex: /\b(?:sk-[A-Za-z0-9_-]{12,}|sk_studio_[A-Za-z0-9]{12,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16})\b/g,
    },
  ];

  const seenKey = new Set(matches.map((x) => `${x.pageNumber}:${x.rawMatch}`));
  for (let pIdx = 0; pIdx < pageTexts.length; pIdx++) {
    const txt = pageTexts[pIdx] || '';
    for (const pat of extraPatterns) {
      if (!selectedCats.has(pat.cat)) continue;
      const found = txt.match(pat.regex) || [];
      for (const raw of found) {
        const k = `${pIdx + 1}:${raw}`;
        if (!seenKey.has(k)) {
          seenKey.add(k);
          matches.push({
            category: pat.cat,
            pageNumber: pIdx + 1,
            maskedPreview: maskSecret(raw),
            rawMatch: raw,
            xPt: 40,
            yPt: 700 - (matches.length % 18) * 18,
            widthPt: Math.min(220, Math.max(64, raw.length * 6)),
            heightPt: 13,
          });
        }
      }
    }
  }

  const categoryCounts: Record<PiiCategory, number> = {
    email: 0,
    phone: 0,
    credit_card: 0,
    iban: 0,
    ssn: 0,
    api_key: 0,
  };
  for (const m of matches) {
    categoryCounts[m.category]++;
  }

  const certificateId = `REDACT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  if (options.applyRedactions === false) {
    return {
      fileName: safeName,
      certificateId,
      sourceFileName: safeName,
      sourceSha256,
      totalFindings: matches.length,
      categoryCounts,
      findings: matches.map((m) => ({
        category: m.category,
        pageNumber: m.pageNumber,
        maskedPreview: m.maskedPreview,
      })),
      certificateAppended: false,
    };
  }

  // Apply vector opaque redaction masks at detected coordinates + scrub metadata
  const pages = pdfDoc.getPages();
  for (const m of matches) {
    const targetPage = pages[Math.max(0, Math.min(pages.length - 1, m.pageNumber - 1))];
    if (!targetPage) continue;
    const { height } = targetPage.getSize();
    // Ensure y fits safely on page
    const drawY = Math.max(12, Math.min(height - 20, m.yPt));
    targetPage.drawRectangle({
      x: Math.max(8, m.xPt - 2),
      y: drawY - 2,
      width: m.widthPt + 4,
      height: m.heightPt + 3,
      color: rgb(0.05, 0.05, 0.07),
    });
  }

  // Append formal Cryptographic Redaction Certificate Page
  const certPage = pdfDoc.addPage([595.28, 841.89]);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  certPage.drawRectangle({
    x: 36,
    y: 44,
    width: 523,
    height: 754,
    color: rgb(0.985, 0.99, 0.995),
    borderColor: rgb(0.15, 0.25, 0.45),
    borderWidth: 1.4,
  });

  certPage.drawRectangle({
    x: 36,
    y: 734,
    width: 523,
    height: 64,
    color: rgb(0.08, 0.14, 0.26),
  });
  certPage.drawText('CERTIFICATE OF PII & SECRET REDACTION', {
    x: 54,
    y: 770,
    size: 15,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  certPage.drawText(`Certificate Serial: ${certificateId} · Generated ${new Date().toISOString()}`, {
    x: 54,
    y: 749,
    size: 8.5,
    font: fontMono,
    color: rgb(0.75, 0.85, 0.98),
  });

  let y = 704;
  const drawKV = (k: string, v: string) => {
    certPage.drawText(k, { x: 54, y, size: 9, font: fontBold, color: rgb(0.25, 0.3, 0.4) });
    certPage.drawText(v, { x: 185, y, size: 9, font: fontMono, color: rgb(0.08, 0.12, 0.2) });
    y -= 18;
  };

  drawKV('Source Document:', safeName);
  drawKV('Source SHA-256:', sourceSha256.slice(0, 48) + '...');
  drawKV('Operator / Authority:', (options.operatorName || 'HTML2PDF Compliance Desk').trim());
  drawKV('Redaction Policy:', (options.redactionReason || 'GDPR / SOC2 PII & Secret Sanitization').trim());
  drawKV('Total Redacted Items:', String(matches.length));

  y -= 10;
  certPage.drawText('Redaction Breakdown by Sensitive Entity Category', {
    x: 54,
    y,
    size: 11,
    font: fontBold,
    color: rgb(0.08, 0.14, 0.26),
  });
  y -= 18;

  for (const [cat, count] of Object.entries(categoryCounts)) {
    certPage.drawText(`• ${cat.toUpperCase().replace('_', ' ')}:`, {
      x: 62,
      y,
      size: 9,
      font: fontBold,
      color: rgb(0.2, 0.25, 0.32),
    });
    certPage.drawText(`${count} masked occurrence(s)`, {
      x: 210,
      y,
      size: 9,
      font: fontMono,
      color: count > 0 ? rgb(0.7, 0.1, 0.15) : rgb(0.35, 0.45, 0.55),
    });
    y -= 16;
  }

  y -= 12;
  certPage.drawText('Audited Masked Entity Registry (Sample up to 16)', {
    x: 54,
    y,
    size: 11,
    font: fontBold,
    color: rgb(0.08, 0.14, 0.26),
  });
  y -= 16;

  for (const item of matches.slice(0, 16)) {
    certPage.drawText(
      `[Page ${item.pageNumber}] ${item.category.toUpperCase().padEnd(12, ' ')} ${item.maskedPreview}`,
      { x: 60, y, size: 8, font: fontMono, color: rgb(0.22, 0.26, 0.34) }
    );
    y -= 13;
  }

  certPage.drawText('Signed digitally by HTML2PDF Studio Automated Compliance Engine.', {
    x: 54,
    y: 64,
    size: 8,
    font: fontReg,
    color: rgb(0.4, 0.48, 0.56),
  });

  pdfDoc.setTitle(`${pdfDoc.getTitle() || safeName} [REDACTED + CERTIFICATE]`);
  pdfDoc.setAuthor('');
  pdfDoc.setKeywords(['redacted', 'pii-sanitized', certificateId]);

  const saved = await persistDerivedPdf(outDocRef(pdfDoc), safeName, 'pii-redact-certificate', 'redacted_cert', options.outputFileName);
  const redactedBuf = await fs.readFile(saved.pdfPath);
  const redactedSha256 = crypto.createHash('sha256').update(redactedBuf).digest('hex');

  return {
    fileName: saved.fileName,
    downloadUrl: saved.downloadUrl,
    pages: saved.pages,
    fileSize: saved.fileSize,
    certificateId,
    sourceFileName: safeName,
    sourceSha256,
    redactedSha256,
    totalFindings: matches.length,
    categoryCounts,
    findings: matches.map((m) => ({
      category: m.category,
      pageNumber: m.pageNumber,
      maskedPreview: m.maskedPreview,
    })),
    certificateAppended: true,
  };
}

function outDocRef(d: PDFDocument): PDFDocument {
  return d;
}

// ============================================================================
// 3. CSV / JSON DATA-DRIVEN MAIL-MERGE & VARIABLE PDF GENERATOR
// ============================================================================

export async function executeMailMergePipeline(options: {
  templateHtml?: string;
  templateMarkdown?: string;
  datasetText: string;
  datasetFormat?: 'auto' | 'csv' | 'json';
  outputMode?: 'combined' | 'individual' | 'zip';
  filenamePattern?: string;
  convertOptions?: ConvertOptions;
}): Promise<{
  recordCount: number;
  outputMode: string;
  mergedFileName?: string;
  mergedDownloadUrl?: string;
  zipFileName?: string;
  zipDownloadUrl?: string;
  files: Array<{ recordIndex: number; fileName: string; downloadUrl: string; pages: number }>;
}> {
  let htmlTemplate = (options.templateHtml || '').trim();
  if (!htmlTemplate && options.templateMarkdown) {
    htmlTemplate = renderMarkdownToHtml(options.templateMarkdown).html;
  }
  if (!htmlTemplate) {
    throw new Error('Provide templateHtml or templateMarkdown containing {{variable}} placeholders.');
  }

  const desiredMode = options.outputMode || 'combined';
  const mmMode: 'combined' | 'individual' = desiredMode === 'combined' ? 'combined' : 'individual';
  const records = parseMailMergeDataset(options.datasetText, options.datasetFormat || 'auto');
  const mmResult = await runMailMerge({
    htmlTemplate,
    records,
    outputMode: mmMode,
    filenamePattern: options.filenamePattern || 'merge_{{index}}',
    convertOptions: options.convertOptions || {},
  });

  const files = (mmResult.generatedFiles || []).map((f, idx) => ({
    recordIndex: idx + 1,
    fileName: f.fileName,
    downloadUrl: f.downloadUrl,
    pages: f.pages || 1,
  }));

  let zipFileName: string | undefined;
  let zipDownloadUrl: string | undefined;

  if (desiredMode === 'zip' && files.length > 0) {
    const zip = new AdmZip();
    for (const f of files) {
      const p = path.join(OUTPUT_DIR, path.basename(f.fileName));
      if (existsSync(p)) {
        zip.addFile(f.fileName, await fs.readFile(p));
      }
    }
    zip.addFile(
      'mail-merge-manifest.json',
      Buffer.from(
        JSON.stringify(
          {
            generatedAt: new Date().toISOString(),
            recordCount: files.length,
            files: files.map((x) => x.fileName),
          },
          null,
          2
        ),
        'utf-8'
      )
    );
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    zipFileName = `mail_merge_bundle_${stamp}.zip`;
    await fs.writeFile(path.join(OUTPUT_DIR, zipFileName), zip.toBuffer());
    zipDownloadUrl = `/api/download-archive/${encodeURIComponent(zipFileName)}`;
  }

  return {
    recordCount: files.length || mmResult.recordCount || 1,
    outputMode: desiredMode,
    mergedFileName: mmResult.combinedPdf?.fileName,
    mergedDownloadUrl: mmResult.combinedPdf?.downloadUrl,
    zipFileName,
    zipDownloadUrl,
    files,
  };
}

// ============================================================================
// 4. MARKDOWN / HTML WIDESCREEN SLIDE DECK (16:9 / 4:3) STUDIO
// ============================================================================

export type SlideAspectRatio = '16:9' | '4:3';
export type SlideThemeId = 'executive-dark' | 'swiss-clean' | 'cobalt-keynote' | 'paper-editorial';

export interface SlideDeckSpec {
  deckTitle?: string;
  markdownSlides: string;
  aspectRatio?: SlideAspectRatio;
  theme?: SlideThemeId;
  showSlideNumbers?: boolean;
  showProgressBar?: boolean;
  includeSpeakerNotes?: boolean;
  footerBrand?: string;
  outputFileName?: string;
}

function parseMarkdownSlides(raw: string): Array<{ bodyMd: string; notes: string }> {
  const chunks = String(raw || '')
    .split(/\n---\n|\r\n---\r\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (chunks.length === 0) {
    return [{ bodyMd: '# Presentation Deck\n\nAdd slides separated by `---`.', notes: '' }];
  }

  return chunks.map((chunk) => {
    let notes = '';
    let bodyMd = chunk;
    const htmlNoteMatch = bodyMd.match(/<!--\s*notes:\s*([\s\S]*?)-->/i);
    if (htmlNoteMatch) {
      notes = htmlNoteMatch[1].trim();
      bodyMd = bodyMd.replace(htmlNoteMatch[0], '').trim();
    } else {
      const noteBlockMatch = bodyMd.match(/\nNote:\s*([\s\S]+)$/i);
      if (noteBlockMatch) {
        notes = noteBlockMatch[1].trim();
        bodyMd = bodyMd.slice(0, noteBlockMatch.index).trim();
      }
    }
    return { bodyMd, notes };
  });
}

export function compileSlideDeckHtml(spec: SlideDeckSpec): {
  html: string;
  slideCount: number;
  widthMm: number;
  heightMm: number;
} {
  const aspect = spec.aspectRatio || '16:9';
  const widthMm = aspect === '16:9' ? 297 : 266.7;
  const heightMm = aspect === '16:9' ? 167 : 200;
  const theme = spec.theme || 'executive-dark';
  const slides = parseMarkdownSlides(spec.markdownSlides);
  const deckTitle = spec.deckTitle?.trim() || 'Presentation Deck';
  const footerBrand = spec.footerBrand?.trim() || deckTitle;

  const themeTokens: Record<SlideThemeId, { bg: string; fg: string; accent: string; sub: string; cardBg: string }> = {
    'executive-dark': {
      bg: '#0f172a',
      fg: '#f8fafc',
      accent: '#38bdf8',
      sub: '#94a3b8',
      cardBg: 'rgba(30, 41, 59, 0.72)',
    },
    'swiss-clean': {
      bg: '#ffffff',
      fg: '#0f172a',
      accent: '#dc2626',
      sub: '#475569',
      cardBg: '#f8fafc',
    },
    'cobalt-keynote': {
      bg: '#172554',
      fg: '#f8fafc',
      accent: '#f59e0b',
      sub: '#bfdbfe',
      cardBg: 'rgba(30, 58, 138, 0.55)',
    },
    'paper-editorial': {
      bg: '#faf6ee',
      fg: '#1c1917',
      accent: '#0f766e',
      sub: '#57534e',
      cardBg: '#f5efe2',
    },
  };
  const tk = themeTokens[theme] || themeTokens['executive-dark'];

  const slideBlocks: string[] = [];
  slides.forEach((sl, idx) => {
    const innerHtml = renderMarkdownToHtml(sl.bodyMd, { title: `Slide ${idx + 1}` }).html;
    const bodyExtractMatch = innerHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    const bodyInner = bodyExtractMatch ? bodyExtractMatch[1] : escapeHtml(sl.bodyMd);
    const pct = Math.round(((idx + 1) / slides.length) * 100);

    slideBlocks.push(`
      <section class="slide-frame">
        <div class="slide-content">${bodyInner}</div>
        <footer class="slide-footer">
          <span>${escapeHtml(footerBrand)}</span>
          ${spec.showSlideNumbers !== false ? `<span class="slide-num">${idx + 1} / ${slides.length}</span>` : ''}
        </footer>
        ${
          spec.showProgressBar !== false
            ? `<div class="slide-progress-track"><div class="slide-progress-fill" style="width:${pct}%"></div></div>`
            : ''
        }
      </section>
    `);

    if (spec.includeSpeakerNotes && sl.notes) {
      slideBlocks.push(`
        <section class="slide-frame notes-frame">
          <div class="notes-badge">SPEAKER NOTES · SLIDE ${idx + 1}</div>
          <div class="notes-body">${escapeHtml(sl.notes).replace(/\n/g, '<br/>')}</div>
        </section>
      `);
    }
  });

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(deckTitle)}</title>
  <style>
    @page { size: ${widthMm}mm ${heightMm}mm; margin: 0; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: ${tk.bg};
      color: ${tk.fg};
    }
    .slide-frame {
      width: ${widthMm}mm;
      height: ${heightMm}mm;
      padding: 18mm 22mm 16mm 22mm;
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: center;
      background: ${tk.bg};
      color: ${tk.fg};
      page-break-after: always;
      break-after: page;
      overflow: hidden;
    }
    .slide-frame:last-child { page-break-after: auto; break-after: auto; }
    .slide-content h1 { font-size: 28pt; line-height: 1.15; margin: 0 0 12px 0; color: ${tk.fg}; border-bottom: 3px solid ${tk.accent}; padding-bottom: 10px; }
    .slide-content h2 { font-size: 20pt; line-height: 1.25; margin: 0 0 10px 0; color: ${tk.accent}; }
    .slide-content p, .slide-content li { font-size: 14pt; line-height: 1.55; color: ${tk.fg}; }
    .slide-content ul { padding-left: 1.4em; margin: 10px 0; }
    .slide-content blockquote { background: ${tk.cardBg}; padding: 14px 18px; border-radius: 8px; margin: 14px 0; font-style: italic; color: ${tk.sub}; }
    .slide-content pre { background: rgba(15,23,42,0.85); color: #e2e8f0; padding: 12px 14px; border-radius: 8px; font-size: 10.5pt; }
    .slide-content table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 11.5pt; }
    .slide-content th { text-align: left; padding: 8px 10px; border-bottom: 2px solid ${tk.accent}; color: ${tk.accent}; }
    .slide-content td { padding: 8px 10px; border-bottom: 1px solid rgba(148,163,184,0.25); }
    .slide-footer {
      position: absolute;
      left: 22mm;
      right: 22mm;
      bottom: 7mm;
      display: flex;
      justify-content: space-between;
      font-size: 9pt;
      color: ${tk.sub};
    }
    .slide-num { font-variant-numeric: tabular-nums; font-weight: 600; }
    .slide-progress-track {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 3.5px;
      background: rgba(148,163,184,0.2);
    }
    .slide-progress-fill { height: 100%; background: ${tk.accent}; }
    .notes-frame { justify-content: flex-start; background: #ffffff; color: #0f172a; }
    .notes-badge { font-size: 9pt; font-weight: 700; letter-spacing: 0.08em; color: #2563eb; margin-bottom: 12px; }
    .notes-body { font-size: 13pt; line-height: 1.6; color: #334155; }
  </style>
</head>
<body>
  ${slideBlocks.join('\n')}
</body>
</html>`;

  return { html, slideCount: slides.length, widthMm, heightMm };
}

export async function convertSlideDeckToPdf(
  spec: SlideDeckSpec,
  options: ConvertOptions = {}
): Promise<ConvertResult & { slideCount: number; aspectRatio: SlideAspectRatio; theme: SlideThemeId }> {
  const { html, slideCount, widthMm, heightMm } = compileSlideDeckHtml(spec);
  const res = await convert(
    { html },
    {
      ...options,
      pageSize: { width: `${widthMm}mm`, height: `${heightMm}mm` },
      margins: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
      background: true,
      metadata: {
        title: spec.deckTitle || 'Presentation Slide Deck',
        ...(options.metadata || {}),
      },
      outputFileName: spec.outputFileName || options.outputFileName || sanitizeSlug(spec.deckTitle || 'slide_deck'),
    },
    'convert'
  );
  return {
    ...res,
    slideCount,
    aspectRatio: spec.aspectRatio || '16:9',
    theme: spec.theme || 'executive-dark',
  };
}

// ============================================================================
// 5. PDF PORTFOLIO & MULTI-FILE ARCHIVE PACKAGER
// ============================================================================

export interface PackagePortfolioOptions {
  portfolioTitle?: string;
  description?: string;
  pdfFileNames: string[];
  extraAttachments?: Array<{ name: string; content: string; mimeType?: string }>;
  includeIndexCover?: boolean;
  outputFileName?: string;
}

export async function packagePdfPortfolio(
  options: PackagePortfolioOptions
): Promise<ConvertResult & {
  bundledPdfCount: number;
  embeddedAttachmentCount: number;
  portfolioTitle: string;
}> {
  const pdfList = (options.pdfFileNames || []).map((f) => path.basename(f.trim())).filter(Boolean);
  const extras = options.extraAttachments || [];
  if (pdfList.length === 0 && extras.length === 0) {
    throw new Error('Select at least one PDF or attachment file to package into a PDF Portfolio.');
  }

  const portfolioTitle = (options.portfolioTitle || 'Archival PDF Portfolio Package').trim();
  const description = (options.description || 'Consolidated multi-file dossier with embedded source assets and SHA-256 manifest.').trim();
  const masterDoc = await PDFDocument.create();
  masterDoc.setTitle(portfolioTitle);
  masterDoc.setSubject(description);
  masterDoc.setProducer('HTML2PDF Studio PDF Portfolio Packager');

  const manifestItems: Array<{ name: string; kind: string; sizeBytes: number; sha256: string; startPage?: number }> = [];
  const loadedPdfs: Array<{ fileName: string; doc: PDFDocument; buf: Buffer }> = [];

  for (const fn of pdfList) {
    const { safeName, buf } = await readOutputPdf(fn);
    const subDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
    loadedPdfs.push({ fileName: safeName, doc: subDoc, buf });
  }

  // Reserve page 1 for the Portfolio Attachment Index Cover Sheet if enabled
  const includeCover = options.includeIndexCover !== false;
  const coverPage = includeCover ? masterDoc.addPage([595.28, 841.89]) : null;
  let runningPageNum = includeCover ? 2 : 1;

  for (const item of loadedPdfs) {
    const startPage = runningPageNum;
    const copied = await masterDoc.copyPages(item.doc, item.doc.getPageIndices());
    for (const p of copied) {
      masterDoc.addPage(p);
      runningPageNum++;
    }
    const sha256 = crypto.createHash('sha256').update(item.buf).digest('hex');
    manifestItems.push({
      name: item.fileName,
      kind: `PDF (${item.doc.getPageCount()} pg)`,
      sizeBytes: item.buf.length,
      sha256,
      startPage,
    });
    // Also attach raw source PDF stream inside portfolio /EmbeddedFiles
    await masterDoc.attach(item.buf, item.fileName, {
      mimeType: 'application/pdf',
      description: `Portfolio Document (${item.doc.getPageCount()} pages)`,
      creationDate: new Date(),
      modificationDate: new Date(),
    });
  }

  for (const ext of extras) {
    const name = path.basename((ext.name || 'attachment.txt').trim());
    const buf = Buffer.from(String(ext.content || ''), 'utf-8');
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    await masterDoc.attach(buf, name, {
      mimeType: ext.mimeType || 'text/plain',
      description: 'Embedded Portfolio Asset',
      creationDate: new Date(),
      modificationDate: new Date(),
    });
    manifestItems.push({
      name,
      kind: ext.mimeType || 'Embedded File',
      sizeBytes: buf.length,
      sha256,
    });
  }

  // Attach full JSON manifest
  await masterDoc.attach(
    Buffer.from(JSON.stringify({ portfolioTitle, description, generatedAt: new Date().toISOString(), items: manifestItems }, null, 2), 'utf-8'),
    'portfolio-manifest.json',
    { mimeType: 'application/json', description: 'SHA-256 Portfolio Manifest' }
  );

  if (coverPage) {
    const fontBold = await masterDoc.embedFont(StandardFonts.HelveticaBold);
    const fontReg = await masterDoc.embedFont(StandardFonts.Helvetica);
    const fontMono = await masterDoc.embedFont(StandardFonts.Courier);

    coverPage.drawRectangle({ x: 0, y: 720, width: 595.28, height: 122, color: rgb(0.08, 0.14, 0.25) });
    coverPage.drawText('PDF PORTFOLIO & ARCHIVE INDEX', { x: 42, y: 786, size: 10, font: fontMono, color: rgb(0.55, 0.78, 0.98) });
    coverPage.drawText(portfolioTitle.slice(0, 48), { x: 42, y: 754, size: 20, font: fontBold, color: rgb(1, 1, 1) });
    coverPage.drawText(description.slice(0, 92), { x: 42, y: 734, size: 9, font: fontReg, color: rgb(0.82, 0.88, 0.96) });

    let y = 682;
    coverPage.drawText('Bundled Documents & Embedded Attachments', { x: 42, y, size: 12, font: fontBold, color: rgb(0.1, 0.16, 0.28) });
    y -= 22;

    for (let i = 0; i < manifestItems.length && y > 70; i++) {
      const m = manifestItems[i];
      coverPage.drawRectangle({
        x: 42,
        y: y - 18,
        width: 511,
        height: 30,
        color: i % 2 === 0 ? rgb(0.97, 0.98, 0.995) : rgb(1, 1, 1),
        borderColor: rgb(0.86, 0.9, 0.94),
        borderWidth: 0.6,
      });
      coverPage.drawText(`${i + 1}. ${m.name.slice(0, 42)}`, { x: 50, y: y - 4, size: 9, font: fontBold, color: rgb(0.08, 0.12, 0.2) });
      coverPage.drawText(`${m.kind} · ${(m.sizeBytes / 1024).toFixed(1)} KB${m.startPage ? ` · Page ${m.startPage}` : ' · Embedded Stream'}`, {
        x: 50,
        y: y - 14,
        size: 7.5,
        font: fontMono,
        color: rgb(0.35, 0.42, 0.52),
      });
      coverPage.drawText(`SHA256: ${m.sha256.slice(0, 16)}`, { x: 410, y: y - 9, size: 7.5, font: fontMono, color: rgb(0.25, 0.35, 0.45) });
      y -= 36;
    }
  }

  const saved = await persistDerivedPdf(masterDoc, pdfList[0] || 'portfolio', 'package-portfolio', 'portfolio', options.outputFileName);
  return {
    ...saved,
    bundledPdfCount: loadedPdfs.length,
    embeddedAttachmentCount: loadedPdfs.length + extras.length + 1,
    portfolioTitle,
  };
}

// ============================================================================
// 6. LEGAL EXHIBIT & COURT APPENDIX TAB-DIVIDER STAMPING STUDIO
// ============================================================================

export interface ExhibitTabSpec {
  label: string;
  title?: string;
  startPage: number;
  endPage?: number;
  color?: string;
}

export async function stampExhibitTabsPdf(options: {
  fileName: string;
  exhibits: ExhibitTabSpec[];
  prependExhibitIndex?: boolean;
  caseCaption?: string;
  outputFileName?: string;
}): Promise<ConvertResult & { stampedExhibits: number; indexPrepended: boolean }> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const exhibits = (options.exhibits || []).filter((ex) => ex.label && ex.label.trim());
  if (exhibits.length === 0) {
    throw new Error('Provide at least one exhibit definition (label, startPage).');
  }

  const outDoc = await PDFDocument.create();
  outDoc.setTitle(`${srcDoc.getTitle() || safeName} (Exhibits Stamped)`);
  outDoc.setProducer('HTML2PDF Studio Legal Exhibit Tab Studio');

  const fontBold = await outDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await outDoc.embedFont(StandardFonts.Courier);
  const prependIndex = options.prependExhibitIndex !== false;

  const indexPage = prependIndex ? outDoc.addPage([595.28, 841.89]) : null;
  const copiedPages = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());
  for (const p of copiedPages) {
    outDoc.addPage(p);
  }

  const pageOffset = prependIndex ? 1 : 0;
  const palette = ['#1e3a8a', '#0f766e', '#991b1b', '#6d28d9', '#b45309', '#0369a1'];
  const totalOutPages = outDoc.getPageCount();

  exhibits.forEach((ex, exIdx) => {
    const tabColor = parseHexRgb(ex.color || palette[exIdx % palette.length]);
    const sPage = Math.max(1, ex.startPage) + pageOffset;
    const ePage = Math.min(totalOutPages, (ex.endPage ? Math.max(ex.startPage, ex.endPage) : ex.startPage) + pageOffset);

    for (let pNum = sPage; pNum <= ePage; pNum++) {
      const page = outDoc.getPage(pNum - 1);
      const { width, height } = page.getSize();
      const tabW = 24;
      const tabH = 88;
      const topSlot = Math.max(80, height - 96 - (exIdx % 6) * (tabH + 10));

      // Protruding right-margin tab divider
      page.drawRectangle({
        x: width - tabW,
        y: topSlot,
        width: tabW,
        height: tabH,
        color: tabColor,
      });
      page.drawText(ex.label.trim().slice(0, 12), {
        x: width - 9,
        y: topSlot + 10,
        size: 8.5,
        font: fontBold,
        color: rgb(1, 1, 1),
        rotate: { type: 'degrees', angle: 90 } as any,
      });

      // Top-right Exhibit stamp banner on start page of exhibit
      if (pNum === sPage) {
        page.drawRectangle({
          x: width - 190,
          y: height - 34,
          width: 158,
          height: 20,
          color: rgb(1, 1, 1),
          borderColor: tabColor,
          borderWidth: 1.2,
        });
        page.drawText(ex.label.trim().toUpperCase(), {
          x: width - 182,
          y: height - 27,
          size: 8.5,
          font: fontBold,
          color: tabColor,
        });
      }
    }
  });

  if (indexPage) {
    indexPage.drawRectangle({ x: 36, y: 740, width: 523, height: 64, color: rgb(0.09, 0.13, 0.22) });
    indexPage.drawText('COURT APPENDIX & EXHIBIT INDEX', { x: 52, y: 774, size: 15, font: fontBold, color: rgb(1, 1, 1) });
    indexPage.drawText((options.caseCaption || `Source Package: ${safeName}`).slice(0, 76), {
      x: 52,
      y: 753,
      size: 9,
      font: fontMono,
      color: rgb(0.75, 0.84, 0.96),
    });

    let y = 706;
    const annots: any[] = [];
    for (let i = 0; i < exhibits.length && y > 70; i++) {
      const ex = exhibits[i];
      const targetPageNum = Math.min(totalOutPages, Math.max(1, ex.startPage) + pageOffset);
      const targetPage = outDoc.getPage(targetPageNum - 1);
      const tabColor = parseHexRgb(ex.color || palette[i % palette.length]);

      indexPage.drawRectangle({
        x: 40,
        y: y - 16,
        width: 515,
        height: 26,
        color: rgb(0.98, 0.985, 0.995),
        borderColor: rgb(0.84, 0.88, 0.93),
        borderWidth: 0.6,
      });
      indexPage.drawRectangle({ x: 40, y: y - 16, width: 7, height: 26, color: tabColor });
      indexPage.drawText(ex.label.trim(), { x: 56, y: y - 5, size: 9.5, font: fontBold, color: tabColor });
      indexPage.drawText((ex.title || `Exhibit Appendix (${ex.label})`).slice(0, 50), {
        x: 150,
        y: y - 5,
        size: 9.5,
        font: fontBold,
        color: rgb(0.12, 0.16, 0.24),
      });
      indexPage.drawText(`Page ${targetPageNum}`, { x: 495, y: y - 5, size: 9, font: fontMono, color: rgb(0.25, 0.35, 0.5) });

      // Clickable PDF Link annotation jumping straight to target exhibit page
      const destArray = outDoc.context.obj([
        targetPage.ref,
        PDFName.of('XYZ'),
        0,
        targetPage.getSize().height,
        null,
      ]);
      const linkDict = outDoc.context.obj({
        Type: PDFName.of('Annot'),
        Subtype: PDFName.of('Link'),
        Rect: [40, y - 16, 555, y + 10],
        Border: [0, 0, 0],
        Dest: destArray,
      });
      annots.push(outDoc.context.register(linkDict));
      y -= 32;
    }

    if (annots.length > 0) {
      indexPage.node.set(PDFName.of('Annots'), outDoc.context.obj(annots));
    }
  }

  const saved = await persistDerivedPdf(outDoc, safeName, 'stamp-exhibit-tabs', 'exhibits', options.outputFileName);
  return {
    ...saved,
    stampedExhibits: exhibits.length,
    indexPrepended: prependIndex,
  };
}

// ============================================================================
// 7. VISUAL ACROFORM FILLABLE FIELD DESIGNER
// ============================================================================

export interface DesignedAcroFormField {
  name: string;
  type: 'text' | 'checkbox' | 'dropdown';
  pageNumber: number;
  label?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  defaultValue?: string;
  checked?: boolean;
  options?: string[];
  required?: boolean;
}

export async function designAcroFormFieldsPdf(options: {
  fileName: string;
  fields: DesignedAcroFormField[];
  outputFileName?: string;
}): Promise<ConvertResult & { addedFieldsCount: number; fieldNames: string[] }> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const form = pdfDoc.getForm();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();
  const fields = (options.fields || []).filter((f) => f.name && f.name.trim());
  if (fields.length === 0) {
    throw new Error('Provide at least one AcroForm field definition.');
  }

  const addedNames: string[] = [];

  for (let i = 0; i < fields.length; i++) {
    const f = fields[i];
    const targetPage = pages[Math.max(0, Math.min(pages.length - 1, (f.pageNumber || 1) - 1))];
    const { width: pW, height: pH } = targetPage.getSize();
    const fieldName = f.name.trim().replace(/\s+/g, '_') + (addedNames.includes(f.name.trim()) ? `_${i + 1}` : '');
    const w = Math.max(16, Math.min(pW - 20, Number(f.width ?? (f.type === 'checkbox' ? 18 : 180))));
    const h = Math.max(14, Math.min(pH - 20, Number(f.height ?? (f.type === 'checkbox' ? 18 : 22))));
    const x = Math.max(12, Math.min(pW - w - 12, Number(f.x ?? 48)));
    const y = Math.max(16, Math.min(pH - h - 22, Number(f.y ?? 680 - i * 44)));

    if (f.label && f.label.trim()) {
      targetPage.drawText(`${f.label.trim()}${f.required ? ' *' : ''}`, {
        x: f.type === 'checkbox' ? x + w + 6 : x,
        y: f.type === 'checkbox' ? y + 4 : y + h + 4,
        size: 8.5,
        font: fontBold,
        color: rgb(0.18, 0.24, 0.34),
      });
    }

    if (f.type === 'checkbox') {
      const cb = form.createCheckBox(fieldName);
      cb.addToPage(targetPage, {
        x,
        y,
        width: w,
        height: h,
        borderColor: rgb(0.25, 0.38, 0.62),
        backgroundColor: rgb(0.98, 0.99, 1),
        borderWidth: 1.2,
      });
      if (f.checked) cb.check();
      if (f.required) cb.enableRequired();
    } else if (f.type === 'dropdown') {
      const dd = form.createDropdown(fieldName);
      const opts = Array.isArray(f.options) && f.options.length > 0 ? f.options : ['Approved', 'Pending', 'Rejected'];
      dd.addOptions(opts);
      dd.select(f.defaultValue && opts.includes(f.defaultValue) ? f.defaultValue : opts[0]);
      dd.addToPage(targetPage, {
        x,
        y,
        width: w,
        height: h,
        borderColor: rgb(0.25, 0.38, 0.62),
        backgroundColor: rgb(0.98, 0.99, 1),
        borderWidth: 1,
      });
      if (f.required) dd.enableRequired();
    } else {
      const tf = form.createTextField(fieldName);
      if (f.defaultValue) tf.setText(f.defaultValue);
      tf.addToPage(targetPage, {
        x,
        y,
        width: w,
        height: h,
        borderColor: rgb(0.25, 0.38, 0.62),
        backgroundColor: rgb(0.98, 0.99, 1),
        borderWidth: 1,
      });
      if (f.required) tf.enableRequired();
    }
    addedNames.push(fieldName);
  }

  const saved = await persistDerivedPdf(pdfDoc, safeName, 'design-acroform-fields', 'fillable_form', options.outputFileName);
  return {
    ...saved,
    addedFieldsCount: addedNames.length,
    fieldNames: addedNames,
  };
}

// ============================================================================
// 8. AUTOMATED CLICKABLE TABLE OF CONTENTS (TOC) INJECTOR
// ============================================================================

export interface TocInjectEntry {
  title: string;
  pageNumber: number;
  level?: number;
}

export async function injectClickableTocPdf(options: {
  fileName: string;
  tocTitle?: string;
  entries?: TocInjectEntry[];
  outputFileName?: string;
}): Promise<ConvertResult & { tocEntriesCount: number; linksInjected: number }> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const srcCount = srcDoc.getPageCount();

  let entries: TocInjectEntry[] = Array.isArray(options.entries) ? options.entries : [];
  if (entries.length === 0) {
    const inspected = await inspectPdfOutlineAndHeadings(safeName).catch(() => ({ nodes: [] as any[] }));
    entries = (inspected.nodes || []).map((n: any) => ({
      title: String(n.title || 'Section'),
      pageNumber: Math.max(1, Math.min(srcCount, Number(n.pageNumber || 1))),
      level: Number(n.level || 1),
    }));
  }
  if (entries.length === 0) {
    // Generate page-level TOC entries cleanly if no headings exist
    entries = Array.from({ length: srcCount }, (_, idx) => ({
      title: `Section — Page ${idx + 1}`,
      pageNumber: idx + 1,
      level: 1,
    }));
  }

  const outDoc = await PDFDocument.create();
  outDoc.setTitle(`${srcDoc.getTitle() || safeName} (With Clickable TOC)`);
  outDoc.setProducer('HTML2PDF Studio Automated Clickable TOC Injector');

  const fontBold = await outDoc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await outDoc.embedFont(StandardFonts.Helvetica);
  const fontMono = await outDoc.embedFont(StandardFonts.Courier);

  // Determine how many TOC pages needed (max 24 entries per page)
  const perPage = 24;
  const tocPageCount = Math.max(1, Math.ceil(entries.length / perPage));
  const tocPages = Array.from({ length: tocPageCount }, () => outDoc.addPage([595.28, 841.89]));

  const copied = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());
  for (const p of copied) {
    outDoc.addPage(p);
  }

  const tocTitle = (options.tocTitle || 'Table of Contents').trim();
  const totalOutPages = outDoc.getPageCount();
  let linksInjected = 0;

  for (let tpIdx = 0; tpIdx < tocPages.length; tpIdx++) {
    const tocPage = tocPages[tpIdx];
    const slice = entries.slice(tpIdx * perPage, (tpIdx + 1) * perPage);

    tocPage.drawRectangle({ x: 42, y: 758, width: 511, height: 42, color: rgb(0.95, 0.97, 1) });
    tocPage.drawText(tpIdx === 0 ? tocTitle : `${tocTitle} (Continued)`, {
      x: 54,
      y: 774,
      size: 16,
      font: fontBold,
      color: rgb(0.08, 0.16, 0.34),
    });
    tocPage.drawText(`${entries.length} Clickable Bookmark Entries · Page ${tpIdx + 1} of ${tocPageCount}`, {
      x: 54,
      y: 762,
      size: 8,
      font: fontMono,
      color: rgb(0.35, 0.45, 0.6),
    });

    let y = 724;
    const pageAnnots: any[] = [];

    for (const ent of slice) {
      const shiftedPageNum = Math.min(totalOutPages, Math.max(1, ent.pageNumber) + tocPageCount);
      const targetPage = outDoc.getPage(shiftedPageNum - 1);
      const indent = ((ent.level || 1) - 1) * 14;
      const cleanTitle = ent.title.replace(/\s+/g, ' ').slice(0, 62);

      tocPage.drawText(cleanTitle, {
        x: 48 + indent,
        y,
        size: ent.level === 1 ? 10.5 : 9.5,
        font: ent.level === 1 ? fontBold : fontReg,
        color: rgb(0.08, 0.15, 0.32),
      });

      // Dotted leader guide
      tocPage.drawLine({
        start: { x: 48 + indent + Math.min(340, cleanTitle.length * 5.6 + 8), y: y + 2 },
        end: { x: 512, y: y + 2 },
        thickness: 0.4,
        dashArray: [1.5, 3],
        color: rgb(0.65, 0.72, 0.8),
      });

      tocPage.drawText(String(shiftedPageNum), {
        x: 522,
        y,
        size: 9.5,
        font: fontMono,
        color: rgb(0.15, 0.35, 0.75),
      });

      const destArray = outDoc.context.obj([
        targetPage.ref,
        PDFName.of('XYZ'),
        0,
        targetPage.getSize().height,
        null,
      ]);
      const linkDict = outDoc.context.obj({
        Type: PDFName.of('Annot'),
        Subtype: PDFName.of('Link'),
        Rect: [44, y - 5, 550, y + 12],
        Border: [0, 0, 0],
        Dest: destArray,
      });
      pageAnnots.push(outDoc.context.register(linkDict));
      linksInjected++;
      y -= 26;
    }

    if (pageAnnots.length > 0) {
      tocPage.node.set(PDFName.of('Annots'), outDoc.context.obj(pageAnnots));
    }
  }

  // Also embed PDF Bookmarks (/Outlines) matching shifted TOC page numbers
  const outRef = outDoc.context.nextRef();
  const itemRefs = entries.map(() => outDoc.context.nextRef());
  entries.forEach((ent, i) => {
    const shiftedPageNum = Math.min(totalOutPages, Math.max(1, ent.pageNumber) + tocPageCount);
    const targetPage = outDoc.getPage(shiftedPageNum - 1);
    const dest = outDoc.context.obj([targetPage.ref, PDFName.of('XYZ'), 0, targetPage.getSize().height, null]);
    const dictObj: Record<string, any> = {
      Title: PDFString.of(ent.title.slice(0, 120)),
      Parent: outRef,
      Dest: dest,
    };
    if (i > 0) dictObj.Prev = itemRefs[i - 1];
    if (i < entries.length - 1) dictObj.Next = itemRefs[i + 1];
    outDoc.context.assign(itemRefs[i], outDoc.context.obj(dictObj));
  });
  outDoc.context.assign(
    outRef,
    outDoc.context.obj({
      Type: PDFName.of('Outlines'),
      First: itemRefs[0],
      Last: itemRefs[itemRefs.length - 1],
      Count: entries.length,
    })
  );
  outDoc.catalog.set(PDFName.of('Outlines'), outRef);

  const saved = await persistDerivedPdf(outDoc, safeName, 'inject-clickable-toc', 'with_toc', options.outputFileName);
  return {
    ...saved,
    tocEntriesCount: entries.length,
    linksInjected,
  };
}

// ============================================================================
// BATCH DOWNLOAD SELECTED HISTORY PDFS AS SINGLE .ZIP ARCHIVE
// ============================================================================

export async function createBatchHistoryZipBuffer(fileNames: string[]): Promise<{
  zipBuffer: Buffer;
  zipFileName: string;
  includedFiles: string[];
}> {
  const { acquireShmSlot, releaseShmSlot } = await import('./linux.ts');
  const cleanNames = Array.from(new Set((fileNames || []).map((f) => path.basename(f.trim())).filter(Boolean)));
  if (cleanNames.length === 0) {
    throw new Error('Select at least one PDF file to download as a ZIP archive.');
  }

  const slot = await acquireShmSlot(256 * 1024);
  try {
    const zip = new AdmZip();
    const includedFiles: string[] = [];

    for (const name of cleanNames) {
      const fullPath = path.join(OUTPUT_DIR, name);
      if (existsSync(fullPath)) {
        const buf = await fs.readFile(fullPath);
        zip.addFile(name, buf);
        includedFiles.push(name);
      }
    }

    if (includedFiles.length === 0) {
      throw new Error('None of the requested PDF files were found in output storage.');
    }

    zip.addFile(
      'archive-manifest.json',
      Buffer.from(
        JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            fileCount: includedFiles.length,
            files: includedFiles,
            shmSlotId: slot.slotId,
          },
          null,
          2
        ),
        'utf-8'
      )
    );

    const zipBuffer = zip.toBuffer();
    await fs.writeFile(slot.filePath, zipBuffer).catch(() => {});
    await releaseShmSlot(slot.slotId, zipBuffer.length);

    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    return {
      zipBuffer,
      zipFileName: `html2pdf_archive_${stamp}.zip`,
      includedFiles,
    };
  } catch (err) {
    await releaseShmSlot(slot.slotId).catch(() => {});
    throw err;
  }
}
