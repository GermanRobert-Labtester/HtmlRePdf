/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import path from 'node:path';
import fs from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import {
  PDFDocument,
  PDFName,
  PDFArray,
  PDFDict,
  PDFHexString,
  PDFRef,
  StandardFonts,
  degrees,
  rgb,
} from 'pdf-lib';
import { extractText } from 'unpdf';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import { createRenderPage } from './browser.ts';
import { resolveDataDirs } from './linux.ts';
import {
  ConvertResult,
  PdfMetadata,
  PdfPageMetric,
  PdfPageText,
  analyzePdfChapters,
  extractPageMetricsFromDoc,
  parsePageRangeExpression,
} from './converter.ts';

const require = createRequire(import.meta.url);
pdfjsLib.GlobalWorkerOptions.workerSrc = pathToFileURL(
  require.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs')
).href;

const { outputDir: OUTPUT_DIR } = resolveDataDirs();
if (!existsSync(OUTPUT_DIR)) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

function sanitizeStudioBaseName(raw: string, fallback = 'document'): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

function stripWorkflowSuffix(fileName: string): string {
  return fileName
    .replace(/\.pdf$/i, '')
    .replace(
      /_(reordered|cropped|annotated|extracted(?:_p[0-9-]+)?|redacted|outlined|optimized|watermarked|scrubbed|nup)_[0-9T-]+Z_[a-f0-9]+$/i,
      ''
    );
}

function parseHexRgb(hex: string, fallback: [number, number, number] = [0.2, 0.25, 0.35]) {
  const cleaned = (hex || '').trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return rgb(fallback[0], fallback[1], fallback[2]);
  }
  const r = parseInt(cleaned.slice(0, 2), 16) / 255;
  const g = parseInt(cleaned.slice(2, 4), 16) / 255;
  const b = parseInt(cleaned.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

function preserveBasicMetadata(sourceDoc: PDFDocument, targetDoc: PDFDocument, fallbackProducer: string) {
  const title = sourceDoc.getTitle();
  if (title) targetDoc.setTitle(title);
  const author = sourceDoc.getAuthor();
  if (author) targetDoc.setAuthor(author);
  const subject = sourceDoc.getSubject();
  if (subject) targetDoc.setSubject(subject);
  const keywords = sourceDoc.getKeywords();
  if (keywords) {
    targetDoc.setKeywords(Array.isArray(keywords) ? keywords : [keywords]);
  }
  targetDoc.setProducer(sourceDoc.getProducer() || fallbackProducer);
  targetDoc.setModificationDate(new Date());
}

async function readSourcePdfBuffer(sourceFileName: string): Promise<{ safeName: string; buf: Buffer }> {
  const safeName = path.basename((sourceFileName || '').trim());
  if (!safeName) {
    throw new Error('Source PDF fileName is required.');
  }
  const sourcePath = path.join(OUTPUT_DIR, safeName);
  try {
    const buf = await fs.readFile(sourcePath);
    return { safeName, buf };
  } catch {
    throw new Error(`Source PDF "${safeName}" not found in output directory.`);
  }
}

async function extractPageTextsSafe(pdfBuffer: Buffer, label: string): Promise<PdfPageText[] | undefined> {
  try {
    const { text } = await extractText(new Uint8Array(pdfBuffer));
    if (Array.isArray(text)) {
      return text.map((t, i) => ({ pageNumber: i + 1, text: t || '' }));
    }
    if (typeof text === 'string') {
      return [{ pageNumber: 1, text }];
    }
  } catch (err) {
    console.warn(`[${label}] Text extraction skipped:`, err);
  }
  return undefined;
}

async function persistOutputPdf(
  pdfBuffer: Buffer,
  baseSlug: string,
  suffix: string
): Promise<{ outFileName: string; pdfPath: string }> {
  const cleanSlug = sanitizeStudioBaseName(baseSlug, 'document');
  const shortId = crypto.randomUUID().slice(0, 8);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const finalStem = cleanSlug.toLowerCase().endsWith(`_${suffix.toLowerCase()}`)
    ? cleanSlug
    : `${cleanSlug}_${suffix}`;
  const outFileName = `${finalStem}_${timestamp}_${shortId}.pdf`;
  const pdfPath = path.join(OUTPUT_DIR, outFileName);
  await fs.writeFile(pdfPath, pdfBuffer);
  return { outFileName, pdfPath };
}

function readMetadataSnapshot(pdfDoc: PDFDocument): {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string;
  creator?: string;
  producer?: string;
} {
  const rawKeywords = pdfDoc.getKeywords() as unknown;
  const keywordsStr = Array.isArray(rawKeywords)
    ? rawKeywords.map((k) => String(k).trim()).filter(Boolean).join(', ')
    : typeof rawKeywords === 'string'
    ? rawKeywords.trim()
    : '';
  return {
    title: pdfDoc.getTitle() || undefined,
    author: pdfDoc.getAuthor() || undefined,
    subject: pdfDoc.getSubject() || undefined,
    keywords: keywordsStr || undefined,
    creator: pdfDoc.getCreator() || undefined,
    producer: pdfDoc.getProducer() || undefined,
  };
}

let cachedPdfJsWorkerModule: any = null;

async function withPdfJsNodeDoc<T>(buf: Buffer, fn: (doc: any) => Promise<T>): Promise<T> {
  if (!cachedPdfJsWorkerModule) {
    const workerUrl = pathToFileURL(require.resolve('pdfjs-dist/legacy/build/pdf.worker.mjs')).href;
    cachedPdfJsWorkerModule = await import(/* @vite-ignore */ workerUrl);
  }
  const prevWorker = (globalThis as any).pdfjsWorker;
  (globalThis as any).pdfjsWorker = cachedPdfJsWorkerModule;
  let doc: any = null;
  try {
    doc = await pdfjsLib.getDocument({
      data: new Uint8Array(buf),
      verbosity: 0,
      disableFontFace: true,
    } as any).promise;
    return await fn(doc);
  } finally {
    if (doc) {
      await doc.destroy?.().catch(() => {});
    }
    (globalThis as any).pdfjsWorker = prevWorker;
  }
}

/**
 * Renders specified 1-indexed PDF pages via headless Chromium + pdf.js into compressed PNG/JPEG images.
 * Optionally burns opaque black redaction masks onto the canvas before export.
 */
export async function renderPdfPagesViaChromium(
  pdfBuffer: Buffer,
  options: {
    pageNumbers: number[];
    dpi?: number;
    mimeType?: 'image/png' | 'image/jpeg';
    quality?: number;
    redactionsByPage?: Map<number, Array<{ x: number; y: number; width: number; height: number }>>;
  }
): Promise<Map<number, { bytes: Buffer; widthPt: number; heightPt: number }>> {
  const dpi = options.dpi || 150;
  const mimeType = options.mimeType || 'image/png';
  const quality = options.quality ?? 0.85;
  const scale = dpi / 72;

  const pdfJsPath = require.resolve('pdfjs-dist/legacy/build/pdf.min.mjs');
  const pdfWorkerPath = require.resolve('pdfjs-dist/legacy/build/pdf.worker.min.mjs');
  const [pdfJsBuf, pdfWorkerBuf] = await Promise.all([
    fs.readFile(pdfJsPath),
    fs.readFile(pdfWorkerPath),
  ]);

  const { page, cleanup } = await createRenderPage({
    viewport: { width: 1280, height: 960 },
    deviceScaleFactor: 1,
  });

  try {
    await page.route('https://pdf-studio.local/**', async (route) => {
      const reqUrl = route.request().url();
      if (reqUrl.endsWith('/index.html')) {
        return route.fulfill({
          status: 200,
          contentType: 'text/html; charset=utf-8',
          body: `<!doctype html><html><head><meta charset="utf-8"><script type="module">import * as pdfjs from 'https://pdf-studio.local/pdf.min.mjs'; pdfjs.GlobalWorkerOptions.workerSrc = 'https://pdf-studio.local/pdf.worker.min.mjs'; window.__pdfjs = pdfjs; window.__pdfjsReady = true;</script></head><body><canvas id="c"></canvas></body></html>`,
        });
      }
      if (reqUrl.endsWith('/pdf.min.mjs')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/javascript; charset=utf-8',
          body: pdfJsBuf,
        });
      }
      if (reqUrl.endsWith('/pdf.worker.min.mjs')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/javascript; charset=utf-8',
          body: pdfWorkerBuf,
        });
      }
      if (reqUrl.endsWith('/source.pdf')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/pdf',
          body: pdfBuffer,
        });
      }
      return route.abort();
    });

    await page.goto('https://pdf-studio.local/index.html', { waitUntil: 'load' });
    await page.waitForFunction(() => Boolean((window as any).__pdfjsReady), null, { timeout: 15000 });

    const serializedRedactions: Record<number, Array<{ x: number; y: number; width: number; height: number }>> = {};
    if (options.redactionsByPage) {
      for (const [pg, boxes] of options.redactionsByPage.entries()) {
        serializedRedactions[pg] = boxes;
      }
    }

    const rendered = await page.evaluate(
      async ({ pageNumbers, scaleVal, mime, qual, redactionMap }) => {
        const pdfjs: any = (window as any).__pdfjs;
        if (!pdfjs) throw new Error('pdf.js module failed to initialize');

        const resp = await fetch('https://pdf-studio.local/source.pdf');
        const arrBuf = await resp.arrayBuffer();
        const doc = await pdfjs.getDocument({ data: new Uint8Array(arrBuf), verbosity: 0 }).promise;

        const canvas = document.getElementById('c') as HTMLCanvasElement;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable');

        const outputs: Array<{ pageNumber: number; dataUrl: string; widthPt: number; heightPt: number }> = [];

        for (const pNum of pageNumbers) {
          const pdfPage = await doc.getPage(pNum);
          const unscaled = pdfPage.getViewport({ scale: 1 });
          const viewport = pdfPage.getViewport({ scale: scaleVal });

          canvas.width = Math.max(1, Math.round(viewport.width));
          canvas.height = Math.max(1, Math.round(viewport.height));

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          await pdfPage.render({ canvasContext: ctx, viewport }).promise;

          const masks = redactionMap[pNum] || [];
          if (masks.length > 0) {
            ctx.fillStyle = '#000000';
            for (const box of masks) {
              const rx = Math.max(0, box.x * canvas.width);
              const ry = Math.max(0, box.y * canvas.height);
              const rw = Math.max(2, box.width * canvas.width);
              const rh = Math.max(2, box.height * canvas.height);
              ctx.fillRect(rx, ry, rw, rh);
            }
          }

          outputs.push({
            pageNumber: pNum,
            dataUrl: canvas.toDataURL(mime, qual),
            widthPt: unscaled.width,
            heightPt: unscaled.height,
          });
        }

        if (typeof doc.destroy === 'function') {
          await doc.destroy();
        } else if (typeof doc.cleanup === 'function') {
          await doc.cleanup();
        }
        return outputs;
      },
      {
        pageNumbers: options.pageNumbers,
        scaleVal: scale,
        mime: mimeType,
        qual: quality,
        redactionMap: serializedRedactions,
      }
    );

    const map = new Map<number, { bytes: Buffer; widthPt: number; heightPt: number }>();
    for (const item of rendered) {
      const base64 = item.dataUrl.split(',')[1] || '';
      map.set(item.pageNumber, {
        bytes: Buffer.from(base64, 'base64'),
        widthPt: item.widthPt,
        heightPt: item.heightPt,
      });
    }
    return map;
  } finally {
    await cleanup();
  }
}

// ============================================================================
// 1. SMART REDACTION & PII SCRUBBER
// ============================================================================

export type PiiCategory = 'email' | 'phone' | 'ssn' | 'card' | 'ip' | 'custom' | 'manual';

export interface RedactionBoxInput {
  id?: string;
  pageNumber: number; // 1-indexed
  x: number; // normalized 0..1 from top-left
  y: number; // normalized 0..1 from top-left
  width: number; // normalized 0..1
  height: number; // normalized 0..1
  category?: PiiCategory;
  matchedText?: string;
}

export interface PiiScanMatch extends RedactionBoxInput {
  id: string;
  category: PiiCategory;
  matchedText: string;
  maskedPreview: string;
}

export interface ScanPiiOptions {
  categories?: PiiCategory[];
  customPattern?: string;
}

export interface RedactPdfOptions {
  boxes: RedactionBoxInput[];
  permanentBurnIn?: boolean;
  outputFileName?: string;
}

export interface RedactPdfResult extends ConvertResult {
  sourceFileName: string;
  redactedCount: number;
  redactedPages: number[];
  permanentBurnIn: boolean;
}

function maskPreviewString(raw: string, category: PiiCategory): string {
  const s = (raw || '').trim();
  if (s.length <= 4) return '****';
  if (category === 'email' && s.includes('@')) {
    const [local, domain] = s.split('@');
    return `${local.slice(0, 1)}***@${domain}`;
  }
  if (category === 'ssn' || category === 'card' || category === 'phone') {
    return `${'*'.repeat(Math.max(4, s.length - 4))}${s.slice(-4)}`;
  }
  return `${s.slice(0, 2)}***${s.slice(-2)}`;
}

function luhnValid(digitsOnly: string): boolean {
  if (digitsOnly.length < 13 || digitsOnly.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = digitsOnly.length - 1; i >= 0; i--) {
    let n = parseInt(digitsOnly[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

export async function scanPdfForPii(
  sourceFileName: string,
  options: ScanPiiOptions = {}
): Promise<{
  fileName: string;
  totalPages: number;
  matches: PiiScanMatch[];
  countsByCategory: Record<string, number>;
}> {
  const { safeName, buf } = await readSourcePdfBuffer(sourceFileName);
  const categories = new Set<PiiCategory>(
    options.categories && options.categories.length > 0
      ? options.categories
      : ['email', 'phone', 'ssn', 'card', 'ip']
  );

  const customTerm = (options.customPattern || '').trim();
  let customRegex: RegExp | null = null;
  if (customTerm) {
    const escaped = customTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    customRegex = new RegExp(escaped, 'gi');
  }

  const patterns: Array<{ category: PiiCategory; regex: RegExp; validate?: (m: string) => boolean }> = [];
  if (categories.has('email')) {
    patterns.push({
      category: 'email',
      regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    });
  }
  if (categories.has('ssn')) {
    patterns.push({
      category: 'ssn',
      regex: /\b(?!000|666|9\d\d)\d{3}[- ](?!00)\d{2}[- ](?!0000)\d{4}\b/g,
    });
  }
  if (categories.has('card')) {
    patterns.push({
      category: 'card',
      regex: /\b(?:\d[ -]*?){13,16}\b/g,
      validate: (m: string) => luhnValid(m.replace(/\D/g, '')),
    });
  }
  if (categories.has('phone')) {
    patterns.push({
      category: 'phone',
      regex: /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b/g,
    });
  }
  if (categories.has('ip')) {
    patterns.push({
      category: 'ip',
      regex: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|1?\d\d?)\b/g,
    });
  }
  if (customRegex) {
    patterns.push({
      category: 'custom',
      regex: customRegex,
    });
  }

  const matches: PiiScanMatch[] = [];
  const countsByCategory: Record<string, number> = {};

  return await withPdfJsNodeDoc(buf, async (doc) => {
    const totalPages = doc.numPages;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const pdfPage = await doc.getPage(pageNum);
      const viewport = pdfPage.getViewport({ scale: 1 });
      const content = await pdfPage.getTextContent();

      const pageW = Math.max(1, viewport.width);
      const pageH = Math.max(1, viewport.height);

      // Group text items into horizontal visual lines so multi-span matches still resolve coordinates
      interface PositionedItem {
        str: string;
        xPt: number;
        yTopPt: number;
        widthPt: number;
        heightPt: number;
      }

      const items: PositionedItem[] = [];
      for (const rawItem of content.items as any[]) {
        if (!rawItem || typeof rawItem.str !== 'string' || !rawItem.str) continue;
        const tx = pdfjsLib.Util.transform(viewport.transform, rawItem.transform);
        const fontHeight = Math.max(6, Math.hypot(tx[2], tx[3]) || Math.abs(rawItem.height) || 10);
        const itemW = Math.max(2, Math.abs(rawItem.width || 0));
        const xPt = tx[4];
        const yBaseline = tx[5];
        const yTopPt = yBaseline - fontHeight * 0.85;
        items.push({
          str: rawItem.str,
          xPt,
          yTopPt,
          widthPt: itemW,
          heightPt: fontHeight * 1.15,
        });
      }

      // Group into lines by approximate baseline Y (tolerance 4pt)
      const lines: Array<{ yRef: number; spans: PositionedItem[] }> = [];
      for (const it of items) {
        const existing = lines.find((l) => Math.abs(l.yRef - it.yTopPt) <= 4.5);
        if (existing) {
          existing.spans.push(it);
        } else {
          lines.push({ yRef: it.yTopPt, spans: [it] });
        }
      }

      for (const line of lines) {
        line.spans.sort((a, b) => a.xPt - b.xPt);
        let lineText = '';
        const spanRanges: Array<{ start: number; end: number; span: PositionedItem }> = [];

        for (let i = 0; i < line.spans.length; i++) {
          const sp = line.spans[i];
          if (i > 0) {
            const prev = line.spans[i - 1];
            const gap = sp.xPt - (prev.xPt + prev.widthPt);
            if (gap > 2 && !lineText.endsWith(' ') && !sp.str.startsWith(' ')) {
              lineText += ' ';
            }
          }
          const start = lineText.length;
          lineText += sp.str;
          const end = lineText.length;
          spanRanges.push({ start, end, span: sp });
        }

        const seenLineSpans = new Set<string>();
        for (const pat of patterns) {
          pat.regex.lastIndex = 0;
          let m: RegExpExecArray | null;
          while ((m = pat.regex.exec(lineText)) !== null) {
            const matchedText = m[0];
            if (!matchedText) continue;
            if (pat.validate && !pat.validate(matchedText)) continue;

            const mStart = m.index;
            const mEnd = mStart + matchedText.length;
            const dedupeKey = `${mStart}:${mEnd}`;
            if (seenLineSpans.has(dedupeKey)) continue;
            seenLineSpans.add(dedupeKey);

            // Compute tight bounding box across touched spans
            let minX = Infinity;
            let minY = Infinity;
            let maxX = -Infinity;
            let maxY = -Infinity;

            for (const sr of spanRanges) {
              if (sr.end <= mStart || sr.start >= mEnd) continue;
              const overlapStart = Math.max(sr.start, mStart);
              const overlapEnd = Math.min(sr.end, mEnd);
              const spanLen = Math.max(1, sr.end - sr.start);
              const fracStart = (overlapStart - sr.start) / spanLen;
              const fracEnd = (overlapEnd - sr.start) / spanLen;

              const sx1 = sr.span.xPt + sr.span.widthPt * fracStart;
              const sx2 = sr.span.xPt + sr.span.widthPt * fracEnd;
              minX = Math.min(minX, sx1);
              maxX = Math.max(maxX, sx2);
              minY = Math.min(minY, sr.span.yTopPt);
              maxY = Math.max(maxY, sr.span.yTopPt + sr.span.heightPt);
            }

            if (!isFinite(minX) || !isFinite(maxX)) continue;

            const padX = 2;
            const padY = 1.5;
            const x = Math.max(0, Math.min(0.99, (minX - padX) / pageW));
            const y = Math.max(0, Math.min(0.99, (minY - padY) / pageH));
            const width = Math.max(0.01, Math.min(1 - x, (maxX - minX + padX * 2) / pageW));
            const height = Math.max(0.01, Math.min(1 - y, (maxY - minY + padY * 2) / pageH));

            countsByCategory[pat.category] = (countsByCategory[pat.category] || 0) + 1;
            matches.push({
              id: `pii-${pageNum}-${matches.length + 1}`,
              pageNumber: pageNum,
              x: Number(x.toFixed(4)),
              y: Number(y.toFixed(4)),
              width: Number(width.toFixed(4)),
              height: Number(height.toFixed(4)),
              category: pat.category,
              matchedText,
              maskedPreview: maskPreviewString(matchedText, pat.category),
            });
          }
        }
      }
    }

    return {
      fileName: safeName,
      totalPages,
      matches,
      countsByCategory,
    };
  });
}

export async function redactPdfPages(
  sourceFileName: string,
  options: RedactPdfOptions
): Promise<RedactPdfResult> {
  const startTime = Date.now();
  const { safeName, buf } = await readSourcePdfBuffer(sourceFileName);
  const rawBoxes = Array.isArray(options.boxes) ? options.boxes : [];
  if (rawBoxes.length === 0) {
    throw new Error('At least one redaction region or detected PII match is required.');
  }

  const permanentBurnIn = options.permanentBurnIn !== false;
  const sourceDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const totalPages = sourceDoc.getPageCount();

  const redactionsByPage = new Map<number, Array<{ x: number; y: number; width: number; height: number }>>();
  for (const box of rawBoxes) {
    const p = Number(box.pageNumber);
    if (!Number.isInteger(p) || p < 1 || p > totalPages) {
      throw new Error(`Invalid redaction pageNumber ${box.pageNumber} (valid range: 1..${totalPages}).`);
    }
    const nx = Math.max(0, Math.min(1, Number(box.x) || 0));
    const ny = Math.max(0, Math.min(1, Number(box.y) || 0));
    const nw = Math.max(0.005, Math.min(1 - nx, Number(box.width) || 0.05));
    const nh = Math.max(0.005, Math.min(1 - ny, Number(box.height) || 0.02));
    if (!redactionsByPage.has(p)) redactionsByPage.set(p, []);
    redactionsByPage.get(p)!.push({ x: nx, y: ny, width: nw, height: nh });
  }

  const redactedPages = Array.from(redactionsByPage.keys()).sort((a, b) => a - b);
  let outputDoc: PDFDocument;

  if (permanentBurnIn) {
    const rasterized = await renderPdfPagesViaChromium(buf, {
      pageNumbers: redactedPages,
      dpi: 180,
      mimeType: 'image/png',
      redactionsByPage,
    });

    outputDoc = await PDFDocument.create();
    preserveBasicMetadata(sourceDoc, outputDoc, 'HTML2PDF Studio Redactor');

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const renderedPage = rasterized.get(pageNum);
      if (renderedPage) {
        const pngImg = await outputDoc.embedPng(renderedPage.bytes);
        const page = outputDoc.addPage([renderedPage.widthPt, renderedPage.heightPt]);
        page.drawImage(pngImg, {
          x: 0,
          y: 0,
          width: renderedPage.widthPt,
          height: renderedPage.heightPt,
        });
      } else {
        const [copied] = await outputDoc.copyPages(sourceDoc, [pageNum - 1]);
        outputDoc.addPage(copied);
      }
    }
  } else {
    outputDoc = sourceDoc;
    const allPages = outputDoc.getPages();
    for (const [pageNum, boxes] of redactionsByPage.entries()) {
      const page = allPages[pageNum - 1];
      const { width, height } = page.getSize();
      for (const box of boxes) {
        page.drawRectangle({
          x: box.x * width,
          y: height - (box.y + box.height) * height,
          width: box.width * width,
          height: box.height * height,
          color: rgb(0, 0, 0),
          opacity: 1,
        });
      }
    }
    outputDoc.setModificationDate(new Date());
  }

  const savedBytes = await outputDoc.save({ useObjectStreams: true });
  const pdfBuffer = Buffer.from(savedBytes);
  const pageMetrics = extractPageMetricsFromDoc(outputDoc);
  const pageTexts = await extractPageTextsSafe(pdfBuffer, 'RedactPDF');

  const rawBase = stripWorkflowSuffix(safeName);
  const { outFileName, pdfPath } = await persistOutputPdf(
    pdfBuffer,
    options.outputFileName || rawBase,
    'redacted'
  );

  return {
    sourceFileName: safeName,
    redactedCount: rawBoxes.length,
    redactedPages,
    permanentBurnIn,
    pdfPath,
    fileName: outFileName,
    pages: outputDoc.getPageCount(),
    fileSize: pdfBuffer.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outFileName}`,
    metadata: readMetadataSnapshot(outputDoc),
    pageMetrics,
    pageTexts,
  };
}

// ============================================================================
// 2. BOOKMARK OUTLINE & TOC BUILDER
// ============================================================================

export interface OutlineNodeInput {
  id?: string;
  title: string;
  level: 1 | 2 | 3;
  pageNumber: number; // 1-indexed
  source?: 'outline' | 'detected' | 'manual';
}

export interface BuildOutlineTocOptions {
  nodes: OutlineNodeInput[];
  insertTocPage?: boolean;
  tocTitle?: string;
  outputFileName?: string;
}

export interface BuildOutlineTocResult extends ConvertResult {
  sourceFileName: string;
  bookmarkCount: number;
  tocInsertedPages: number;
}

async function resolveOutlineDestPage(doc: any, dest: any): Promise<number> {
  try {
    let resolved = dest;
    if (typeof dest === 'string') {
      resolved = await doc.getDestination(dest);
    }
    if (Array.isArray(resolved) && resolved[0]) {
      const idx = await doc.getPageIndex(resolved[0]);
      if (typeof idx === 'number' && idx >= 0) return idx + 1;
    }
  } catch {
    // ignore unresolved destinations
  }
  return 1;
}

export async function inspectPdfOutlineAndHeadings(
  sourceFileName: string
): Promise<{
  fileName: string;
  totalPages: number;
  existingOutlineCount: number;
  nodes: OutlineNodeInput[];
}> {
  const { safeName, buf } = await readSourcePdfBuffer(sourceFileName);
  return await withPdfJsNodeDoc(buf, async (doc) => {
    const totalPages = doc.numPages;
    const nodes: OutlineNodeInput[] = [];
    let existingOutlineCount = 0;

    const existingOutline = await doc.getOutline().catch(() => null);
    if (Array.isArray(existingOutline) && existingOutline.length > 0) {
      const walk = async (items: any[], depth: number) => {
        for (const item of items) {
          if (!item || !item.title) continue;
          const pageNumber = item.dest ? await resolveOutlineDestPage(doc, item.dest) : 1;
          const level = Math.min(3, Math.max(1, depth)) as 1 | 2 | 3;
          existingOutlineCount++;
          nodes.push({
            id: `bm-${nodes.length + 1}`,
            title: String(item.title).trim(),
            level,
            pageNumber,
            source: 'outline',
          });
          if (Array.isArray(item.items) && item.items.length > 0) {
            await walk(item.items, depth + 1);
          }
        }
      };
      await walk(existingOutline, 1);
    }

    if (nodes.length === 0) {
      // Combine analyzePdfChapters with font-height heading detection
      const chapters = await analyzePdfChapters(safeName).catch(() => []);
      for (const ch of chapters) {
        nodes.push({
          id: `ch-${nodes.length + 1}`,
          title: ch.title,
          level: (ch.level === 2 ? 2 : 1) as 1 | 2 | 3,
          pageNumber: ch.pageNumber,
          source: 'detected',
        });
      }

      if (nodes.length === 0) {
        // Fallback: sample largest lines per page via pdf.js font height
        for (let p = 1; p <= Math.min(totalPages, 25); p++) {
          const pdfPage = await doc.getPage(p);
          const content = await pdfPage.getTextContent();
          const lineEntries: Array<{ text: string; size: number; y: number }> = [];
          for (const it of content.items as any[]) {
            if (!it || typeof it.str !== 'string' || !it.str.trim()) continue;
            const size = Math.hypot(it.transform?.[2] || 0, it.transform?.[3] || 0) || 10;
            const y = it.transform?.[5] || 0;
            const match = lineEntries.find((l) => Math.abs(l.y - y) < 3 && Math.abs(l.size - size) < 1.5);
            if (match) {
              match.text = `${match.text} ${it.str.trim()}`.trim();
            } else {
              lineEntries.push({ text: it.str.trim(), size, y });
            }
          }
          const sizes = lineEntries.map((l) => l.size).sort((a, b) => a - b);
          const median = sizes[Math.floor(sizes.length / 2)] || 10;
          const candidates = lineEntries
            .filter((l) => l.size >= median * 1.18 && l.text.length >= 3 && l.text.length <= 90)
            .slice(0, 4);
          for (const cand of candidates) {
            const level: 1 | 2 | 3 = cand.size >= median * 1.5 ? 1 : cand.size >= median * 1.3 ? 2 : 3;
            nodes.push({
              id: `hd-${nodes.length + 1}`,
              title: cand.text,
              level,
              pageNumber: p,
              source: 'detected',
            });
          }
        }
      }

      if (nodes.length === 0) {
        for (let p = 1; p <= Math.min(totalPages, 12); p++) {
          nodes.push({
            id: `pg-${p}`,
            title: `Section ${p} (Page ${p})`,
            level: 1,
            pageNumber: p,
            source: 'detected',
          });
        }
      }
    }

    return {
      fileName: safeName,
      totalPages,
      existingOutlineCount,
      nodes,
    };
  });
}

export async function buildPdfOutlineAndToc(
  sourceFileName: string,
  options: BuildOutlineTocOptions
): Promise<BuildOutlineTocResult> {
  const startTime = Date.now();
  const { safeName, buf } = await readSourcePdfBuffer(sourceFileName);
  const rawNodes = Array.isArray(options.nodes) ? options.nodes : [];
  const validNodes = rawNodes
    .map((n) => ({
      title: String(n.title || '').trim(),
      level: ([1, 2, 3].includes(Number(n.level)) ? Number(n.level) : 1) as 1 | 2 | 3,
      pageNumber: Math.max(1, Math.floor(Number(n.pageNumber) || 1)),
    }))
    .filter((n) => n.title.length > 0);

  if (validNodes.length === 0) {
    throw new Error('Please add at least one valid bookmark item before building.');
  }

  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const sourcePageCount = pdfDoc.getPageCount();
  for (const node of validNodes) {
    if (node.pageNumber > sourcePageCount) {
      node.pageNumber = sourcePageCount;
    }
  }

  const insertTocPage = Boolean(options.insertTocPage);
  let tocInsertedPages = 0;

  if (insertTocPage) {
    const firstSize = pdfDoc.getPage(0).getSize();
    const tocW = firstSize.width || 595.28;
    const tocH = firstSize.height || 841.89;
    const entriesPerPage = Math.max(12, Math.floor((tocH - 160) / 22));
    tocInsertedPages = Math.max(1, Math.ceil(validNodes.length / entriesPerPage));

    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

    // Pre-insert blank pages at index 0..tocInsertedPages-1
    const tocPages = [];
    for (let i = 0; i < tocInsertedPages; i++) {
      const p = pdfDoc.insertPage(i, [tocW, tocH]);
      tocPages.push(p);
    }

    const allDocPages = pdfDoc.getPages();
    const tocHeading = (options.tocTitle || 'Table of Contents').trim() || 'Table of Contents';

    for (let t = 0; t < tocInsertedPages; t++) {
      const tocPage = tocPages[t];
      const slice = validNodes.slice(t * entriesPerPage, (t + 1) * entriesPerPage);

      let cursorY = tocH - 64;
      tocPage.drawText(t === 0 ? tocHeading : `${tocHeading} (cont.)`, {
        x: 56,
        y: cursorY,
        size: 20,
        font: boldFont,
        color: rgb(0.08, 0.11, 0.18),
      });

      cursorY -= 14;
      tocPage.drawLine({
        start: { x: 56, y: cursorY },
        end: { x: tocW - 56, y: cursorY },
        thickness: 0.75,
        color: rgb(0.78, 0.82, 0.88),
      });
      cursorY -= 26;

      const linkRefs: PDFRef[] = [];
      for (const item of slice) {
        const targetIndex = Math.min(allDocPages.length - 1, item.pageNumber - 1 + tocInsertedPages);
        const targetPage = allDocPages[targetIndex];
        const displayedPageNum = targetIndex + 1;

        const indent = item.level === 1 ? 0 : item.level === 2 ? 16 : 32;
        const font = item.level === 1 ? boldFont : regularFont;
        const fontSize = item.level === 1 ? 11.5 : item.level === 2 ? 10.5 : 9.5;
        const maxTitleWidth = tocW - 160 - indent;

        let displayTitle = item.title;
        while (displayTitle.length > 6 && font.widthOfTextAtSize(displayTitle, fontSize) > maxTitleWidth) {
          displayTitle = `${displayTitle.slice(0, -4)}...`;
        }

        const startX = 56 + indent;
        tocPage.drawText(displayTitle, {
          x: startX,
          y: cursorY,
          size: fontSize,
          font,
          color: item.level === 1 ? rgb(0.09, 0.13, 0.2) : rgb(0.24, 0.3, 0.4),
        });

        const pageStr = String(displayedPageNum);
        const pageStrWidth = regularFont.widthOfTextAtSize(pageStr, 10);
        const rightX = tocW - 56 - pageStrWidth;

        tocPage.drawText(pageStr, {
          x: rightX,
          y: cursorY,
          size: 10,
          font: regularFont,
          color: rgb(0.28, 0.35, 0.46),
        });

        const textEnd = startX + font.widthOfTextAtSize(displayTitle, fontSize) + 8;
        if (rightX - textEnd > 14) {
          tocPage.drawLine({
            start: { x: textEnd, y: cursorY + 2 },
            end: { x: rightX - 8, y: cursorY + 2 },
            thickness: 0.4,
            dashArray: [1.5, 3],
            color: rgb(0.75, 0.8, 0.86),
          });
        }

        // Clickable /Link annotation jumping to target page
        const linkDict = pdfDoc.context.obj({
          Type: PDFName.of('Annot'),
          Subtype: PDFName.of('Link'),
          Rect: [52, cursorY - 4, tocW - 52, cursorY + 13],
          Border: [0, 0, 0],
          Dest: [targetPage.ref, PDFName.of('XYZ'), null, targetPage.getSize().height, null],
        });
        linkRefs.push(pdfDoc.context.register(linkDict));

        cursorY -= 22;
      }

      if (linkRefs.length > 0) {
        tocPage.node.set(PDFName.of('Annots'), pdfDoc.context.obj(linkRefs));
      }
    }
  }

  // Build hierarchical PDF /Outlines tree
  interface TreeNode {
    title: string;
    level: 1 | 2 | 3;
    targetPageIndex: number;
    children: TreeNode[];
    ref?: PDFRef;
    dict?: PDFDict;
    totalVisibleDescendants: number;
  }

  const totalPagesAfterToc = pdfDoc.getPageCount();
  const rootChildren: TreeNode[] = [];
  const stack: TreeNode[] = [];

  for (const n of validNodes) {
    const adjustedIndex = Math.min(totalPagesAfterToc - 1, Math.max(0, n.pageNumber - 1 + tocInsertedPages));
    const tNode: TreeNode = {
      title: n.title,
      level: n.level,
      targetPageIndex: adjustedIndex,
      children: [],
      totalVisibleDescendants: 0,
    };

    while (stack.length > 0 && stack[stack.length - 1].level >= tNode.level) {
      stack.pop();
    }
    if (stack.length === 0) {
      rootChildren.push(tNode);
    } else {
      stack[stack.length - 1].children.push(tNode);
    }
    stack.push(tNode);
  }

  const countDescendants = (node: TreeNode): number => {
    let total = 0;
    for (const ch of node.children) {
      total += 1 + countDescendants(ch);
    }
    node.totalVisibleDescendants = total;
    return total;
  };

  let totalOutlineItems = 0;
  for (const rc of rootChildren) {
    totalOutlineItems += 1 + countDescendants(rc);
  }

  const outlinesDict = pdfDoc.context.obj({
    Type: PDFName.of('Outlines'),
  });
  const outlinesRef = pdfDoc.context.register(outlinesDict);

  const allocateTreeRefs = (children: TreeNode[]) => {
    for (const ch of children) {
      const targetPage = pdfDoc.getPage(ch.targetPageIndex);
      const { height } = targetPage.getSize();
      const dict = pdfDoc.context.obj({
        Title: PDFHexString.fromText(ch.title),
        Dest: [targetPage.ref, PDFName.of('XYZ'), null, height, null],
      });
      ch.dict = dict;
      ch.ref = pdfDoc.context.register(dict);
      if (ch.children.length > 0) {
        allocateTreeRefs(ch.children);
      }
    }
  };
  allocateTreeRefs(rootChildren);

  const wireTreeLinks = (children: TreeNode[], parentRef: PDFRef) => {
    for (let i = 0; i < children.length; i++) {
      const node = children[i];
      if (!node.dict || !node.ref) continue;
      node.dict.set(PDFName.of('Parent'), parentRef);
      if (i > 0 && children[i - 1].ref) {
        node.dict.set(PDFName.of('Prev'), children[i - 1].ref!);
      }
      if (i < children.length - 1 && children[i + 1].ref) {
        node.dict.set(PDFName.of('Next'), children[i + 1].ref!);
      }
      if (node.children.length > 0 && node.children[0].ref && node.children[node.children.length - 1].ref) {
        node.dict.set(PDFName.of('First'), node.children[0].ref!);
        node.dict.set(PDFName.of('Last'), node.children[node.children.length - 1].ref!);
        node.dict.set(PDFName.of('Count'), pdfDoc.context.obj(node.totalVisibleDescendants));
        wireTreeLinks(node.children, node.ref);
      }
    }
  };

  wireTreeLinks(rootChildren, outlinesRef);
  if (rootChildren.length > 0 && rootChildren[0].ref && rootChildren[rootChildren.length - 1].ref) {
    outlinesDict.set(PDFName.of('First'), rootChildren[0].ref!);
    outlinesDict.set(PDFName.of('Last'), rootChildren[rootChildren.length - 1].ref!);
    outlinesDict.set(PDFName.of('Count'), pdfDoc.context.obj(totalOutlineItems));
  }

  pdfDoc.catalog.set(PDFName.of('Outlines'), outlinesRef);
  pdfDoc.catalog.set(PDFName.of('PageMode'), PDFName.of('UseOutlines'));
  pdfDoc.setModificationDate(new Date());

  const savedBytes = await pdfDoc.save({ useObjectStreams: true });
  const pdfBuffer = Buffer.from(savedBytes);
  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(pdfBuffer, 'OutlineTOC');

  const rawBase = stripWorkflowSuffix(safeName);
  const { outFileName, pdfPath } = await persistOutputPdf(
    pdfBuffer,
    options.outputFileName || rawBase,
    'outlined'
  );

  return {
    sourceFileName: safeName,
    bookmarkCount: validNodes.length,
    tocInsertedPages,
    pdfPath,
    fileName: outFileName,
    pages: pdfDoc.getPageCount(),
    fileSize: pdfBuffer.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outFileName}`,
    metadata: readMetadataSnapshot(pdfDoc),
    pageMetrics,
    pageTexts,
  };
}

// ============================================================================
// 3. PAGE ROTATION & SIZE OPTIMIZER
// ============================================================================

export type OptimizationPreset = 'lossless' | 'balanced' | 'compact';

export interface RotateOptimizeOptions {
  rotations?: Record<number, number>; // pageNumber -> delta degrees (e.g. 90, 180, 270)
  preset?: OptimizationPreset;
  outputFileName?: string;
}

export interface RotateOptimizeResult extends ConvertResult {
  sourceFileName: string;
  rotatedPageCount: number;
  preset: OptimizationPreset;
  appliedStrategy: string;
  beforeBytes: number;
  afterBytes: number;
  savedBytes: number;
  savedPercent: number;
}

export async function rotateAndOptimizePdf(
  sourceFileName: string,
  options: RotateOptimizeOptions = {}
): Promise<RotateOptimizeResult> {
  const startTime = Date.now();
  const { safeName, buf } = await readSourcePdfBuffer(sourceFileName);
  const beforeBytes = buf.length;
  const preset: OptimizationPreset =
    options.preset === 'balanced' || options.preset === 'compact' ? options.preset : 'lossless';

  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const totalPages = pdfDoc.getPageCount();
  const rotations = options.rotations || {};

  let rotatedPageCount = 0;
  for (let p = 1; p <= totalPages; p++) {
    const delta = Number(rotations[p] ?? rotations[String(p) as any] ?? 0);
    if (!Number.isFinite(delta)) continue;
    const normalizedDelta = ((Math.round(delta) % 360) + 360) % 360;
    if (normalizedDelta !== 0) {
      const page = pdfDoc.getPage(p - 1);
      const currentAngle = page.getRotation().angle;
      page.setRotation(degrees(((currentAngle + normalizedDelta) % 360 + 360) % 360));
      rotatedPageCount++;
    }
  }

  pdfDoc.setModificationDate(new Date());

  // Pass 1: Lossless object-stream repacking
  const losslessBytes = Buffer.from(await pdfDoc.save({ useObjectStreams: true }));
  let finalDoc = pdfDoc;
  let finalBuffer = losslessBytes;
  let appliedStrategy = 'Lossless stream compaction & page rotation';

  if (preset === 'balanced' || preset === 'compact') {
    const dpi = preset === 'compact' ? 96 : 150;
    const quality = preset === 'compact' ? 0.62 : 0.78;
    const pageNums = Array.from({ length: totalPages }, (_, i) => i + 1);

    const rasterized = await renderPdfPagesViaChromium(losslessBytes, {
      pageNumbers: pageNums,
      dpi,
      mimeType: 'image/jpeg',
      quality,
    });

    const rasterDoc = await PDFDocument.create();
    preserveBasicMetadata(pdfDoc, rasterDoc, 'HTML2PDF Studio Optimizer');
    for (const pNum of pageNums) {
      const item = rasterized.get(pNum);
      if (!item) continue;
      const jpgImg = await rasterDoc.embedJpg(item.bytes);
      const p = rasterDoc.addPage([item.widthPt, item.heightPt]);
      p.drawImage(jpgImg, { x: 0, y: 0, width: item.widthPt, height: item.heightPt });
    }
    const rasterBytes = Buffer.from(await rasterDoc.save({ useObjectStreams: true }));

    if (rasterBytes.length < losslessBytes.length) {
      finalDoc = rasterDoc;
      finalBuffer = rasterBytes;
      appliedStrategy = `${dpi} DPI JPEG downsampling (smaller by ${Math.round(
        ((losslessBytes.length - rasterBytes.length) / Math.max(1, losslessBytes.length)) * 100
      )}%)`;
    } else {
      appliedStrategy = `Lossless vector compaction retained (already smaller than ${dpi} DPI raster)`;
    }
  }

  const afterBytes = finalBuffer.length;
  const savedBytes = beforeBytes - afterBytes;
  const savedPercent = beforeBytes > 0 ? Number(((savedBytes / beforeBytes) * 100).toFixed(1)) : 0;

  const pageMetrics = extractPageMetricsFromDoc(finalDoc);
  const pageTexts = await extractPageTextsSafe(finalBuffer, 'RotateOptimize');

  const rawBase = stripWorkflowSuffix(safeName);
  const { outFileName, pdfPath } = await persistOutputPdf(
    finalBuffer,
    options.outputFileName || rawBase,
    'optimized'
  );

  return {
    sourceFileName: safeName,
    rotatedPageCount,
    preset,
    appliedStrategy,
    beforeBytes,
    afterBytes,
    savedBytes,
    savedPercent,
    pdfPath,
    fileName: outFileName,
    pages: finalDoc.getPageCount(),
    fileSize: afterBytes,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outFileName}`,
    metadata: readMetadataSnapshot(finalDoc),
    pageMetrics,
    pageTexts,
  };
}

// ============================================================================
// 4. WATERMARK & METADATA SCRUBBER
// ============================================================================

export type ScrubbableField =
  | 'title'
  | 'author'
  | 'subject'
  | 'keywords'
  | 'creator'
  | 'producer'
  | 'creationDate'
  | 'modificationDate'
  | 'xmp'
  | 'annotations';

export interface WatermarkScrubOptions {
  watermark?: {
    enabled?: boolean;
    text?: string;
    mode?: 'diagonal' | 'tiled' | 'banner';
    opacity?: number;
    fontSize?: number;
    color?: string;
    pageRange?: string; // e.g. 'all' or '1-3, 5'
  };
  scrubFields?: ScrubbableField[];
  replacementMetadata?: {
    title?: string;
    author?: string;
  };
  outputFileName?: string;
}

export interface WatermarkScrubResult extends ConvertResult {
  sourceFileName: string;
  watermarkedPages: number[];
  scrubbedFields: ScrubbableField[];
}

export async function inspectPdfPrivacyMetadata(sourceFileName: string): Promise<{
  fileName: string;
  pages: number;
  metadata: PdfMetadata & {
    creationDate?: string;
    modificationDate?: string;
    hasXmpStream: boolean;
    annotationCount: number;
  };
}> {
  const { safeName, buf } = await readSourcePdfBuffer(sourceFileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true, updateMetadata: false });
  const hasXmpStream = pdfDoc.catalog.has(PDFName.of('Metadata'));

  let annotationCount = 0;
  for (const page of pdfDoc.getPages()) {
    const annots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (annots) {
      annotationCount += annots.size();
    }
  }

  return {
    fileName: safeName,
    pages: pdfDoc.getPageCount(),
    metadata: {
      ...readMetadataSnapshot(pdfDoc),
      creationDate: pdfDoc.getCreationDate()?.toISOString(),
      modificationDate: pdfDoc.getModificationDate()?.toISOString(),
      hasXmpStream,
      annotationCount,
    },
  };
}

export async function watermarkAndScrubPdf(
  sourceFileName: string,
  options: WatermarkScrubOptions = {}
): Promise<WatermarkScrubResult> {
  const startTime = Date.now();
  const { safeName, buf } = await readSourcePdfBuffer(sourceFileName);

  const wm = options.watermark;
  const scrubFields: ScrubbableField[] = Array.isArray(options.scrubFields) ? options.scrubFields : [];
  const hasWatermark = Boolean(wm?.enabled && (wm.text || '').trim().length > 0);

  if (!hasWatermark && scrubFields.length === 0 && !options.replacementMetadata?.title && !options.replacementMetadata?.author) {
    throw new Error('Enable a watermark or select at least one metadata field to scrub.');
  }

  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true, updateMetadata: false });
  const totalPages = pdfDoc.getPageCount();
  const watermarkedPages: number[] = [];

  if (hasWatermark && wm) {
    const wmText = (wm.text || '').trim();
    const mode = wm.mode === 'tiled' || wm.mode === 'banner' ? wm.mode : 'diagonal';
    const opacity = Math.max(0.05, Math.min(0.9, Number(wm.opacity ?? 0.2)));
    const fontSize = Math.max(10, Math.min(140, Number(wm.fontSize ?? (mode === 'banner' ? 14 : 42))));
    const color = parseHexRgb(wm.color || '#dc2626', [0.86, 0.15, 0.15]);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const rangeRaw = (wm.pageRange || 'all').trim().toLowerCase();
    const targetPages =
      !rangeRaw || rangeRaw === 'all'
        ? Array.from({ length: totalPages }, (_, i) => i + 1)
        : parsePageRangeExpression(rangeRaw, totalPages);

    if (targetPages.length === 0) {
      throw new Error(`Invalid watermark page range "${wm.pageRange}". Valid pages: 1..${totalPages}.`);
    }

    const textWidth = font.widthOfTextAtSize(wmText, fontSize);

    for (const pageNum of targetPages) {
      const page = pdfDoc.getPage(pageNum - 1);
      const { width, height } = page.getSize();
      watermarkedPages.push(pageNum);

      if (mode === 'diagonal') {
        const angleRad = Math.PI / 4;
        const cx = width / 2;
        const cy = height / 2;
        const drawX = cx - (textWidth / 2) * Math.cos(angleRad) + (fontSize / 3) * Math.sin(angleRad);
        const drawY = cy - (textWidth / 2) * Math.sin(angleRad) - (fontSize / 3) * Math.cos(angleRad);
        page.drawText(wmText, {
          x: drawX,
          y: drawY,
          size: fontSize,
          font,
          color,
          opacity,
          rotate: degrees(45),
        });
      } else if (mode === 'tiled') {
        const tileSize = Math.min(fontSize, 26);
        const tileW = font.widthOfTextAtSize(wmText, tileSize);
        const stepX = Math.max(tileW * 1.35, width / 3);
        const stepY = Math.max(tileSize * 4.5, height / 4);
        for (let x = 24; x < width; x += stepX) {
          for (let y = 36; y < height; y += stepY) {
            page.drawText(wmText, {
              x,
              y,
              size: tileSize,
              font,
              color,
              opacity,
              rotate: degrees(35),
            });
          }
        }
      } else {
        const bannerSize = Math.min(fontSize, 22);
        const bannerW = font.widthOfTextAtSize(wmText, bannerSize);
        page.drawText(wmText, {
          x: Math.max(24, (width - bannerW) / 2),
          y: height - 32,
          size: bannerSize,
          font,
          color,
          opacity: Math.max(opacity, 0.35),
        });
      }
    }
  }

  // Scrub metadata dictionary entries cleanly
  const infoRef = pdfDoc.context.trailerInfo.Info;
  const infoDict = infoRef ? pdfDoc.context.lookupMaybe(infoRef, PDFDict) : undefined;

  const deleteInfoKey = (keyName: string) => {
    if (infoDict) {
      infoDict.delete(PDFName.of(keyName));
    }
  };

  for (const field of scrubFields) {
    if (field === 'title') {
      pdfDoc.setTitle('');
      deleteInfoKey('Title');
    } else if (field === 'author') {
      pdfDoc.setAuthor('');
      deleteInfoKey('Author');
    } else if (field === 'subject') {
      pdfDoc.setSubject('');
      deleteInfoKey('Subject');
    } else if (field === 'keywords') {
      pdfDoc.setKeywords([]);
      deleteInfoKey('Keywords');
    } else if (field === 'creator') {
      pdfDoc.setCreator('');
      deleteInfoKey('Creator');
    } else if (field === 'producer') {
      pdfDoc.setProducer('');
      deleteInfoKey('Producer');
    } else if (field === 'creationDate') {
      deleteInfoKey('CreationDate');
    } else if (field === 'modificationDate') {
      deleteInfoKey('ModDate');
    } else if (field === 'xmp') {
      pdfDoc.catalog.delete(PDFName.of('Metadata'));
    } else if (field === 'annotations') {
      for (const page of pdfDoc.getPages()) {
        page.node.delete(PDFName.of('Annots'));
      }
    }
  }

  if (options.replacementMetadata?.title?.trim()) {
    pdfDoc.setTitle(options.replacementMetadata.title.trim());
  }
  if (options.replacementMetadata?.author?.trim()) {
    pdfDoc.setAuthor(options.replacementMetadata.author.trim());
  }

  const savedBytes = await pdfDoc.save({ useObjectStreams: true, updateFieldAppearances: false });
  const pdfBuffer = Buffer.from(savedBytes);
  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(pdfBuffer, 'WatermarkScrub');

  const rawBase = stripWorkflowSuffix(safeName);
  const suffix = hasWatermark ? 'watermarked' : 'scrubbed';
  const { outFileName, pdfPath } = await persistOutputPdf(
    pdfBuffer,
    options.outputFileName || rawBase,
    suffix
  );

  return {
    sourceFileName: safeName,
    watermarkedPages,
    scrubbedFields: scrubFields,
    pdfPath,
    fileName: outFileName,
    pages: pdfDoc.getPageCount(),
    fileSize: pdfBuffer.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outFileName}`,
    metadata: readMetadataSnapshot(pdfDoc),
    pageMetrics,
    pageTexts,
  };
}

// ============================================================================
// 5. MULTI-PAGE N-UP PRINT IMPOSITION
// ============================================================================

export type NupSheetSize = 'A4' | 'Letter' | 'Legal';
export type NupOrientation = 'auto' | 'portrait' | 'landscape';
export type NupLayoutMode = 'grid' | 'booklet';

export interface ImposeNupOptions {
  pagesPerSheet?: 2 | 4 | 6;
  layoutMode?: NupLayoutMode;
  sheetSize?: NupSheetSize;
  orientation?: NupOrientation;
  gutterPt?: number;
  marginPt?: number;
  drawCutMarks?: boolean;
  outputFileName?: string;
}

export interface ImposeNupResult extends ConvertResult {
  sourceFileName: string;
  sourcePages: number;
  sheetCount: number;
  pagesPerSheet: number;
  layoutMode: NupLayoutMode;
}

const SHEET_DIMENSIONS_PT: Record<NupSheetSize, { width: number; height: number }> = {
  A4: { width: 595.28, height: 841.89 },
  Letter: { width: 612, height: 792 },
  Legal: { width: 612, height: 1008 },
};

export async function imposeNupPdf(
  sourceFileName: string,
  options: ImposeNupOptions = {}
): Promise<ImposeNupResult> {
  const startTime = Date.now();
  const { safeName, buf } = await readSourcePdfBuffer(sourceFileName);
  const sourceDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const sourcePages = sourceDoc.getPageCount();

  const layoutMode: NupLayoutMode = options.layoutMode === 'booklet' ? 'booklet' : 'grid';
  const pagesPerSheet: 2 | 4 | 6 =
    layoutMode === 'booklet'
      ? 2
      : options.pagesPerSheet === 4 || options.pagesPerSheet === 6
      ? options.pagesPerSheet
      : 2;

  const sheetSize: NupSheetSize =
    options.sheetSize === 'Letter' || options.sheetSize === 'Legal' ? options.sheetSize : 'A4';
  const baseDims = SHEET_DIMENSIONS_PT[sheetSize];

  const orientation: NupOrientation =
    options.orientation === 'portrait' || options.orientation === 'landscape'
      ? options.orientation
      : 'auto';

  const useLandscape =
    orientation === 'landscape'
      ? true
      : orientation === 'portrait'
      ? false
      : pagesPerSheet === 2 || pagesPerSheet === 6;

  const sheetW = useLandscape ? baseDims.height : baseDims.width;
  const sheetH = useLandscape ? baseDims.width : baseDims.height;

  const cols =
    pagesPerSheet === 2
      ? useLandscape
        ? 2
        : 1
      : pagesPerSheet === 4
      ? 2
      : useLandscape
      ? 3
      : 2;
  const rows = pagesPerSheet / cols;

  const marginPt = Math.max(0, Math.min(72, Number(options.marginPt ?? 24)));
  const gutterPt = Math.max(0, Math.min(48, Number(options.gutterPt ?? 14)));
  const drawCutMarks = options.drawCutMarks !== false;

  // Compute ordered sheet slots (1-indexed page numbers or null for blank padding)
  const sheets: Array<Array<number | null>> = [];
  if (layoutMode === 'booklet') {
    const paddedTotal = Math.max(4, Math.ceil(sourcePages / 4) * 4);
    const pairCount = paddedTotal / 4;
    for (let s = 0; s < pairCount; s++) {
      const frontLeft = paddedTotal - 2 * s;
      const frontRight = 2 * s + 1;
      const backLeft = 2 * s + 2;
      const backRight = paddedTotal - 2 * s - 1;
      sheets.push([
        frontLeft <= sourcePages ? frontLeft : null,
        frontRight <= sourcePages ? frontRight : null,
      ]);
      sheets.push([
        backLeft <= sourcePages ? backLeft : null,
        backRight <= sourcePages ? backRight : null,
      ]);
    }
  } else {
    for (let i = 0; i < sourcePages; i += pagesPerSheet) {
      const slot: Array<number | null> = [];
      for (let j = 0; j < pagesPerSheet; j++) {
        const pageNum = i + j + 1;
        slot.push(pageNum <= sourcePages ? pageNum : null);
      }
      sheets.push(slot);
    }
  }

  const newDoc = await PDFDocument.create();
  preserveBasicMetadata(sourceDoc, newDoc, 'HTML2PDF Studio Imposition');

  const embeddedPages = await newDoc.embedPages(sourceDoc.getPages());
  const cellW = Math.max(10, (sheetW - marginPt * 2 - gutterPt * (cols - 1)) / cols);
  const cellH = Math.max(10, (sheetH - marginPt * 2 - gutterPt * (rows - 1)) / rows);

  for (const slot of sheets) {
    const outPage = newDoc.addPage([sheetW, sheetH]);

    for (let idx = 0; idx < slot.length; idx++) {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cellX = marginPt + col * (cellW + gutterPt);
      // Top row starts at top margin
      const cellY = sheetH - marginPt - (row + 1) * cellH - row * gutterPt;

      if (drawCutMarks) {
        outPage.drawRectangle({
          x: cellX,
          y: cellY,
          width: cellW,
          height: cellH,
          borderWidth: 0.45,
          borderColor: rgb(0.75, 0.8, 0.86),
        });
      }

      const srcPageNum = slot[idx];
      if (!srcPageNum) continue;

      const embedded = embeddedPages[srcPageNum - 1];
      if (!embedded) continue;

      const scale = Math.min(cellW / embedded.width, cellH / embedded.height);
      const drawW = embedded.width * scale;
      const drawH = embedded.height * scale;
      const offsetX = cellX + (cellW - drawW) / 2;
      const offsetY = cellY + (cellH - drawH) / 2;

      outPage.drawPage(embedded, {
        x: offsetX,
        y: offsetY,
        width: drawW,
        height: drawH,
      });
    }

    // Center fold tick marks for 2-up / booklet
    if (drawCutMarks && pagesPerSheet === 2 && cols === 2) {
      const midX = sheetW / 2;
      outPage.drawLine({
        start: { x: midX, y: 4 },
        end: { x: midX, y: 16 },
        thickness: 0.6,
        color: rgb(0.55, 0.62, 0.72),
      });
      outPage.drawLine({
        start: { x: midX, y: sheetH - 16 },
        end: { x: midX, y: sheetH - 4 },
        thickness: 0.6,
        color: rgb(0.55, 0.62, 0.72),
      });
    }
  }

  const savedBytes = await newDoc.save({ useObjectStreams: true });
  const pdfBuffer = Buffer.from(savedBytes);
  const pageMetrics = extractPageMetricsFromDoc(newDoc);
  const pageTexts = await extractPageTextsSafe(pdfBuffer, 'ImposeNUp');

  const rawBase = stripWorkflowSuffix(safeName);
  const { outFileName, pdfPath } = await persistOutputPdf(
    pdfBuffer,
    options.outputFileName || rawBase,
    'nup'
  );

  return {
    sourceFileName: safeName,
    sourcePages,
    sheetCount: sheets.length,
    pagesPerSheet,
    layoutMode,
    pdfPath,
    fileName: outFileName,
    pages: newDoc.getPageCount(),
    fileSize: pdfBuffer.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${outFileName}`,
    metadata: readMetadataSnapshot(newDoc),
    pageMetrics,
    pageTexts,
  };
}
