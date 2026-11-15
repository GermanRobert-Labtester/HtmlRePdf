/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import path from 'node:path';
import fs from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import {
  PDFDocument,
  PDFName,
  PDFArray,
  PDFDict,
  PDFTextField,
  PDFCheckBox,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  StandardFonts,
  degrees,
  rgb,
} from 'pdf-lib';
import { extractText } from 'unpdf';
import { createWorker } from 'tesseract.js';
import { createRenderPage } from './browser.ts';
import { resolveDataDirs } from './linux.ts';
import {
  convert,
  ConvertResult,
  extractPageMetricsFromDoc,
  PdfPageText,
} from './converter.ts';
import { renderPdfPagesViaChromium } from './pdfStudioTools.ts';

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);

const { outputDir: OUTPUT_DIR } = resolveDataDirs();
if (!existsSync(OUTPUT_DIR)) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

const STUDIO_DATA_DIR = path.join(path.dirname(OUTPUT_DIR), '.studio-data');
if (!existsSync(STUDIO_DATA_DIR)) {
  mkdirSync(STUDIO_DATA_DIR, { recursive: true });
}

const LINEAGE_PATH = path.join(STUDIO_DATA_DIR, 'lineage.json');
const HISTORY_META_PATH = path.join(STUDIO_DATA_DIR, 'history-meta.json');

function sanitizeSlug(raw: string, fallback = 'document'): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 68);
  return cleaned || fallback;
}

async function readOutputPdf(fileName: string): Promise<{ safeName: string; fullPath: string; buf: Buffer }> {
  const safeName = path.basename((fileName || '').trim());
  if (!safeName) throw new Error('Source PDF fileName is required.');
  const fullPath = path.join(OUTPUT_DIR, safeName);
  try {
    const buf = await fs.readFile(fullPath);
    return { safeName, fullPath, buf };
  } catch {
    throw new Error(`Source PDF "${safeName}" not found in output directory.`);
  }
}

async function extractPageTextsSafe(pdfBuffer: Buffer): Promise<PdfPageText[] | undefined> {
  try {
    const { text } = await extractText(new Uint8Array(pdfBuffer));
    if (Array.isArray(text)) {
      return text.map((t, i) => ({ pageNumber: i + 1, text: t || '' }));
    }
    if (typeof text === 'string') {
      return [{ pageNumber: 1, text }];
    }
  } catch {
    // skip text extraction warning
  }
  return undefined;
}

async function resolveGhostscriptBin(): Promise<string> {
  for (const candidate of ['gs', '/usr/bin/gs', '/usr/local/bin/gs']) {
    try {
      await execFileAsync(candidate, ['--version'], { timeout: 4000 });
      return candidate;
    } catch {
      // try next
    }
  }
  throw new Error('Ghostscript (gs) is not installed on this server.');
}

// ============================================================================
// 1. HISTORY VERSION LINEAGE TREE & DISK QUOTA / AUTO-CLEANUP
// ============================================================================

export interface LineageRecord {
  fileName: string;
  parentFileName: string | null;
  operation: string;
  createdAt: string;
}

export async function recordPdfLineage(
  fileName: string,
  parentFileName: string | null,
  operation: string
): Promise<void> {
  const safeFile = path.basename((fileName || '').trim());
  if (!safeFile) return;
  let records: Record<string, LineageRecord> = {};
  try {
    records = JSON.parse(await fs.readFile(LINEAGE_PATH, 'utf-8')) || {};
  } catch {
    records = {};
  }
  records[safeFile] = {
    fileName: safeFile,
    parentFileName: parentFileName ? path.basename(parentFileName.trim()) : null,
    operation: operation || 'convert',
    createdAt: new Date().toISOString(),
  };
  await fs.writeFile(LINEAGE_PATH, JSON.stringify(records, null, 2), 'utf-8');
}

export interface LineageNode {
  fileName: string;
  parentFileName: string | null;
  operation: string;
  createdAt: string;
  fileSizeBytes: number;
  existsOnDisk: boolean;
  children: LineageNode[];
}

export async function getPdfLineageTree(): Promise<{
  roots: LineageNode[];
  records: Record<string, LineageRecord>;
}> {
  let records: Record<string, LineageRecord> = {};
  try {
    records = JSON.parse(await fs.readFile(LINEAGE_PATH, 'utf-8')) || {};
  } catch {
    records = {};
  }

  const diskMap = new Map<string, { size: number; mtime: string }>();
  try {
    const entries = await fs.readdir(OUTPUT_DIR);
    for (const f of entries) {
      if (!f.toLowerCase().endsWith('.pdf')) continue;
      try {
        const st = await fs.stat(path.join(OUTPUT_DIR, f));
        if (st.isFile()) {
          diskMap.set(f, { size: st.size, mtime: st.mtime.toISOString() });
        }
      } catch {
        // skip
      }
    }
  } catch {
    // empty dir
  }

  // Ensure every disk PDF appears in lineage map even if created before tracking
  for (const [file, info] of diskMap.entries()) {
    if (!records[file]) {
      records[file] = {
        fileName: file,
        parentFileName: null,
        operation: 'generated',
        createdAt: info.mtime,
      };
    }
  }

  const nodeMap = new Map<string, LineageNode>();
  for (const rec of Object.values(records)) {
    const disk = diskMap.get(rec.fileName);
    if (!disk) continue;
    nodeMap.set(rec.fileName, {
      fileName: rec.fileName,
      parentFileName: rec.parentFileName,
      operation: rec.operation,
      createdAt: rec.createdAt || disk.mtime,
      fileSizeBytes: disk.size,
      existsOnDisk: true,
      children: [],
    });
  }

  const roots: LineageNode[] = [];
  for (const node of nodeMap.values()) {
    if (node.parentFileName && nodeMap.has(node.parentFileName) && node.parentFileName !== node.fileName) {
      nodeMap.get(node.parentFileName)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortTree = (nodes: LineageNode[]) => {
    nodes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    for (const n of nodes) sortTree(n.children);
  };
  sortTree(roots);

  return { roots, records };
}

export interface StorageUsageReport {
  totalFiles: number;
  pinnedFiles: number;
  unpinnedFiles: number;
  totalBytes: number;
  quotaMb: number;
  usedPercent: number;
  oldestUnpinnedAt?: string;
}

async function readPinnedSet(): Promise<Set<string>> {
  try {
    const raw = JSON.parse(await fs.readFile(HISTORY_META_PATH, 'utf-8'));
    const arr = Array.isArray(raw?.pinnedFiles) ? raw.pinnedFiles : [];
    return new Set(arr.map((x: any) => path.basename(String(x || ''))));
  } catch {
    return new Set();
  }
}

export async function getStorageUsageReport(quotaMb = 250): Promise<StorageUsageReport> {
  const pinned = await readPinnedSet();
  const entries = await fs.readdir(OUTPUT_DIR).catch(() => [] as string[]);
  let totalFiles = 0;
  let pinnedFiles = 0;
  let totalBytes = 0;
  let oldestUnpinnedMs = Infinity;

  for (const f of entries) {
    if (!f.toLowerCase().endsWith('.pdf')) continue;
    try {
      const st = await fs.stat(path.join(OUTPUT_DIR, f));
      if (!st.isFile()) continue;
      totalFiles++;
      totalBytes += st.size;
      if (pinned.has(f)) {
        pinnedFiles++;
      } else if (st.mtimeMs < oldestUnpinnedMs) {
        oldestUnpinnedMs = st.mtimeMs;
      }
    } catch {
      // skip
    }
  }

  const safeQuota = Math.max(10, Number(quotaMb) || 250);
  const usedPercent = Math.min(100, Number(((totalBytes / (safeQuota * 1024 * 1024)) * 100).toFixed(1)));

  return {
    totalFiles,
    pinnedFiles,
    unpinnedFiles: Math.max(0, totalFiles - pinnedFiles),
    totalBytes,
    quotaMb: safeQuota,
    usedPercent,
    oldestUnpinnedAt: Number.isFinite(oldestUnpinnedMs) ? new Date(oldestUnpinnedMs).toISOString() : undefined,
  };
}

export async function runStorageCleanup(options: {
  maxAgeDays?: number;
  keepNewestUnpinned?: number;
  dryRun?: boolean;
} = {}): Promise<{
  deletedFiles: string[];
  freedBytes: number;
  skippedPinnedCount: number;
  dryRun: boolean;
}> {
  const pinned = await readPinnedSet();
  const entries = await fs.readdir(OUTPUT_DIR).catch(() => [] as string[]);
  const unpinnedStats: Array<{ file: string; size: number; mtimeMs: number }> = [];
  let skippedPinnedCount = 0;

  for (const f of entries) {
    if (!f.toLowerCase().endsWith('.pdf')) continue;
    try {
      const st = await fs.stat(path.join(OUTPUT_DIR, f));
      if (!st.isFile()) continue;
      if (pinned.has(f)) {
        skippedPinnedCount++;
      } else {
        unpinnedStats.push({ file: f, size: st.size, mtimeMs: st.mtimeMs });
      }
    } catch {
      // skip
    }
  }

  unpinnedStats.sort((a, b) => b.mtimeMs - a.mtimeMs);
  const maxAgeDays = typeof options.maxAgeDays === 'number' && options.maxAgeDays >= 0 ? options.maxAgeDays : undefined;
  const keepNewest =
    typeof options.keepNewestUnpinned === 'number' && options.keepNewestUnpinned >= 0
      ? Math.floor(options.keepNewestUnpinned)
      : undefined;

  const now = Date.now();
  const toDelete: typeof unpinnedStats = [];

  unpinnedStats.forEach((item, idx) => {
    const overCount = keepNewest !== undefined && idx >= keepNewest;
    const overAge = maxAgeDays !== undefined && now - item.mtimeMs > maxAgeDays * 86400 * 1000;
    if (overCount || overAge) {
      toDelete.push(item);
    }
  });

  const deletedFiles: string[] = [];
  let freedBytes = 0;

  for (const item of toDelete) {
    if (!options.dryRun) {
      await fs.unlink(path.join(OUTPUT_DIR, item.file)).catch(() => {});
    }
    deletedFiles.push(item.file);
    freedBytes += item.size;
  }

  return {
    deletedFiles,
    freedBytes,
    skippedPinnedCount,
    dryRun: Boolean(options.dryRun),
  };
}

// ============================================================================
// 2. PDF PASSWORD UNLOCK & DECRYPTION TOOL (GHOSTSCRIPT)
// ============================================================================

export async function unlockPdfDocument(
  fileName: string,
  password: string,
  outputFileName?: string
): Promise<ConvertResult & { sourceFileName: string; unlocked: boolean }> {
  const startTime = Date.now();
  const { safeName, fullPath } = await readOutputPdf(fileName);
  const gsBin = await resolveGhostscriptBin();

  const outBase = sanitizeSlug(outputFileName || safeName.replace(/\.pdf$/i, ''), 'document');
  const outName = `${outBase}_unlocked_${crypto.randomUUID().slice(0, 6)}.pdf`;
  const outPath = path.join(OUTPUT_DIR, outName);

  const args = [
    '-q',
    '-dNOPAUSE',
    '-dBATCH',
    '-dSAFER',
    '-sDEVICE=pdfwrite',
    `-sPDFPassword=${password || ''}`,
    `-sOutputFile=${outPath}`,
    fullPath,
  ];

  try {
    await execFileAsync(gsBin, args, { timeout: 60000 });
  } catch (err: any) {
    await fs.unlink(outPath).catch(() => {});
    const detail = String(err?.stderr || err?.message || '');
    if (/password|decrypt|error/i.test(detail)) {
      throw new Error('Incorrect PDF password or unable to decrypt document.');
    }
    throw new Error(`PDF unlock failed: ${detail || 'Ghostscript error'}`);
  }

  const outBuf = await fs.readFile(outPath);
  const pdfDoc = await PDFDocument.load(outBuf);
  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(outBuf);
  await recordPdfLineage(outName, safeName, 'unlock');

  return {
    sourceFileName: safeName,
    unlocked: true,
    pdfPath: outPath,
    fileName: outName,
    pages: pdfDoc.getPageCount(),
    fileSize: outBuf.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outName}`,
    pageMetrics,
    pageTexts,
  };
}

// ============================================================================
// 3. CMYK & GRAYSCALE PRINT COLOR CONVERTER (GHOSTSCRIPT)
// ============================================================================

export type TargetColorProfile = 'cmyk' | 'gray';

export async function convertPdfColorSpace(
  fileName: string,
  colorProfile: TargetColorProfile = 'cmyk',
  outputFileName?: string
): Promise<ConvertResult & { sourceFileName: string; colorProfile: TargetColorProfile }> {
  const startTime = Date.now();
  const { safeName, fullPath } = await readOutputPdf(fileName);
  const gsBin = await resolveGhostscriptBin();

  const profile: TargetColorProfile = colorProfile === 'gray' ? 'gray' : 'cmyk';
  const outBase = sanitizeSlug(outputFileName || safeName.replace(/\.pdf$/i, ''), 'document');
  const outName = `${outBase}_${profile}_${crypto.randomUUID().slice(0, 6)}.pdf`;
  const outPath = path.join(OUTPUT_DIR, outName);

  const strategy = profile === 'gray' ? 'Gray' : 'CMYK';
  const processModel = profile === 'gray' ? 'DeviceGray' : 'DeviceCMYK';

  const args = [
    '-q',
    '-dNOPAUSE',
    '-dBATCH',
    '-dSAFER',
    '-sDEVICE=pdfwrite',
    `-sColorConversionStrategy=${strategy}`,
    `-sProcessColorModel=${processModel}`,
    '-dOverrideICC',
    `-sOutputFile=${outPath}`,
    fullPath,
  ];

  try {
    await execFileAsync(gsBin, args, { timeout: 90000 });
  } catch (err: any) {
    await fs.unlink(outPath).catch(() => {});
    throw new Error(`Color conversion (${profile.toUpperCase()}) failed: ${err?.message || 'Ghostscript error'}`);
  }

  const outBuf = await fs.readFile(outPath);
  const pdfDoc = await PDFDocument.load(outBuf, { ignoreEncryption: true });
  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(outBuf);
  await recordPdfLineage(outName, safeName, `color:${profile}`);

  return {
    sourceFileName: safeName,
    colorProfile: profile,
    pdfPath: outPath,
    fileName: outName,
    pages: pdfDoc.getPageCount(),
    fileSize: outBuf.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outName}`,
    pageMetrics,
    pageTexts,
  };
}

// ============================================================================
// 4. INTERACTIVE ACROFORM FILLABLE PDF INSPECTOR & FILLER
// ============================================================================

export interface InspectedAcroFormWidget {
  name: string;
  fieldType: 'text' | 'checkbox' | 'dropdown' | 'optionlist' | 'radio';
  value: string | boolean | string[];
  options?: string[];
  readOnly: boolean;
  pageNumber: number; // 1-indexed
  xNorm: number;
  yNorm: number;
  widthNorm: number;
  heightNorm: number;
}

export async function inspectAcroFormWidgets(fileName: string): Promise<{
  fileName: string;
  totalPages: number;
  fields: InspectedAcroFormWidget[];
}> {
  const { safeName, buf } = await readOutputPdf(fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const form = pdfDoc.getForm();
  const fields = form.getFields();

  const pageRefMap = new Map<any, { pageNumber: number; width: number; height: number }>();
  pages.forEach((p, idx) => {
    const { width, height } = p.getSize();
    pageRefMap.set(p.ref, { pageNumber: idx + 1, width, height });
  });

  const inspected: InspectedAcroFormWidget[] = [];

  for (const field of fields) {
    const name = field.getName();
    let fieldType: InspectedAcroFormWidget['fieldType'] = 'text';
    let value: string | boolean | string[] = '';
    let options: string[] | undefined;

    if (field instanceof PDFTextField) {
      fieldType = 'text';
      value = field.getText() || '';
    } else if (field instanceof PDFCheckBox) {
      fieldType = 'checkbox';
      value = field.isChecked();
    } else if (field instanceof PDFDropdown) {
      fieldType = 'dropdown';
      options = field.getOptions();
      value = field.getSelected()[0] || options[0] || '';
    } else if (field instanceof PDFOptionList) {
      fieldType = 'optionlist';
      options = field.getOptions();
      value = field.getSelected();
    } else if (field instanceof PDFRadioGroup) {
      fieldType = 'radio';
      options = field.getOptions();
      value = field.getSelected() || '';
    }

    const widgets = field.acroField.getWidgets();
    for (let wIdx = 0; wIdx < widgets.length; wIdx++) {
      const w = widgets[wIdx];
      const rect = w.getRectangle();
      const pRef = w.P();
      const pInfo = (pRef && pageRefMap.get(pRef)) || {
        pageNumber: 1,
        width: pages[0]?.getWidth() || 595.28,
        height: pages[0]?.getHeight() || 841.89,
      };
      const xNorm = Math.max(0, Math.min(1, rect.x / pInfo.width));
      const widthNorm = Math.max(0.02, Math.min(1 - xNorm, rect.width / pInfo.width));
      const heightNorm = Math.max(0.015, Math.min(1, rect.height / pInfo.height));
      const yNorm = Math.max(0, Math.min(1 - heightNorm, (pInfo.height - (rect.y + rect.height)) / pInfo.height));

      inspected.push({
        name,
        fieldType,
        value,
        options: options && fieldType === 'radio' && options[wIdx] ? [options[wIdx]] : options,
        readOnly: field.isReadOnly(),
        pageNumber: pInfo.pageNumber,
        xNorm: Number(xNorm.toFixed(4)),
        yNorm: Number(yNorm.toFixed(4)),
        widthNorm: Number(widthNorm.toFixed(4)),
        heightNorm: Number(heightNorm.toFixed(4)),
      });
    }
  }

  return {
    fileName: safeName,
    totalPages: pages.length,
    fields: inspected,
  };
}

export async function fillAcroFormFields(
  fileName: string,
  values: Record<string, string | boolean | string[]>,
  options: { flatten?: boolean; outputFileName?: string } = {}
): Promise<ConvertResult & { sourceFileName: string; filledCount: number; flattened: boolean }> {
  const startTime = Date.now();
  const { safeName, buf } = await readOutputPdf(fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const form = pdfDoc.getForm();
  const valMap = values || {};
  let filledCount = 0;

  for (const field of form.getFields()) {
    const name = field.getName();
    if (!(name in valMap)) continue;
    const rawVal = valMap[name];
    try {
      if (field instanceof PDFTextField) {
        field.setText(String(rawVal ?? ''));
        filledCount++;
      } else if (field instanceof PDFCheckBox) {
        if (Boolean(rawVal)) field.check();
        else field.uncheck();
        filledCount++;
      } else if (field instanceof PDFDropdown) {
        const strVal = String(rawVal ?? '');
        if (strVal) field.select(strVal);
        filledCount++;
      } else if (field instanceof PDFOptionList) {
        const arr = Array.isArray(rawVal) ? rawVal.map(String) : [String(rawVal ?? '')];
        field.select(arr.filter(Boolean));
        filledCount++;
      } else if (field instanceof PDFRadioGroup) {
        const strVal = String(rawVal ?? '');
        if (strVal) field.select(strVal);
        filledCount++;
      }
    } catch (err) {
      console.warn(`[FillAcroForm] Skipped field "${name}":`, err);
    }
  }

  const flatten = Boolean(options.flatten);
  if (flatten) {
    form.flatten();
  }

  const saved = Buffer.from(await pdfDoc.save({ useObjectStreams: true }));
  const baseSlug = sanitizeSlug(options.outputFileName || safeName.replace(/\.pdf$/i, ''), 'form');
  const outName = `${baseSlug}_${flatten ? 'flattened' : 'filled'}_${crypto.randomUUID().slice(0, 6)}.pdf`;
  const outPath = path.join(OUTPUT_DIR, outName);
  await fs.writeFile(outPath, saved);

  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(saved);
  await recordPdfLineage(outName, safeName, flatten ? 'fill-flatten-form' : 'fill-form');

  return {
    sourceFileName: safeName,
    filledCount,
    flattened: flatten,
    pdfPath: outPath,
    fileName: outName,
    pages: pdfDoc.getPageCount(),
    fileSize: saved.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outName}`,
    pageMetrics,
    pageTexts,
  };
}

// ============================================================================
// 5. SEARCHABLE OCR TEXT LAYER GENERATOR (TESSERACT.JS + PDF-LIB)
// ============================================================================

export async function ocrPdfPages(
  fileName: string,
  options: { language?: string; pages?: number[]; outputFileName?: string } = {}
): Promise<
  ConvertResult & {
    sourceFileName: string;
    language: string;
    wordsRecognized: number;
    meanConfidence: number;
    pagesProcessed: number;
  }
> {
  const startTime = Date.now();
  const { safeName, buf } = await readOutputPdf(fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const totalPages = pdfDoc.getPageCount();
  const language = (options.language || 'eng').trim() || 'eng';

  const targetPages =
    Array.isArray(options.pages) && options.pages.length > 0
      ? options.pages.filter((p) => Number.isInteger(p) && p >= 1 && p <= totalPages)
      : Array.from({ length: totalPages }, (_, i) => i + 1);

  if (targetPages.length === 0) {
    throw new Error(`No valid page numbers specified (document has ${totalPages} pages).`);
  }

  const dpi = 160;
  const pxToPt = 72 / dpi;
  const renderedMap = await renderPdfPagesViaChromium(buf, {
    pageNumbers: targetPages,
    dpi,
    mimeType: 'image/png',
  });

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const worker = await createWorker(language);
  let wordsRecognized = 0;
  let confidenceSum = 0;
  let confidenceCount = 0;

  try {
    for (const pageNum of targetPages) {
      const rendered = renderedMap.get(pageNum);
      if (!rendered) continue;

      const pdfPage = pdfDoc.getPage(pageNum - 1);
      const { height: pageHeightPt } = pdfPage.getSize();

      const res: any = await worker.recognize(rendered.bytes, {}, { blocks: true });
      const data = res?.data || {};
      if (typeof data.confidence === 'number' && data.confidence > 0) {
        confidenceSum += data.confidence;
        confidenceCount++;
      }

      const words: Array<{ text: string; bbox: { x0: number; y0: number; x1: number; y1: number } }> = [];
      if (Array.isArray(data.blocks)) {
        for (const blk of data.blocks) {
          for (const para of blk.paragraphs || []) {
            for (const line of para.lines || []) {
              for (const w of line.words || []) {
                if (w?.text && w?.bbox) words.push(w);
              }
            }
          }
        }
      } else if (Array.isArray(data.words)) {
        for (const w of data.words) {
          if (w?.text && w?.bbox) words.push(w);
        }
      }

      for (const w of words) {
        const cleanWord = String(w.text || '').replace(/[^\x20-\x7E]/g, ' ').trim();
        if (!cleanWord) continue;
        const xPt = Number(w.bbox.x0 || 0) * pxToPt;
        const boxHeightPt = Math.max(4, Number((w.bbox.y1 || 0) - (w.bbox.y0 || 0)) * pxToPt);
        const yBottomPt = Math.max(2, pageHeightPt - Number(w.bbox.y1 || 0) * pxToPt);
        const fontSize = Math.max(5, Math.min(48, boxHeightPt * 0.85));

        try {
          pdfPage.drawText(cleanWord, {
            x: xPt,
            y: yBottomPt,
            size: fontSize,
            font,
            color: rgb(0, 0, 0),
            opacity: 0,
          });
          wordsRecognized++;
        } catch {
          // skip unencodable glyphs
        }
      }
    }
  } finally {
    await worker.terminate().catch(() => {});
  }

  const outBuf = Buffer.from(await pdfDoc.save({ useObjectStreams: true }));
  const baseSlug = sanitizeSlug(options.outputFileName || safeName.replace(/\.pdf$/i, ''), 'document');
  const outName = `${baseSlug}_ocr_${crypto.randomUUID().slice(0, 6)}.pdf`;
  const outPath = path.join(OUTPUT_DIR, outName);
  await fs.writeFile(outPath, outBuf);

  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(outBuf);
  await recordPdfLineage(outName, safeName, `ocr:${language}`);

  return {
    sourceFileName: safeName,
    language,
    wordsRecognized,
    meanConfidence: confidenceCount > 0 ? Math.round(confidenceSum / confidenceCount) : 0,
    pagesProcessed: targetPages.length,
    pdfPath: outPath,
    fileName: outName,
    pages: pdfDoc.getPageCount(),
    fileSize: outBuf.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outName}`,
    pageMetrics,
    pageTexts,
  };
}

// ============================================================================
// 6. ZUGFERD / FACTUR-X EN16931 E-INVOICE PACKAGER
// ============================================================================

export interface InvoiceLineItemInput {
  description: string;
  quantity: number;
  unitPrice: number;
  taxRatePct?: number;
}

export interface FacturXInvoiceInput {
  existingPdfFileName?: string;
  invoiceNumber: string;
  issueDate: string; // YYYY-MM-DD
  dueDate?: string;
  currency?: string;
  profile?: 'EN16931' | 'BASIC';
  sellerName: string;
  sellerVatId?: string;
  sellerAddress?: string;
  buyerName: string;
  buyerAddress?: string;
  notes?: string;
  lineItems: InvoiceLineItemInput[];
  outputFileName?: string;
}

function xmlEscape(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildFacturXCiiXml(input: FacturXInvoiceInput): {
  xml: string;
  netTotal: number;
  taxTotal: number;
  grandTotal: number;
} {
  const currency = (input.currency || 'EUR').toUpperCase().slice(0, 3);
  const cleanDate = (d?: string) => (d || new Date().toISOString().slice(0, 10)).replace(/-/g, '').slice(0, 8);
  const items = Array.isArray(input.lineItems) && input.lineItems.length > 0
    ? input.lineItems
    : [{ description: 'Consulting Services', quantity: 1, unitPrice: 100, taxRatePct: 19 }];

  let netTotal = 0;
  let taxTotal = 0;
  const lineXml = items
    .map((item, idx) => {
      const qty = Number(item.quantity) || 0;
      const price = Number(item.unitPrice) || 0;
      const vatPct = typeof item.taxRatePct === 'number' ? item.taxRatePct : 19;
      const lineNet = Number((qty * price).toFixed(2));
      const lineTax = Number(((lineNet * vatPct) / 100).toFixed(2));
      netTotal += lineNet;
      taxTotal += lineTax;
      return `    <ram:IncludedSupplyChainTradeLineItem>
      <ram:AssociatedDocumentLineDocument>
        <ram:LineID>${idx + 1}</ram:LineID>
      </ram:AssociatedDocumentLineDocument>
      <ram:SpecifiedTradeProduct>
        <ram:Name>${xmlEscape(item.description || `Item ${idx + 1}`)}</ram:Name>
      </ram:SpecifiedTradeProduct>
      <ram:SpecifiedLineTradeAgreement>
        <ram:NetPriceProductTradePrice>
          <ram:ChargeAmount>${price.toFixed(2)}</ram:ChargeAmount>
        </ram:NetPriceProductTradePrice>
      </ram:SpecifiedLineTradeAgreement>
      <ram:SpecifiedLineTradeDelivery>
        <ram:BilledQuantity unitCode="C62">${qty}</ram:BilledQuantity>
      </ram:SpecifiedLineTradeDelivery>
      <ram:SpecifiedLineTradeSettlement>
        <ram:ApplicableTradeTax>
          <ram:TypeCode>VAT</ram:TypeCode>
          <ram:CategoryCode>S</ram:CategoryCode>
          <ram:RateApplicablePercent>${vatPct.toFixed(2)}</ram:RateApplicablePercent>
        </ram:ApplicableTradeTax>
        <ram:SpecifiedTradeSettlementLineMonetarySummation>
          <ram:LineTotalAmount>${lineNet.toFixed(2)}</ram:LineTotalAmount>
        </ram:SpecifiedTradeSettlementLineMonetarySummation>
      </ram:SpecifiedLineTradeSettlement>
    </ram:IncludedSupplyChainTradeLineItem>`;
    })
    .join('\n');

  netTotal = Number(netTotal.toFixed(2));
  taxTotal = Number(taxTotal.toFixed(2));
  const grandTotal = Number((netTotal + taxTotal).toFixed(2));
  const profileUrn =
    input.profile === 'BASIC'
      ? 'urn:cen.eu:en16931:2017#compliant#urn:factur-x.eu:1p0:basic'
      : 'urn:cen.eu:en16931:2017';

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rsm:CrossIndustryInvoice xmlns:rsm="urn:un:unece:uncefact:data:standard:CrossIndustryInvoice:100"
  xmlns:ram="urn:un:unece:uncefact:data:standard:ReusableAggregateBusinessInformationEntity:100"
  xmlns:udt="urn:un:unece:uncefact:data:standard:UnqualifiedDataType:100">
  <rsm:ExchangedDocumentContext>
    <ram:GuidelineSpecifiedDocumentContextParameter>
      <ram:ID>${profileUrn}</ram:ID>
    </ram:GuidelineSpecifiedDocumentContextParameter>
  </rsm:ExchangedDocumentContext>
  <rsm:ExchangedDocument>
    <ram:ID>${xmlEscape(input.invoiceNumber || 'INV-001')}</ram:ID>
    <ram:TypeCode>380</ram:TypeCode>
    <ram:IssueDateTime>
      <udt:DateTimeString format="102">${cleanDate(input.issueDate)}</udt:DateTimeString>
    </ram:IssueDateTime>
  </rsm:ExchangedDocument>
  <rsm:SupplyChainTradeTransaction>
${lineXml}
    <ram:ApplicableHeaderTradeAgreement>
      <ram:SellerTradeParty>
        <ram:Name>${xmlEscape(input.sellerName || 'Seller Inc.')}</ram:Name>
        ${
          input.sellerVatId
            ? `<ram:SpecifiedTaxRegistration><ram:ID schemeID="VA">${xmlEscape(input.sellerVatId)}</ram:ID></ram:SpecifiedTaxRegistration>`
            : ''
        }
      </ram:SellerTradeParty>
      <ram:BuyerTradeParty>
        <ram:Name>${xmlEscape(input.buyerName || 'Buyer Corp.')}</ram:Name>
      </ram:BuyerTradeParty>
    </ram:ApplicableHeaderTradeAgreement>
    <ram:ApplicableHeaderTradeDelivery />
    <ram:ApplicableHeaderTradeSettlement>
      <ram:InvoiceCurrencyCode>${currency}</ram:InvoiceCurrencyCode>
      <ram:SpecifiedTradeSettlementHeaderMonetarySummation>
        <ram:LineTotalAmount>${netTotal.toFixed(2)}</ram:LineTotalAmount>
        <ram:TaxBasisTotalAmount>${netTotal.toFixed(2)}</ram:TaxBasisTotalAmount>
        <ram:TaxTotalAmount currencyID="${currency}">${taxTotal.toFixed(2)}</ram:TaxTotalAmount>
        <ram:GrandTotalAmount>${grandTotal.toFixed(2)}</ram:GrandTotalAmount>
        <ram:DuePayableAmount>${grandTotal.toFixed(2)}</ram:DuePayableAmount>
      </ram:SpecifiedTradeSettlementHeaderMonetarySummation>
    </ram:ApplicableHeaderTradeSettlement>
  </rsm:SupplyChainTradeTransaction>
</rsm:CrossIndustryInvoice>`;

  return { xml, netTotal, taxTotal, grandTotal };
}

export function renderVisualInvoiceHtml(input: FacturXInvoiceInput): string {
  const currency = (input.currency || 'USD').toUpperCase();
  const sym = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : currency === 'JPY' ? '¥' : '$';
  const items = Array.isArray(input.lineItems) && input.lineItems.length > 0
    ? input.lineItems
    : [{ description: 'Professional Services', quantity: 1, unitPrice: 100, taxRatePct: 0 }];

  let net = 0;
  let tax = 0;
  const rowsHtml = items
    .map((item) => {
      const q = Number(item.quantity) || 0;
      const p = Number(item.unitPrice) || 0;
      const t = typeof item.taxRatePct === 'number' ? item.taxRatePct : 0;
      const lineNet = q * p;
      net += lineNet;
      tax += (lineNet * t) / 100;
      return `<tr>
        <td>${xmlEscape(item.description)}</td>
        <td style="text-align:right;">${q}</td>
        <td style="text-align:right;">${sym}${p.toFixed(2)}</td>
        <td style="text-align:right;">${t}%</td>
        <td style="text-align:right;font-weight:600;">${sym}${lineNet.toFixed(2)}</td>
      </tr>`;
    })
    .join('');
  const total = net + tax;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Invoice ${xmlEscape(input.invoiceNumber || 'INV-001')}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; margin: 0; padding: 8px; font-size: 10pt; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1e293b; padding-bottom: 16px; margin-bottom: 20px; }
  .brand { font-size: 18pt; font-weight: 800; color: #0f172a; }
  .meta { text-align: right; font-size: 9.5pt; color: #334155; }
  .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 22px; }
  .party-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px; }
  .party-label { font-size: 8pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; margin-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
  th { background: #0f172a; color: #ffffff; text-align: left; padding: 8px 10px; font-size: 9pt; }
  td { border-bottom: 1px solid #e2e8f0; padding: 8px 10px; }
  .totals { width: 260px; margin-left: auto; border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px; background: #f8fafc; }
  .tot-row { display: flex; justify-content: space-between; margin-bottom: 5px; font-size: 9.5pt; }
  .tot-grand { border-top: 1.5px solid #0f172a; padding-top: 6px; margin-top: 6px; font-weight: 800; font-size: 11.5pt; }
  .notes { margin-top: 24px; font-size: 9pt; color: #475569; border-top: 1px solid #e2e8f0; padding-top: 10px; }
</style>
</head>
<body>
  <div class="top">
    <div>
      <div class="brand">${xmlEscape(input.sellerName || 'Issuer Organization')}</div>
      ${input.sellerVatId ? `<div style="font-size:8.5pt;color:#475569;margin-top:2px;">VAT / Tax ID: ${xmlEscape(input.sellerVatId)}</div>` : ''}
    </div>
    <div class="meta">
      <div style="font-size:15pt;font-weight:800;color:#1d4ed8;">INVOICE #${xmlEscape(input.invoiceNumber || 'INV-001')}</div>
      <div>Issue Date: ${xmlEscape(input.issueDate || new Date().toISOString().slice(0, 10))}</div>
      ${input.dueDate ? `<div>Due Date: ${xmlEscape(input.dueDate)}</div>` : ''}
      <div>Currency: ${currency}</div>
    </div>
  </div>
  <div class="parties">
    <div class="party-box">
      <div class="party-label">From (Seller)</div>
      <div style="font-weight:700;">${xmlEscape(input.sellerName)}</div>
      <div style="white-space:pre-line;font-size:9pt;color:#475569;margin-top:3px;">${xmlEscape(input.sellerAddress || '')}</div>
    </div>
    <div class="party-box">
      <div class="party-label">Bill To (Buyer)</div>
      <div style="font-weight:700;">${xmlEscape(input.buyerName)}</div>
      <div style="white-space:pre-line;font-size:9pt;color:#475569;margin-top:3px;">${xmlEscape(input.buyerAddress || '')}</div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th style="text-align:right;">Qty</th>
        <th style="text-align:right;">Unit Price</th>
        <th style="text-align:right;">Tax</th>
        <th style="text-align:right;">Line Net</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="totals">
    <div class="tot-row"><span>Subtotal (Net)</span><span>${sym}${net.toFixed(2)}</span></div>
    <div class="tot-row"><span>Tax Total</span><span>${sym}${tax.toFixed(2)}</span></div>
    <div class="tot-row tot-grand"><span>Total Due (${currency})</span><span>${sym}${total.toFixed(2)}</span></div>
  </div>
  ${input.notes ? `<div class="notes"><strong>Payment Terms &amp; Notes:</strong> ${xmlEscape(input.notes)}</div>` : ''}
</body>
</html>`;
}

export async function packageFacturXInvoice(input: FacturXInvoiceInput): Promise<
  ConvertResult & {
    invoiceNumber: string;
    profile: string;
    xmlAttachmentName: string;
    xmlContent: string;
    netTotal: number;
    taxTotal: number;
    grandTotal: number;
  }
> {
  const startTime = Date.now();
  const { xml, netTotal, taxTotal, grandTotal } = buildFacturXCiiXml(input);
  const profile = input.profile === 'BASIC' ? 'BASIC' : 'EN 16931';

  let sourceBuf: Buffer;
  let baseSlug = sanitizeSlug(input.outputFileName || `invoice_${input.invoiceNumber || 'facturx'}`, 'facturx_invoice');
  let parentName: string | null = null;

  if (input.existingPdfFileName && input.existingPdfFileName.trim()) {
    const existing = await readOutputPdf(input.existingPdfFileName);
    sourceBuf = existing.buf;
    parentName = existing.safeName;
  } else {
    const visualHtml = renderVisualInvoiceHtml(input);
    const rendered = await convert(
      { html: visualHtml },
      {
        pageSize: 'A4',
        background: true,
        metadata: {
          title: `Invoice ${input.invoiceNumber}`,
          author: input.sellerName,
          subject: `Factur-X ${profile} Electronic Invoice`,
        },
        outputFileName: baseSlug,
      },
      'convert'
    );
    sourceBuf = await fs.readFile(rendered.pdfPath);
    parentName = rendered.fileName;
  }

  const pdfDoc = await PDFDocument.load(sourceBuf, { ignoreEncryption: true });
  await pdfDoc.attach(Buffer.from(xml, 'utf-8'), 'factur-x.xml', {
    mimeType: 'text/xml',
    description: `Factur-X / ZUGFeRD (${profile}) EN16931 Structured E-Invoice`,
    creationDate: new Date(),
    modificationDate: new Date(),
  });

  // Inject ZUGFeRD / Factur-X XMP metadata stream on catalog
  const xmpXml = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about="" xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#">
      <fx:DocumentType>INVOICE</fx:DocumentType>
      <fx:DocumentFileName>factur-x.xml</fx:DocumentFileName>
      <fx:Version>1.0</fx:Version>
      <fx:ConformanceLevel>${profile}</fx:ConformanceLevel>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
  const xmpStream = pdfDoc.context.stream(xmpXml, {
    Type: PDFName.of('Metadata'),
    Subtype: PDFName.of('XML'),
  });
  const xmpRef = pdfDoc.context.register(xmpStream);
  pdfDoc.catalog.set(PDFName.of('Metadata'), xmpRef);

  const outBuf = Buffer.from(await pdfDoc.save({ useObjectStreams: false }));
  const outName = `${baseSlug}_facturx_${crypto.randomUUID().slice(0, 6)}.pdf`;
  const outPath = path.join(OUTPUT_DIR, outName);
  await fs.writeFile(outPath, outBuf);

  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(outBuf);
  await recordPdfLineage(outName, parentName, `facturx:${profile}`);

  return {
    invoiceNumber: input.invoiceNumber,
    profile,
    xmlAttachmentName: 'factur-x.xml',
    xmlContent: xml,
    netTotal,
    taxTotal,
    grandTotal,
    pdfPath: outPath,
    fileName: outName,
    pages: pdfDoc.getPageCount(),
    fileSize: outBuf.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outName}`,
    pageMetrics,
    pageTexts,
  };
}

// ============================================================================
// 7. BLANK & DUPLICATE PAGE AUTO-DETECTOR + CLEANER
// ============================================================================

export interface PageHealthFinding {
  pageNumber: number;
  textChars: number;
  inkRatioPct: number;
  duplicateOfPage: number | null;
  similarityPct: number;
  classification: 'normal' | 'blank' | 'duplicate';
  reason: string;
}

export async function detectBlankAndDuplicatePages(
  fileName: string,
  options: { blankInkThresholdPct?: number; duplicateSimilarityPct?: number } = {}
): Promise<{
  fileName: string;
  totalPages: number;
  blankPages: number[];
  duplicatePages: number[];
  findings: PageHealthFinding[];
}> {
  const { safeName, buf } = await readOutputPdf(fileName);
  const blankThresh = Number(options.blankInkThresholdPct ?? 0.35);
  const dupThresh = Number(options.duplicateSimilarityPct ?? 97);

  const pageTexts = (await extractPageTextsSafe(buf)) || [];
  const pdfJsPath = require.resolve('pdfjs-dist/legacy/build/pdf.min.mjs');
  const pdfWorkerPath = require.resolve('pdfjs-dist/legacy/build/pdf.worker.min.mjs');
  const [pdfJsBuf, pdfWorkerBuf] = await Promise.all([fs.readFile(pdfJsPath), fs.readFile(pdfWorkerPath)]);

  const { page, cleanup } = await createRenderPage({ viewport: { width: 960, height: 720 }, deviceScaleFactor: 1 });
  let metricsFromBrowser: Array<{ pageNumber: number; inkRatioPct: number; sig: number[] }> = [];

  try {
    await page.route('https://pdf-detect.local/**', async (route) => {
      const reqUrl = route.request().url();
      if (reqUrl.endsWith('/index.html')) {
        return route.fulfill({
          status: 200,
          contentType: 'text/html; charset=utf-8',
          body: `<!doctype html><html><head><meta charset="utf-8"><script type="module">import * as pdfjs from 'https://pdf-detect.local/pdf.min.mjs'; pdfjs.GlobalWorkerOptions.workerSrc = 'https://pdf-detect.local/pdf.worker.min.mjs'; window.__pdfjs = pdfjs; window.__ready = true;</script></head><body><canvas id="c"></canvas></body></html>`,
        });
      }
      if (reqUrl.endsWith('/pdf.min.mjs')) {
        return route.fulfill({ status: 200, contentType: 'application/javascript', body: pdfJsBuf });
      }
      if (reqUrl.endsWith('/pdf.worker.min.mjs')) {
        return route.fulfill({ status: 200, contentType: 'application/javascript', body: pdfWorkerBuf });
      }
      if (reqUrl.endsWith('/source.pdf')) {
        return route.fulfill({ status: 200, contentType: 'application/pdf', body: buf });
      }
      return route.abort();
    });

    await page.goto('https://pdf-detect.local/index.html', { waitUntil: 'load' });
    await page.waitForFunction(() => Boolean((window as any).__ready), null, { timeout: 12000 });

    metricsFromBrowser = await page.evaluate(async () => {
      const pdfjs: any = (window as any).__pdfjs;
      const resp = await fetch('https://pdf-detect.local/source.pdf');
      const arr = await resp.arrayBuffer();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(arr), verbosity: 0 }).promise;
      const canvas = document.getElementById('c') as HTMLCanvasElement;
      const ctx = canvas.getContext('2d')!;
      const results: Array<{ pageNumber: number; inkRatioPct: number; sig: number[] }> = [];

      for (let p = 1; p <= doc.numPages; p++) {
        const pg = await doc.getPage(p);
        const vp = pg.getViewport({ scale: 0.45 });
        canvas.width = Math.max(32, Math.floor(vp.width));
        canvas.height = Math.max(32, Math.floor(vp.height));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await pg.render({ canvasContext: ctx, viewport: vp }).promise;

        const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let nonWhite = 0;
        const totalPx = canvas.width * canvas.height;
        for (let i = 0; i < img.length; i += 4) {
          if (img[i] < 245 || img[i + 1] < 245 || img[i + 2] < 245) nonWhite++;
        }

        // 16x16 grid luma fingerprint
        const sig: number[] = [];
        const cellW = canvas.width / 16;
        const cellH = canvas.height / 16;
        for (let gy = 0; gy < 16; gy++) {
          for (let gx = 0; gx < 16; gx++) {
            const sx = Math.min(canvas.width - 1, Math.floor((gx + 0.5) * cellW));
            const sy = Math.min(canvas.height - 1, Math.floor((gy + 0.5) * cellH));
            const idx = (sy * canvas.width + sx) * 4;
            const luma = Math.round(0.299 * img[idx] + 0.587 * img[idx + 1] + 0.114 * img[idx + 2]);
            sig.push(luma);
          }
        }

        results.push({
          pageNumber: p,
          inkRatioPct: Number(((nonWhite / Math.max(1, totalPx)) * 100).toFixed(2)),
          sig,
        });
      }
      return results;
    });
  } finally {
    await cleanup();
  }

  const findings: PageHealthFinding[] = [];
  const blankPages: number[] = [];
  const duplicatePages: number[] = [];

  for (let i = 0; i < metricsFromBrowser.length; i++) {
    const m = metricsFromBrowser[i];
    const txt = (pageTexts.find((t) => t.pageNumber === m.pageNumber)?.text || '').trim();
    const textChars = txt.length;

    let classification: PageHealthFinding['classification'] = 'normal';
    let duplicateOfPage: number | null = null;
    let bestSim = 0;
    let reason = 'Valid content page';

    if (m.inkRatioPct <= blankThresh && textChars <= 2) {
      classification = 'blank';
      blankPages.push(m.pageNumber);
      reason = `Near-blank canvas (${m.inkRatioPct}% ink, ${textChars} chars)`;
    } else {
      // Compare against earlier non-blank pages
      for (let j = 0; j < i; j++) {
        if (blankPages.includes(metricsFromBrowser[j].pageNumber)) continue;
        const prevSig = metricsFromBrowser[j].sig;
        let diffSum = 0;
        for (let k = 0; k < m.sig.length; k++) {
          diffSum += Math.abs(m.sig[k] - prevSig[k]);
        }
        const simPct = Number((100 - (diffSum / (m.sig.length * 255)) * 100).toFixed(1));
        const prevTxt = (pageTexts.find((t) => t.pageNumber === metricsFromBrowser[j].pageNumber)?.text || '').trim();
        const sameText = txt === prevTxt;
        if (simPct > bestSim) {
          bestSim = simPct;
          if (simPct >= dupThresh && (textChars === 0 || sameText)) {
            duplicateOfPage = metricsFromBrowser[j].pageNumber;
          }
        }
      }
      if (duplicateOfPage !== null) {
        classification = 'duplicate';
        duplicatePages.push(m.pageNumber);
        reason = `Visual/text duplicate of Page ${duplicateOfPage} (${bestSim}% match)`;
      }
    }

    findings.push({
      pageNumber: m.pageNumber,
      textChars,
      inkRatioPct: m.inkRatioPct,
      duplicateOfPage,
      similarityPct: bestSim,
      classification,
      reason,
    });
  }

  return {
    fileName: safeName,
    totalPages: metricsFromBrowser.length,
    blankPages,
    duplicatePages,
    findings,
  };
}

export async function removeDetectedPages(
  fileName: string,
  pagesToRemove: number[],
  outputFileName?: string
): Promise<ConvertResult & { sourceFileName: string; removedPages: number[] }> {
  const startTime = Date.now();
  const { safeName, buf } = await readOutputPdf(fileName);
  const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();
  const removeSet = new Set(
    (pagesToRemove || []).filter((p) => Number.isInteger(p) && p >= 1 && p <= totalPages)
  );
  if (removeSet.size === 0) {
    throw new Error('Select at least one page to remove.');
  }
  const keepIndices = Array.from({ length: totalPages }, (_, i) => i).filter((i) => !removeSet.has(i + 1));
  if (keepIndices.length === 0) {
    throw new Error('Cannot delete every page in the PDF.');
  }

  const outDoc = await PDFDocument.create();
  const copied = await outDoc.copyPages(srcDoc, keepIndices);
  copied.forEach((p) => outDoc.addPage(p));
  if (srcDoc.getTitle()) outDoc.setTitle(srcDoc.getTitle()!);
  if (srcDoc.getAuthor()) outDoc.setAuthor(srcDoc.getAuthor()!);

  const outBuf = Buffer.from(await outDoc.save({ useObjectStreams: true }));
  const baseSlug = sanitizeSlug(outputFileName || safeName.replace(/\.pdf$/i, ''), 'document');
  const outName = `${baseSlug}_cleaned_${crypto.randomUUID().slice(0, 6)}.pdf`;
  const outPath = path.join(OUTPUT_DIR, outName);
  await fs.writeFile(outPath, outBuf);

  const pageMetrics = extractPageMetricsFromDoc(outDoc);
  const pageTexts = await extractPageTextsSafe(outBuf);
  const removedList = Array.from(removeSet).sort((a, b) => a - b);
  await recordPdfLineage(outName, safeName, `clean-pages(${removedList.length})`);

  return {
    sourceFileName: safeName,
    removedPages: removedList,
    pdfPath: outPath,
    fileName: outName,
    pages: outDoc.getPageCount(),
    fileSize: outBuf.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outName}`,
    pageMetrics,
    pageTexts,
  };
}

// ============================================================================
// 8. MULTI-PAGE THUMBNAIL GRID ORGANIZER (REORDER / DUPLICATE / DELETE / ROTATE)
// ============================================================================

export interface OrganizePageOp {
  sourcePage: number; // 1-indexed source page
  rotationDelta?: number; // 0, 90, 180, 270
}

export async function organizePdfPages(
  fileName: string,
  items: OrganizePageOp[],
  outputFileName?: string
): Promise<ConvertResult & { sourceFileName: string; resultingPages: number }> {
  const startTime = Date.now();
  const { safeName, buf } = await readOutputPdf(fileName);
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Provide at least one page entry in the organized page sequence.');
  }

  const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();
  const outDoc = await PDFDocument.create();

  for (const item of items) {
    const pNum = Number(item?.sourcePage);
    if (!Number.isInteger(pNum) || pNum < 1 || pNum > totalPages) {
      throw new Error(`Invalid sourcePage ${item?.sourcePage} (document has ${totalPages} pages).`);
    }
    const [copied] = await outDoc.copyPages(srcDoc, [pNum - 1]);
    const delta = Number(item?.rotationDelta || 0);
    if (Number.isFinite(delta) && delta % 360 !== 0) {
      const current = copied.getRotation().angle;
      copied.setRotation(degrees(((current + delta) % 360 + 360) % 360));
    }
    outDoc.addPage(copied);
  }

  if (srcDoc.getTitle()) outDoc.setTitle(srcDoc.getTitle()!);
  if (srcDoc.getAuthor()) outDoc.setAuthor(srcDoc.getAuthor()!);
  outDoc.setProducer('HTML2PDF Studio Page Organizer');

  const outBuf = Buffer.from(await outDoc.save({ useObjectStreams: true }));
  const baseSlug = sanitizeSlug(outputFileName || safeName.replace(/\.pdf$/i, ''), 'document');
  const outName = `${baseSlug}_organized_${crypto.randomUUID().slice(0, 6)}.pdf`;
  const outPath = path.join(OUTPUT_DIR, outName);
  await fs.writeFile(outPath, outBuf);

  const pageMetrics = extractPageMetricsFromDoc(outDoc);
  const pageTexts = await extractPageTextsSafe(outBuf);
  await recordPdfLineage(outName, safeName, 'organize-grid');

  return {
    sourceFileName: safeName,
    resultingPages: outDoc.getPageCount(),
    pdfPath: outPath,
    fileName: outName,
    pages: outDoc.getPageCount(),
    fileSize: outBuf.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outName}`,
    pageMetrics,
    pageTexts,
  };
}
