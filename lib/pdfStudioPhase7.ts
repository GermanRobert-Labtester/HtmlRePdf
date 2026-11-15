/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import path from 'node:path';
import fs from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import crypto from 'node:crypto';
import {
  PDFDocument,
  StandardFonts,
  rgb,
  degrees,
} from 'pdf-lib';
import { extractText } from 'unpdf';
import {
  ConvertResult,
  convert,
  extractPageMetricsFromDoc,
} from './converter.ts';
import {
  resolveDataDirs,
  extractPdfTextFastLinux,
  getTmpfsAssetRingItem,
  putTmpfsAssetRingItem,
} from './linux.ts';
import { recordPdfLineage } from './pdfStudioPhase4.ts';
import { verifyCertificatePdf } from './pdfStudioPhase5.ts';
import { scanAndRedactPiiWithCertificate } from './pdfStudioPhase6.ts';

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

function parseHexRgbTuple(hex: string | undefined, fallback: [number, number, number] = [0.1, 0.22, 0.48]): [number, number, number] {
  const cleaned = (hex || '').trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return fallback;
  }
  return [
    parseInt(cleaned.slice(0, 2), 16) / 255,
    parseInt(cleaned.slice(2, 4), 16) / 255,
    parseInt(cleaned.slice(4, 6), 16) / 255,
  ];
}

function parseHexRgb(hex: string | undefined, fallback: [number, number, number] = [0.1, 0.22, 0.48]) {
  const [r, g, b] = parseHexRgbTuple(hex, fallback);
  return rgb(r, g, b);
}

async function readOutputPdf(fileName: string): Promise<{ safeName: string; fullPath: string; buf: Buffer }> {
  const safeName = path.basename((fileName || '').trim());
  if (!safeName) throw new Error('Source PDF fileName is required.');
  const fullPath = path.join(OUTPUT_DIR, safeName);
  try {
    const buf = await fs.readFile(fullPath);
    return { safeName, fullPath, buf };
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
    ? `${sanitizeSlug(customOutputName)}_${shortId}.pdf`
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

function parsePageRangeSet(expr: string | undefined, totalPages: number): Set<number> {
  const out = new Set<number>();
  if (!expr || !expr.trim() || expr.trim().toLowerCase() === 'all') {
    for (let i = 1; i <= totalPages; i++) out.add(i);
    return out;
  }
  const tokens = expr.split(',').map((t) => t.trim()).filter(Boolean);
  for (const tok of tokens) {
    const m = tok.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const a = Math.max(1, parseInt(m[1], 10));
      const b = Math.min(totalPages, parseInt(m[2], 10));
      for (let i = a; i <= b; i++) out.add(i);
    } else if (/^\d+$/.test(tok)) {
      const n = parseInt(tok, 10);
      if (n >= 1 && n <= totalPages) out.add(n);
    }
  }
  if (out.size === 0) {
    for (let i = 1; i <= totalPages; i++) out.add(i);
  }
  return out;
}

// ============================================================================
// TASK A1: BATES NUMBERING & LEGAL DISCOVERY PAGINATOR
// ============================================================================

export interface BatesNumberingOptions {
  fileNames?: string[];
  fileName?: string;
  prefix?: string;
  suffix?: string;
  startNumber?: number;
  digits?: number;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  confidentialityLabel?: string;
  includeDate?: boolean;
  colorHex?: string;
  outputFileName?: string;
}

export interface BatesManifestEntry {
  sourceFile: string;
  sourcePage: number;
  outputPage: number;
  batesCode: string;
  sha256: string;
}

export async function stampBatesNumberingPdf(
  options: BatesNumberingOptions
): Promise<ConvertResult & {
  startBates: string;
  endBates: string;
  totalStampedPages: number;
  batesManifest: BatesManifestEntry[];
  csvManifest: string;
}> {
  const sourceList = (
    Array.isArray(options.fileNames) && options.fileNames.length > 0
      ? options.fileNames
      : options.fileName
      ? [options.fileName]
      : []
  )
    .map((f) => path.basename(String(f || '').trim()))
    .filter(Boolean);

  if (sourceList.length === 0) {
    throw new Error('Select at least one PDF file to Bates number.');
  }

  const prefix = String(options.prefix ?? 'DISC-');
  const suffix = String(options.suffix ?? '');
  const startNumber = Math.max(1, Math.floor(Number(options.startNumber ?? 1)));
  const digits = Math.max(4, Math.min(10, Math.floor(Number(options.digits ?? 6))));
  const position = options.position || 'bottom-right';
  const confLabel = (options.confidentialityLabel || '').trim();
  const includeDate = Boolean(options.includeDate);
  const stampColor = parseHexRgb(options.colorHex, [0.06, 0.14, 0.34]);
  const dateStamp = new Date().toISOString().slice(0, 10);

  const outDoc = await PDFDocument.create();
  const fontMonoBold = await outDoc.embedFont(StandardFonts.CourierBold);
  const fontMono = await outDoc.embedFont(StandardFonts.Courier);
  outDoc.setTitle(`Bates Discovery Production (${prefix}${String(startNumber).padStart(digits, '0')}${suffix})`);
  outDoc.setProducer('HTML2PDF Studio Legal Bates Paginator');

  const batesManifest: BatesManifestEntry[] = [];
  let globalOffset = 0;

  for (const srcName of sourceList) {
    const { safeName, buf } = await readOutputPdf(srcName);
    const fileSha = crypto.createHash('sha256').update(buf).digest('hex');
    const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
    const copiedPages = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());

    for (let i = 0; i < copiedPages.length; i++) {
      const page = copiedPages[i];
      outDoc.addPage(page);
      const { width, height } = page.getSize();
      const batesNum = startNumber + globalOffset;
      const batesCode = `${prefix}${String(batesNum).padStart(digits, '0')}${suffix}`;
      const subLine = [confLabel, includeDate ? dateStamp : ''].filter(Boolean).join(' · ');

      const codeTextWidth = fontMonoBold.widthOfTextAtSize(batesCode, 10);
      const subTextWidth = subLine ? fontMono.widthOfTextAtSize(subLine, 6.8) : 0;
      const pillW = Math.max(codeTextWidth, subTextWidth) + 18;
      const pillH = subLine ? 28 : 19;
      const inset = 24;

      const x = position.includes('left') ? inset : Math.max(inset, width - pillW - inset);
      const y = position.includes('top') ? Math.max(inset, height - pillH - inset) : inset;

      page.drawRectangle({
        x,
        y,
        width: pillW,
        height: pillH,
        color: rgb(0.985, 0.99, 1),
        borderColor: stampColor,
        borderWidth: 1.0,
      });

      page.drawText(batesCode, {
        x: x + 9,
        y: y + (subLine ? 14 : 6),
        size: 10,
        font: fontMonoBold,
        color: stampColor,
      });

      if (subLine) {
        page.drawText(subLine, {
          x: x + 9,
          y: y + 4.5,
          size: 6.8,
          font: fontMono,
          color: rgb(0.32, 0.36, 0.44),
        });
      }

      batesManifest.push({
        sourceFile: safeName,
        sourcePage: i + 1,
        outputPage: globalOffset + 1,
        batesCode,
        sha256: fileSha,
      });
      globalOffset++;
    }
  }

  const manifestJson = JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      prefix,
      suffix,
      startNumber,
      digits,
      totalStampedPages: batesManifest.length,
      entries: batesManifest,
    },
    null,
    2
  );
  await outDoc.attach(Buffer.from(manifestJson, 'utf-8'), 'bates-manifest.json', {
    mimeType: 'application/json',
    description: 'Legal Discovery Bates Numbering Production Manifest',
    creationDate: new Date(),
    modificationDate: new Date(),
  });

  const csvRows = [
    ['OutputPage', 'BatesCode', 'SourceFile', 'SourcePage', 'SourceSHA256'].join(','),
    ...batesManifest.map((e) =>
      [e.outputPage, `"${e.batesCode}"`, `"${e.sourceFile}"`, e.sourcePage, e.sha256].join(',')
    ),
  ];

  const saved = await persistDerivedPdf(
    outDoc,
    sourceList[0],
    'bates-numbering',
    'bates',
    options.outputFileName
  );

  return {
    ...saved,
    startBates: batesManifest[0]?.batesCode || '',
    endBates: batesManifest[batesManifest.length - 1]?.batesCode || '',
    totalStampedPages: batesManifest.length,
    batesManifest,
    csvManifest: csvRows.join('\n'),
  };
}

// ============================================================================
// TASK A2: EXECUTIVE COVER PAGE & DOCUMENT SLIP-SHEET STUDIO
// ============================================================================

export interface CoverConfig {
  enabled?: boolean;
  title: string;
  subtitle?: string;
  author?: string;
  organization?: string;
  documentId?: string;
  version?: string;
  classification?: string;
  accentColor?: string;
  summaryText?: string;
}

export interface SlipSheetItem {
  beforePage: number;
  sectionCode: string;
  title: string;
  subtitle?: string;
  accentColor?: string;
}

export interface CoverAndSlipSheetOptions {
  fileName: string;
  cover?: CoverConfig;
  slipSheets?: SlipSheetItem[];
  outputFileName?: string;
}

export async function buildExecutiveCoverAndSlipSheetsPdf(
  options: CoverAndSlipSheetOptions
): Promise<ConvertResult & {
  coverPrepended: boolean;
  slipSheetsInserted: number;
  pageMap: Array<{ outputPage: number; kind: 'cover' | 'slip-sheet' | 'source'; label: string; sourcePage?: number }>;
}> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const srcSha = crypto.createHash('sha256').update(buf).digest('hex');
  const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const srcCount = srcDoc.getPageCount();
  if (srcCount === 0) throw new Error('Source PDF contains zero pages.');

  const firstDims = srcDoc.getPage(0).getSize();
  const sheetW = firstDims.width || 595.28;
  const sheetH = firstDims.height || 841.89;

  const outDoc = await PDFDocument.create();
  const fontBold = await outDoc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await outDoc.embedFont(StandardFonts.Helvetica);
  const fontMono = await outDoc.embedFont(StandardFonts.Courier);

  const pageMap: Array<{ outputPage: number; kind: 'cover' | 'slip-sheet' | 'source'; label: string; sourcePage?: number }> = [];
  let outputPageCursor = 1;

  const coverEnabled = Boolean(options.cover && options.cover.enabled !== false && (options.cover.title || '').trim());
  if (coverEnabled && options.cover) {
    const cv = options.cover;
    const accent = parseHexRgb(cv.accentColor, [0.09, 0.24, 0.56]);
    const page = outDoc.addPage([sheetW, sheetH]);
    outDoc.setTitle(cv.title.trim());

    // Top Accent Header Band
    page.drawRectangle({ x: 0, y: sheetH - 118, width: sheetW, height: 118, color: accent });
    const classif = (cv.classification || 'CONFIDENTIAL').toUpperCase();
    page.drawRectangle({
      x: 46,
      y: sheetH - 54,
      width: Math.max(96, classif.length * 7.2 + 20),
      height: 20,
      color: rgb(1, 1, 1),
    });
    page.drawText(classif, {
      x: 56,
      y: sheetH - 47.5,
      size: 8.5,
      font: fontMono,
      color: accent,
    });
    page.drawText((cv.organization || 'HTML2PDF STUDIO EXECUTIVE DOSSIER').toUpperCase().slice(0, 56), {
      x: 46,
      y: sheetH - 88,
      size: 10,
      font: fontBold,
      color: rgb(0.92, 0.96, 1),
    });

    // Title & Subtitle
    const titleLines = String(cv.title || 'Executive Brief').slice(0, 120).match(/.{1,42}(\s|$)/g) || [cv.title];
    let titleY = sheetH - 185;
    for (const line of titleLines.slice(0, 3)) {
      page.drawText(line.trim(), {
        x: 46,
        y: titleY,
        size: 24,
        font: fontBold,
        color: rgb(0.06, 0.09, 0.16),
      });
      titleY -= 30;
    }

    if (cv.subtitle) {
      page.drawText(cv.subtitle.trim().slice(0, 88), {
        x: 46,
        y: titleY - 6,
        size: 12.5,
        font: fontReg,
        color: rgb(0.32, 0.38, 0.48),
      });
      titleY -= 26;
    }

    // Horizontal divider rule
    page.drawLine({
      start: { x: 46, y: titleY - 10 },
      end: { x: sheetW - 46, y: titleY - 10 },
      thickness: 2,
      color: accent,
    });

    // Summary block if provided
    if (cv.summaryText && cv.summaryText.trim()) {
      const sumLines = cv.summaryText.trim().slice(0, 320).match(/.{1,78}(\s|$)/g) || [];
      let sy = titleY - 38;
      for (const sl of sumLines.slice(0, 5)) {
        page.drawText(sl.trim(), {
          x: 46,
          y: sy,
          size: 10,
          font: fontReg,
          color: rgb(0.2, 0.25, 0.33),
        });
        sy -= 15;
      }
    }

    // Metadata Grid Box
    const gridTop = 260;
    page.drawRectangle({
      x: 46,
      y: 126,
      width: sheetW - 92,
      height: gridTop - 126,
      color: rgb(0.975, 0.982, 0.992),
      borderColor: rgb(0.84, 0.88, 0.94),
      borderWidth: 1,
    });

    const metaRows: Array<[string, string]> = [
      ['DOCUMENT ID', cv.documentId || `DOC-${srcSha.slice(0, 8).toUpperCase()}`],
      ['VERSION', cv.version || 'v1.0.0'],
      ['AUTHOR / OWNER', cv.author || 'Authorized Author'],
      ['ORGANIZATION', cv.organization || 'Enterprise Workspace'],
      ['ISSUE DATE', new Date().toISOString().slice(0, 10)],
      ['SOURCE SHA-256', srcSha.slice(0, 36) + '...'],
    ];

    let my = gridTop - 26;
    for (const [k, v] of metaRows) {
      page.drawText(k, { x: 62, y: my, size: 8, font: fontMono, color: rgb(0.4, 0.46, 0.56) });
      page.drawText(v, { x: 195, y: my, size: 9, font: fontBold, color: rgb(0.08, 0.12, 0.2) });
      my -= 20;
    }

    // Executive Sign-off Strip
    page.drawRectangle({
      x: 46,
      y: 52,
      width: sheetW - 92,
      height: 54,
      color: rgb(1, 1, 1),
      borderColor: rgb(0.82, 0.86, 0.92),
      borderWidth: 0.8,
    });
    page.drawText('EXECUTIVE APPROVAL & SIGN-OFF', { x: 62, y: 88, size: 7.5, font: fontBold, color: accent });
    page.drawText('Reviewed By: _____________________________    Signature: _____________________________    Date: ____________', {
      x: 62,
      y: 66,
      size: 8.5,
      font: fontReg,
      color: rgb(0.3, 0.35, 0.42),
    });

    pageMap.push({ outputPage: outputPageCursor++, kind: 'cover', label: cv.title.trim() });
  }

  // Group slip-sheets by clamped beforePage ascending
  const slipMap = new Map<number, SlipSheetItem[]>();
  const rawSlips = Array.isArray(options.slipSheets) ? options.slipSheets : [];
  for (const s of rawSlips) {
    if (!s || (!s.title && !s.sectionCode)) continue;
    const bp = Math.max(1, Math.min(srcCount, Math.floor(Number(s.beforePage) || 1)));
    const arr = slipMap.get(bp) || [];
    arr.push(s);
    slipMap.set(bp, arr);
  }

  const copiedPages = await outDoc.copyPages(srcDoc, srcDoc.getPageIndices());
  let slipSheetsInserted = 0;

  for (let idx = 0; idx < copiedPages.length; idx++) {
    const srcPageNum = idx + 1;
    const slipsHere = slipMap.get(srcPageNum) || [];
    for (const sl of slipsHere) {
      const slipPage = outDoc.addPage([sheetW, sheetH]);
      const slAccent = parseHexRgb(sl.accentColor, [0.06, 0.45, 0.43]);
      slipPage.drawRectangle({ x: 0, y: 0, width: 28, height: sheetH, color: slAccent });
      slipPage.drawRectangle({
        x: 64,
        y: sheetH * 0.54,
        width: Math.max(110, (sl.sectionCode || 'SECTION').length * 10 + 28),
        height: 30,
        color: slAccent,
      });
      slipPage.drawText((sl.sectionCode || 'SECTION').toUpperCase(), {
        x: 78,
        y: sheetH * 0.54 + 10,
        size: 12,
        font: fontMono,
        color: rgb(1, 1, 1),
      });
      slipPage.drawText((sl.title || 'Section Divider').slice(0, 48), {
        x: 64,
        y: sheetH * 0.46,
        size: 26,
        font: fontBold,
        color: rgb(0.07, 0.1, 0.17),
      });
      if (sl.subtitle) {
        slipPage.drawText(sl.subtitle.slice(0, 76), {
          x: 64,
          y: sheetH * 0.41,
          size: 13,
          font: fontReg,
          color: rgb(0.36, 0.42, 0.52),
        });
      }
      slipPage.drawText(`DOCUMENT SLIP-SHEET · INSERTED BEFORE SOURCE PAGE ${srcPageNum}`, {
        x: 64,
        y: 44,
        size: 8.5,
        font: fontMono,
        color: rgb(0.45, 0.5, 0.58),
      });
      slipSheetsInserted++;
      pageMap.push({
        outputPage: outputPageCursor++,
        kind: 'slip-sheet',
        label: `${sl.sectionCode}: ${sl.title}`,
      });
    }

    outDoc.addPage(copiedPages[idx]);
    pageMap.push({
      outputPage: outputPageCursor++,
      kind: 'source',
      label: `Source Page ${srcPageNum}`,
      sourcePage: srcPageNum,
    });
  }

  const saved = await persistDerivedPdf(
    outDoc,
    safeName,
    'cover-and-slipsheets',
    'executive_package',
    options.outputFileName
  );

  return {
    ...saved,
    coverPrepended: coverEnabled,
    slipSheetsInserted,
    pageMap,
  };
}

// ============================================================================
// TASK A3: PDF PAGE GEOMETRY NORMALIZER, CROP & BLEED TRIMMER
// ============================================================================

export interface NormalizeGeometryOptions {
  fileName: string;
  targetSize?: 'A4' | 'Letter' | 'Legal' | 'A3';
  orientation?: 'portrait' | 'landscape' | 'auto';
  fitMode?: 'contain' | 'cover' | 'center-100';
  cropMarginPt?: { top?: number; right?: number; bottom?: number; left?: number };
  bleedPt?: number;
  drawTrimBoxMarks?: boolean;
  outputFileName?: string;
}

const TARGET_SHEET_PT: Record<string, [number, number]> = {
  A4: [595.28, 841.89],
  Letter: [612, 792],
  Legal: [612, 1008],
  A3: [841.89, 1190.55],
};

export async function normalizePdfPageGeometry(
  options: NormalizeGeometryOptions
): Promise<ConvertResult & {
  normalizedPages: number;
  targetWidthPt: number;
  targetHeightPt: number;
  originalSizesSummary: Array<{ page: number; widthPt: number; heightPt: number }>;
}> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const srcPages = srcDoc.getPages();
  if (srcPages.length === 0) throw new Error('Source PDF contains zero pages.');

  const targetKey = options.targetSize && TARGET_SHEET_PT[options.targetSize] ? options.targetSize : 'A4';
  const [baseW, baseH] = TARGET_SHEET_PT[targetKey];
  const orient = options.orientation || 'portrait';
  const fitMode = options.fitMode || 'contain';
  const crop = {
    top: Math.max(0, Number(options.cropMarginPt?.top ?? 0)),
    right: Math.max(0, Number(options.cropMarginPt?.right ?? 0)),
    bottom: Math.max(0, Number(options.cropMarginPt?.bottom ?? 0)),
    left: Math.max(0, Number(options.cropMarginPt?.left ?? 0)),
  };
  const bleedPt = Math.max(0, Math.min(36, Number(options.bleedPt ?? 9)));
  const drawTrimMarks = Boolean(options.drawTrimBoxMarks);

  const outDoc = await PDFDocument.create();
  outDoc.setTitle(`${srcDoc.getTitle() || safeName} [Normalized ${targetKey}]`);
  outDoc.setProducer('HTML2PDF Studio Geometry Normalizer');

  const originalSizesSummary: Array<{ page: number; widthPt: number; heightPt: number }> = [];
  let finalTargetW = baseW;
  let finalTargetH = baseH;

  for (let i = 0; i < srcPages.length; i++) {
    const srcPage = srcPages[i];
    const { width: srcW, height: srcH } = srcPage.getSize();
    originalSizesSummary.push({
      page: i + 1,
      widthPt: Math.round(srcW * 100) / 100,
      heightPt: Math.round(srcH * 100) / 100,
    });

    const isLandscape = orient === 'auto' ? srcW > srcH : orient === 'landscape';
    const trimW = isLandscape ? Math.max(baseW, baseH) : Math.min(baseW, baseH);
    const trimH = isLandscape ? Math.min(baseW, baseH) : Math.max(baseW, baseH);
    const mediaW = trimW + bleedPt * 2;
    const mediaH = trimH + bleedPt * 2;
    if (i === 0) {
      finalTargetW = mediaW;
      finalTargetH = mediaH;
    }

    const outPage = outDoc.addPage([mediaW, mediaH]);
    const embedded = await outDoc.embedPage(srcPage);

    const usableW = Math.max(36, trimW - crop.left - crop.right);
    const usableH = Math.max(36, trimH - crop.top - crop.bottom);
    const scaleX = usableW / Math.max(1, embedded.width);
    const scaleY = usableH / Math.max(1, embedded.height);
    const scale =
      fitMode === 'cover'
        ? Math.max(scaleX, scaleY)
        : fitMode === 'center-100'
        ? 1.0
        : Math.min(scaleX, scaleY);

    const drawW = embedded.width * scale;
    const drawH = embedded.height * scale;
    const drawX = bleedPt + crop.left + (usableW - drawW) / 2;
    const drawY = bleedPt + crop.bottom + (usableH - drawH) / 2;

    outPage.drawPage(embedded, { x: drawX, y: drawY, width: drawW, height: drawH });

    outPage.setMediaBox(0, 0, mediaW, mediaH);
    outPage.setBleedBox(0, 0, mediaW, mediaH);
    outPage.setTrimBox(bleedPt, bleedPt, trimW, trimH);
    outPage.setCropBox(
      bleedPt + crop.left,
      bleedPt + crop.bottom,
      usableW,
      usableH
    );

    if (drawTrimMarks && bleedPt >= 4) {
      const mk = rgb(0.1, 0.1, 0.1);
      const tick = Math.min(bleedPt + 6, 14);
      // Bottom-left
      outPage.drawLine({ start: { x: 1, y: bleedPt }, end: { x: bleedPt - 2, y: bleedPt }, thickness: 0.5, color: mk });
      outPage.drawLine({ start: { x: bleedPt, y: 1 }, end: { x: bleedPt, y: bleedPt - 2 }, thickness: 0.5, color: mk });
      // Bottom-right
      outPage.drawLine({ start: { x: mediaW - bleedPt + 2, y: bleedPt }, end: { x: mediaW - 1, y: bleedPt }, thickness: 0.5, color: mk });
      outPage.drawLine({ start: { x: mediaW - bleedPt, y: 1 }, end: { x: mediaW - bleedPt, y: bleedPt - 2 }, thickness: 0.5, color: mk });
      // Top-left
      outPage.drawLine({ start: { x: 1, y: mediaH - bleedPt }, end: { x: bleedPt - 2, y: mediaH - bleedPt }, thickness: 0.5, color: mk });
      outPage.drawLine({ start: { x: bleedPt, y: mediaH - bleedPt + 2 }, end: { x: bleedPt, y: mediaH - 1 }, thickness: 0.5, color: mk });
      // Top-right
      outPage.drawLine({ start: { x: mediaW - bleedPt + 2, y: mediaH - bleedPt }, end: { x: mediaW - 1, y: mediaH - bleedPt }, thickness: 0.5, color: mk });
      outPage.drawLine({ start: { x: mediaW - bleedPt, y: mediaH - bleedPt + 2 }, end: { x: mediaW - bleedPt, y: mediaH - 1 }, thickness: 0.5, color: mk });
      void tick;
    }
  }

  const saved = await persistDerivedPdf(
    outDoc,
    safeName,
    'normalize-geometry',
    `normalized_${targetKey.toLowerCase()}`,
    options.outputFileName
  );

  return {
    ...saved,
    normalizedPages: srcPages.length,
    targetWidthPt: Math.round(finalTargetW * 100) / 100,
    targetHeightPt: Math.round(finalTargetH * 100) / 100,
    originalSizesSummary,
  };
}

// ============================================================================
// TASK A4: DOCUMENT CHANGE-SUMMARY & VISUAL REDLINE REPORT PDF
// ============================================================================

export interface RedlineReportOptions {
  baseFileName: string;
  revisedFileName: string;
  reportTitle?: string;
  granularity?: 'line' | 'word';
  includeUnchangedPages?: boolean;
  outputFileName?: string;
}

async function extractPerPageLinesFast(fileName: string): Promise<string[]> {
  const { safeName, fullPath, buf } = await readOutputPdf(fileName);
  try {
    const fast = await extractPdfTextFastLinux(fullPath);
    if (fast.engineUsed === 'native-cli' && fast.text.trim()) {
      return fast.text.split(/\f/).map((p) => p.trim());
    }
  } catch {
    // fallback below
  }
  try {
    const ext = await extractText(new Uint8Array(buf));
    if (Array.isArray(ext.text)) return ext.text.map((t) => String(t || ''));
    return [String(ext.text || '')];
  } catch {
    void safeName;
    return [''];
  }
}

function diffTokensSimple(aTokens: string[], bTokens: string[]): {
  additions: number;
  deletions: number;
  segments: Array<{ op: 'eq' | 'ins' | 'del'; text: string }>;
} {
  const m = Math.min(aTokens.length, 300);
  const n = Math.min(bTokens.length, 300);
  const A = aTokens.slice(0, m);
  const B = bTokens.slice(0, n);

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (A[i] === B[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const segments: Array<{ op: 'eq' | 'ins' | 'del'; text: string }> = [];
  let i = 0;
  let j = 0;
  let additions = 0;
  let deletions = 0;
  while (i < m && j < n) {
    if (A[i] === B[j]) {
      segments.push({ op: 'eq', text: A[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      segments.push({ op: 'del', text: A[i] });
      deletions++;
      i++;
    } else {
      segments.push({ op: 'ins', text: B[j] });
      additions++;
      j++;
    }
  }
  while (i < m) {
    segments.push({ op: 'del', text: A[i++] });
    deletions++;
  }
  while (j < n) {
    segments.push({ op: 'ins', text: B[j++] });
    additions++;
  }
  if (aTokens.length > m) {
    deletions += aTokens.length - m;
  }
  if (bTokens.length > n) {
    additions += bTokens.length - n;
  }

  return { additions, deletions, segments };
}

export async function generateRedlineComparisonReportPdf(
  options: RedlineReportOptions
): Promise<ConvertResult & {
  similarityPercent: number;
  changedPagesCount: number;
  totalAdditions: number;
  totalDeletions: number;
  pageDeltas: Array<{ page: number; additions: number; deletions: number; changed: boolean }>;
}> {
  const baseSafe = path.basename((options.baseFileName || '').trim());
  const revSafe = path.basename((options.revisedFileName || '').trim());
  if (!baseSafe || !revSafe) {
    throw new Error('Both baseFileName and revisedFileName are required.');
  }

  const [basePages, revPages] = await Promise.all([
    extractPerPageLinesFast(baseSafe),
    extractPerPageLinesFast(revSafe),
  ]);

  const maxPages = Math.max(basePages.length, revPages.length, 1);
  const granularity = options.granularity === 'word' ? 'word' : 'line';
  const includeUnchanged = Boolean(options.includeUnchangedPages);

  let totalAdditions = 0;
  let totalDeletions = 0;
  let totalMatches = 0;
  let totalCompared = 0;
  let changedPagesCount = 0;

  const pageDeltas: Array<{ page: number; additions: number; deletions: number; changed: boolean }> = [];
  const pageCardsHtml: string[] = [];

  for (let p = 0; p < maxPages; p++) {
    const aText = (basePages[p] || '').trim();
    const bText = (revPages[p] || '').trim();
    const tokA =
      granularity === 'word'
        ? aText.split(/\s+/).filter(Boolean)
        : aText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const tokB =
      granularity === 'word'
        ? bText.split(/\s+/).filter(Boolean)
        : bText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

    const diff = diffTokensSimple(tokA, tokB);
    const eqCount = diff.segments.filter((s) => s.op === 'eq').length;
    totalMatches += eqCount;
    totalCompared += Math.max(1, eqCount + diff.additions + diff.deletions);
    totalAdditions += diff.additions;
    totalDeletions += diff.deletions;
    const changed = diff.additions > 0 || diff.deletions > 0;
    if (changed) changedPagesCount++;

    pageDeltas.push({
      page: p + 1,
      additions: diff.additions,
      deletions: diff.deletions,
      changed,
    });

    if (!changed && !includeUnchanged) continue;

    const renderedBody =
      granularity === 'word'
        ? diff.segments
            .map((seg) =>
              seg.op === 'ins'
                ? `<ins>${escapeHtml(seg.text)}</ins>`
                : seg.op === 'del'
                ? `<del>${escapeHtml(seg.text)}</del>`
                : `<span>${escapeHtml(seg.text)}</span>`
            )
            .join(' ')
        : diff.segments
            .map((seg) =>
              seg.op === 'ins'
                ? `<div class="line ins">+ ${escapeHtml(seg.text)}</div>`
                : seg.op === 'del'
                ? `<div class="line del">- ${escapeHtml(seg.text)}</div>`
                : `<div class="line eq">  ${escapeHtml(seg.text)}</div>`
            )
            .join('');

    pageCardsHtml.push(`
      <section class="page-card">
        <div class="page-card-hdr">
          <span>Page ${p + 1} Comparison</span>
          <span class="badges">
            <span class="b-add">+${diff.additions} added</span>
            <span class="b-del">-${diff.deletions} removed</span>
          </span>
        </div>
        <div class="page-diff-body">${renderedBody || '<em>No textual content on this page.</em>'}</div>
      </section>
    `);
  }

  const similarityPercent = Math.round((totalMatches / Math.max(1, totalCompared)) * 1000) / 10;
  const title = (options.reportTitle || 'Document Change-Summary & Visual Redline Report').trim();

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 0; padding: 14px; font-size: 11px; line-height: 1.5; }
    .hdr { background: #0f172a; color: #f8fafc; padding: 18px 20px; border-radius: 8px; margin-bottom: 14px; }
    .hdr h1 { margin: 0 0 6px 0; font-size: 18px; }
    .hdr .sub { font-family: monospace; font-size: 10px; color: #94a3b8; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; background: #f8fafc; }
    .kpi .lbl { font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .kpi .val { font-size: 18px; font-weight: 800; font-family: monospace; margin-top: 2px; }
    .page-card { border: 1px solid #cbd5e1; border-radius: 6px; margin-bottom: 12px; break-inside: avoid; overflow: hidden; }
    .page-card-hdr { background: #f1f5f9; padding: 7px 12px; font-weight: 700; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #cbd5e1; }
    .b-add { background: #dcfce7; color: #166534; padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 10px; }
    .b-del { background: #fee2e2; color: #991b1b; padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 10px; margin-left: 6px; }
    .page-diff-body { padding: 10px 12px; font-family: 'Courier New', monospace; font-size: 10px; white-space: pre-wrap; word-break: break-word; }
    .line { padding: 1px 4px; border-radius: 2px; margin: 1px 0; }
    .line.ins, ins { background: #dcfce7; color: #14532d; text-decoration: none; font-weight: 600; }
    .line.del, del { background: #fee2e2; color: #7f1d1d; text-decoration: line-through; }
    .line.eq { color: #334155; }
  </style>
</head>
<body>
  <div class="hdr">
    <h1>${escapeHtml(title)}</h1>
    <div class="sub">Base: ${escapeHtml(baseSafe)} (${basePages.length} pg) &nbsp;→&nbsp; Revised: ${escapeHtml(revSafe)} (${revPages.length} pg) · Granularity: ${granularity.toUpperCase()}</div>
  </div>
  <div class="kpis">
    <div class="kpi"><div class="lbl">Similarity Score</div><div class="val">${similarityPercent}%</div></div>
    <div class="kpi"><div class="lbl">Changed Pages</div><div class="val">${changedPagesCount} / ${maxPages}</div></div>
    <div class="kpi"><div class="lbl">Additions (+)</div><div class="val" style="color:#15803d;">+${totalAdditions}</div></div>
    <div class="kpi"><div class="lbl">Deletions (-)</div><div class="val" style="color:#b91c1c;">-${totalDeletions}</div></div>
  </div>
  ${pageCardsHtml.length > 0 ? pageCardsHtml.join('\n') : '<div class="page-card"><div class="page-diff-body">Documents are textually identical across all pages.</div></div>'}
</body>
</html>`;

  const res = await convert(
    { html },
    {
      pageSize: 'A4',
      margins: { top: '12mm', right: '12mm', bottom: '12mm', left: '12mm' },
      background: true,
      metadata: { title },
      outputFileName: options.outputFileName || `${sanitizeSlug(baseSafe)}_vs_${sanitizeSlug(revSafe)}_redline`,
    },
    'convert'
  );

  recordPdfLineage(res.fileName, baseSafe, 'redline-comparison-report').catch(() => {});

  return {
    ...res,
    similarityPercent,
    changedPagesCount,
    totalAdditions,
    totalDeletions,
    pageDeltas,
  };
}

// ============================================================================
// TASK E5: DETERMINISTIC PDF CONTRACT ASSERTION TOOL
// ============================================================================

export interface PdfContractAssertionSpec {
  fileName: string;
  minPages?: number;
  maxPages?: number;
  exactPages?: number;
  maxFileSizeKb?: number;
  mustContainText?: string[];
  mustNotContainText?: string[];
  mustMatchRegex?: string[];
  requireZeroPii?: boolean;
  requireDigitalSignature?: boolean;
  requiredMetadataTitle?: string;
}

export interface PdfAssertionResultRow {
  rule: string;
  expected: any;
  actual: any;
  passed: boolean;
  message: string;
}

export async function assertPdfContract(
  spec: PdfContractAssertionSpec
): Promise<{
  fileName: string;
  passed: boolean;
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  sha256: string;
  assertions: PdfAssertionResultRow[];
}> {
  const { safeName, buf } = await readOutputPdf(spec.fileName);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pageCount = pdfDoc.getPageCount();
  const fileSizeKb = Math.round((buf.length / 1024) * 10) / 10;
  const docTitle = pdfDoc.getTitle() || '';

  let fullText = '';
  try {
    const ext = await extractText(new Uint8Array(buf));
    fullText = Array.isArray(ext.text) ? ext.text.join('\n') : String(ext.text || '');
  } catch {
    fullText = '';
  }

  const assertions: PdfAssertionResultRow[] = [];

  if (typeof spec.exactPages === 'number') {
    const passed = pageCount === spec.exactPages;
    assertions.push({
      rule: 'exactPages',
      expected: spec.exactPages,
      actual: pageCount,
      passed,
      message: passed ? `Page count equals ${spec.exactPages}` : `Expected ${spec.exactPages} pages, found ${pageCount}`,
    });
  }
  if (typeof spec.minPages === 'number') {
    const passed = pageCount >= spec.minPages;
    assertions.push({
      rule: 'minPages',
      expected: `>= ${spec.minPages}`,
      actual: pageCount,
      passed,
      message: passed ? `Page count (${pageCount}) meets minimum ${spec.minPages}` : `Page count ${pageCount} < ${spec.minPages}`,
    });
  }
  if (typeof spec.maxPages === 'number') {
    const passed = pageCount <= spec.maxPages;
    assertions.push({
      rule: 'maxPages',
      expected: `<= ${spec.maxPages}`,
      actual: pageCount,
      passed,
      message: passed ? `Page count (${pageCount}) within max ${spec.maxPages}` : `Page count ${pageCount} > ${spec.maxPages}`,
    });
  }
  if (typeof spec.maxFileSizeKb === 'number') {
    const passed = fileSizeKb <= spec.maxFileSizeKb;
    assertions.push({
      rule: 'maxFileSizeKb',
      expected: `<= ${spec.maxFileSizeKb} KB`,
      actual: `${fileSizeKb} KB`,
      passed,
      message: passed ? `File size ${fileSizeKb} KB within ceiling` : `File size ${fileSizeKb} KB exceeds ${spec.maxFileSizeKb} KB`,
    });
  }
  if (spec.requiredMetadataTitle && spec.requiredMetadataTitle.trim()) {
    const expected = spec.requiredMetadataTitle.trim();
    const passed = docTitle.toLowerCase().includes(expected.toLowerCase());
    assertions.push({
      rule: 'requiredMetadataTitle',
      expected,
      actual: docTitle || '(empty)',
      passed,
      message: passed ? `Title matches "${expected}"` : `PDF Title "${docTitle}" missing "${expected}"`,
    });
  }

  for (const phrase of spec.mustContainText || []) {
    if (!phrase) continue;
    const passed = fullText.toLowerCase().includes(phrase.toLowerCase());
    assertions.push({
      rule: 'mustContainText',
      expected: phrase,
      actual: passed ? 'found' : 'missing',
      passed,
      message: passed ? `Found required phrase "${phrase}"` : `Missing required text "${phrase}"`,
    });
  }

  for (const forbidden of spec.mustNotContainText || []) {
    if (!forbidden) continue;
    const found = fullText.toLowerCase().includes(forbidden.toLowerCase());
    const passed = !found;
    assertions.push({
      rule: 'mustNotContainText',
      expected: `absent: "${forbidden}"`,
      actual: found ? 'present' : 'absent',
      passed,
      message: passed ? `Confirmed absence of "${forbidden}"` : `Forbidden text "${forbidden}" detected`,
    });
  }

  for (const pattern of spec.mustMatchRegex || []) {
    if (!pattern) continue;
    let passed = false;
    let actual = 'no match';
    try {
      const re = new RegExp(pattern, 'i');
      const m = fullText.match(re);
      passed = Boolean(m);
      actual = m ? m[0].slice(0, 48) : 'no match';
    } catch (e: any) {
      passed = false;
      actual = `invalid regex: ${e?.message}`;
    }
    assertions.push({
      rule: 'mustMatchRegex',
      expected: `/${pattern}/i`,
      actual,
      passed,
      message: passed ? `Matched /${pattern}/i` : `Regex /${pattern}/i did not match`,
    });
  }

  if (spec.requireZeroPii) {
    const pii = await scanAndRedactPiiWithCertificate({ fileName: safeName, applyRedactions: false });
    const passed = pii.totalFindings === 0;
    assertions.push({
      rule: 'requireZeroPii',
      expected: '0 PII/secret findings',
      actual: `${pii.totalFindings} finding(s)`,
      passed,
      message: passed ? 'Zero unredacted PII or API secrets found' : `Found ${pii.totalFindings} unredacted PII/secret entity(ies)`,
    });
  }

  if (spec.requireDigitalSignature) {
    const sig = await verifyCertificatePdf(safeName);
    const passed = Boolean(sig.hasSeal && sig.verified);
    assertions.push({
      rule: 'requireDigitalSignature',
      expected: 'Verified X.509 RSA-SHA256 seal',
      actual: sig.verified ? 'verified' : sig.hasSeal ? 'tampered/invalid' : 'unsigned',
      passed,
      message: passed ? 'Valid X.509 cryptographic signature verified' : sig.reason,
    });
  }

  if (assertions.length === 0) {
    assertions.push({
      rule: 'validPdfContainer',
      expected: '>= 1 page',
      actual: `${pageCount} pages`,
      passed: pageCount >= 1,
      message: `Verified valid PDF container (${pageCount} pages, ${fileSizeKb} KB)`,
    });
  }

  const passedChecks = assertions.filter((a) => a.passed).length;
  const failedChecks = assertions.length - passedChecks;

  return {
    fileName: safeName,
    passed: failedChecks === 0,
    totalChecks: assertions.length,
    passedChecks,
    failedChecks,
    sha256,
    assertions,
  };
}

// ============================================================================
// TASK F1: VECTOR GUILLOCHE SECURITY PATTERN GENERATOR & PDF STAMPER
// ============================================================================

export interface GuillocheOptions {
  style?: 'rosette' | 'wave-lattice' | 'diploma-seal';
  primaryColor?: string;
  secondaryColor?: string;
  lineCount?: number;
  amplitude?: number;
  frequency?: number;
  microtext?: string;
  width?: number;
  height?: number;
  opacity?: number;
}

export function generateGuillocheSecuritySvg(options: GuillocheOptions = {}): {
  svg: string;
  pointCount: number;
} {
  const style = options.style || 'rosette';
  const primary = options.primaryColor || '#1e3a8a';
  const secondary = options.secondaryColor || '#0f766e';
  const lineCount = Math.max(8, Math.min(64, Math.floor(Number(options.lineCount ?? 24))));
  const amplitude = Math.max(4, Math.min(48, Number(options.amplitude ?? 18)));
  const frequency = Math.max(2, Math.min(18, Number(options.frequency ?? 7)));
  const w = Math.max(160, Number(options.width ?? 420));
  const h = Math.max(100, Number(options.height ?? (style === 'wave-lattice' ? 140 : 320)));
  const opacity = Math.max(0.05, Math.min(1, Number(options.opacity ?? 0.55)));
  const microtext = (options.microtext || 'HTML2PDF STUDIO VERIFIED SECURITY PATTERN · ').trim();
  const cacheKey = JSON.stringify({ style, primary, secondary, lineCount, amplitude, frequency, w, h, opacity, microtext });
  const cached = getTmpfsAssetRingItem<{ svg: string; pointCount: number }>('guilloche', cacheKey);
  if (cached) return cached;

  const paths: string[] = [];
  let pointCount = 0;

  if (style === 'wave-lattice') {
    const steps = 120;
    for (let k = 0; k < lineCount; k++) {
      const phase = (k / lineCount) * Math.PI * 2;
      const yCenter = h * 0.5 + ((k - lineCount / 2) / lineCount) * (h * 0.35);
      const pts: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = t * w;
        const y =
          yCenter +
          Math.sin(t * Math.PI * frequency + phase) * amplitude +
          Math.cos(t * Math.PI * (frequency * 2) - phase * 0.5) * (amplitude * 0.35);
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        pointCount++;
      }
      const stroke = k % 2 === 0 ? primary : secondary;
      paths.push(
        `<polyline fill="none" stroke="${escapeHtml(stroke)}" stroke-width="0.75" stroke-opacity="${opacity}" points="${pts.join(' ')}" />`
      );
    }
  } else {
    const cx = w / 2;
    const cy = h / 2;
    const baseR = Math.min(w, h) * 0.34;
    const steps = 180;
    for (let k = 0; k < lineCount; k++) {
      const phase = (k / lineCount) * Math.PI * 2;
      const pts: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const mod =
          style === 'diploma-seal'
            ? amplitude * 0.65 * Math.sin(theta * frequency + phase)
            : amplitude * Math.sin(theta * frequency + phase) * Math.cos(theta * 2 - phase);
        const r = baseR + mod;
        const x = cx + r * Math.cos(theta);
        const y = cy + r * Math.sin(theta);
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        pointCount++;
      }
      const stroke = k % 2 === 0 ? primary : secondary;
      paths.push(
        `<polygon fill="none" stroke="${escapeHtml(stroke)}" stroke-width="0.65" stroke-opacity="${opacity}" points="${pts.join(' ')}" />`
      );
    }
    if (microtext) {
      const ringR = baseR + amplitude + 12;
      paths.push(
        `<defs><path id="guilloche-ring" d="M ${cx - ringR},${cy} A ${ringR},${ringR} 0 1,1 ${cx + ringR},${cy} A ${ringR},${ringR} 0 1,1 ${cx - ringR},${cy}" /></defs>`,
        `<text font-family="monospace" font-size="6.5" fill="${escapeHtml(primary)}" fill-opacity="${Math.min(1, opacity + 0.2)}" letter-spacing="1.2"><textPath href="#guilloche-ring">${escapeHtml(
          microtext.repeat(3).slice(0, 140)
        )}</textPath></text>`
      );
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="geometricPrecision">${paths.join('')}</svg>`;
  const out = { svg, pointCount };
  putTmpfsAssetRingItem('guilloche', cacheKey, out);
  return out;
}

export async function stampGuillochePatternPdf(options: GuillocheOptions & {
  fileName: string;
  placement?: 'center-rosette' | 'header-footer-band' | 'full-page-lattice';
  outputFileName?: string;
}): Promise<ConvertResult & { svg: string; pointCount: number }> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  const placement = options.placement || 'center-rosette';
  const style = options.style || (placement === 'header-footer-band' ? 'wave-lattice' : 'rosette');
  const lineCount = Math.max(8, Math.min(48, Math.floor(Number(options.lineCount ?? 20))));
  const amplitude = Math.max(4, Math.min(36, Number(options.amplitude ?? 14)));
  const frequency = Math.max(2, Math.min(14, Number(options.frequency ?? 7)));
  const opacity = Math.max(0.06, Math.min(0.85, Number(options.opacity ?? 0.25)));
  const c1 = parseHexRgb(options.primaryColor, [0.12, 0.24, 0.56]);
  const c2 = parseHexRgb(options.secondaryColor, [0.06, 0.46, 0.43]);

  const { svg, pointCount } = generateGuillocheSecuritySvg({
    ...options,
    style,
    lineCount,
    amplitude,
    frequency,
    opacity,
  });

  for (const page of pages) {
    const { width, height } = page.getSize();
    if (placement === 'header-footer-band') {
      for (const yBand of [28, height - 32]) {
        const steps = 72;
        for (let k = 0; k < Math.min(lineCount, 18); k++) {
          const phase = (k / lineCount) * Math.PI * 2;
          const color = k % 2 === 0 ? c1 : c2;
          for (let i = 0; i < steps; i++) {
            const t1 = i / steps;
            const t2 = (i + 1) / steps;
            const x1 = 24 + t1 * (width - 48);
            const x2 = 24 + t2 * (width - 48);
            const y1 = yBand + Math.sin(t1 * Math.PI * frequency + phase) * (amplitude * 0.5);
            const y2 = yBand + Math.sin(t2 * Math.PI * frequency + phase) * (amplitude * 0.5);
            page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.45, color, opacity });
          }
        }
      }
    } else {
      const centers =
        placement === 'full-page-lattice'
          ? [
              { cx: width * 0.28, cy: height * 0.72, r: 90 },
              { cx: width * 0.72, cy: height * 0.72, r: 90 },
              { cx: width * 0.5, cy: height * 0.5, r: 120 },
              { cx: width * 0.28, cy: height * 0.28, r: 90 },
              { cx: width * 0.72, cy: height * 0.28, r: 90 },
            ]
          : [{ cx: width / 2, cy: height / 2, r: Math.min(width, height) * 0.25 }];

      for (const ctr of centers) {
        const steps = 90;
        for (let k = 0; k < lineCount; k++) {
          const phase = (k / lineCount) * Math.PI * 2;
          const color = k % 2 === 0 ? c1 : c2;
          for (let i = 0; i < steps; i++) {
            const a1 = (i / steps) * Math.PI * 2;
            const a2 = ((i + 1) / steps) * Math.PI * 2;
            const r1 = ctr.r + amplitude * Math.sin(a1 * frequency + phase);
            const r2 = ctr.r + amplitude * Math.sin(a2 * frequency + phase);
            page.drawLine({
              start: { x: ctr.cx + r1 * Math.cos(a1), y: ctr.cy + r1 * Math.sin(a1) },
              end: { x: ctr.cx + r2 * Math.cos(a2), y: ctr.cy + r2 * Math.sin(a2) },
              thickness: 0.45,
              color,
              opacity,
            });
          }
        }
      }
    }
    if (options.microtext) {
      page.drawText(String(options.microtext).slice(0, 88), {
        x: 24,
        y: 10,
        size: 5.5,
        font: fontMono,
        color: c1,
        opacity: Math.min(0.85, opacity + 0.15),
      });
    }
  }

  const saved = await persistDerivedPdf(
    pdfDoc,
    safeName,
    'stamp-guilloche-pattern',
    'guilloche',
    options.outputFileName
  );
  return { ...saved, svg, pointCount };
}

// ============================================================================
// TASK F2: SVG CHART & DATA-CARD STUDIO
// ============================================================================

export interface PrintChartSeriesItem {
  label: string;
  value: number;
  secondaryValue?: number;
  unit?: string;
  delta?: string;
}

export interface PrintChartOptions {
  chartType: 'donut' | 'stacked-bar' | 'multi-line' | 'kpi-strip';
  title?: string;
  subtitle?: string;
  palette?: 'executive-blue' | 'emerald-slate' | 'crimson-editorial' | 'monochrome-ink';
  data?: PrintChartSeriesItem[];
  csvText?: string;
}

export function generatePrintChartSvg(options: PrintChartOptions): {
  svg: string;
  htmlFigure: string;
  seriesCount: number;
  totalValue: number;
} {
  const chartCacheKey = JSON.stringify(options);
  const cachedChart = getTmpfsAssetRingItem<{ svg: string; htmlFigure: string; seriesCount: number; totalValue: number }>('svg-chart', chartCacheKey);
  if (cachedChart) return cachedChart;

  let rows: PrintChartSeriesItem[] = Array.isArray(options.data) ? [...options.data] : [];
  if (rows.length === 0 && options.csvText) {
    rows = options.csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const [label, vStr, sStr, delta] = line.split(',').map((c) => c.trim());
        return {
          label: label || 'Series',
          value: parseFloat(vStr || '0') || 0,
          secondaryValue: sStr && !isNaN(Number(sStr)) ? Number(sStr) : undefined,
          delta: delta || undefined,
        };
      });
  }
  if (rows.length === 0) {
    rows = [
      { label: 'Enterprise', value: 420, secondaryValue: 180, delta: '+18%' },
      { label: 'Mid-Market', value: 310, secondaryValue: 140, delta: '+12%' },
      { label: 'Self-Serve', value: 195, secondaryValue: 90, delta: '+24%' },
      { label: 'Partner', value: 140, secondaryValue: 65, delta: '+9%' },
    ];
  }

  const palettes: Record<string, string[]> = {
    'executive-blue': ['#1d4ed8', '#0ea5e9', '#6366f1', '#14b8a6', '#f59e0b'],
    'emerald-slate': ['#047857', '#10b981', '#0f766e', '#334155', '#64748b'],
    'crimson-editorial': ['#b91c1c', '#dc2626', '#1e293b', '#f59e0b', '#475569'],
    'monochrome-ink': ['#09090b', '#27272a', '#52525b', '#71717a', '#a1a1aa'],
  };
  const colors = palettes[options.palette || 'executive-blue'] || palettes['executive-blue'];
  const totalValue = rows.reduce((s, r) => s + Math.max(0, Number(r.value) || 0), 0);
  const title = (options.title || 'Performance Metrics').trim();
  const subtitle = (options.subtitle || '').trim();
  const chartType = options.chartType || 'stacked-bar';

  const W = 680;
  const H = chartType === 'kpi-strip' ? 160 : 280;
  const shapes: string[] = [
    `<rect x="0" y="0" width="${W}" height="${H}" rx="10" fill="#ffffff" stroke="#e2e8f0" stroke-width="1"/>`,
    `<text x="24" y="30" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="#0f172a">${escapeHtml(title)}</text>`,
  ];
  if (subtitle) {
    shapes.push(`<text x="24" y="46" font-family="system-ui, sans-serif" font-size="10.5" fill="#64748b">${escapeHtml(subtitle)}</text>`);
  }

  if (chartType === 'kpi-strip') {
    const cards = rows.slice(0, 4);
    const cardW = (W - 48 - (cards.length - 1) * 12) / cards.length;
    cards.forEach((c, idx) => {
      const x = 24 + idx * (cardW + 12);
      const col = colors[idx % colors.length];
      shapes.push(
        `<rect x="${x.toFixed(1)}" y="62" width="${cardW.toFixed(1)}" height="78" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>`,
        `<rect x="${x.toFixed(1)}" y="62" width="4" height="78" rx="2" fill="${col}"/>`,
        `<text x="${(x + 14).toFixed(1)}" y="83" font-family="system-ui, sans-serif" font-size="10" font-weight="600" fill="#475569">${escapeHtml(c.label.slice(0, 18))}</text>`,
        `<text x="${(x + 14).toFixed(1)}" y="110" font-family="monospace" font-size="20" font-weight="700" fill="#0f172a">${escapeHtml(String(c.value))}${escapeHtml(c.unit || '')}</text>`,
        c.delta
          ? `<text x="${(x + 14).toFixed(1)}" y="128" font-family="monospace" font-size="10.5" font-weight="600" fill="${col}">${escapeHtml(c.delta)}</text>`
          : ''
      );
    });
  } else if (chartType === 'donut') {
    const cx = 175;
    const cy = 165;
    const r = 72;
    const circum = 2 * Math.PI * r;
    let offset = 0;
    const sum = Math.max(1, totalValue);
    rows.forEach((row, idx) => {
      const val = Math.max(0, row.value);
      const frac = val / sum;
      const segLen = frac * circum;
      const col = colors[idx % colors.length];
      shapes.push(
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="26" stroke-dasharray="${segLen.toFixed(2)} ${(circum - segLen).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/>`
      );
      offset += segLen;
    });
    shapes.push(
      `<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-family="monospace" font-size="20" font-weight="700" fill="#0f172a">${totalValue.toLocaleString()}</text>`,
      `<text x="${cx}" y="${cy + 14}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="9.5" fill="#64748b">TOTAL</text>`
    );
    rows.slice(0, 7).forEach((row, idx) => {
      const ly = 84 + idx * 24;
      const col = colors[idx % colors.length];
      const pct = Math.round((Math.max(0, row.value) / sum) * 100);
      shapes.push(
        `<rect x="330" y="${ly - 9}" width="11" height="11" rx="2" fill="${col}"/>`,
        `<text x="348" y="${ly}" font-family="system-ui, sans-serif" font-size="11" fill="#1e293b">${escapeHtml(row.label.slice(0, 24))}</text>`,
        `<text x="645" y="${ly}" text-anchor="end" font-family="monospace" font-size="11" font-weight="700" fill="#0f172a">${row.value}${escapeHtml(row.unit || '')} (${pct}%)</text>`
      );
    });
  } else if (chartType === 'multi-line') {
    const plotX = 56;
    const plotY = 66;
    const plotW = W - 88;
    const plotH = 165;
    const maxVal = Math.max(1, ...rows.map((r) => Math.max(r.value, r.secondaryValue || 0)));
    for (let g = 0; g <= 4; g++) {
      const gy = plotY + (plotH * g) / 4;
      shapes.push(`<line x1="${plotX}" y1="${gy}" x2="${plotX + plotW}" y2="${gy}" stroke="#e2e8f0" stroke-width="1"/>`);
    }
    const pts1 = rows.map((r, i) => {
      const x = plotX + (i / Math.max(1, rows.length - 1)) * plotW;
      const y = plotY + plotH - (r.value / maxVal) * plotH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    shapes.push(`<polyline fill="none" stroke="${colors[0]}" stroke-width="2.5" points="${pts1.join(' ')}"/>`);
    if (rows.some((r) => typeof r.secondaryValue === 'number')) {
      const pts2 = rows.map((r, i) => {
        const x = plotX + (i / Math.max(1, rows.length - 1)) * plotW;
        const y = plotY + plotH - ((r.secondaryValue || 0) / maxVal) * plotH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      });
      shapes.push(`<polyline fill="none" stroke="${colors[1]}" stroke-width="2" stroke-dasharray="5,3" points="${pts2.join(' ')}"/>`);
    }
    rows.forEach((r, i) => {
      const x = plotX + (i / Math.max(1, rows.length - 1)) * plotW;
      const y = plotY + plotH - (r.value / maxVal) * plotH;
      shapes.push(
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="${colors[0]}"/>`,
        `<text x="${x.toFixed(1)}" y="${plotY + plotH + 18}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="9.5" fill="#475569">${escapeHtml(r.label.slice(0, 10))}</text>`
      );
    });
  } else {
    // stacked-bar
    const plotX = 56;
    const plotY = 66;
    const plotW = W - 88;
    const plotH = 165;
    const maxVal = Math.max(1, ...rows.map((r) => r.value + (r.secondaryValue || 0)));
    const slotW = plotW / Math.max(1, rows.length);
    const barW = Math.min(54, slotW * 0.56);
    rows.forEach((r, i) => {
      const cx = plotX + i * slotW + slotW / 2;
      const h1 = (Math.max(0, r.value) / maxVal) * plotH;
      const h2 = (Math.max(0, r.secondaryValue || 0) / maxVal) * plotH;
      const y1 = plotY + plotH - h1;
      const y2 = y1 - h2;
      shapes.push(
        `<rect x="${(cx - barW / 2).toFixed(1)}" y="${y1.toFixed(1)}" width="${barW.toFixed(1)}" height="${h1.toFixed(1)}" fill="${colors[0]}" rx="2"/>`,
        h2 > 0
          ? `<rect x="${(cx - barW / 2).toFixed(1)}" y="${y2.toFixed(1)}" width="${barW.toFixed(1)}" height="${h2.toFixed(1)}" fill="${colors[1]}" rx="2"/>`
          : '',
        `<text x="${cx.toFixed(1)}" y="${(y2 - 5).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="700" fill="#0f172a">${r.value + (r.secondaryValue || 0)}</text>`,
        `<text x="${cx.toFixed(1)}" y="${plotY + plotH + 18}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" fill="#475569">${escapeHtml(r.label.slice(0, 12))}</text>`
      );
    });
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" shape-rendering="geometricPrecision">${shapes.join('')}</svg>`;
  const htmlFigure = `<figure style="page-break-inside:avoid;break-inside:avoid;margin:16px 0;">${svg}<figcaption style="font-size:10px;color:#64748b;margin-top:4px;text-align:center;">${escapeHtml(title)}</figcaption></figure>`;
  const chartOut = { svg, htmlFigure, seriesCount: rows.length, totalValue };
  putTmpfsAssetRingItem('svg-chart', chartCacheKey, chartOut);
  return chartOut;
}

// ============================================================================
// TASK F3: VECTOR CALLOUT, LEADER-LINE & TECHNICAL DIAGRAM OVERLAY LAYER
// ============================================================================

export interface VectorCalloutSpec {
  pageNumber?: number;
  badgeNumber: number | string;
  badgeX: number;
  badgeY: number;
  targetX: number;
  targetY: number;
  label: string;
  sublabel?: string;
  colorHex?: string;
  style?: 'elbow-arrow' | 'straight-pin' | 'dimension-bracket';
}

export function generateVectorCalloutsSvg(callouts: VectorCalloutSpec[]): string {
  const shapes: string[] = [];
  for (const c of callouts) {
    const col = c.colorHex || '#dc2626';
    const elbowX = (c.badgeX + c.targetX) / 2;
    const pts =
      c.style === 'straight-pin'
        ? `${c.badgeX},${c.badgeY} ${c.targetX},${c.targetY}`
        : `${c.badgeX},${c.badgeY} ${elbowX},${c.badgeY} ${c.targetX},${c.targetY}`;
    shapes.push(
      `<polyline fill="none" stroke="${escapeHtml(col)}" stroke-width="1.8" points="${pts}"/>`,
      `<circle cx="${c.targetX}" cy="${c.targetY}" r="3.5" fill="${escapeHtml(col)}"/>`,
      `<circle cx="${c.badgeX}" cy="${c.badgeY}" r="11" fill="${escapeHtml(col)}" stroke="#ffffff" stroke-width="1.5"/>`,
      `<text x="${c.badgeX}" y="${c.badgeY + 3.5}" text-anchor="middle" font-family="monospace" font-size="10" font-weight="700" fill="#ffffff">${escapeHtml(String(c.badgeNumber))}</text>`,
      `<rect x="${c.badgeX + 15}" y="${c.badgeY - 11}" width="${Math.max(70, c.label.length * 6.5 + 14)}" height="22" rx="4" fill="#ffffff" stroke="${escapeHtml(col)}" stroke-width="1"/>`,
      `<text x="${c.badgeX + 22}" y="${c.badgeY + 3}" font-family="system-ui, sans-serif" font-size="10" font-weight="600" fill="#0f172a">${escapeHtml(c.label)}</text>`
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 320" width="100%" style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;" shape-rendering="geometricPrecision">${shapes.join('')}</svg>`;
}

export async function stampVectorCalloutsPdf(options: {
  fileName: string;
  callouts: VectorCalloutSpec[];
  appendLegendTable?: boolean;
  outputFileName?: string;
}): Promise<ConvertResult & { calloutCount: number }> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const list = Array.isArray(options.callouts) ? options.callouts : [];
  if (list.length === 0) throw new Error('Provide at least one callout item.');

  for (const c of list) {
    const pIdx = Math.max(0, Math.min(pages.length - 1, Math.floor((c.pageNumber || 1) - 1)));
    const page = pages[pIdx];
    const { width, height } = page.getSize();
    const col = parseHexRgb(c.colorHex, [0.86, 0.15, 0.15]);

    const bx = Math.max(20, Math.min(width - 120, Number(c.badgeX ?? 100)));
    const by = Math.max(30, Math.min(height - 30, Number(c.badgeY ?? height - 140)));
    const tx = Math.max(12, Math.min(width - 12, Number(c.targetX ?? 260)));
    const ty = Math.max(12, Math.min(height - 12, Number(c.targetY ?? height - 200)));

    if (c.style === 'straight-pin') {
      page.drawLine({ start: { x: bx, y: by }, end: { x: tx, y: ty }, thickness: 1.4, color: col });
    } else if (c.style === 'dimension-bracket') {
      page.drawLine({ start: { x: bx, y: by }, end: { x: tx, y: by }, thickness: 1.2, color: col });
      page.drawLine({ start: { x: bx, y: by - 5 }, end: { x: bx, y: by + 5 }, thickness: 1.2, color: col });
      page.drawLine({ start: { x: tx, y: by - 5 }, end: { x: tx, y: by + 5 }, thickness: 1.2, color: col });
    } else {
      const elbowX = (bx + tx) / 2;
      page.drawLine({ start: { x: bx, y: by }, end: { x: elbowX, y: by }, thickness: 1.4, color: col });
      page.drawLine({ start: { x: elbowX, y: by }, end: { x: tx, y: ty }, thickness: 1.4, color: col });
    }

    page.drawCircle({ x: tx, y: ty, size: 3.2, color: col });
    page.drawCircle({ x: bx, y: by, size: 10, color: col, borderColor: rgb(1, 1, 1), borderWidth: 1.2 });
    const badgeStr = String(c.badgeNumber ?? '1').slice(0, 3);
    page.drawText(badgeStr, {
      x: bx - (badgeStr.length > 1 ? 5.5 : 3),
      y: by - 3.2,
      size: 9,
      font: fontMono,
      color: rgb(1, 1, 1),
    });

    const lbl = (c.label || 'Callout').slice(0, 36);
    const boxW = Math.max(64, fontBold.widthOfTextAtSize(lbl, 8) + 14);
    page.drawRectangle({
      x: bx + 13,
      y: by - 9,
      width: boxW,
      height: 18,
      color: rgb(1, 1, 1),
      borderColor: col,
      borderWidth: 0.9,
    });
    page.drawText(lbl, { x: bx + 19, y: by - 3, size: 8, font: fontBold, color: rgb(0.08, 0.12, 0.2) });
  }

  if (options.appendLegendTable) {
    const last = pages[pages.length - 1];
    let ly = 72;
    last.drawRectangle({
      x: 28,
      y: 20,
      width: Math.min(340, last.getSize().width - 56),
      height: Math.min(72, 22 + list.length * 12),
      color: rgb(0.985, 0.99, 0.995),
      borderColor: rgb(0.75, 0.8, 0.88),
      borderWidth: 0.7,
    });
    last.drawText('TECHNICAL CALLOUT INDEX', { x: 36, y: ly, size: 7.5, font: fontBold, color: rgb(0.15, 0.2, 0.3) });
    ly -= 12;
    for (const item of list.slice(0, 4)) {
      last.drawText(`[${item.badgeNumber}] ${item.label}${item.sublabel ? ` — ${item.sublabel}` : ''}`, {
        x: 36,
        y: ly,
        size: 7.2,
        font: fontMono,
        color: rgb(0.25, 0.3, 0.38),
      });
      ly -= 11;
    }
  }

  const saved = await persistDerivedPdf(
    pdfDoc,
    safeName,
    'stamp-vector-callouts',
    'callouts',
    options.outputFileName
  );
  return { ...saved, calloutCount: list.length };
}

// ============================================================================
// TASK F5: CUSTOM VECTOR PAGE BORDER, ORNAMENT & CERTIFICATE FRAME STUDIO
// ============================================================================

export interface VectorPageBorderOptions {
  fileName?: string;
  frameStyle?: 'double-legal-rule' | 'architectural-title-block' | 'diploma-ornate-corner' | 'swiss-grid-frame';
  colorHex?: string;
  insetPt?: number;
  strokeWidthPt?: number;
  titleBlockMeta?: { project?: string; drawingNo?: string; scale?: string; approvedBy?: string; date?: string };
  pageRange?: string;
  outputFileName?: string;
}

export function generatePageBorderCssSnippet(options: VectorPageBorderOptions = {}): string {
  const color = options.colorHex || '#1e293b';
  const style = options.frameStyle || 'double-legal-rule';
  const borderCss =
    style === 'double-legal-rule'
      ? `border: 3px double ${color}; outline: 1px solid ${color}; outline-offset: -6px;`
      : style === 'diploma-ornate-corner'
      ? `border: 4px ridge ${color}; box-shadow: inset 0 0 0 4px #fff, inset 0 0 0 5.5px ${color};`
      : `border: 1.5px solid ${color};`;

  return `<style id="studio-vector-frame-css">
  @media print, screen {
    body { position: relative; ${borderCss} padding: 18px !important; }
  }
</style>`;
}

export async function stampVectorBorderAndFramePdf(
  options: VectorPageBorderOptions
): Promise<ConvertResult & { frameStyle: string; framedPages: number }> {
  if (!options.fileName) throw new Error('fileName is required.');
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const totalPages = pages.length;
  const targetPages = parsePageRangeSet(options.pageRange, totalPages);

  const frameStyle = options.frameStyle || 'double-legal-rule';
  const color = parseHexRgb(options.colorHex, [0.1, 0.16, 0.3]);
  const inset = Math.max(10, Math.min(54, Number(options.insetPt ?? 22)));
  const strokeW = Math.max(0.5, Math.min(4, Number(options.strokeWidthPt ?? 1.4)));
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  let framedPages = 0;
  for (let i = 0; i < pages.length; i++) {
    if (!targetPages.has(i + 1)) continue;
    framedPages++;
    const page = pages[i];
    const { width, height } = page.getSize();
    const boxW = width - inset * 2;
    const boxH = height - inset * 2;

    page.drawRectangle({
      x: inset,
      y: inset,
      width: boxW,
      height: boxH,
      borderColor: color,
      borderWidth: strokeW,
    });

    if (frameStyle === 'double-legal-rule') {
      page.drawRectangle({
        x: inset + 3.5,
        y: inset + 3.5,
        width: boxW - 7,
        height: boxH - 7,
        borderColor: color,
        borderWidth: Math.max(0.45, strokeW * 0.4),
      });
    } else if (frameStyle === 'diploma-ornate-corner') {
      page.drawRectangle({
        x: inset + 5,
        y: inset + 5,
        width: boxW - 10,
        height: boxH - 10,
        borderColor: color,
        borderWidth: Math.max(0.5, strokeW * 0.5),
      });
      const corners = [
        { x: inset, y: inset },
        { x: width - inset - 16, y: inset },
        { x: inset, y: height - inset - 16 },
        { x: width - inset - 16, y: height - inset - 16 },
      ];
      for (const c of corners) {
        page.drawRectangle({ x: c.x, y: c.y, width: 16, height: 16, borderColor: color, borderWidth: 1.2 });
        page.drawRectangle({ x: c.x + 4, y: c.y + 4, width: 8, height: 8, color });
      }
    } else if (frameStyle === 'architectural-title-block') {
      const tbW = 210;
      const tbH = 52;
      const tbX = width - inset - tbW;
      const tbY = inset;
      page.drawRectangle({
        x: tbX,
        y: tbY,
        width: tbW,
        height: tbH,
        color: rgb(1, 1, 1),
        borderColor: color,
        borderWidth: 1.1,
      });
      const meta = options.titleBlockMeta || {};
      page.drawText(`PROJ: ${(meta.project || safeName).slice(0, 26)}`, { x: tbX + 6, y: tbY + 38, size: 7, font: fontBold, color });
      page.drawText(`DWG NO: ${(meta.drawingNo || 'A-101').slice(0, 14)} · SCALE: ${meta.scale || '1:100'}`, { x: tbX + 6, y: tbY + 25, size: 6.8, font: fontMono, color });
      page.drawText(`APPR: ${(meta.approvedBy || 'ENG').slice(0, 14)} · SHEET ${i + 1}/${totalPages}`, { x: tbX + 6, y: tbY + 12, size: 6.8, font: fontMono, color });
    } else if (frameStyle === 'swiss-grid-frame') {
      // Top-left & bottom-right registration crosshairs
      for (const pt of [
        { x: inset + 12, y: height - inset - 12 },
        { x: width - inset - 12, y: inset + 12 },
      ]) {
        page.drawCircle({ x: pt.x, y: pt.y, size: 4.5, borderColor: color, borderWidth: 0.7 });
        page.drawLine({ start: { x: pt.x - 7, y: pt.y }, end: { x: pt.x + 7, y: pt.y }, thickness: 0.6, color });
        page.drawLine({ start: { x: pt.x, y: pt.y - 7 }, end: { x: pt.x, y: pt.y + 7 }, thickness: 0.6, color });
      }
    }
  }

  const saved = await persistDerivedPdf(
    pdfDoc,
    safeName,
    'stamp-vector-border',
    `frame_${frameStyle}`,
    options.outputFileName
  );
  return { ...saved, frameStyle, framedPages };
}
