/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import path from 'node:path';
import fs from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import QRCode from 'qrcode';
import {
  PDFDocument,
  StandardFonts,
  rgb,
} from 'pdf-lib';
import { extractText } from 'unpdf';
import { resolveDataDirs } from './linux.ts';
import {
  ConvertResult,
  PdfPageMetric,
  PdfPageText,
  extractPageMetricsFromDoc,
  extractPdfText,
} from './converter.ts';
import {
  scanPdfForPii,
  redactPdfPages,
  inspectPdfOutlineAndHeadings,
  buildPdfOutlineAndToc,
  rotateAndOptimizePdf,
  watermarkAndScrubPdf,
  imposeNupPdf,
} from './pdfStudioTools.ts';

const { outputDir: OUTPUT_DIR } = resolveDataDirs();
if (!existsSync(OUTPUT_DIR)) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

const STUDIO_DATA_DIR = path.join(path.dirname(OUTPUT_DIR), '.studio-data');
if (!existsSync(STUDIO_DATA_DIR)) {
  mkdirSync(STUDIO_DATA_DIR, { recursive: true });
}

const RECIPES_STORE_PATH = path.join(STUDIO_DATA_DIR, 'recipes.json');
const HISTORY_META_PATH = path.join(STUDIO_DATA_DIR, 'history-meta.json');
const SEAL_REGISTRY_PATH = path.join(STUDIO_DATA_DIR, 'seal-registry.json');

function sanitizeBaseName(raw: string, fallback = 'document'): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

function stripAllWorkflowSuffixes(fileName: string): string {
  return fileName
    .replace(/\.pdf$/i, '')
    .replace(
      /_(reordered|cropped|annotated|extracted(?:_p[0-9-]+)?|redacted|outlined|optimized|watermarked|scrubbed|nup|signed|form|sealed|redline|normalized)_[0-9T-]+Z_[a-f0-9]+$/i,
      ''
    );
}

async function readSourcePdf(sourceFileName: string): Promise<{ safeName: string; buf: Buffer }> {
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

async function persistOutputPdf(
  pdfBuffer: Buffer,
  baseSlug: string,
  suffix: string
): Promise<{ outFileName: string; pdfPath: string }> {
  const cleanSlug = sanitizeBaseName(baseSlug, 'document');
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

function decodeDataUrlImage(dataUrl: string): { mime: 'png' | 'jpg'; bytes: Buffer } {
  const match = /^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i.exec((dataUrl || '').trim());
  if (!match) {
    throw new Error('Signature image must be a valid base64 PNG or JPEG data URL.');
  }
  const rawMime = match[1].toLowerCase();
  const bytes = Buffer.from(match[2], 'base64');
  return {
    mime: rawMime === 'png' ? 'png' : 'jpg',
    bytes,
  };
}

// ============================================================================
// FEATURE 1: DRAWN SIGNATURE & STAMP PAD
// ============================================================================

export interface SignaturePlacementInput {
  id?: string;
  pageNumber: number; // 1-indexed
  x: number; // 0..1 normalized from left
  y: number; // 0..1 normalized from top
  width: number; // 0..1 normalized
  height: number; // 0..1 normalized
  imageDataUrl: string;
  signerName?: string;
  dateLabel?: string;
}

export interface SignPdfOptions {
  placements: SignaturePlacementInput[];
  outputFileName?: string;
}

export interface SignPdfResult extends ConvertResult {
  sourceFileName: string;
  signatureCount: number;
  signedPages: number[];
}

export async function signPdfDocument(
  sourceFileName: string,
  options: SignPdfOptions
): Promise<SignPdfResult> {
  const startTime = Date.now();
  const { safeName, buf } = await readSourcePdf(sourceFileName);
  const placements = Array.isArray(options.placements) ? options.placements : [];
  if (placements.length === 0) {
    throw new Error('Place at least one signature or stamp onto a page before saving.');
  }

  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const totalPages = pdfDoc.getPageCount();
  const captionFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const imageCache = new Map<string, Awaited<ReturnType<typeof pdfDoc.embedPng>>>();
  const signedPagesSet = new Set<number>();

  for (const pl of placements) {
    const pNum = Number(pl.pageNumber);
    if (!Number.isInteger(pNum) || pNum < 1 || pNum > totalPages) {
      throw new Error(`Invalid signature pageNumber ${pl.pageNumber}. Document has ${totalPages} page(s).`);
    }
    const page = pdfDoc.getPage(pNum - 1);
    const { width: pageW, height: pageH } = page.getSize();

    let embeddedImg = imageCache.get(pl.imageDataUrl);
    if (!embeddedImg) {
      const decoded = decodeDataUrlImage(pl.imageDataUrl);
      embeddedImg =
        decoded.mime === 'png'
          ? await pdfDoc.embedPng(decoded.bytes)
          : await pdfDoc.embedJpg(decoded.bytes);
      imageCache.set(pl.imageDataUrl, embeddedImg);
    }

    const nx = Math.max(0, Math.min(0.98, Number(pl.x) || 0));
    const ny = Math.max(0, Math.min(0.98, Number(pl.y) || 0));
    const nw = Math.max(0.04, Math.min(1 - nx, Number(pl.width) || 0.22));
    const nh = Math.max(0.02, Math.min(1 - ny, Number(pl.height) || 0.09));

    const boxW = nw * pageW;
    const boxH = nh * pageH;
    const boxX = nx * pageW;
    const boxY = pageH - (ny + nh) * pageH;

    // Preserve image aspect ratio cleanly inside placement box
    const aspectScale = Math.min(boxW / Math.max(1, embeddedImg.width), boxH / Math.max(1, embeddedImg.height));
    const drawW = embeddedImg.width * aspectScale;
    const drawH = embeddedImg.height * aspectScale;
    const drawX = boxX + (boxW - drawW) / 2;
    const drawY = boxY + (boxH - drawH) / 2;

    page.drawImage(embeddedImg, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH,
    });

    const captionParts = [pl.signerName?.trim(), pl.dateLabel?.trim()].filter(Boolean);
    if (captionParts.length > 0) {
      const captionText = captionParts.join(' · ');
      const capY = Math.max(8, boxY - 10);
      page.drawLine({
        start: { x: boxX, y: capY + 8 },
        end: { x: boxX + boxW, y: capY + 8 },
        thickness: 0.45,
        color: rgb(0.55, 0.62, 0.72),
      });
      page.drawText(captionText, {
        x: boxX,
        y: capY,
        size: 7.5,
        font: captionFont,
        color: rgb(0.28, 0.34, 0.45),
      });
    }

    signedPagesSet.add(pNum);
  }

  pdfDoc.setModificationDate(new Date());
  const savedBytes = await pdfDoc.save({ useObjectStreams: true });
  const pdfBuffer = Buffer.from(savedBytes);
  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(pdfBuffer, 'SignPdf');

  const rawBase = stripAllWorkflowSuffixes(safeName);
  const { outFileName, pdfPath } = await persistOutputPdf(
    pdfBuffer,
    options.outputFileName || rawBase,
    'signed'
  );

  return {
    sourceFileName: safeName,
    signatureCount: placements.length,
    signedPages: Array.from(signedPagesSet).sort((a, b) => a - b),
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
// FEATURE 2: INTERACTIVE ACROFORM FIELD BUILDER
// ============================================================================

export type AcroFormFieldType = 'text' | 'checkbox' | 'dropdown' | 'radio';

export interface AcroFormFieldInput {
  id?: string;
  name: string;
  type: AcroFormFieldType;
  pageNumber: number;
  x: number; // 0..1 from left
  y: number; // 0..1 from top
  width: number; // 0..1
  height: number; // 0..1
  defaultValue?: string;
  checked?: boolean;
  options?: string[];
  required?: boolean;
  fontSize?: number;
}

export interface BuildAcroFormOptions {
  fields: AcroFormFieldInput[];
  flattenForm?: boolean;
  outputFileName?: string;
}

export interface BuildAcroFormResult extends ConvertResult {
  sourceFileName: string;
  fieldCount: number;
  flattened: boolean;
}

export async function addAcroFormFieldsToPdf(
  sourceFileName: string,
  options: BuildAcroFormOptions
): Promise<BuildAcroFormResult> {
  const startTime = Date.now();
  const { safeName, buf } = await readSourcePdf(sourceFileName);
  const rawFields = Array.isArray(options.fields) ? options.fields : [];
  if (rawFields.length === 0) {
    throw new Error('Add at least one AcroForm field to the document before saving.');
  }

  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const totalPages = pdfDoc.getPageCount();
  const form = pdfDoc.getForm();
  const usedNames = new Set<string>(form.getFields().map((f) => f.getName()));

  const uniqueFieldName = (base: string, idx: number): string => {
    const clean = (base || `field_${idx + 1}`).trim().replace(/[^a-zA-Z0-9_.-]+/g, '_') || `field_${idx + 1}`;
    let candidate = clean;
    let suffix = 2;
    while (usedNames.has(candidate)) {
      candidate = `${clean}_${suffix++}`;
    }
    usedNames.add(candidate);
    return candidate;
  };

  let createdCount = 0;
  for (let i = 0; i < rawFields.length; i++) {
    const f = rawFields[i];
    const pNum = Number(f.pageNumber);
    if (!Number.isInteger(pNum) || pNum < 1 || pNum > totalPages) {
      throw new Error(`Invalid AcroForm field pageNumber ${f.pageNumber} (valid range: 1..${totalPages}).`);
    }
    const page = pdfDoc.getPage(pNum - 1);
    const { width: pageW, height: pageH } = page.getSize();

    const nx = Math.max(0, Math.min(0.98, Number(f.x) || 0));
    const ny = Math.max(0, Math.min(0.98, Number(f.y) || 0));
    const nw = Math.max(0.02, Math.min(1 - nx, Number(f.width) || 0.25));
    const nh = Math.max(0.015, Math.min(1 - ny, Number(f.height) || 0.04));

    const boxX = nx * pageW;
    const boxW = nw * pageW;
    const boxH = nh * pageH;
    const boxY = pageH - (ny + nh) * pageH;
    const fieldName = uniqueFieldName(f.name, i);

    if (f.type === 'text') {
      const tf = form.createTextField(fieldName);
      tf.addToPage(page, {
        x: boxX,
        y: boxY,
        width: boxW,
        height: boxH,
        borderWidth: 1,
        borderColor: rgb(0.35, 0.45, 0.62),
        backgroundColor: rgb(0.97, 0.98, 1),
      });
      if (f.fontSize) tf.setFontSize(Math.max(8, Math.min(24, Number(f.fontSize))));
      if (f.defaultValue) tf.setText(String(f.defaultValue));
      if (f.required) tf.enableRequired();
      createdCount++;
    } else if (f.type === 'checkbox') {
      const cb = form.createCheckBox(fieldName);
      const side = Math.min(boxW, boxH);
      cb.addToPage(page, {
        x: boxX,
        y: boxY,
        width: side,
        height: side,
        borderWidth: 1,
        borderColor: rgb(0.35, 0.45, 0.62),
        backgroundColor: rgb(0.98, 0.99, 1),
      });
      if (f.checked) cb.check();
      if (f.required) cb.enableRequired();
      createdCount++;
    } else if (f.type === 'dropdown') {
      const dd = form.createDropdown(fieldName);
      const opts =
        Array.isArray(f.options) && f.options.length > 0
          ? f.options.map((o) => String(o).trim()).filter(Boolean)
          : ['Option A', 'Option B', 'Option C'];
      dd.addOptions(opts);
      dd.addToPage(page, {
        x: boxX,
        y: boxY,
        width: boxW,
        height: boxH,
        borderWidth: 1,
        borderColor: rgb(0.35, 0.45, 0.62),
        backgroundColor: rgb(0.97, 0.98, 1),
      });
      if (f.defaultValue && opts.includes(f.defaultValue)) {
        dd.select(f.defaultValue);
      } else if (opts.length > 0) {
        dd.select(opts[0]);
      }
      if (f.required) dd.enableRequired();
      createdCount++;
    } else if (f.type === 'radio') {
      const rg = form.createRadioGroup(fieldName);
      const opts =
        Array.isArray(f.options) && f.options.length > 0
          ? f.options.map((o) => String(o).trim()).filter(Boolean)
          : ['Yes', 'No'];
      const optSide = Math.min(18, Math.max(11, boxH * 0.72));
      const stepX = Math.max(optSide + 8, boxW / Math.max(1, opts.length));
      for (let oIdx = 0; oIdx < opts.length; oIdx++) {
        rg.addOptionToPage(opts[oIdx], page, {
          x: boxX + oIdx * stepX,
          y: boxY + (boxH - optSide) / 2,
          width: optSide,
          height: optSide,
          borderWidth: 1,
          borderColor: rgb(0.35, 0.45, 0.62),
          backgroundColor: rgb(0.98, 0.99, 1),
        });
      }
      if (f.defaultValue && opts.includes(f.defaultValue)) {
        rg.select(f.defaultValue);
      }
      createdCount++;
    }
  }

  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  form.updateFieldAppearances(helvetica);

  const flattenForm = Boolean(options.flattenForm);
  if (flattenForm) {
    form.flatten();
  }

  pdfDoc.setModificationDate(new Date());
  const savedBytes = await pdfDoc.save({ useObjectStreams: true });
  const pdfBuffer = Buffer.from(savedBytes);
  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(pdfBuffer, 'AcroForm');

  const rawBase = stripAllWorkflowSuffixes(safeName);
  const { outFileName, pdfPath } = await persistOutputPdf(
    pdfBuffer,
    options.outputFileName || rawBase,
    'form'
  );

  return {
    sourceFileName: safeName,
    fieldCount: createdCount,
    flattened: flattenForm,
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
// FEATURE 3: QR VERIFICATION SEAL & CHECKSUM
// ============================================================================

export type SealCornerPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

export interface QrSealOptions {
  signerLabel?: string;
  pageTarget?: 'last' | 'first' | 'all' | number;
  position?: SealCornerPosition;
  verifyBaseUrl?: string;
  outputFileName?: string;
}

export interface SealRegistryRecord {
  sealId: string;
  sourceSha256: string;
  sealedSha256: string;
  sourceFileName: string;
  sealedFileName: string;
  signerLabel: string;
  issuedAt: string;
}

export interface QrSealResult extends ConvertResult {
  sourceFileName: string;
  sealId: string;
  sourceSha256: string;
  sealedSha256: string;
  signerLabel: string;
  issuedAt: string;
  stampedPages: number[];
}

export interface VerifyQrSealResult {
  fileName: string;
  currentSha256: string;
  status: 'verified' | 'modified' | 'unsealed';
  sealId?: string;
  sourceSha256?: string;
  sealedSha256?: string;
  signerLabel?: string;
  issuedAt?: string;
  message: string;
}

async function readSealRegistry(): Promise<Record<string, SealRegistryRecord>> {
  try {
    const raw = await fs.readFile(SEAL_REGISTRY_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function writeSealRegistry(reg: Record<string, SealRegistryRecord>): Promise<void> {
  await fs.writeFile(SEAL_REGISTRY_PATH, JSON.stringify(reg, null, 2), 'utf-8');
}

export async function stampQrVerificationSeal(
  sourceFileName: string,
  options: QrSealOptions = {}
): Promise<QrSealResult> {
  const startTime = Date.now();
  const { safeName, buf } = await readSourcePdf(sourceFileName);

  const sourceSha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const sealId = `SEAL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const issuedAt = new Date().toISOString();
  const signerLabel = (options.signerLabel || 'HTML2PDF Studio Authority').trim();

  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const totalPages = pdfDoc.getPageCount();

  let targetPages: number[] = [totalPages];
  if (options.pageTarget === 'first') {
    targetPages = [1];
  } else if (options.pageTarget === 'all') {
    targetPages = Array.from({ length: totalPages }, (_, i) => i + 1);
  } else if (typeof options.pageTarget === 'number' && Number.isInteger(options.pageTarget)) {
    targetPages = [Math.min(totalPages, Math.max(1, options.pageTarget))];
  }

  const qrPayload = JSON.stringify({
    sealId,
    sha256: sourceSha256.slice(0, 24),
    signer: signerLabel,
    issuedAt,
  });

  const qrDataUrl = await QRCode.toDataURL(qrPayload, {
    width: 192,
    margin: 1,
    color: { dark: '#0f172a', light: '#ffffff' },
  });
  const qrBytes = Buffer.from(qrDataUrl.split(',')[1] || '', 'base64');
  const qrImg = await pdfDoc.embedPng(qrBytes);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const monoFont = await pdfDoc.embedFont(StandardFonts.Courier);

  const position: SealCornerPosition =
    options.position === 'bottom-left' ||
    options.position === 'top-right' ||
    options.position === 'top-left'
      ? options.position
      : 'bottom-right';

  const cardW = 196;
  const cardH = 54;
  const pad = 18;

  for (const pageNum of targetPages) {
    const page = pdfDoc.getPage(pageNum - 1);
    const { width: pageW, height: pageH } = page.getSize();

    const cardX = position.endsWith('right') ? Math.max(pad, pageW - cardW - pad) : pad;
    const cardY = position.startsWith('top') ? Math.max(pad, pageH - cardH - pad) : pad;

    page.drawRectangle({
      x: cardX,
      y: cardY,
      width: cardW,
      height: cardH,
      color: rgb(0.98, 0.99, 1),
      borderColor: rgb(0.68, 0.74, 0.84),
      borderWidth: 0.75,
    });

    const qrSize = 44;
    page.drawImage(qrImg, {
      x: cardX + 5,
      y: cardY + 5,
      width: qrSize,
      height: qrSize,
    });

    const tx = cardX + 55;
    page.drawText('VERIFIED SEAL', {
      x: tx,
      y: cardY + 39,
      size: 7.5,
      font: boldFont,
      color: rgb(0.06, 0.42, 0.25),
    });
    page.drawText(`${sealId}`, {
      x: tx,
      y: cardY + 29,
      size: 7,
      font: monoFont,
      color: rgb(0.12, 0.16, 0.24),
    });
    page.drawText(`SHA256:${sourceSha256.slice(0, 14)}...`, {
      x: tx,
      y: cardY + 19,
      size: 6.5,
      font: monoFont,
      color: rgb(0.28, 0.34, 0.45),
    });
    page.drawText(`${signerLabel.slice(0, 24)}`, {
      x: tx,
      y: cardY + 9,
      size: 6.5,
      font: boldFont,
      color: rgb(0.22, 0.28, 0.38),
    });
  }

  // Embed structured seal manifest token in Keywords metadata without clobbering existing tags
  const existingKw = pdfDoc.getKeywords() || '';
  const cleanedKw = existingKw
    .split(',')
    .map((k) => k.trim())
    .filter((k) => k && !k.startsWith('HTML2PDF_SEAL_V1:'));
  cleanedKw.push(`HTML2PDF_SEAL_V1:${sealId}:${sourceSha256}`);
  pdfDoc.setKeywords(cleanedKw);
  pdfDoc.setModificationDate(new Date());

  const savedBytes = await pdfDoc.save({ useObjectStreams: true });
  const pdfBuffer = Buffer.from(savedBytes);
  const sealedSha256 = crypto.createHash('sha256').update(pdfBuffer).digest('hex');

  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(pdfBuffer, 'QrSeal');

  const rawBase = stripAllWorkflowSuffixes(safeName);
  const { outFileName, pdfPath } = await persistOutputPdf(
    pdfBuffer,
    options.outputFileName || rawBase,
    'sealed'
  );

  const registry = await readSealRegistry();
  registry[sealId] = {
    sealId,
    sourceSha256,
    sealedSha256,
    sourceFileName: safeName,
    sealedFileName: outFileName,
    signerLabel,
    issuedAt,
  };
  await writeSealRegistry(registry);

  return {
    sourceFileName: safeName,
    sealId,
    sourceSha256,
    sealedSha256,
    signerLabel,
    issuedAt,
    stampedPages: targetPages,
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

export async function verifyPdfQrSeal(sourceFileName: string): Promise<VerifyQrSealResult> {
  const { safeName, buf } = await readSourcePdf(sourceFileName);
  const currentSha256 = crypto.createHash('sha256').update(buf).digest('hex');
  const registry = await readSealRegistry();

  // First inspect PDF keywords for embedded seal marker
  let embeddedSealId: string | undefined;
  let embeddedSourceSha: string | undefined;
  try {
    const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true, updateMetadata: false });
    const kw = pdfDoc.getKeywords() || '';
    const match = /HTML2PDF_SEAL_V1:([A-Z0-9-]+):([a-f0-9]{64})/i.exec(kw);
    if (match) {
      embeddedSealId = match[1];
      embeddedSourceSha = match[2];
    }
  } catch {
    // ignore parse error
  }

  // Match either by exact sealedSha256 or by embedded sealId
  const bySealedHash = Object.values(registry).find((r) => r.sealedSha256 === currentSha256);
  if (bySealedHash) {
    return {
      fileName: safeName,
      currentSha256,
      status: 'verified',
      sealId: bySealedHash.sealId,
      sourceSha256: bySealedHash.sourceSha256,
      sealedSha256: bySealedHash.sealedSha256,
      signerLabel: bySealedHash.signerLabel,
      issuedAt: bySealedHash.issuedAt,
      message: `Authentic document seal verified (${bySealedHash.sealId}). SHA-256 checksum matches sealed snapshot exactly.`,
    };
  }

  const bySealId = embeddedSealId ? registry[embeddedSealId] : undefined;
  if (bySealId || embeddedSealId) {
    return {
      fileName: safeName,
      currentSha256,
      status: 'modified',
      sealId: embeddedSealId || bySealId?.sealId,
      sourceSha256: embeddedSourceSha || bySealId?.sourceSha256,
      sealedSha256: bySealId?.sealedSha256,
      signerLabel: bySealId?.signerLabel,
      issuedAt: bySealId?.issuedAt,
      message:
        'PDF contains a verification seal tag, but its current SHA-256 digest differs from the sealed file—this document was modified after sealing.',
    };
  }

  return {
    fileName: safeName,
    currentSha256,
    status: 'unsealed',
    message: 'No cryptographic verification seal found on this PDF. Stamp a QR Verification Seal to register its SHA-256 checksum.',
  };
}

// ============================================================================
// FEATURE 4: TEXT REDLINE & VERSION DIFF
// ============================================================================

export interface WordDiffToken {
  type: 'equal' | 'added' | 'removed';
  text: string;
}

export interface PageRedlineDiff {
  pageNumber: number;
  addedWords: number;
  removedWords: number;
  hasChanges: boolean;
  tokens: WordDiffToken[];
}

export interface TextRedlineResult extends ConvertResult {
  baselineFileName: string;
  revisedFileName: string;
  totalAddedWords: number;
  totalRemovedWords: number;
  changedPages: number[];
  pageDiffs: PageRedlineDiff[];
}

function computeWordDiff(oldText: string, newText: string): {
  tokens: WordDiffToken[];
  addedWords: number;
  removedWords: number;
} {
  const tokenize = (s: string) =>
    (s || '')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(Boolean);

  const a = tokenize(oldText).slice(0, 750);
  const b = tokenize(newText).slice(0, 750);
  const m = a.length;
  const n = b.length;

  // Compact DP LCS table
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const raw: WordDiffToken[] = [];
  let i = 0;
  let j = 0;
  let addedWords = 0;
  let removedWords = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      raw.push({ type: 'equal', text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      raw.push({ type: 'removed', text: a[i] });
      removedWords++;
      i++;
    } else {
      raw.push({ type: 'added', text: b[j] });
      addedWords++;
      j++;
    }
  }
  while (i < m) {
    raw.push({ type: 'removed', text: a[i++] });
    removedWords++;
  }
  while (j < n) {
    raw.push({ type: 'added', text: b[j++] });
    addedWords++;
  }

  // Coalesce adjacent runs of the same type
  const merged: WordDiffToken[] = [];
  for (const tok of raw) {
    const prev = merged[merged.length - 1];
    if (prev && prev.type === tok.type) {
      prev.text = `${prev.text} ${tok.text}`;
    } else {
      merged.push({ ...tok });
    }
  }

  return { tokens: merged, addedWords, removedWords };
}

export async function generateTextRedlineDiff(
  baselineFileName: string,
  revisedFileName: string,
  outputFileName?: string
): Promise<TextRedlineResult> {
  const startTime = Date.now();
  const baseSafe = path.basename((baselineFileName || '').trim());
  const revSafe = path.basename((revisedFileName || '').trim());
  if (!baseSafe || !revSafe) {
    throw new Error('Both baselineFileName and revisedFileName are required.');
  }

  await readSourcePdf(baseSafe);
  await readSourcePdf(revSafe);

  const [baseTexts, revTexts] = await Promise.all([
    extractPdfText(baseSafe),
    extractPdfText(revSafe),
  ]);

  const maxPages = Math.max(baseTexts.length, revTexts.length, 1);
  const pageDiffs: PageRedlineDiff[] = [];
  let totalAddedWords = 0;
  let totalRemovedWords = 0;
  const changedPages: number[] = [];

  for (let p = 1; p <= maxPages; p++) {
    const oldStr = baseTexts[p - 1]?.text || '';
    const newStr = revTexts[p - 1]?.text || '';
    const { tokens, addedWords, removedWords } = computeWordDiff(oldStr, newStr);
    const hasChanges = addedWords > 0 || removedWords > 0;
    if (hasChanges) changedPages.push(p);
    totalAddedWords += addedWords;
    totalRemovedWords += removedWords;
    pageDiffs.push({
      pageNumber: p,
      addedWords,
      removedWords,
      hasChanges,
      tokens,
    });
  }

  // Render clean Redline comparison report PDF using pdf-lib
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Redline Diff: ${baseSafe} vs ${revSafe}`);
  pdfDoc.setProducer('HTML2PDF Studio Redline Diff');
  pdfDoc.setCreationDate(new Date());

  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);

  const pageW = 595.28;
  const pageH = 841.89;
  const margin = 48;
  const usableW = pageW - margin * 2;

  let page = pdfDoc.addPage([pageW, pageH]);
  let cursorY = pageH - 56;

  const ensureSpace = (needed: number) => {
    if (cursorY - needed < margin) {
      page = pdfDoc.addPage([pageW, pageH]);
      cursorY = pageH - 56;
    }
  };

  page.drawText('Document Text Redline & Revision Summary', {
    x: margin,
    y: cursorY,
    size: 16,
    font: boldFont,
    color: rgb(0.08, 0.11, 0.18),
  });
  cursorY -= 20;

  page.drawText(`Baseline: ${baseSafe}`, {
    x: margin,
    y: cursorY,
    size: 9,
    font: regularFont,
    color: rgb(0.32, 0.38, 0.48),
  });
  cursorY -= 13;

  page.drawText(`Revised:  ${revSafe}`, {
    x: margin,
    y: cursorY,
    size: 9,
    font: regularFont,
    color: rgb(0.32, 0.38, 0.48),
  });
  cursorY -= 16;

  page.drawText(
    `Summary: +${totalAddedWords} word(s) added · -${totalRemovedWords} word(s) removed · ${changedPages.length} page(s) modified`,
    {
      x: margin,
      y: cursorY,
      size: 10,
      font: boldFont,
      color: rgb(0.12, 0.25, 0.54),
    }
  );
  cursorY -= 12;

  page.drawLine({
    start: { x: margin, y: cursorY },
    end: { x: pageW - margin, y: cursorY },
    thickness: 0.75,
    color: rgb(0.78, 0.82, 0.88),
  });
  cursorY -= 22;

  for (const pd of pageDiffs) {
    ensureSpace(44);
    page.drawText(
      `Page ${pd.pageNumber} — ${pd.hasChanges ? `+${pd.addedWords} added / -${pd.removedWords} removed` : 'No text changes'}`,
      {
        x: margin,
        y: cursorY,
        size: 11,
        font: boldFont,
        color: rgb(0.1, 0.14, 0.22),
      }
    );
    cursorY -= 16;

    if (!pd.hasChanges) {
      page.drawText('(Identical extracted text across both versions)', {
        x: margin,
        y: cursorY,
        size: 9,
        font: regularFont,
        color: rgb(0.45, 0.5, 0.58),
      });
      cursorY -= 20;
      continue;
    }

    // Wrap inline colored tokens smoothly
    let lineX = margin;
    const lineHeight = 14;
    const fontSize = 9.5;

    for (const tok of pd.tokens) {
      const words = tok.text.split(' ');
      for (const word of words) {
        if (!word) continue;
        const safeWord = word.replace(/[^\x20-\x7E]/g, '?');
        const label = tok.type === 'added' ? `+${safeWord}` : tok.type === 'removed' ? `-${safeWord}` : safeWord;
        const wWidth = regularFont.widthOfTextAtSize(`${label} `, fontSize);

        if (lineX + wWidth > margin + usableW) {
          lineX = margin;
          cursorY -= lineHeight;
          ensureSpace(lineHeight + 8);
        }

        if (tok.type === 'added') {
          page.drawRectangle({
            x: lineX - 1,
            y: cursorY - 2,
            width: Math.max(4, wWidth - 2),
            height: 11,
            color: rgb(0.86, 0.98, 0.9),
          });
          page.drawText(label, {
            x: lineX,
            y: cursorY,
            size: fontSize,
            font: boldFont,
            color: rgb(0.06, 0.45, 0.2),
          });
        } else if (tok.type === 'removed') {
          page.drawRectangle({
            x: lineX - 1,
            y: cursorY - 2,
            width: Math.max(4, wWidth - 2),
            height: 11,
            color: rgb(0.99, 0.88, 0.9),
          });
          page.drawText(label, {
            x: lineX,
            y: cursorY,
            size: fontSize,
            font: regularFont,
            color: rgb(0.72, 0.11, 0.14),
          });
          page.drawLine({
            start: { x: lineX, y: cursorY + 3 },
            end: { x: lineX + wWidth - 3, y: cursorY + 3 },
            thickness: 0.6,
            color: rgb(0.72, 0.11, 0.14),
          });
        } else {
          page.drawText(label, {
            x: lineX,
            y: cursorY,
            size: fontSize,
            font: regularFont,
            color: rgb(0.2, 0.24, 0.32),
          });
        }

        lineX += wWidth;
      }
    }

    cursorY -= 24;
  }

  const savedBytes = await pdfDoc.save({ useObjectStreams: true });
  const pdfBuffer = Buffer.from(savedBytes);
  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(pdfBuffer, 'RedlineDiff');

  const rawBase = stripAllWorkflowSuffixes(revSafe);
  const { outFileName, pdfPath } = await persistOutputPdf(
    pdfBuffer,
    outputFileName || rawBase,
    'redline'
  );

  return {
    baselineFileName: baseSafe,
    revisedFileName: revSafe,
    totalAddedWords,
    totalRemovedWords,
    changedPages,
    pageDiffs,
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
// FEATURE 6: PAGE MARGIN & BLEED NORMALIZER
// ============================================================================

export type NormalizerTargetSize = 'A4' | 'Letter' | 'Legal';
export type NormalizerOrientation = 'auto' | 'portrait' | 'landscape';

export interface NormalizeBleedOptions {
  targetSize?: NormalizerTargetSize;
  orientation?: NormalizerOrientation;
  marginPt?: number;
  bleedPt?: number; // e.g., 8.5pt (~3mm) or 9pt (0.125in)
  drawTrimMarks?: boolean;
  outputFileName?: string;
}

export interface NormalizeBleedResult extends ConvertResult {
  sourceFileName: string;
  targetSize: NormalizerTargetSize;
  bleedPt: number;
  marginPt: number;
}

const STANDARD_PAPER_PT: Record<NormalizerTargetSize, { width: number; height: number }> = {
  A4: { width: 595.28, height: 841.89 },
  Letter: { width: 612, height: 792 },
  Legal: { width: 612, height: 1008 },
};

export async function normalizePdfPagesAndBleed(
  sourceFileName: string,
  options: NormalizeBleedOptions = {}
): Promise<NormalizeBleedResult> {
  const startTime = Date.now();
  const { safeName, buf } = await readSourcePdf(sourceFileName);
  const sourceDoc = await PDFDocument.load(buf, { ignoreEncryption: true });

  const targetSize: NormalizerTargetSize =
    options.targetSize === 'Letter' || options.targetSize === 'Legal' ? options.targetSize : 'A4';
  const orientation: NormalizerOrientation =
    options.orientation === 'portrait' || options.orientation === 'landscape'
      ? options.orientation
      : 'auto';
  const marginPt = Math.max(0, Math.min(72, Number(options.marginPt ?? 18)));
  const bleedPt = Math.max(0, Math.min(36, Number(options.bleedPt ?? 8.5)));
  const drawTrimMarks = options.drawTrimMarks !== false;

  const baseDims = STANDARD_PAPER_PT[targetSize];
  const newDoc = await PDFDocument.create();
  preserveBasicMetadata(sourceDoc, newDoc, 'HTML2PDF Studio Bleed Normalizer');

  const srcPages = sourceDoc.getPages();
  const embeddedPages = await newDoc.embedPages(srcPages);

  for (let i = 0; i < srcPages.length; i++) {
    const emb = embeddedPages[i];
    const isSrcLandscape = emb.width > emb.height;
    const useLandscape =
      orientation === 'landscape' ? true : orientation === 'portrait' ? false : isSrcLandscape;

    const trimW = useLandscape ? baseDims.height : baseDims.width;
    const trimH = useLandscape ? baseDims.width : baseDims.height;
    const mediaW = trimW + bleedPt * 2;
    const mediaH = trimH + bleedPt * 2;

    const outPage = newDoc.addPage([mediaW, mediaH]);
    outPage.setMediaBox(0, 0, mediaW, mediaH);
    outPage.setBleedBox(0, 0, mediaW, mediaH);
    outPage.setTrimBox(bleedPt, bleedPt, trimW, trimH);

    const safeW = Math.max(24, trimW - marginPt * 2);
    const safeH = Math.max(24, trimH - marginPt * 2);
    const scale = Math.min(safeW / Math.max(1, emb.width), safeH / Math.max(1, emb.height));
    const drawW = emb.width * scale;
    const drawH = emb.height * scale;
    const drawX = bleedPt + marginPt + (safeW - drawW) / 2;
    const drawY = bleedPt + marginPt + (safeH - drawH) / 2;

    outPage.drawPage(emb, {
      x: drawX,
      y: drawY,
      width: drawW,
      height: drawH,
    });

    if (drawTrimMarks && bleedPt >= 3) {
      const markColor = rgb(0.45, 0.52, 0.62);
      const tick = Math.min(bleedPt - 1, 10);
      // Four corner crop ticks around TrimBox
      const corners = [
        [bleedPt, bleedPt],
        [bleedPt + trimW, bleedPt],
        [bleedPt, bleedPt + trimH],
        [bleedPt + trimW, bleedPt + trimH],
      ];
      for (let c = 0; c < corners.length; c++) {
        const [cx, cy] = corners[c];
        const dx = c % 2 === 0 ? -tick : tick;
        const dy = c < 2 ? -tick : tick;
        outPage.drawLine({ start: { x: cx + dx, y: cy }, end: { x: cx, y: cy }, thickness: 0.45, color: markColor });
        outPage.drawLine({ start: { x: cx, y: cy + dy }, end: { x: cx, y: cy }, thickness: 0.45, color: markColor });
      }
    }
  }

  const savedBytes = await newDoc.save({ useObjectStreams: true });
  const pdfBuffer = Buffer.from(savedBytes);
  const pageMetrics = extractPageMetricsFromDoc(newDoc);
  const pageTexts = await extractPageTextsSafe(pdfBuffer, 'NormalizeBleed');

  const rawBase = stripAllWorkflowSuffixes(safeName);
  const { outFileName, pdfPath } = await persistOutputPdf(
    pdfBuffer,
    options.outputFileName || rawBase,
    'normalized'
  );

  return {
    sourceFileName: safeName,
    targetSize,
    bleedPt,
    marginPt,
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

// ============================================================================
// IMPROVEMENT 3: HISTORY SEARCH, FILTER & PINNING STORE
// ============================================================================

export interface HistoryMetaStore {
  pinnedFiles: string[];
  tagsByFile: Record<string, string[]>;
  collectionsByFile: Record<string, string>;
  agentNamespacesByFile: Record<string, string>;
}

export async function getHistoryMetaStore(): Promise<HistoryMetaStore> {
  try {
    const raw = await fs.readFile(HISTORY_META_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      pinnedFiles: Array.isArray(parsed.pinnedFiles) ? parsed.pinnedFiles : [],
      tagsByFile: parsed.tagsByFile && typeof parsed.tagsByFile === 'object' ? parsed.tagsByFile : {},
      collectionsByFile:
        parsed.collectionsByFile && typeof parsed.collectionsByFile === 'object' ? parsed.collectionsByFile : {},
      agentNamespacesByFile:
        parsed.agentNamespacesByFile && typeof parsed.agentNamespacesByFile === 'object'
          ? parsed.agentNamespacesByFile
          : {},
    };
  } catch {
    return { pinnedFiles: [], tagsByFile: {}, collectionsByFile: {}, agentNamespacesByFile: {} };
  }
}

async function writeHistoryMetaStore(store: HistoryMetaStore): Promise<void> {
  await fs.writeFile(HISTORY_META_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

export async function toggleHistoryPin(fileName: string): Promise<HistoryMetaStore> {
  const safeName = path.basename((fileName || '').trim());
  const store = await getHistoryMetaStore();
  if (store.pinnedFiles.includes(safeName)) {
    store.pinnedFiles = store.pinnedFiles.filter((f) => f !== safeName);
  } else {
    store.pinnedFiles = [safeName, ...store.pinnedFiles];
  }
  await writeHistoryMetaStore(store);
  return store;
}

export async function updateHistoryTags(fileName: string, tags: string[]): Promise<HistoryMetaStore> {
  const safeName = path.basename((fileName || '').trim());
  const store = await getHistoryMetaStore();
  const cleanTags = Array.from(new Set((tags || []).map((t) => String(t).trim()).filter(Boolean))).slice(0, 8);
  if (cleanTags.length === 0) {
    delete store.tagsByFile[safeName];
  } else {
    store.tagsByFile[safeName] = cleanTags;
  }
  await writeHistoryMetaStore(store);
  return store;
}

export async function updateHistoryCollection(fileName: string, collection?: string | null): Promise<HistoryMetaStore> {
  const safeName = path.basename((fileName || '').trim());
  const store = await getHistoryMetaStore();
  const cleanCol = (collection || '').trim().slice(0, 32);
  if (!cleanCol || cleanCol.toLowerCase() === 'all') {
    delete store.collectionsByFile[safeName];
  } else {
    store.collectionsByFile[safeName] = cleanCol;
  }
  await writeHistoryMetaStore(store);
  return store;
}

export async function setHistoryAgentNamespace(fileName: string, namespace: string): Promise<void> {
  const safeName = path.basename((fileName || '').trim());
  const cleanNs = (namespace || '').trim().slice(0, 64);
  if (!safeName || !cleanNs) return;
  const store = await getHistoryMetaStore();
  store.agentNamespacesByFile[safeName] = cleanNs;
  await writeHistoryMetaStore(store);
}

export async function cleanupFilesInAgentNamespace(namespace: string): Promise<{
  namespace: string;
  deletedFiles: string[];
}> {
  const cleanNs = (namespace || '').trim();
  if (!cleanNs) {
    throw new Error('namespace is required for cleanup.');
  }
  const store = await getHistoryMetaStore();
  const matching = Object.entries(store.agentNamespacesByFile)
    .filter(([, ns]) => ns === cleanNs)
    .map(([fileName]) => fileName);

  const deletedFiles: string[] = [];
  for (const fileName of matching) {
    const safeName = path.basename(fileName);
    const fullPath = path.join(OUTPUT_DIR, safeName);
    try {
      await fs.unlink(fullPath);
      deletedFiles.push(safeName);
    } catch {
      // ignore already deleted
    }
    delete store.agentNamespacesByFile[safeName];
    delete store.collectionsByFile[safeName];
    delete store.tagsByFile[safeName];
    store.pinnedFiles = store.pinnedFiles.filter((f) => f !== safeName);
  }
  await writeHistoryMetaStore(store);
  return { namespace: cleanNs, deletedFiles };
}

// ============================================================================
// FEATURE 5 & IMPROVEMENT 4: PIPELINE RECIPES & BACKGROUND JOB QUEUE
// ============================================================================

export type PipelineStepType =
  | 'normalize-bleed'
  | 'watermark-scrub'
  | 'qr-seal'
  | 'rotate-optimize'
  | 'outline-toc'
  | 'redact-pii'
  | 'nup-impose';

export interface PipelineStepConfig {
  id: string;
  tool: PipelineStepType;
  label: string;
  params: Record<string, any>;
}

export interface PipelineRecipe {
  id: string;
  name: string;
  description: string;
  builtIn?: boolean;
  steps: PipelineStepConfig[];
  updatedAt: string;
}

const DEFAULT_RECIPES: PipelineRecipe[] = [
  {
    id: 'recipe-confidential-release',
    name: 'Confidential Release Package',
    description: 'Scrub privacy metadata, stamp CONFIDENTIAL watermark, embed QR checksum seal, and compact.',
    builtIn: true,
    updatedAt: '2026-11-14T00:00:00.000Z',
    steps: [
      {
        id: 'step-1',
        tool: 'watermark-scrub',
        label: 'Stamp CONFIDENTIAL & Scrub XMP',
        params: {
          watermark: { enabled: true, text: 'CONFIDENTIAL', mode: 'diagonal', opacity: 0.18, fontSize: 42, color: '#dc2626' },
          scrubFields: ['creator', 'producer', 'xmp'],
        },
      },
      {
        id: 'step-2',
        tool: 'qr-seal',
        label: 'Attach SHA-256 Verification Seal',
        params: { signerLabel: 'Enterprise Release Gate', position: 'bottom-right', pageTarget: 'last' },
      },
      {
        id: 'step-3',
        tool: 'rotate-optimize',
        label: 'Lossless Stream Optimization',
        params: { preset: 'lossless' },
      },
    ],
  },
  {
    id: 'recipe-print-booklet',
    name: 'Print-Ready A4 Bleed & 2-Up Booklet',
    description: 'Auto-build outline TOC, normalize A4 bleed trim boxes, and impose 2-up print sheets.',
    builtIn: true,
    updatedAt: '2026-11-14T00:00:00.000Z',
    steps: [
      {
        id: 'step-1',
        tool: 'outline-toc',
        label: 'Auto-Detect Outline + TOC Page',
        params: { insertTocPage: true, tocTitle: 'Table of Contents' },
      },
      {
        id: 'step-2',
        tool: 'normalize-bleed',
        label: 'Normalize A4 + 3mm Print Bleed',
        params: { targetSize: 'A4', bleedPt: 8.5, marginPt: 18, drawTrimMarks: true },
      },
      {
        id: 'step-3',
        tool: 'nup-impose',
        label: '2-Up Print Sheet Imposition',
        params: { pagesPerSheet: 2, layoutMode: 'grid', sheetSize: 'A4', drawCutMarks: true },
      },
    ],
  },
];

export async function listPipelineRecipes(): Promise<PipelineRecipe[]> {
  try {
    const raw = await fs.readFile(RECIPES_STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // seed defaults
  }
  await fs.writeFile(RECIPES_STORE_PATH, JSON.stringify(DEFAULT_RECIPES, null, 2), 'utf-8');
  return DEFAULT_RECIPES;
}

export async function savePipelineRecipe(recipe: Omit<PipelineRecipe, 'id' | 'updatedAt'> & { id?: string }): Promise<PipelineRecipe> {
  const name = (recipe.name || '').trim();
  if (!name) throw new Error('Recipe name is required.');
  if (!Array.isArray(recipe.steps) || recipe.steps.length === 0) {
    throw new Error('Recipe must include at least one workflow step.');
  }
  const existing = await listPipelineRecipes();
  const id = recipe.id || `recipe-${crypto.randomUUID().slice(0, 8)}`;
  const entry: PipelineRecipe = {
    id,
    name,
    description: (recipe.description || '').trim() || `${recipe.steps.length}-step PDF automation workflow`,
    builtIn: false,
    steps: recipe.steps,
    updatedAt: new Date().toISOString(),
  };
  const next = existing.some((r) => r.id === id)
    ? existing.map((r) => (r.id === id ? entry : r))
    : [entry, ...existing];
  await fs.writeFile(RECIPES_STORE_PATH, JSON.stringify(next, null, 2), 'utf-8');
  return entry;
}

export async function deletePipelineRecipe(id: string): Promise<PipelineRecipe[]> {
  const existing = await listPipelineRecipes();
  const next = existing.filter((r) => r.id !== id || r.builtIn);
  await fs.writeFile(RECIPES_STORE_PATH, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}

export interface BackgroundJobRecord {
  jobId: string;
  title: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  totalUnits: number;
  completedUnits: number;
  currentStepLabel: string;
  startedAt: string;
  finishedAt?: string;
  targetFiles: string[];
  results: Array<{ sourceFileName: string; outputFile: ConvertResult }>;
  error?: string;
}

const jobStore = new Map<string, BackgroundJobRecord>();
export const jobEventEmitter = new EventEmitter();
jobEventEmitter.setMaxListeners(50);

function emitJobUpdate(job: BackgroundJobRecord) {
  jobEventEmitter.emit(`job:${job.jobId}`, job);
  jobEventEmitter.emit('jobs:list', listBackgroundJobs());
}

export function listBackgroundJobs(): BackgroundJobRecord[] {
  return Array.from(jobStore.values()).sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  );
}

export function getBackgroundJob(jobId: string): BackgroundJobRecord | undefined {
  return jobStore.get(jobId);
}

export function cancelBackgroundJob(jobId: string): BackgroundJobRecord | undefined {
  const job = jobStore.get(jobId);
  if (!job) return undefined;
  if (job.status === 'queued' || job.status === 'running') {
    job.status = 'cancelled';
    job.finishedAt = new Date().toISOString();
    job.currentStepLabel = 'Cancelled by user';
    emitJobUpdate({ ...job });
  }
  return job;
}

export function startBatchRecipeJob(options: {
  recipeName: string;
  targetFiles: string[];
  steps: PipelineStepConfig[];
}): BackgroundJobRecord {
  const targetFiles = (options.targetFiles || []).map((f) => path.basename(f.trim())).filter(Boolean);
  const steps = Array.isArray(options.steps) ? options.steps : [];
  if (targetFiles.length === 0) throw new Error('Select at least one PDF file for the batch pipeline.');
  if (steps.length === 0) throw new Error('Pipeline requires at least one step.');

  const jobId = `job-${crypto.randomUUID().slice(0, 8)}`;
  const job: BackgroundJobRecord = {
    jobId,
    title: options.recipeName || `Batch Recipe (${steps.length} steps)`,
    status: 'queued',
    totalUnits: targetFiles.length * steps.length,
    completedUnits: 0,
    currentStepLabel: 'Queued...',
    startedAt: new Date().toISOString(),
    targetFiles,
    results: [],
  };
  jobStore.set(jobId, job);
  emitJobUpdate({ ...job });

  // Run asynchronously without blocking HTTP response
  (async () => {
    job.status = 'running';
    emitJobUpdate({ ...job });

    try {
      for (const initialFile of targetFiles) {
        if ((job.status as string) === 'cancelled') break;
        let activeFile = initialFile;
        let lastOutputResult: ConvertResult | null = null;

        for (let sIdx = 0; sIdx < steps.length; sIdx++) {
          if ((job.status as string) === 'cancelled') break;
          const step = steps[sIdx];
          job.currentStepLabel = `${initialFile} · Step ${sIdx + 1}/${steps.length}: ${step.label || step.tool}`;
          emitJobUpdate({ ...job });

          const p = step.params || {};
          if (step.tool === 'normalize-bleed') {
            lastOutputResult = await normalizePdfPagesAndBleed(activeFile, p);
          } else if (step.tool === 'watermark-scrub') {
            lastOutputResult = await watermarkAndScrubPdf(activeFile, p);
          } else if (step.tool === 'qr-seal') {
            lastOutputResult = await stampQrVerificationSeal(activeFile, p);
          } else if (step.tool === 'rotate-optimize') {
            lastOutputResult = await rotateAndOptimizePdf(activeFile, p);
          } else if (step.tool === 'nup-impose') {
            lastOutputResult = await imposeNupPdf(activeFile, p);
          } else if (step.tool === 'outline-toc') {
            const inspected = await inspectPdfOutlineAndHeadings(activeFile);
            lastOutputResult = await buildPdfOutlineAndToc(activeFile, {
              nodes: inspected.nodes,
              insertTocPage: p.insertTocPage !== false,
              tocTitle: p.tocTitle || 'Table of Contents',
            });
          } else if (step.tool === 'redact-pii') {
            const scan = await scanPdfForPii(activeFile, {
              categories: p.categories || ['email', 'phone', 'ssn', 'card', 'ip'],
              customPattern: p.customPattern,
            });
            if (scan.matches.length > 0) {
              lastOutputResult = await redactPdfPages(activeFile, {
                boxes: scan.matches,
                permanentBurnIn: p.permanentBurnIn !== false,
              });
            }
          }

          if (lastOutputResult) {
            activeFile = lastOutputResult.fileName;
          }

          job.completedUnits++;
          emitJobUpdate({ ...job });
        }

        if (lastOutputResult && (job.status as string) !== 'cancelled') {
          job.results.push({ sourceFileName: initialFile, outputFile: lastOutputResult });
        }
      }

      if ((job.status as string) !== 'cancelled') {
        job.status = 'completed';
        job.currentStepLabel = `Completed ${job.results.length} PDF output(s)`;
        job.finishedAt = new Date().toISOString();
      }
    } catch (err: any) {
      job.status = 'failed';
      job.error = err?.message || 'Batch pipeline failed';
      job.currentStepLabel = `Failed: ${job.error}`;
      job.finishedAt = new Date().toISOString();
    } finally {
      emitJobUpdate({ ...job });
    }
  })();

  return job;
}
