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
import { pathToFileURL } from 'node:url';
import {
  PDFDocument,
  PDFName,
  PDFDict,
  PDFArray,
  PDFStream,
  PDFRawStream,
  PDFNumber,
  PDFString,
  PDFHexString,
  decodePDFRawStream,
} from 'pdf-lib';
import { extractText } from 'unpdf';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { resolveDataDirs } from './linux.ts';
import {
  convert,
  ConvertOptions,
  ConvertResult,
  extractPageMetricsFromDoc,
  PdfPageText,
} from './converter.ts';

const execFileAsync = promisify(execFile);
const require = createRequire(import.meta.url);
pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(
  require.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs')
).href;

let cachedSuitePdfWorker: any = null;
async function ensureSuitePdfWorker(): Promise<() => void> {
  if (!cachedSuitePdfWorker) {
    const workerUrl = pathToFileURL(require.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs')).href;
    cachedSuitePdfWorker = await import(/* @vite-ignore */ workerUrl);
  }
  const prev = (globalThis as any).pdfjsWorker;
  (globalThis as any).pdfjsWorker = cachedSuitePdfWorker;
  return () => {
    if (prev === undefined) {
      delete (globalThis as any).pdfjsWorker;
    } else {
      (globalThis as any).pdfjsWorker = prev;
    }
  };
}

const { outputDir: OUTPUT_DIR } = resolveDataDirs();
if (!existsSync(OUTPUT_DIR)) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

function sanitizeBaseName(raw: string, fallback = 'document'): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 72);
  return cleaned || fallback;
}

async function readOutputPdfBuffer(fileName: string): Promise<{ safeName: string; fullPath: string; buf: Buffer }> {
  const safeName = path.basename((fileName || '').trim());
  if (!safeName) throw new Error('Source PDF fileName is required.');
  const fullPath = path.join(OUTPUT_DIR, safeName);
  try {
    const buf = await fs.readFile(fullPath);
    return { safeName, fullPath, buf };
  } catch {
    throw new Error(`PDF file "${safeName}" was not found in output directory.`);
  }
}

async function extractPageTextsSafe(buf: Buffer): Promise<PdfPageText[] | undefined> {
  try {
    const { text } = await extractText(new Uint8Array(buf));
    if (Array.isArray(text)) {
      return text.map((t, idx) => ({ pageNumber: idx + 1, text: t || '' }));
    }
    if (typeof text === 'string') return [{ pageNumber: 1, text }];
  } catch {
    // ignore text extraction issues on encrypted or binary-only docs
  }
  return undefined;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ============================================================================
// 1. SMART FILENAME PATTERN RESOLVER + MAIL-MERGE & CSV/JSON DATA BINDER
// ============================================================================

export function resolveSmartFilenamePattern(
  pattern: string | undefined,
  ctx: {
    title?: string;
    index?: number;
    recordId?: string;
    mode?: string;
    size?: string;
    record?: Record<string, unknown>;
  }
): string {
  const tpl = (pattern || '').trim();
  if (!tpl) {
    return sanitizeBaseName(ctx.title || 'document', 'document');
  }
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const timeStr = now.toISOString().slice(11, 19).replace(/:/g, '-');
  const titleSlug = sanitizeBaseName(ctx.title || 'document', 'document');
  const idxStr = String(ctx.index ?? 1).padStart(2, '0');
  const recId =
    ctx.recordId ||
    String(
      ctx.record?.id ??
        ctx.record?.ID ??
        ctx.record?.invoice ??
        ctx.record?.invoice_id ??
        ctx.record?.name ??
        ctx.record?.email ??
        idxStr
    );

  let resolved = tpl
    .replace(/\{title\}/gi, titleSlug)
    .replace(/\{date\}/gi, dateStr)
    .replace(/\{time\}/gi, timeStr)
    .replace(/\{index\}/gi, idxStr)
    .replace(/\{record_id\}/gi, recId)
    .replace(/\{mode\}/gi, ctx.mode || 'pdf')
    .replace(/\{size\}/gi, ctx.size || 'A4');

  if (ctx.record) {
    resolved = resolved.replace(/\{([a-zA-Z0-9_.-]+)\}/g, (_m, key) => {
      const val = ctx.record?.[key];
      return val !== undefined && val !== null ? String(val) : key;
    });
  }

  return sanitizeBaseName(resolved, titleSlug);
}

export function extractTemplatePlaceholders(html: string): string[] {
  const found = new Set<string>();
  const re = /\{\{\{?\s*([a-zA-Z0-9_.-]+)\s*\}?\}\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html || '')) !== null) {
    if (m[1]) found.add(m[1]);
  }
  return Array.from(found);
}

export function parseCsvRecords(rawCsv: string): Array<Record<string, string>> {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const text = (rawCsv || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\n') {
        row.push(cell.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);

  if (rows.length < 2) {
    throw new Error('CSV dataset must contain a header row and at least one data row.');
  }

  const headers = rows[0].map((h, idx) => h.trim() || `col_${idx + 1}`);
  return rows.slice(1).map((vals) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i] ?? '';
    });
    return obj;
  });
}

export function parseMailMergeDataset(
  rawData: string,
  format: 'auto' | 'csv' | 'json' = 'auto'
): Array<Record<string, unknown>> {
  const trimmed = (rawData || '').trim();
  if (!trimmed) throw new Error('Provide CSV or JSON dataset records to merge.');

  const useJson =
    format === 'json' || (format === 'auto' && (trimmed.startsWith('[') || trimmed.startsWith('{')));

  if (useJson) {
    const parsed = JSON.parse(trimmed);
    const arr = Array.isArray(parsed)
      ? parsed
      : Array.isArray((parsed as any)?.records)
      ? (parsed as any).records
      : [parsed];
    if (!Array.isArray(arr) || arr.length === 0) {
      throw new Error('JSON dataset must be a non-empty array of objects.');
    }
    return arr.map((r) => (r && typeof r === 'object' ? (r as Record<string, unknown>) : { value: r }));
  }

  return parseCsvRecords(trimmed);
}

export function interpolateMailMergeHtml(templateHtml: string, record: Record<string, unknown>): string {
  // Triple braces {{{key}}} insert raw HTML; double braces {{key}} HTML-escape values safely
  let out = (templateHtml || '').replace(/\{\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}\}/g, (_m, key) => {
    const val = record[key];
    return val !== undefined && val !== null ? String(val) : '';
  });
  out = out.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (_m, key) => {
    const val = record[key];
    return val !== undefined && val !== null ? escapeHtml(val) : '';
  });
  return out;
}

export interface MailMergeOptions {
  htmlTemplate: string;
  records: Array<Record<string, unknown>>;
  outputMode: 'combined' | 'individual';
  filenamePattern?: string;
  title?: string;
  convertOptions?: ConvertOptions;
  mode?: 'convert' | 'print';
}

export interface MailMergeResult {
  outputMode: 'combined' | 'individual';
  recordCount: number;
  combinedPdf?: ConvertResult;
  generatedFiles: ConvertResult[];
  durationMs: number;
}

export async function runMailMerge(options: MailMergeOptions): Promise<MailMergeResult> {
  const startTime = Date.now();
  const records = Array.isArray(options.records) ? options.records.slice(0, 60) : [];
  if (!options.htmlTemplate || !options.htmlTemplate.trim()) {
    throw new Error('HTML template is required for Mail-Merge.');
  }
  if (records.length === 0) {
    throw new Error('Provide at least one dataset record for Mail-Merge.');
  }

  const baseOpts: ConvertOptions = {
    pageSize: 'A4',
    orientation: 'portrait',
    compression: 'high',
    background: true,
    ...(options.convertOptions || {}),
  };
  const renderMode = options.mode === 'print' ? 'print' : 'convert';

  if (options.outputMode === 'individual') {
    const generatedFiles: ConvertResult[] = [];
    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      const renderedHtml = interpolateMailMergeHtml(options.htmlTemplate, rec);
      const outputName = resolveSmartFilenamePattern(
        options.filenamePattern || '{title}_{record_id}_{index}',
        {
          title: options.title || 'mailmerge',
          index: i + 1,
          mode: renderMode,
          record: rec,
        }
      );
      const res = await convert(
        { html: renderedHtml },
        { ...baseOpts, outputFileName: outputName },
        renderMode
      );
      generatedFiles.push(res);
    }
    return {
      outputMode: 'individual',
      recordCount: records.length,
      generatedFiles,
      durationMs: Date.now() - startTime,
    };
  }

  // Combined mode: render each record and merge cleanly into one master PDF
  const generatedTempPaths: string[] = [];
  const mergedDoc = await PDFDocument.create();
  for (let i = 0; i < records.length; i++) {
    const rec = records[i];
    const renderedHtml = interpolateMailMergeHtml(options.htmlTemplate, rec);
    const singleRes = await convert(
      { html: renderedHtml },
      { ...baseOpts, outputFileName: undefined },
      renderMode
    );
    generatedTempPaths.push(singleRes.pdfPath);
    const buf = await fs.readFile(singleRes.pdfPath);
    const srcDoc = await PDFDocument.load(buf);
    const copied = await mergedDoc.copyPages(srcDoc, srcDoc.getPageIndices());
    copied.forEach((p) => mergedDoc.addPage(p));
  }

  // Remove intermediate individual temp files cleanly in combined mode
  for (const tp of generatedTempPaths) {
    fs.unlink(tp).catch(() => {});
  }

  const slug = resolveSmartFilenamePattern(
    options.filenamePattern || '{title}_mailmerge_{date}',
    { title: options.title || 'mailmerge', index: records.length, mode: renderMode }
  );
  const outName = `${slug}_${crypto.randomUUID().slice(0, 6)}.pdf`;
  const outPath = path.join(OUTPUT_DIR, outName);

  mergedDoc.setTitle(options.title || `Mail-Merge (${records.length} records)`);
  mergedDoc.setProducer('HTML2PDF Studio Mail-Merge Engine');

  const outBytes = await mergedDoc.save();
  const outBuf = Buffer.from(outBytes);
  await fs.writeFile(outPath, outBuf);

  const pageMetrics = extractPageMetricsFromDoc(mergedDoc);
  const pageTexts = await extractPageTextsSafe(outBuf);

  const combinedPdf: ConvertResult = {
    pdfPath: outPath,
    fileName: outName,
    pages: mergedDoc.getPageCount(),
    fileSize: outBuf.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outName}`,
    metadata: {
      title: mergedDoc.getTitle(),
      producer: mergedDoc.getProducer(),
    },
    pageMetrics,
    pageTexts,
  };

  return {
    outputMode: 'combined',
    recordCount: records.length,
    combinedPdf,
    generatedFiles: [combinedPdf],
    durationMs: Date.now() - startTime,
  };
}

// ============================================================================
// 2. STRUCTURED TABLE & INVOICE EXTRACTOR
// ============================================================================

export interface ExtractedTable {
  id: string;
  pageNumber: number;
  columnCount: number;
  rowCount: number;
  headers: string[];
  rows: string[][];
  csv: string;
  markdown: string;
}

export interface ExtractedInvoiceSummary {
  detected: boolean;
  invoiceNumber?: string;
  poNumber?: string;
  issueDate?: string;
  dueDate?: string;
  currency?: string;
  subtotal?: string;
  tax?: string;
  total?: string;
  vendorOrRecipient?: string;
  keyValuePairs: Array<{ label: string; value: string; pageNumber: number }>;
}

export interface TableInvoiceExtractionResult {
  fileName: string;
  pagesScanned: number;
  tables: ExtractedTable[];
  invoice: ExtractedInvoiceSummary;
  durationMs: number;
}

interface PdfTextAtom {
  str: string;
  x: number;
  y: number;
  w: number;
}

function escapeCsvCell(val: string): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function tableToCsv(headers: string[], rows: string[][]): string {
  return [headers, ...rows].map((r) => r.map(escapeCsvCell).join(',')).join('\n');
}

function tableToMarkdown(headers: string[], rows: string[][]): string {
  const esc = (s: string) => String(s ?? '').replace(/\|/g, '\\|').trim() || ' ';
  const hdr = `| ${headers.map(esc).join(' | ')} |`;
  const sep = `| ${headers.map(() => '---').join(' | ')} |`;
  const body = rows.map((r) => `| ${headers.map((_, idx) => esc(r[idx] || '')).join(' | ')} |`);
  return [hdr, sep, ...body].join('\n');
}

export async function extractTablesAndInvoiceData(
  fileName: string,
  pageFilter?: number[]
): Promise<TableInvoiceExtractionResult> {
  const startTime = Date.now();
  const { safeName, buf } = await readOutputPdfBuffer(fileName);

  const restoreWorker = await ensureSuitePdfWorker();
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(buf),
    verbosity: 0,
    disableFontFace: true,
    useSystemFonts: true,
  } as any);
  try {
    const doc = await loadingTask.promise;
    const totalPages = doc.numPages;

  const targetPages =
    Array.isArray(pageFilter) && pageFilter.length > 0
      ? pageFilter.filter((p) => p >= 1 && p <= totalPages)
      : Array.from({ length: totalPages }, (_, i) => i + 1);

  const tables: ExtractedTable[] = [];
  const allLines: Array<{ pageNumber: number; text: string }> = [];

  for (const pageNum of targetPages) {
    const page = await doc.getPage(pageNum);
    const tc = await page.getTextContent();
    const atoms: PdfTextAtom[] = [];
    for (const item of tc.items as any[]) {
      const str = typeof item.str === 'string' ? item.str.trim() : '';
      if (!str) continue;
      const tr = item.transform || [1, 0, 0, 1, 0, 0];
      atoms.push({
        str,
        x: Number(tr[4]) || 0,
        y: Number(tr[5]) || 0,
        w: Number(item.width) || str.length * 4,
      });
    }

    // Group atoms into visual rows by Y coordinate (top-down descending PDF Y)
    atoms.sort((a, b) => b.y - a.y || a.x - b.x);
    const yRows: Array<{ y: number; cells: PdfTextAtom[] }> = [];
    for (const atom of atoms) {
      const existing = yRows.find((r) => Math.abs(r.y - atom.y) <= 4.5);
      if (existing) {
        existing.cells.push(atom);
      } else {
        yRows.push({ y: atom.y, cells: [atom] });
      }
    }

    // Sort cells left-to-right within each row & merge tightly spaced fragments (<8pt gap)
    const cleanRows: Array<{ y: number; segments: Array<{ x: number; text: string }> }> = yRows.map((r) => {
      const sorted = [...r.cells].sort((a, b) => a.x - b.x);
      const segs: Array<{ x: number; endX: number; text: string }> = [];
      for (const c of sorted) {
        const prev = segs[segs.length - 1];
        if (prev && c.x - prev.endX <= 10) {
          prev.text = `${prev.text} ${c.str}`.replace(/\s+/g, ' ').trim();
          prev.endX = Math.max(prev.endX, c.x + c.w);
        } else {
          segs.push({ x: c.x, endX: c.x + c.w, text: c.str });
        }
      }
      const lineText = segs.map((s) => s.text).join('  ');
      allLines.push({ pageNumber: pageNum, text: lineText });
      return { y: r.y, segments: segs.map((s) => ({ x: s.x, text: s.text })) };
    });

    // Identify contiguous multi-column blocks (>= 2 consecutive rows with >= 2 separated segments)
    let block: typeof cleanRows = [];
    const flushBlock = () => {
      if (block.length < 2) {
        block = [];
        return;
      }
      // Cluster X-anchors across the block
      const anchors: number[] = [];
      for (const row of block) {
        for (const seg of row.segments) {
          if (!anchors.some((ax) => Math.abs(ax - seg.x) <= 24)) {
            anchors.push(seg.x);
          }
        }
      }
      anchors.sort((a, b) => a - b);
      if (anchors.length < 2 || anchors.length > 14) {
        block = [];
        return;
      }

      const matrix: string[][] = block.map((row) => {
        const cols = Array.from({ length: anchors.length }, () => '');
        for (const seg of row.segments) {
          let bestIdx = 0;
          let bestDist = Infinity;
          anchors.forEach((ax, idx) => {
            const d = Math.abs(ax - seg.x);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = idx;
            }
          });
          cols[bestIdx] = cols[bestIdx] ? `${cols[bestIdx]} ${seg.text}` : seg.text;
        }
        return cols;
      });

      // Prune completely empty columns
      const activeColIndices = anchors
        .map((_, idx) => idx)
        .filter((colIdx) => matrix.some((r) => r[colIdx].trim().length > 0));
      const trimmedMatrix = matrix.map((r) => activeColIndices.map((ci) => r[ci].trim()));

      if (trimmedMatrix.length >= 2 && activeColIndices.length >= 2) {
        const headers = trimmedMatrix[0].map((h, i) => h || `Column ${i + 1}`);
        const dataRows = trimmedMatrix.slice(1);
        tables.push({
          id: `tbl-p${pageNum}-${tables.length + 1}`,
          pageNumber: pageNum,
          columnCount: headers.length,
          rowCount: dataRows.length,
          headers,
          rows: dataRows,
          csv: tableToCsv(headers, dataRows),
          markdown: tableToMarkdown(headers, dataRows),
        });
      }
      block = [];
    };

    for (const row of cleanRows) {
      if (row.segments.length >= 2) {
        block.push(row);
      } else {
        flushBlock();
      }
    }
    flushBlock();
  }

  // Invoice & Key-Value extraction
  const keyValuePairs: ExtractedInvoiceSummary['keyValuePairs'] = [];
  const kvSeen = new Set<string>();
  const pickMatch = (re: RegExp): string | undefined => {
    for (const ln of allLines) {
      const m = re.exec(ln.text);
      if (m?.[1]) return m[1].trim();
    }
    return undefined;
  };

  for (const ln of allLines) {
    const kvMatch = /^([A-Za-z][A-Za-z0-9\s#./-]{1,30}):\s+(.{1,80})$/.exec(ln.text.trim());
    if (kvMatch) {
      const label = kvMatch[1].trim();
      const value = kvMatch[2].trim();
      const sig = `${label.toLowerCase()}::${value}`;
      if (!kvSeen.has(sig) && keyValuePairs.length < 30) {
        kvSeen.add(sig);
        keyValuePairs.push({ label, value, pageNumber: ln.pageNumber });
      }
    }
  }

  const invoiceNumber = pickMatch(/(?:invoice\s*(?:#|no\.?|number)?|inv\s*#?)\s*[:#-]?\s*([A-Z0-9][A-Z0-9-]{2,24})/i);
  const poNumber = pickMatch(/(?:P\.?O\.?\s*(?:#|no\.?|number)?|purchase\s+order)\s*[:#-]?\s*([A-Z0-9-]{2,24})/i);
  const issueDate = pickMatch(/(?:invoice\s+date|issue\s+date|date)\s*[:#-]?\s*([A-Za-z]{3,9}\s+\d{1,2},?\s+\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/i);
  const dueDate = pickMatch(/(?:due\s+date|payment\s+due)\s*[:#-]?\s*([A-Za-z]{3,9}\s+\d{1,2},?\s+\d{2,4}|\d{4}-\d{2}-\d{2}|\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/i);
  const subtotal = pickMatch(/subtotal\s*[:#-]?\s*([$€£¥]?\s*[0-9,]+\.\d{2})/i);
  const tax = pickMatch(/(?:tax|vat|gst)\s*(?:\([^)]+\))?\s*[:#-]?\s*([$€£¥]?\s*[0-9,]+\.\d{2})/i);
  const total = pickMatch(/(?:\bamount\s+due|\bgrand\s+total|\bbalance\s+due|\btotal(?:\s+due)?)\s*[:#-]?\s*([$€£¥]?\s*[0-9,]+\.\d{2})/i);
  const vendorOrRecipient = pickMatch(/(?:bill\s+to|billed\s+to|customer|client|from|vendor)\s*[:#-]?\s*([A-Za-z0-9][A-Za-z0-9\s.,&'-]{2,48})/i);

  const currencySource = total || subtotal || allLines.map((l) => l.text).join(' ');
  const currency = currencySource.includes('€')
    ? 'EUR'
    : currencySource.includes('£')
    ? 'GBP'
    : currencySource.includes('¥')
    ? 'JPY'
    : currencySource.includes('$')
    ? 'USD'
    : undefined;

    await loadingTask.destroy();

    return {
      fileName: safeName,
      pagesScanned: targetPages.length,
      tables,
      invoice: {
        detected: Boolean(invoiceNumber || total || subtotal || poNumber || dueDate),
        invoiceNumber,
        poNumber,
        issueDate,
        dueDate,
        currency,
        subtotal,
        tax,
        total,
        vendorOrRecipient,
        keyValuePairs,
      },
      durationMs: Date.now() - startTime,
    };
  } finally {
    restoreWorker();
  }
}

// ============================================================================
// 3. PASSWORD ENCRYPTION & PERMISSIONS LOCKER (GHOSTSCRIPT PDFWRITE)
// ============================================================================

export interface EncryptPdfOptions {
  userPassword?: string;
  ownerPassword: string;
  allowPrint?: boolean;
  allowCopy?: boolean;
  allowModify?: boolean;
  allowAnnotations?: boolean;
  outputFileName?: string;
}

export interface EncryptPdfResult extends ConvertResult {
  sourceFileName: string;
  encrypted: true;
  hasUserPassword: boolean;
  permissions: {
    allowPrint: boolean;
    allowCopy: boolean;
    allowModify: boolean;
    allowAnnotations: boolean;
    bitmask: number;
  };
}

export async function encryptPdfDocument(
  sourceFileName: string,
  options: EncryptPdfOptions
): Promise<EncryptPdfResult> {
  const startTime = Date.now();
  const { safeName, fullPath, buf } = await readOutputPdfBuffer(sourceFileName);

  const ownerPassword = (options.ownerPassword || '').trim();
  const userPassword = (options.userPassword || '').trim();

  if (!ownerPassword) {
    throw new Error('An Owner Password is required to enforce PDF permissions and encryption.');
  }
  if (ownerPassword.length < 4 || (userPassword && userPassword.length < 4)) {
    throw new Error('Passwords must be at least 4 characters long.');
  }
  if (userPassword && userPassword === ownerPassword) {
    throw new Error('Owner Password must differ from User Open Password for Ghostscript PDF security.');
  }

  // Inspect pre-encrypted doc for accurate page count & metrics fallback
  let prePages = 1;
  let preMetrics: ReturnType<typeof extractPageMetricsFromDoc> | undefined;
  try {
    const preDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
    prePages = preDoc.getPageCount();
    preMetrics = extractPageMetricsFromDoc(preDoc);
  } catch {
    // ignore
  }

  const allowPrint = options.allowPrint !== false;
  const allowCopy = options.allowCopy === true;
  const allowModify = options.allowModify === true;
  const allowAnnotations = options.allowAnnotations === true;

  // Compute standard PDF Revision 3 /P signed 32-bit permissions integer
  let pMask = -3904; // base reserved bits with all optional freedoms cleared
  if (allowPrint) pMask |= 4 | 2048; // Low & High res print
  if (allowModify) pMask |= 8 | 1024; // Modify contents & assemble document
  if (allowCopy) pMask |= 16 | 512; // Copy & extract for accessibility
  if (allowAnnotations) pMask |= 32 | 256; // Modify annotations & fill form fields

  const baseSlug = sanitizeBaseName(options.outputFileName || safeName.replace(/\.pdf$/i, ''), 'document');
  const suffixTag = crypto.randomUUID().slice(0, 6);
  const outFileName = baseSlug.endsWith('_locked')
    ? `${baseSlug}_${suffixTag}.pdf`
    : `${baseSlug}_locked_${suffixTag}.pdf`;
  const outPath = path.join(OUTPUT_DIR, outFileName);

  const gsArgs = [
    '-sDEVICE=pdfwrite',
    '-dNOPAUSE',
    '-dBATCH',
    '-dQUIET',
    '-dCompatibilityLevel=1.4',
    '-dEncryptionR=3',
    '-dKeyLength=128',
    `-sOwnerPassword=${ownerPassword}`,
    ...(userPassword ? [`-sUserPassword=${userPassword}`] : []),
    `-dPermissions=${pMask}`,
    `-sOutputFile=${outPath}`,
    fullPath,
  ];

  await execFileAsync('gs', gsArgs, { timeout: 60000 });

  const outBuf = await fs.readFile(outPath);

  return {
    sourceFileName: safeName,
    encrypted: true,
    hasUserPassword: Boolean(userPassword),
    permissions: {
      allowPrint,
      allowCopy,
      allowModify,
      allowAnnotations,
      bitmask: pMask,
    },
    pdfPath: outPath,
    fileName: outFileName,
    pages: prePages,
    fileSize: outBuf.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outFileName}`,
    pageMetrics: preMetrics,
  };
}

// ============================================================================
// 4. PRINT PREFLIGHT & FONT/DPI INSPECTOR + LIVE COMPRESSION ESTIMATOR
// ============================================================================

export interface PreflightFontInfo {
  name: string;
  subtype: string;
  embedded: boolean;
  isStandard14: boolean;
  pages: number[];
}

export interface PreflightImageInfo {
  pageNumber: number;
  name: string;
  widthPx: number;
  heightPx: number;
  effectiveDpi: number | null;
  colorSpace: string;
  streamBytes: number;
  severity: 'ok' | 'warning' | 'critical';
}

export interface PreflightBoxInfo {
  pageNumber: number;
  widthMm: number;
  heightMm: number;
  hasBleedBox: boolean;
  hasTrimBox: boolean;
  bleedMarginMm: number;
}

export interface CompressionEstimateTier {
  level: 'high' | 'balanced' | 'small';
  label: string;
  estimatedBytes: number;
  savedBytes: number;
  savedPercent: number;
  note: string;
}

export interface PdfPreflightReport {
  fileName: string;
  pages: number;
  fileSizeBytes: number;
  summary: {
    status: 'pass' | 'warn' | 'fail';
    totalFonts: number;
    unembeddedFonts: number;
    totalImages: number;
    lowDpiImages: number;
    criticalDpiImages: number;
    rgbObjectsDetected: boolean;
    hasTrimBleedBoxes: boolean;
  };
  fonts: PreflightFontInfo[];
  images: PreflightImageInfo[];
  boxes: PreflightBoxInfo[];
  colorSpaces: string[];
  compressionEstimates: CompressionEstimateTier[];
  durationMs: number;
}

const STANDARD_14_NAMES = new Set([
  'Courier',
  'Courier-Bold',
  'Courier-Oblique',
  'Courier-BoldOblique',
  'Helvetica',
  'Helvetica-Bold',
  'Helvetica-Oblique',
  'Helvetica-BoldOblique',
  'Times-Roman',
  'Times-Bold',
  'Times-Italic',
  'Times-BoldItalic',
  'Symbol',
  'ZapfDingbats',
]);

export function computeCompressionEstimates(
  totalBytes: number,
  totalImageStreamBytes: number
): CompressionEstimateTier[] {
  const safeTotal = Math.max(1024, totalBytes);
  const safeImg = Math.min(safeTotal * 0.88, Math.max(0, totalImageStreamBytes));
  const nonImg = safeTotal - safeImg;

  // Realistic structural compression savings + image JPEG/downsampling curve
  const balancedEst = Math.round(nonImg * 0.94 + safeImg * 0.56);
  const smallEst = Math.round(nonImg * 0.86 + safeImg * 0.28);

  const makeTier = (
    level: 'high' | 'balanced' | 'small',
    label: string,
    est: number,
    note: string
  ): CompressionEstimateTier => {
    const clamped = Math.max(800, Math.min(safeTotal, est));
    const saved = Math.max(0, safeTotal - clamped);
    const pct = Math.round((saved / safeTotal) * 100);
    return { level, label, estimatedBytes: clamped, savedBytes: saved, savedPercent: pct, note };
  };

  return [
    makeTier('high', 'High Quality (Lossless)', safeTotal, '100% original image resolution & streams'),
    makeTier(
      'balanced',
      'Balanced (1200px · 80% JPEG)',
      balancedEst,
      'Web-optimal image downsampling + lossless vector text'
    ),
    makeTier(
      'small',
      'Small Size (Object Streams)',
      smallEst,
      'Aggressive image compression + compact PDF object streams'
    ),
  ];
}

export async function inspectPdfPreflight(fileName: string): Promise<PdfPreflightReport> {
  const startTime = Date.now();
  const { safeName, buf } = await readOutputPdfBuffer(fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();

  const fontMap = new Map<string, PreflightFontInfo>();
  const images: PreflightImageInfo[] = [];
  const boxes: PreflightBoxInfo[] = [];
  const colorSpaceSet = new Set<string>();
  let totalImageBytes = 0;

  for (let i = 0; i < pages.length; i++) {
    const pageNum = i + 1;
    const page = pages[i];
    const mediaBox = page.getMediaBox();
    const trimBox = page.getTrimBox();
    const bleedBox = page.getBleedBox();

    const rawBleed = page.node.lookupMaybe(PDFName.of('BleedBox'), PDFArray);
    const rawTrim = page.node.lookupMaybe(PDFName.of('TrimBox'), PDFArray);
    const bleedMarginPt = Math.max(
      0,
      ((bleedBox?.width || mediaBox.width) - (trimBox?.width || mediaBox.width)) / 2
    );

    boxes.push({
      pageNumber: pageNum,
      widthMm: Number(((mediaBox.width * 25.4) / 72).toFixed(1)),
      heightMm: Number(((mediaBox.height * 25.4) / 72).toFixed(1)),
      hasBleedBox: Boolean(rawBleed),
      hasTrimBox: Boolean(rawTrim),
      bleedMarginMm: Number(((bleedMarginPt * 25.4) / 72).toFixed(2)),
    });

    const resources = page.node.lookupMaybe(PDFName.of('Resources'), PDFDict);
    if (!resources) continue;

    // 1. Inspect Fonts
    const fontDict = resources.lookupMaybe(PDFName.of('Font'), PDFDict);
    if (fontDict) {
      for (const [, val] of fontDict.entries()) {
        const fObj = pdfDoc.context.lookupMaybe(val, PDFDict);
        if (!fObj) continue;
        const baseFontObj = fObj.get(PDFName.of('BaseFont'));
        const baseFontName = baseFontObj instanceof PDFName ? baseFontObj.decodeText() : 'EmbeddedFont';
        const cleanFontName = baseFontName.replace(/^[A-Z]{6}\+/, '');
        const subtypeObj = fObj.get(PDFName.of('Subtype'));
        const subtype = subtypeObj instanceof PDFName ? subtypeObj.decodeText() : 'Font';
        const isStd14 = STANDARD_14_NAMES.has(cleanFontName);

        let embedded = false;
        const descriptor = fObj.lookupMaybe(PDFName.of('FontDescriptor'), PDFDict);
        if (descriptor) {
          embedded = Boolean(
            descriptor.get(PDFName.of('FontFile')) ||
              descriptor.get(PDFName.of('FontFile2')) ||
              descriptor.get(PDFName.of('FontFile3'))
          );
        } else if (subtype === 'Type0') {
          const descArr = fObj.lookupMaybe(PDFName.of('DescendantFonts'), PDFArray);
          if (descArr && descArr.size() > 0) {
            const firstDesc = descArr.lookupMaybe(0, PDFDict);
            const fd2 = firstDesc?.lookupMaybe(PDFName.of('FontDescriptor'), PDFDict);
            if (fd2) {
              embedded = Boolean(
                fd2.get(PDFName.of('FontFile')) ||
                  fd2.get(PDFName.of('FontFile2')) ||
                  fd2.get(PDFName.of('FontFile3'))
              );
            }
          }
        } else if (subtype === 'Type3') {
          embedded = true;
        }

        const key = `${cleanFontName}|${subtype}|${embedded}`;
        const existing = fontMap.get(key);
        if (existing) {
          if (!existing.pages.includes(pageNum)) existing.pages.push(pageNum);
        } else {
          fontMap.set(key, {
            name: cleanFontName,
            subtype,
            embedded,
            isStandard14: isStd14,
            pages: [pageNum],
          });
        }
      }
    }

    // 2. Inspect Image XObjects
    const xObjDict = resources.lookupMaybe(PDFName.of('XObject'), PDFDict);
    if (xObjDict) {
      for (const [keyName, val] of xObjDict.entries()) {
        const looked = pdfDoc.context.lookup(val);
        if (!(looked instanceof PDFRawStream) && !(looked instanceof PDFStream)) continue;
        const dict = looked.dict;
        const sub = dict.get(PDFName.of('Subtype'));
        if (!(sub instanceof PDFName) || sub.decodeText() !== 'Image') continue;

        const wObj = dict.get(PDFName.of('Width'));
        const hObj = dict.get(PDFName.of('Height'));
        const wPx = wObj instanceof PDFNumber ? wObj.asNumber() : 0;
        const hPx = hObj instanceof PDFNumber ? hObj.asNumber() : 0;

        let colorSpace = 'Unknown';
        const csRaw = dict.get(PDFName.of('ColorSpace'));
        if (csRaw instanceof PDFName) {
          colorSpace = csRaw.decodeText();
        } else if (csRaw instanceof PDFArray && csRaw.size() > 0) {
          const first = csRaw.get(0);
          colorSpace = first instanceof PDFName ? first.decodeText() : 'ICCBased';
        }
        colorSpaceSet.add(colorSpace);

        const streamBytes =
          looked instanceof PDFRawStream ? looked.contents.length : looked.getContentsSize?.() || 0;
        totalImageBytes += streamBytes;

        // Estimate rendered effective DPI against 65% of page width conservatively if CTM unknown
        const estDisplayInches = Math.max(0.5, (mediaBox.width / 72) * 0.65);
        const effectiveDpi = wPx > 0 ? Math.round(wPx / estDisplayInches) : null;
        const severity: PreflightImageInfo['severity'] =
          effectiveDpi !== null && effectiveDpi < 72
            ? 'critical'
            : effectiveDpi !== null && effectiveDpi < 150
            ? 'warning'
            : 'ok';

        images.push({
          pageNumber: pageNum,
          name: keyName.decodeText(),
          widthPx: wPx,
          heightPx: hPx,
          effectiveDpi,
          colorSpace,
          streamBytes,
          severity,
        });
      }
    }
  }

  const fonts = Array.from(fontMap.values());
  const unembeddedFonts = fonts.filter((f) => !f.embedded && !f.isStandard14).length;
  const lowDpiImages = images.filter((img) => img.severity === 'warning').length;
  const criticalDpiImages = images.filter((img) => img.severity === 'critical').length;
  const hasTrimBleedBoxes = boxes.some((b) => b.hasBleedBox && b.hasTrimBox);
  const rgbObjectsDetected = Array.from(colorSpaceSet).some((cs) => cs.toLowerCase().includes('rgb'));

  const status: 'pass' | 'warn' | 'fail' =
    criticalDpiImages > 0 || unembeddedFonts > 0
      ? 'fail'
      : lowDpiImages > 0
      ? 'warn'
      : 'pass';

  return {
    fileName: safeName,
    pages: pages.length,
    fileSizeBytes: buf.length,
    summary: {
      status,
      totalFonts: fonts.length,
      unembeddedFonts,
      totalImages: images.length,
      lowDpiImages,
      criticalDpiImages,
      rgbObjectsDetected,
      hasTrimBleedBoxes,
    },
    fonts,
    images,
    boxes,
    colorSpaces: Array.from(colorSpaceSet),
    compressionEstimates: computeCompressionEstimates(buf.length, totalImageBytes),
    durationMs: Date.now() - startTime,
  };
}

// ============================================================================
// 5. PDF EMBEDDED FILE ATTACHMENTS (/EmbeddedFiles)
// ============================================================================

export interface PdfAttachmentInfo {
  name: string;
  mimeType: string;
  description: string;
  sizeBytes: number;
  creationDate?: string;
  modificationDate?: string;
}

export interface EmbedAttachmentInput {
  name: string;
  mimeType?: string;
  description?: string;
  base64Content: string;
}

function decodePdfTextObj(val: unknown): string {
  if (val instanceof PDFString || val instanceof PDFHexString) {
    return val.decodeText();
  }
  if (val instanceof PDFName) {
    return val.decodeText();
  }
  return '';
}

function collectEmbeddedFileSpecs(
  pdfDoc: PDFDocument,
  node: PDFDict,
  results: Array<{ name: string; fileSpec: PDFDict }>
) {
  const namesArr = node.lookupMaybe(PDFName.of('Names'), PDFArray);
  if (namesArr) {
    for (let i = 0; i + 1 < namesArr.size(); i += 2) {
      const nameStr = decodePdfTextObj(namesArr.get(i));
      const spec = namesArr.lookupMaybe(i + 1, PDFDict);
      if (spec) {
        results.push({ name: nameStr || decodePdfTextObj(spec.get(PDFName.of('F'))) || 'attachment', fileSpec: spec });
      }
    }
  }
  const kidsArr = node.lookupMaybe(PDFName.of('Kids'), PDFArray);
  if (kidsArr) {
    for (let i = 0; i < kidsArr.size(); i++) {
      const kid = kidsArr.lookupMaybe(i, PDFDict);
      if (kid) collectEmbeddedFileSpecs(pdfDoc, kid, results);
    }
  }
}

export async function listPdfAttachments(fileName: string): Promise<PdfAttachmentInfo[]> {
  const { buf } = await readOutputPdfBuffer(fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const namesDict = pdfDoc.catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
  if (!namesDict) return [];
  const efTree = namesDict.lookupMaybe(PDFName.of('EmbeddedFiles'), PDFDict);
  if (!efTree) return [];

  const specs: Array<{ name: string; fileSpec: PDFDict }> = [];
  collectEmbeddedFileSpecs(pdfDoc, efTree, specs);

  return specs.map(({ name, fileSpec }) => {
    const efDict = fileSpec.lookupMaybe(PDFName.of('EF'), PDFDict);
    const streamObj = efDict ? pdfDoc.context.lookup(efDict.get(PDFName.of('F'))) : undefined;
    const rawStream = streamObj instanceof PDFRawStream ? streamObj : undefined;
    let sizeBytes = rawStream ? rawStream.contents.length : 0;
    if (rawStream) {
      try {
        sizeBytes = decodePDFRawStream(rawStream).decode().length;
      } catch {
        // fallback to raw stream length
      }
    }
    const subtypeObj = rawStream?.dict.get(PDFName.of('Subtype'));
    const mimeType =
      subtypeObj instanceof PDFName ? subtypeObj.decodeText().replace(/#2F/gi, '/') : 'application/octet-stream';
    const description = decodePdfTextObj(fileSpec.get(PDFName.of('Desc')));
    const params = rawStream?.dict.lookupMaybe(PDFName.of('Params'), PDFDict);

    return {
      name: decodePdfTextObj(fileSpec.get(PDFName.of('UF'))) || decodePdfTextObj(fileSpec.get(PDFName.of('F'))) || name,
      mimeType,
      description,
      sizeBytes,
      creationDate: params ? decodePdfTextObj(params.get(PDFName.of('CreationDate'))) || undefined : undefined,
      modificationDate: params ? decodePdfTextObj(params.get(PDFName.of('ModDate'))) || undefined : undefined,
    };
  });
}

export async function extractPdfAttachmentBytes(
  fileName: string,
  attachmentName: string
): Promise<{ name: string; mimeType: string; bytes: Buffer }> {
  const { buf } = await readOutputPdfBuffer(fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const namesDict = pdfDoc.catalog.lookupMaybe(PDFName.of('Names'), PDFDict);
  const efTree = namesDict?.lookupMaybe(PDFName.of('EmbeddedFiles'), PDFDict);
  if (!efTree) throw new Error('This PDF contains no embedded file attachments.');

  const specs: Array<{ name: string; fileSpec: PDFDict }> = [];
  collectEmbeddedFileSpecs(pdfDoc, efTree, specs);

  const target = path.basename(attachmentName);
  const found = specs.find((s) => {
    const resolvedName =
      decodePdfTextObj(s.fileSpec.get(PDFName.of('UF'))) ||
      decodePdfTextObj(s.fileSpec.get(PDFName.of('F'))) ||
      s.name;
    return resolvedName === attachmentName || resolvedName === target || s.name === attachmentName;
  });
  if (!found) {
    throw new Error(`Attachment "${attachmentName}" was not found in ${fileName}.`);
  }

  const efDict = found.fileSpec.lookupMaybe(PDFName.of('EF'), PDFDict);
  const streamObj = efDict ? pdfDoc.context.lookup(efDict.get(PDFName.of('F'))) : undefined;
  if (!(streamObj instanceof PDFRawStream)) {
    throw new Error(`Attachment stream for "${attachmentName}" could not be read.`);
  }

  const subtypeObj = streamObj.dict.get(PDFName.of('Subtype'));
  const mimeType =
    subtypeObj instanceof PDFName ? subtypeObj.decodeText().replace(/#2F/gi, '/') : 'application/octet-stream';

  let decodedBytes: Buffer;
  try {
    decodedBytes = Buffer.from(decodePDFRawStream(streamObj).decode());
  } catch {
    decodedBytes = Buffer.from(streamObj.contents);
  }

  return {
    name: path.basename(attachmentName),
    mimeType,
    bytes: decodedBytes,
  };
}

export async function embedFilesInPdf(
  sourceFileName: string,
  attachments: EmbedAttachmentInput[],
  outputFileName?: string
): Promise<ConvertResult & { sourceFileName: string; attachedCount: number; attachments: PdfAttachmentInfo[] }> {
  const startTime = Date.now();
  const { safeName, buf } = await readOutputPdfBuffer(sourceFileName);
  const items = Array.isArray(attachments) ? attachments : [];
  if (items.length === 0) {
    throw new Error('Provide at least one file to embed into the PDF.');
  }

  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const now = new Date();

  for (const item of items) {
    const cleanName = path.basename((item.name || '').trim()) || `attachment_${Date.now()}.txt`;
    const cleanB64 = (item.base64Content || '').replace(/^data:[^;]+;base64,/i, '');
    const bytes = Buffer.from(cleanB64, 'base64');
    await pdfDoc.attach(bytes, cleanName, {
      mimeType: item.mimeType || 'application/octet-stream',
      description: item.description || `Embedded by HTML2PDF Studio`,
      creationDate: now,
      modificationDate: now,
    });
  }

  const outBytes = await pdfDoc.save();
  const outBuf = Buffer.from(outBytes);
  const baseSlug = sanitizeBaseName(outputFileName || safeName.replace(/\.pdf$/i, ''), 'document');
  const outName = `${baseSlug}_attached_${crypto.randomUUID().slice(0, 6)}.pdf`;
  const outPath = path.join(OUTPUT_DIR, outName);
  await fs.writeFile(outPath, outBuf);

  const attachedList = await listPdfAttachments(outName);
  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(outBuf);

  return {
    sourceFileName: safeName,
    attachedCount: items.length,
    attachments: attachedList,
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
// 6. BOOKLET COVER & SPINE CALCULATOR + PRINT-READY COVER GENERATOR
// ============================================================================

export interface PaperStockPreset {
  id: string;
  label: string;
  caliperMm: number;
  gsm: number;
}

export const PAPER_STOCK_PRESETS: PaperStockPreset[] = [
  { id: '80-uncoated', label: '80 gsm Uncoated Offset', caliperMm: 0.105, gsm: 80 },
  { id: '100-uncoated', label: '100 gsm Uncoated Book', caliperMm: 0.125, gsm: 100 },
  { id: '115-gloss', label: '115 gsm Gloss Art', caliperMm: 0.092, gsm: 115 },
  { id: '130-silk', label: '130 gsm Silk Matte', caliperMm: 0.112, gsm: 130 },
  { id: '160-cardstock', label: '160 gsm Heavy Editorial', caliperMm: 0.175, gsm: 160 },
];

export interface BookletCoverCalcInput {
  trimWidthMm: number;
  trimHeightMm: number;
  pageCount: number;
  paperStockId?: string;
  customCaliperMm?: number;
  bleedMm?: number;
  bindingType?: 'perfect-bound' | 'saddle-stitch';
  title?: string;
  subtitle?: string;
  author?: string;
  spineText?: string;
  backBlurb?: string;
  accentColor?: string;
  includeGuides?: boolean;
  outputFileName?: string;
}

export interface BookletCoverSpecs {
  trimWidthMm: number;
  trimHeightMm: number;
  pageCount: number;
  sheetCount: number;
  caliperMm: number;
  spineWidthMm: number;
  bleedMm: number;
  totalWidthMm: number;
  totalHeightMm: number;
  hingeLineLeftMm: number;
  hingeLineRightMm: number;
  safeMarginMm: number;
  recommendedCreepMm: number;
  bindingType: 'perfect-bound' | 'saddle-stitch';
}

export function calculateBookletCoverSpecs(input: BookletCoverCalcInput): BookletCoverSpecs {
  const trimW = Math.max(80, Math.min(450, Number(input.trimWidthMm) || 148));
  const trimH = Math.max(100, Math.min(600, Number(input.trimHeightMm) || 210));
  const pageCount = Math.max(4, Math.min(2000, Math.round(Number(input.pageCount) || 80)));
  const bleedMm = Math.max(0, Math.min(15, Number(input.bleedMm ?? 3)));
  const stock = PAPER_STOCK_PRESETS.find((s) => s.id === input.paperStockId);
  const caliperMm = Math.max(
    0.04,
    Math.min(1.0, Number(input.customCaliperMm) || stock?.caliperMm || 0.105)
  );
  const bindingType = input.bindingType === 'saddle-stitch' ? 'saddle-stitch' : 'perfect-bound';

  const sheetCount = Math.ceil(pageCount / 2);
  const coverAllowance = bindingType === 'perfect-bound' ? 0.5 : 0.25;
  const spineWidthMm = Number((sheetCount * caliperMm + coverAllowance).toFixed(2));
  const totalWidthMm = Number((2 * trimW + spineWidthMm + 2 * bleedMm).toFixed(2));
  const totalHeightMm = Number((trimH + 2 * bleedMm).toFixed(2));
  const hingeLineLeftMm = Number((bleedMm + trimW).toFixed(2));
  const hingeLineRightMm = Number((bleedMm + trimW + spineWidthMm).toFixed(2));
  const safeMarginMm = 8;
  const recommendedCreepMm =
    bindingType === 'saddle-stitch'
      ? Number(((pageCount / 4) * caliperMm * 0.5).toFixed(2))
      : 0;

  return {
    trimWidthMm: trimW,
    trimHeightMm: trimH,
    pageCount,
    sheetCount,
    caliperMm,
    spineWidthMm,
    bleedMm,
    totalWidthMm,
    totalHeightMm,
    hingeLineLeftMm,
    hingeLineRightMm,
    safeMarginMm,
    recommendedCreepMm,
    bindingType,
  };
}

export async function generateBookletCoverPdf(
  input: BookletCoverCalcInput
): Promise<{ specs: BookletCoverSpecs; pdfResult: ConvertResult }> {
  const specs = calculateBookletCoverSpecs(input);
  const accent = /^#[0-9a-fA-F]{3,8}$/.test((input.accentColor || '').trim())
    ? input.accentColor!.trim()
    : '#1d4ed8';
  const title = escapeHtml(input.title || 'Annual Technical Monograph');
  const subtitle = escapeHtml(input.subtitle || 'Design Systems, Production & Print Architecture');
  const author = escapeHtml(input.author || 'HTML2PDF Publishing Press');
  const spineLabel = escapeHtml(input.spineText || input.title || 'ANNUAL MONOGRAPH');
  const backBlurb = escapeHtml(
    input.backBlurb ||
      'Prepared for commercial offset and digital print workflows. Includes calibrated trim dimensions, bleed allowance, and optical spine typography.'
  );
  const showGuides = input.includeGuides !== false;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>
  @page { size: ${specs.totalWidthMm}mm ${specs.totalHeightMm}mm; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${specs.totalWidthMm}mm;
    height: ${specs.totalHeightMm}mm;
    font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif;
    background: #0f172a;
    color: #f8fafc;
    overflow: hidden;
  }
  .wrap {
    position: relative;
    width: ${specs.totalWidthMm}mm;
    height: ${specs.totalHeightMm}mm;
    display: flex;
  }
  .panel-back {
    width: ${specs.bleedMm + specs.trimWidthMm}mm;
    height: 100%;
    padding: ${specs.bleedMm + 16}mm ${14}mm ${specs.bleedMm + 14}mm ${specs.bleedMm + 14}mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: #111827;
  }
  .panel-spine {
    width: ${specs.spineWidthMm}mm;
    height: 100%;
    background: ${accent};
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
    overflow: hidden;
  }
  .spine-text {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    white-space: nowrap;
    font-size: ${Math.max(6, Math.min(12, specs.spineWidthMm * 0.65)).toFixed(1)}pt;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #ffffff;
  }
  .panel-front {
    width: ${specs.trimWidthMm + specs.bleedMm}mm;
    height: 100%;
    padding: ${specs.bleedMm + 18}mm ${specs.bleedMm + 16}mm ${specs.bleedMm + 16}mm 16mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: linear-gradient(155deg, #0f172a 0%, #1e293b 65%, #0f172a 100%);
    position: relative;
  }
  .accent-bar { width: 22mm; height: 2.2mm; background: ${accent}; margin-bottom: 8mm; }
  .title { font-size: 24pt; line-height: 1.12; font-weight: 800; letter-spacing: -0.02em; color: #ffffff; }
  .subtitle { margin-top: 5mm; font-size: 11pt; line-height: 1.45; color: #cbd5e1; max-width: 90%; }
  .author { font-size: 10pt; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #94a3b8; }
  .blurb { font-size: 9.5pt; line-height: 1.55; color: #cbd5e1; }
  .spec-badge {
    display: inline-block;
    padding: 2.5mm 3.5mm;
    border: 0.3mm solid #334155;
    border-radius: 1.5mm;
    font-family: monospace;
    font-size: 7.5pt;
    color: #94a3b8;
  }
  ${
    showGuides
      ? `
  .guide-bleed {
    position: absolute;
    inset: ${specs.bleedMm}mm;
    border: 0.25mm dashed rgba(56, 189, 248, 0.55);
    pointer-events: none;
  }
  .guide-hinge-l {
    position: absolute;
    top: 0; bottom: 0;
    left: ${specs.hingeLineLeftMm}mm;
    border-left: 0.25mm dashed rgba(250, 204, 21, 0.7);
    pointer-events: none;
  }
  .guide-hinge-r {
    position: absolute;
    top: 0; bottom: 0;
    left: ${specs.hingeLineRightMm}mm;
    border-left: 0.25mm dashed rgba(250, 204, 21, 0.7);
    pointer-events: none;
  }`
      : ''
  }
</style>
</head>
<body>
  <div class="wrap">
    <div class="panel-back">
      <div>
        <div class="accent-bar" style="width:12mm;height:1.5mm;margin-bottom:5mm;"></div>
        <p class="blurb">${backBlurb}</p>
      </div>
      <div class="spec-badge">
        TRIM ${specs.trimWidthMm}×${specs.trimHeightMm}mm • SPINE ${specs.spineWidthMm}mm • BLEED ${specs.bleedMm}mm • ${specs.pageCount}pp
      </div>
    </div>
    <div class="panel-spine">
      ${specs.spineWidthMm >= 4.5 ? `<div class="spine-text">${spineLabel}</div>` : ''}
    </div>
    <div class="panel-front">
      <div>
        <div class="accent-bar"></div>
        <h1 class="title">${title}</h1>
        <p class="subtitle">${subtitle}</p>
      </div>
      <div class="author">${author}</div>
    </div>
    ${showGuides ? '<div class="guide-bleed"></div><div class="guide-hinge-l"></div><div class="guide-hinge-r"></div>' : ''}
  </div>
</body>
</html>`;

  const outBase = sanitizeBaseName(
    input.outputFileName || `${input.title || 'booklet'}_cover_${specs.trimWidthMm}x${specs.trimHeightMm}`,
    'booklet_cover'
  );

  const pdfResult = await convert(
    { html },
    {
      pageSize: {
        width: `${specs.totalWidthMm}mm`,
        height: `${specs.totalHeightMm}mm`,
      },
      margins: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
      background: true,
      metadata: {
        title: `${input.title || 'Booklet Cover'} (Spine ${specs.spineWidthMm}mm)`,
        author: input.author || 'HTML2PDF Studio',
        subject: `Print Cover Wrap ${specs.totalWidthMm}x${specs.totalHeightMm}mm`,
      },
      outputFileName: outBase,
    },
    'convert'
  );

  return { specs, pdfResult };
}
