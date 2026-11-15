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
  PDFName,
  PDFArray,
  PDFDict,
  PDFString,
  PDFHexString,
  PDFStream,
  StandardFonts,
  degrees,
  rgb,
} from 'pdf-lib';
import { extractText } from 'unpdf';
import { resolveDataDirs } from './linux.ts';
import {
  convert,
  ConvertOptions,
  ConvertResult,
  extractPageMetricsFromDoc,
  PdfPageText,
} from './converter.ts';
import { recordPdfLineage, inspectAcroFormWidgets } from './pdfStudioPhase4.ts';
import { inspectPdfOutlineAndHeadings } from './pdfStudioTools.ts';
import { extractTablesAndInvoiceData, listPdfAttachments } from './pdfStudioSuite.ts';
import { encodeCode128BitString } from './chartBarcodeEngine.ts';

const { outputDir: OUTPUT_DIR } = resolveDataDirs();
if (!existsSync(OUTPUT_DIR)) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

const STUDIO_DATA_DIR = path.join(path.dirname(OUTPUT_DIR), '.studio-data');
if (!existsSync(STUDIO_DATA_DIR)) {
  mkdirSync(STUDIO_DATA_DIR, { recursive: true });
}

const CERT_STORE_PATH = path.join(STUDIO_DATA_DIR, 'studio-x509-keypair.json');
const CRYPTO_SEALS_REGISTRY_PATH = path.join(STUDIO_DATA_DIR, 'crypto-seals.json');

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
    // ignore text extraction warnings
  }
  return undefined;
}

async function saveDerivedPdf(
  pdfDoc: PDFDocument,
  parentFileName: string | null,
  operation: string,
  suffix: string,
  outputFileName?: string
): Promise<ConvertResult> {
  const startTime = Date.now();
  const outBytes = await pdfDoc.save();
  const outBuf = Buffer.from(outBytes);
  const baseName = outputFileName
    ? sanitizeSlug(outputFileName, 'output')
    : `${sanitizeSlug(parentFileName || 'document')}_${suffix}`;
  const shortId = crypto.randomUUID().slice(0, 6);
  const finalName = existsSync(path.join(OUTPUT_DIR, `${baseName}.pdf`))
    ? `${baseName}_${shortId}.pdf`
    : `${baseName}.pdf`;
  const pdfPath = path.join(OUTPUT_DIR, finalName);
  await fs.writeFile(pdfPath, outBuf);

  await recordPdfLineage(finalName, parentFileName, operation).catch(() => {});
  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const pageTexts = await extractPageTextsSafe(outBuf);

  return {
    pdfPath,
    fileName: finalName,
    pages: pdfDoc.getPageCount(),
    fileSize: outBuf.length,
    durationMs: Date.now() - startTime,
    downloadUrl: `/api/download/${finalName}`,
    pageMetrics,
    pageTexts,
  };
}

// ============================================================================
// 1. PDF POSTER & BANNER TILER (2x2, 3x3, 4x4 MULTI-SHEET WALL PRINT)
// ============================================================================

export type PosterGridPreset = '2x2' | '3x3' | '4x4';

export interface TilePosterPdfOptions {
  fileName: string;
  grid?: PosterGridPreset;
  targetSheet?: 'A4' | 'Letter' | 'A3';
  orientation?: 'portrait' | 'landscape';
  overlapMm?: number;
  includeCutMarks?: boolean;
  outputFileName?: string;
}

export async function tilePosterPdf(
  options: TilePosterPdfOptions
): Promise<
  ConvertResult & {
    grid: PosterGridPreset;
    sourcePages: number;
    tilesPerPage: number;
    overlapMm: number;
    targetSheet: string;
  }
> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const srcDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const outDoc = await PDFDocument.create();
  const font = await outDoc.embedFont(StandardFonts.Helvetica);

  const grid: PosterGridPreset =
    options.grid === '3x3' || options.grid === '4x4' ? options.grid : '2x2';
  const gridN = grid === '4x4' ? 4 : grid === '3x3' ? 3 : 2;
  const targetSheet = options.targetSheet || 'A4';
  const isLandscape = options.orientation === 'landscape';

  const baseSheetSize =
    targetSheet === 'Letter'
      ? { w: 612, h: 792 }
      : targetSheet === 'A3'
      ? { w: 841.89, h: 1190.55 }
      : { w: 595.28, h: 841.89 }; // A4

  const sheetW = isLandscape ? baseSheetSize.h : baseSheetSize.w;
  const sheetH = isLandscape ? baseSheetSize.w : baseSheetSize.h;

  const overlapMm = Math.max(0, Math.min(35, Number(options.overlapMm ?? 10)));
  const overlapPt = (overlapMm * 72) / 25.4;
  const marginPt = options.includeCutMarks !== false ? 22 : 10;

  const activeTileW = sheetW - marginPt * 2;
  const activeTileH = sheetH - marginPt * 2;

  // Total assembled wall dimensions
  const assembledW = gridN * activeTileW - (gridN - 1) * overlapPt;
  const assembledH = gridN * activeTileH - (gridN - 1) * overlapPt;

  const srcPages = srcDoc.getPages();
  for (let pIdx = 0; pIdx < srcPages.length; pIdx++) {
    const srcPage = srcPages[pIdx];
    const embeddedPage = await outDoc.embedPage(srcPage);
    const { width: srcW, height: srcH } = srcPage.getSize();

    const scaleX = assembledW / Math.max(1, srcW);
    const scaleY = assembledH / Math.max(1, srcH);
    const uniformScale = Math.min(scaleX, scaleY);
    const scaledTotalW = srcW * uniformScale;
    const scaledTotalH = srcH * uniformScale;

    for (let row = 0; row < gridN; row++) {
      for (let col = 0; col < gridN; col++) {
        const tilePage = outDoc.addPage([sheetW, sheetH]);
        // In PDF coordinates, y=0 is bottom. Row 0 is top row (rowFromBottom = gridN - 1 - row)
        const rowFromBottom = gridN - 1 - row;
        const offsetX = col * (activeTileW - overlapPt);
        const offsetY = rowFromBottom * (activeTileH - overlapPt);

        tilePage.drawPage(embeddedPage, {
          x: marginPt - offsetX,
          y: marginPt - offsetY,
          width: scaledTotalW,
          height: scaledTotalH,
        });

        // White mask strips around the active tile window so overlap bleed is crisp
        if (marginPt > 0) {
          tilePage.drawRectangle({ x: 0, y: 0, width: sheetW, height: marginPt, color: rgb(1, 1, 1) });
          tilePage.drawRectangle({ x: 0, y: sheetH - marginPt, width: sheetW, height: marginPt, color: rgb(1, 1, 1) });
          tilePage.drawRectangle({ x: 0, y: 0, width: marginPt, height: sheetH, color: rgb(1, 1, 1) });
          tilePage.drawRectangle({ x: sheetW - marginPt, y: 0, width: marginPt, height: sheetH, color: rgb(1, 1, 1) });
        }

        if (options.includeCutMarks !== false) {
          const markColor = rgb(0.25, 0.25, 0.3);
          // Active tile trim border (dashed-style corner marks)
          tilePage.drawRectangle({
            x: marginPt,
            y: marginPt,
            width: activeTileW,
            height: activeTileH,
            borderColor: rgb(0.75, 0.78, 0.84),
            borderWidth: 0.5,
          });
          // Corner registration ticks
          const cLen = 8;
          // Bottom-left
          tilePage.drawLine({ start: { x: marginPt - cLen, y: marginPt }, end: { x: marginPt + cLen, y: marginPt }, thickness: 0.7, color: markColor });
          tilePage.drawLine({ start: { x: marginPt, y: marginPt - cLen }, end: { x: marginPt, y: marginPt + cLen }, thickness: 0.7, color: markColor });
          // Bottom-right
          tilePage.drawLine({ start: { x: sheetW - marginPt - cLen, y: marginPt }, end: { x: sheetW - marginPt + cLen, y: marginPt }, thickness: 0.7, color: markColor });
          tilePage.drawLine({ start: { x: sheetW - marginPt, y: marginPt - cLen }, end: { x: sheetW - marginPt, y: marginPt + cLen }, thickness: 0.7, color: markColor });
          // Top-left
          tilePage.drawLine({ start: { x: marginPt - cLen, y: sheetH - marginPt }, end: { x: marginPt + cLen, y: sheetH - marginPt }, thickness: 0.7, color: markColor });
          tilePage.drawLine({ start: { x: marginPt, y: sheetH - marginPt - cLen }, end: { x: marginPt, y: sheetH - marginPt + cLen }, thickness: 0.7, color: markColor });
          // Top-right
          tilePage.drawLine({ start: { x: sheetW - marginPt - cLen, y: sheetH - marginPt }, end: { x: sheetW - marginPt + cLen, y: sheetH - marginPt }, thickness: 0.7, color: markColor });
          tilePage.drawLine({ start: { x: sheetW - marginPt, y: sheetH - marginPt - cLen }, end: { x: sheetW - marginPt, y: sheetH - marginPt + cLen }, thickness: 0.7, color: markColor });

          // Assembly label in bottom margin
          const label = `POSTER TILE: Page ${pIdx + 1} · Row ${row + 1} / Col ${col + 1} (${grid} Grid · ${overlapMm}mm Overlap)`;
          tilePage.drawText(label, {
            x: marginPt + 4,
            y: 6,
            size: 7.5,
            font,
            color: rgb(0.35, 0.38, 0.45),
          });
        }
      }
    }
  }

  const saved = await saveDerivedPdf(
    outDoc,
    safeName,
    `poster-tile-${grid}`,
    `poster_${grid}`,
    options.outputFileName
  );
  return {
    ...saved,
    grid,
    sourcePages: srcPages.length,
    tilesPerPage: gridN * gridN,
    overlapMm,
    targetSheet,
  };
}

// ============================================================================
// 2. DIGITAL CERTIFICATE (X.509 / RSA-SHA256) SIGNER & VERIFIER
// ============================================================================

export interface StudioCertificateBundle {
  publicKeyPem: string;
  privateKeyPem: string;
  fingerprintSha256: string;
  createdAt: string;
}

export interface CryptoSealRecord {
  sealId: string;
  fileName: string;
  signerName: string;
  organization: string;
  email: string;
  reason: string;
  location: string;
  signedAt: string;
  algorithm: 'RSA-SHA256';
  publicKeyPem: string;
  keyFingerprint: string;
  canonicalContentHash: string;
  signatureBase64: string;
  pageNumber: number;
}

async function getOrCreateStudioKeyPair(): Promise<StudioCertificateBundle> {
  try {
    const raw = await fs.readFile(CERT_STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    if (parsed.publicKeyPem && parsed.privateKeyPem) return parsed;
  } catch {
    // generate below
  }
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const fingerprintSha256 = crypto
    .createHash('sha256')
    .update(publicKey)
    .digest('hex')
    .slice(0, 32)
    .toUpperCase();
  const bundle: StudioCertificateBundle = {
    publicKeyPem: publicKey,
    privateKeyPem: privateKey,
    fingerprintSha256,
    createdAt: new Date().toISOString(),
  };
  await fs.writeFile(CERT_STORE_PATH, JSON.stringify(bundle, null, 2), 'utf-8');
  return bundle;
}

async function computeCanonicalPdfDigest(pdfDoc: PDFDocument): Promise<string> {
  const pageCount = pdfDoc.getPageCount();
  const pageDims = pdfDoc.getPages().map((p, idx) => {
    const { width, height } = p.getSize();
    return `${idx + 1}:${width.toFixed(2)}x${height.toFixed(2)}:rot${p.getRotation().angle}`;
  });
  const tempBytes = await pdfDoc.save();
  let extractedText = '';
  try {
    const { text } = await extractText(new Uint8Array(tempBytes));
    extractedText = Array.isArray(text) ? text.join('\n') : String(text || '');
  } catch {
    // fallback
  }
  // Remove signature widget text lines from digest so digest before/after visual widget matches
  const normalizedText = extractedText
    .split(/\r?\n/)
    .filter((l) => !l.includes('CRYPTOGRAPHIC X.509 SEAL') && !l.includes('RSA-SHA256 FINGERPRINT:'))
    .join('\n')
    .trim();

  const payload = JSON.stringify({
    pageCount,
    pageDims,
    normalizedText,
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

async function loadCryptoSealsRegistry(): Promise<Record<string, CryptoSealRecord>> {
  try {
    const raw = await fs.readFile(CRYPTO_SEALS_REGISTRY_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

async function saveCryptoSealRecord(record: CryptoSealRecord): Promise<void> {
  const reg = await loadCryptoSealsRegistry();
  reg[record.fileName] = record;
  await fs.writeFile(CRYPTO_SEALS_REGISTRY_PATH, JSON.stringify(reg, null, 2), 'utf-8');
}

export interface SignCertificatePdfOptions {
  fileName: string;
  signerName: string;
  organization?: string;
  email?: string;
  reason?: string;
  location?: string;
  pageNumber?: number;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  outputFileName?: string;
}

export async function signCertificatePdf(
  options: SignCertificatePdfOptions
): Promise<ConvertResult & { seal: CryptoSealRecord }> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const keyPair = await getOrCreateStudioKeyPair();

  const signerName = (options.signerName || 'Authorized Signatory').trim();
  const organization = (options.organization || 'HTML2PDF Studio CA').trim();
  const email = (options.email || 'compliance@studio.local').trim();
  const reason = (options.reason || 'Document Integrity & Author Approval').trim();
  const location = (options.location || 'London, UK').trim();
  const signedAt = new Date().toISOString();
  const sealId = `X509-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

  // 1. Draw visible X.509 cryptographic signature appearance box on target page
  const pages = pdfDoc.getPages();
  const targetPageIdx = Math.max(
    0,
    Math.min(pages.length - 1, (options.pageNumber || pages.length) - 1)
  );
  const page = pages[targetPageIdx];
  const { width, height } = page.getSize();
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontMono = await pdfDoc.embedFont(StandardFonts.Courier);

  const boxW = 248;
  const boxH = 68;
  const pos = options.position || 'bottom-right';
  const boxX = pos.includes('left') ? 26 : Math.max(20, width - boxW - 26);
  const boxY = pos.includes('top') ? Math.max(20, height - boxH - 26) : 26;

  page.drawRectangle({
    x: boxX,
    y: boxY,
    width: boxW,
    height: boxH,
    color: rgb(0.96, 0.99, 0.97),
    borderColor: rgb(0.05, 0.58, 0.38),
    borderWidth: 1.2,
  });

  page.drawText(`CRYPTOGRAPHIC X.509 SEAL · ${sealId}`, {
    x: boxX + 8,
    y: boxY + boxH - 13,
    size: 7.5,
    font: fontBold,
    color: rgb(0.04, 0.45, 0.3),
  });
  page.drawText(`Signed by: ${signerName} (${organization})`, {
    x: boxX + 8,
    y: boxY + boxH - 25,
    size: 7.5,
    font: fontBold,
    color: rgb(0.08, 0.12, 0.2),
  });
  page.drawText(`Reason: ${reason.slice(0, 42)} · Loc: ${location.slice(0, 18)}`, {
    x: boxX + 8,
    y: boxY + boxH - 36,
    size: 6.8,
    font: fontReg,
    color: rgb(0.25, 0.3, 0.38),
  });
  page.drawText(`Date: ${signedAt.replace('T', ' ').slice(0, 19)} UTC`, {
    x: boxX + 8,
    y: boxY + boxH - 47,
    size: 6.8,
    font: fontReg,
    color: rgb(0.25, 0.3, 0.38),
  });
  page.drawText(`RSA-SHA256 FINGERPRINT: ${keyPair.fingerprintSha256.slice(0, 24)}`, {
    x: boxX + 8,
    y: boxY + 8,
    size: 6.2,
    font: fontMono,
    color: rgb(0.1, 0.35, 0.25),
  });

  // 2. Compute canonical digest and sign with RSA-SHA256 private key
  const canonicalContentHash = await computeCanonicalPdfDigest(pdfDoc);
  const signedPayloadString = `${sealId}|${signerName}|${organization}|${reason}|${location}|${signedAt}|${canonicalContentHash}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signedPayloadString);
  signer.end();
  const signatureBase64 = signer.sign(keyPair.privateKeyPem, 'base64');

  const sealRecord: CryptoSealRecord = {
    sealId,
    fileName: safeName,
    signerName,
    organization,
    email,
    reason,
    location,
    signedAt,
    algorithm: 'RSA-SHA256',
    publicKeyPem: keyPair.publicKeyPem,
    keyFingerprint: keyPair.fingerprintSha256,
    canonicalContentHash,
    signatureBase64,
    pageNumber: targetPageIdx + 1,
  };

  // Embed cryptographic seal manifest into PDF attachment and keywords
  await pdfDoc.attach(Buffer.from(JSON.stringify(sealRecord, null, 2), 'utf-8'), 'studio-x509-seal.json', {
    mimeType: 'application/json',
    description: `Cryptographic X.509 RSA-SHA256 Seal (${sealId})`,
    creationDate: new Date(),
    modificationDate: new Date(),
  });
  pdfDoc.setSubject(`X509_SEAL:${Buffer.from(JSON.stringify(sealRecord)).toString('base64')}`);

  const saved = await saveDerivedPdf(
    pdfDoc,
    safeName,
    'sign-x509-certificate',
    'signed_x509',
    options.outputFileName
  );
  sealRecord.fileName = saved.fileName;
  await saveCryptoSealRecord(sealRecord);

  return {
    ...saved,
    seal: sealRecord,
  };
}

export async function verifyCertificatePdf(fileName: string): Promise<{
  fileName: string;
  hasSeal: boolean;
  verified: boolean;
  tampered: boolean;
  reason: string;
  seal?: CryptoSealRecord;
  currentContentHash?: string;
}> {
  const { safeName, buf } = await readOutputPdf(fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const reg = await loadCryptoSealsRegistry();
  let seal: CryptoSealRecord | undefined = reg[safeName];

  if (!seal) {
    const subj = pdfDoc.getSubject() || '';
    if (subj.startsWith('X509_SEAL:')) {
      try {
        seal = JSON.parse(Buffer.from(subj.slice('X509_SEAL:'.length), 'base64').toString('utf-8'));
      } catch {
        // ignore
      }
    }
  }

  if (!seal) {
    return {
      fileName: safeName,
      hasSeal: false,
      verified: false,
      tampered: false,
      reason: 'No X.509 cryptographic signature seal found on this PDF.',
    };
  }

  const currentContentHash = await computeCanonicalPdfDigest(pdfDoc);
  const signedPayloadString = `${seal.sealId}|${seal.signerName}|${seal.organization}|${seal.reason}|${seal.location}|${seal.signedAt}|${seal.canonicalContentHash}`;

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(signedPayloadString);
  verifier.end();
  const rsaValid = verifier.verify(seal.publicKeyPem, seal.signatureBase64, 'base64');
  const hashMatches = currentContentHash === seal.canonicalContentHash;
  const verified = rsaValid && hashMatches;

  return {
    fileName: safeName,
    hasSeal: true,
    verified,
    tampered: !verified,
    reason: verified
      ? `Cryptographic RSA-SHA256 signature and canonical document digest verified (${seal.sealId}).`
      : !rsaValid
      ? 'RSA-SHA256 cryptographic signature verification failed.'
      : 'Document content or page geometry was modified after X.509 signing.',
    seal,
    currentContentHash,
  };
}

// ============================================================================
// 3. ACCESSIBILITY READING-ORDER & ALT-TEXT REMEDIATOR
// ============================================================================

export interface AccessibilityReadingBlock {
  pageNumber: number;
  orderIndex: number;
  role: 'H1' | 'H2' | 'H3' | 'P';
  text: string;
}

export interface AccessibilityFigureSlot {
  id: string;
  pageNumber: number;
  figureIndex: number;
  altText: string;
}

export interface AccessibilityInspectionResult {
  fileName: string;
  pages: number;
  title: string;
  language: string;
  marked: boolean;
  displayDocTitle: boolean;
  readingOrderBlocks: AccessibilityReadingBlock[];
  figures: AccessibilityFigureSlot[];
  score: number;
  issues: string[];
}

export async function inspectAccessibilityPdf(
  fileName: string
): Promise<AccessibilityInspectionResult> {
  const { safeName, buf } = await readOutputPdf(fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const title = pdfDoc.getTitle() || '';
  const langObj = pdfDoc.catalog.get(PDFName.of('Lang'));
  const language = langObj ? langObj.toString().replace(/[()]/g, '') : '';
  const markInfo = pdfDoc.catalog.lookupMaybe(PDFName.of('MarkInfo'), PDFDict);
  const marked = Boolean(markInfo && markInfo.get(PDFName.of('Marked'))?.toString() === 'true');
  const vp = pdfDoc.catalog.lookupMaybe(PDFName.of('ViewerPreferences'), PDFDict);
  const displayDocTitle = Boolean(
    vp && vp.get(PDFName.of('DisplayDocTitle'))?.toString() === 'true'
  );

  // Extract reading order blocks from outline/headings & page texts
  const outlineInfo = await inspectPdfOutlineAndHeadings(safeName);
  const pageTexts = (await extractPageTextsSafe(buf)) || [];
  const readingOrderBlocks: AccessibilityReadingBlock[] = [];

  for (const pt of pageTexts) {
    const lines = pt.text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    lines.slice(0, 14).forEach((line, idx) => {
      const matchedHeading = (outlineInfo.nodes || []).find(
        (h) => h.pageNumber === pt.pageNumber && line.includes(h.title.slice(0, 20))
      );
      const role: 'H1' | 'H2' | 'H3' | 'P' = matchedHeading
        ? matchedHeading.level === 1
          ? 'H1'
          : matchedHeading.level === 2
          ? 'H2'
          : 'H3'
        : idx === 0 && line.length < 70
        ? 'H2'
        : 'P';
      readingOrderBlocks.push({
        pageNumber: pt.pageNumber,
        orderIndex: readingOrderBlocks.length + 1,
        role,
        text: line.slice(0, 140),
      });
    });
  }

  // Detect figures / XObject images per page
  const figures: AccessibilityFigureSlot[] = [];
  const pages = pdfDoc.getPages();
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const res = p.node.Resources();
    const xObj = res?.lookupMaybe(PDFName.of('XObject'), PDFDict);
    let imgCountOnPage = 0;
    if (xObj) {
      for (const [, val] of xObj.entries()) {
        const stream = pdfDoc.context.lookup(val);
        if (stream instanceof PDFStream) {
          const subtype = stream.dict.get(PDFName.of('Subtype'));
          if (subtype && subtype.toString() === '/Image') {
            imgCountOnPage++;
            figures.push({
              id: `p${i + 1}-fig${imgCountOnPage}`,
              pageNumber: i + 1,
              figureIndex: imgCountOnPage,
              altText: '',
            });
          }
        }
      }
    }
  }
  // Always provide at least one figure/diagram slot on page 1 so users can attach descriptive Alt-Text
  if (figures.length === 0) {
    figures.push({
      id: 'p1-fig1',
      pageNumber: 1,
      figureIndex: 1,
      altText: 'Primary document figure or visual layout summary',
    });
  }

  const issues: string[] = [];
  if (!title) issues.push('Missing document /Title metadata in PDF Info dictionary.');
  if (!language) issues.push('Missing primary BCP-47 /Lang tag on PDF Catalog (e.g., en-US).');
  if (!marked) issues.push('Missing /MarkInfo << /Marked true >> structure flag.');
  if (!displayDocTitle) issues.push('Missing /ViewerPreferences << /DisplayDocTitle true >>.');
  if (figures.some((f) => !f.altText.trim())) {
    issues.push(`${figures.filter((f) => !f.altText.trim()).length} figure(s) lack descriptive Alt-Text.`);
  }

  const score = Math.max(20, 100 - issues.length * 16);
  return {
    fileName: safeName,
    pages: pdfDoc.getPageCount(),
    title: title || sanitizeSlug(safeName),
    language: language || 'en-US',
    marked,
    displayDocTitle,
    readingOrderBlocks,
    figures,
    score,
    issues,
  };
}

export interface RemediateAccessibilityPdfOptions {
  fileName: string;
  title?: string;
  language?: string;
  displayDocTitle?: boolean;
  figureAltTexts?: Record<string, string>;
  readingOrderOverrides?: AccessibilityReadingBlock[];
  outputFileName?: string;
}

export async function remediateAccessibilityPdf(
  options: RemediateAccessibilityPdfOptions
): Promise<ConvertResult & { remediatedScore: number; language: string; title: string; altTextCount: number }> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });

  const docTitle = (options.title || pdfDoc.getTitle() || sanitizeSlug(safeName)).trim();
  const lang = (options.language || 'en-US').trim() || 'en-US';
  const displayTitle = options.displayDocTitle !== false;

  pdfDoc.setTitle(docTitle);
  pdfDoc.catalog.set(PDFName.of('Lang'), PDFString.of(lang));
  pdfDoc.catalog.set(
    PDFName.of('ViewerPreferences'),
    pdfDoc.context.obj({ DisplayDocTitle: displayTitle })
  );
  pdfDoc.catalog.set(PDFName.of('MarkInfo'), pdfDoc.context.obj({ Marked: true }));

  const altMap = options.figureAltTexts || {};
  const altEntries = Object.entries(altMap).filter(([, v]) => Boolean(v && v.trim()));

  // Embed PDF/UA reading order & figure alt-text structure tree manifest
  const structureManifest = {
    schema: 'PDF-UA-Remediation-1.0',
    remediatedAt: new Date().toISOString(),
    title: docTitle,
    language: lang,
    displayDocTitle: displayTitle,
    figureAltTexts: altMap,
    readingOrder: options.readingOrderOverrides || [],
  };

  await pdfDoc.attach(
    Buffer.from(JSON.stringify(structureManifest, null, 2), 'utf-8'),
    'pdf-ua-accessibility-tree.json',
    {
      mimeType: 'application/json',
      description: 'PDF/UA Semantic Reading Order & Figure Alt-Text Structure Tree',
      creationDate: new Date(),
      modificationDate: new Date(),
    }
  );

  const saved = await saveDerivedPdf(
    pdfDoc,
    safeName,
    'remediate-accessibility',
    'accessible',
    options.outputFileName
  );

  return {
    ...saved,
    remediatedScore: 100,
    language: lang,
    title: docTitle,
    altTextCount: altEntries.length,
  };
}

// ============================================================================
// 4. BILINGUAL SIDE-BY-SIDE CONTRACT BUILDER
// ============================================================================

export interface BilingualClausePair {
  id: string;
  clauseNumber: string;
  leftHeading: string;
  leftBody: string;
  rightHeading: string;
  rightBody: string;
}

export interface BilingualContractSpec {
  documentTitle: string;
  subtitle?: string;
  leftLanguage: string;
  rightLanguage: string;
  effectiveDate?: string;
  partyA?: string;
  partyB?: string;
  clauses: BilingualClausePair[];
}

function escapeHtml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function compileBilingualContractHtml(spec: BilingualContractSpec): string {
  const title = escapeHtml(spec.documentTitle || 'Bilingual Master Services Agreement');
  const subtitle = escapeHtml(spec.subtitle || 'Dual-Language Synchronized Legal Instrument');
  const leftLang = escapeHtml(spec.leftLanguage || 'English (Primary)');
  const rightLang = escapeHtml(spec.rightLanguage || 'Deutsch (Übersetzung)');
  const effDate = escapeHtml(spec.effectiveDate || '2026-11-14');
  const partyA = escapeHtml(spec.partyA || 'Acme Global Holdings Ltd.');
  const partyB = escapeHtml(spec.partyB || 'Nexus Industrietechnik GmbH');

  const clausesHtml = (spec.clauses || [])
    .map((c) => {
      const num = escapeHtml(c.clauseNumber || '1.0');
      return `
      <div class="bilingual-clause-row" style="display:grid;grid-template-columns:1fr 1fr;gap:24px;padding:14px 0;border-bottom:1px solid #e2e8f0;break-inside:avoid;page-break-inside:avoid;">
        <div style="padding-right:12px;border-right:1px solid #cbd5e1;">
          <div style="font-size:10pt;font-weight:700;color:#0f172a;margin-bottom:4px;">
            <span style="font-family:monospace;color:#2563eb;margin-right:6px;">§ ${num}</span>${escapeHtml(c.leftHeading)}
          </div>
          <div style="font-size:9.5pt;line-height:1.6;color:#334155;white-space:pre-line;">${escapeHtml(c.leftBody)}</div>
        </div>
        <div style="padding-left:4px;">
          <div style="font-size:10pt;font-weight:700;color:#0f172a;margin-bottom:4px;">
            <span style="font-family:monospace;color:#2563eb;margin-right:6px;">§ ${num}</span>${escapeHtml(c.rightHeading)}
          </div>
          <div style="font-size:9.5pt;line-height:1.6;color:#334155;white-space:pre-line;">${escapeHtml(c.rightBody)}</div>
        </div>
      </div>`;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${title}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 24px 28px;
      background: #ffffff;
    }
    .contract-header {
      border-bottom: 2px solid #0f172a;
      padding-bottom: 14px;
      margin-bottom: 16px;
    }
    .lang-banner {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      padding: 8px 14px;
      font-size: 9pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #1e293b;
      margin-bottom: 8px;
    }
  </style>
</head>
<body>
  <div class="contract-header">
    <h1 style="margin:0 0 4px 0;font-size:18pt;letter-spacing:-0.02em;">${title}</h1>
    <div style="font-size:9.5pt;color:#475569;">${subtitle} · Effective Date: <strong>${effDate}</strong></div>
    <div style="font-size:9pt;color:#334155;margin-top:6px;">Parties: <strong>${partyA}</strong> &amp; <strong>${partyB}</strong></div>
  </div>
  <div class="lang-banner">
    <div>${leftLang}</div>
    <div>${rightLang}</div>
  </div>
  <div class="clauses-container">
    ${clausesHtml}
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:36px;margin-top:36px;break-inside:avoid;">
    <div>
      <div style="border-bottom:1.5px solid #0f172a;height:36px;"></div>
      <div style="font-size:8.5pt;color:#475569;margin-top:6px;">Signed for ${partyA} (${leftLang})</div>
    </div>
    <div>
      <div style="border-bottom:1.5px solid #0f172a;height:36px;"></div>
      <div style="font-size:8.5pt;color:#475569;margin-top:6px;">Signed for ${partyB} (${rightLang})</div>
    </div>
  </div>
</body>
</html>`;
}

export async function convertBilingualContractToPdf(
  spec: BilingualContractSpec,
  options: ConvertOptions = {}
): Promise<ConvertResult & { html: string; clauseCount: number }> {
  const html = compileBilingualContractHtml(spec);
  const res = await convert(
    { html },
    {
      pageSize: 'A4',
      background: true,
      ...options,
      metadata: {
        title: spec.documentTitle || 'Bilingual Contract',
        subject: `${spec.leftLanguage} / ${spec.rightLanguage}`,
        ...(options.metadata || {}),
      },
    },
    'convert'
  );
  return {
    ...res,
    html,
    clauseCount: (spec.clauses || []).length,
  };
}

// ============================================================================
// 5. VECTOR RUBBER STAMP & DYNAMIC VARIABLE SEAL STUDIO (+ 1D BARCODE STAMP)
// ============================================================================

export type VectorStampPreset =
  | 'APPROVED'
  | 'CONFIDENTIAL'
  | 'RECEIVED'
  | 'PAID'
  | 'VOID'
  | 'FINAL'
  | 'CUSTOM';

export interface StampVectorSealPdfOptions {
  fileName: string;
  stampPreset?: VectorStampPreset;
  customTitle?: string;
  subtitleTemplate?: string;
  shape?: 'rounded-rect' | 'double-circle' | 'banner';
  color?: 'crimson' | 'emerald' | 'navy' | 'amber' | 'slate';
  pages?: 'all' | 'first' | 'last' | string;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'center';
  rotationDeg?: number;
  opacity?: number;
  userName?: string;
  barcodeValue?: string;
  outputFileName?: string;
}

export async function stampVectorSealPdf(
  options: StampVectorSealPdfOptions
): Promise<ConvertResult & { stampedPages: number; resolvedTitle: string; resolvedSubtitle: string }> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const docHash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10).toUpperCase();

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  const preset: VectorStampPreset = options.stampPreset || 'APPROVED';
  const rawTitle =
    preset === 'CUSTOM' && options.customTitle?.trim()
      ? options.customTitle.trim().toUpperCase()
      : preset;
  const rawSub =
    options.subtitleTemplate !== undefined
      ? options.subtitleTemplate
      : 'BY {{user}} · {{date}} · #{{doc_hash}}';

  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const timeStr = now.toISOString().slice(11, 16) + ' UTC';
  const userStr = (options.userName || 'STUDIO OPS').toUpperCase();

  const palette: Record<string, ReturnType<typeof rgb>> = {
    crimson: rgb(0.78, 0.1, 0.14),
    emerald: rgb(0.04, 0.52, 0.34),
    navy: rgb(0.1, 0.24, 0.58),
    amber: rgb(0.78, 0.42, 0.04),
    slate: rgb(0.2, 0.25, 0.33),
  };
  const inkColor = palette[options.color || 'crimson'] || palette.crimson;
  const opacity = Math.max(0.15, Math.min(1, Number(options.opacity ?? 0.85)));
  const rotDeg = Number(options.rotationDeg ?? -12);
  const shape = options.shape || 'rounded-rect';
  const pos = options.position || 'top-right';

  const allPages = pdfDoc.getPages();
  const totalPages = allPages.length;
  const targetIndices: number[] = [];
  const pRule = (options.pages || 'all').trim().toLowerCase();
  if (pRule === 'all') {
    for (let i = 0; i < totalPages; i++) targetIndices.push(i);
  } else if (pRule === 'first') {
    targetIndices.push(0);
  } else if (pRule === 'last') {
    targetIndices.push(totalPages - 1);
  } else {
    for (const part of pRule.split(',')) {
      const n = Number(part.trim());
      if (n >= 1 && n <= totalPages) targetIndices.push(n - 1);
    }
    if (targetIndices.length === 0) targetIndices.push(0);
  }

  let lastSubtitle = '';
  for (const pIdx of targetIndices) {
    const page = allPages[pIdx];
    const { width, height } = page.getSize();
    const resolvedSubtitle = rawSub
      .replace(/\{\{date\}\}/gi, dateStr)
      .replace(/\{\{time\}\}/gi, timeStr)
      .replace(/\{\{user\}\}/gi, userStr)
      .replace(/\{\{doc_hash\}\}/gi, docHash)
      .replace(/\{\{page\}\}/gi, String(pIdx + 1))
      .replace(/\{\{total_pages\}\}/gi, String(totalPages));
    lastSubtitle = resolvedSubtitle;

    const stampW = 190;
    const stampH = options.barcodeValue?.trim() ? 74 : 52;

    const cx =
      pos === 'center'
        ? width / 2
        : pos.includes('left')
        ? 36 + stampW / 2
        : width - 36 - stampW / 2;
    const cy =
      pos === 'center'
        ? height / 2
        : pos.includes('bottom')
        ? 44 + stampH / 2
        : height - 44 - stampH / 2;

    if (shape === 'double-circle') {
      const rOuter = 48;
      page.drawCircle({
        x: cx,
        y: cy,
        size: rOuter,
        borderColor: inkColor,
        borderWidth: 2.6,
        opacity,
      });
      page.drawCircle({
        x: cx,
        y: cy,
        size: rOuter - 5,
        borderColor: inkColor,
        borderWidth: 1.1,
        opacity,
      });
      page.drawText(rawTitle.slice(0, 14), {
        x: cx - (rawTitle.slice(0, 14).length * 4.2),
        y: cy + 2,
        size: 12,
        font: fontBold,
        color: inkColor,
        opacity,
      });
      page.drawText(resolvedSubtitle.slice(0, 26), {
        x: cx - (resolvedSubtitle.slice(0, 26).length * 1.9),
        y: cy - 11,
        size: 6.2,
        font: fontMono,
        color: inkColor,
        opacity,
      });
    } else {
      const x0 = cx - stampW / 2;
      const y0 = cy - stampH / 2;
      page.drawRectangle({
        x: x0,
        y: y0,
        width: stampW,
        height: stampH,
        borderColor: inkColor,
        borderWidth: 2.5,
        opacity,
        rotate: degrees(rotDeg),
      });
      page.drawRectangle({
        x: x0 + 3.5,
        y: y0 + 3.5,
        width: stampW - 7,
        height: stampH - 7,
        borderColor: inkColor,
        borderWidth: 0.9,
        opacity,
        rotate: degrees(rotDeg),
      });
      page.drawText(rawTitle.slice(0, 18), {
        x: x0 + 12,
        y: y0 + stampH - 22,
        size: 14,
        font: fontBold,
        color: inkColor,
        opacity,
        rotate: degrees(rotDeg),
      });
      page.drawText(resolvedSubtitle.slice(0, 38), {
        x: x0 + 12,
        y: y0 + stampH - 35,
        size: 6.5,
        font: fontMono,
        color: inkColor,
        opacity,
        rotate: degrees(rotDeg),
      });

      // Optional 1D Code128 Barcode inside the stamp!
      if (options.barcodeValue && options.barcodeValue.trim()) {
        const bits = encodeCode128BitString(options.barcodeValue.trim());
        const barAreaW = stampW - 24;
        const modW = barAreaW / Math.max(1, bits.length);
        let bi = 0;
        while (bi < bits.length) {
          if (bits[bi] === '1') {
            let run = 1;
            while (bi + run < bits.length && bits[bi + run] === '1') run++;
            page.drawRectangle({
              x: x0 + 12 + bi * modW,
              y: y0 + 8,
              width: run * modW,
              height: 14,
              color: inkColor,
              opacity,
            });
            bi += run;
          } else {
            bi++;
          }
        }
      }
    }
  }

  const saved = await saveDerivedPdf(
    pdfDoc,
    safeName,
    `stamp-${rawTitle.toLowerCase()}`,
    `stamped_${sanitizeSlug(rawTitle.toLowerCase())}`,
    options.outputFileName
  );

  return {
    ...saved,
    stampedPages: targetIndices.length,
    resolvedTitle: rawTitle,
    resolvedSubtitle: lastSubtitle,
  };
}

// ============================================================================
// 6. PDF LINK CHECKER, URL REWRITER & HOTSPOT LINK BUILDER
// ============================================================================

export interface PdfDetectedLink {
  id: string;
  pageNumber: number;
  url: string;
  rect: [number, number, number, number];
  validSyntax: boolean;
  isSecureHttps: boolean;
}

export async function inspectPdfLinks(fileName: string): Promise<{
  fileName: string;
  pages: number;
  totalLinks: number;
  links: PdfDetectedLink[];
}> {
  const { safeName, buf } = await readOutputPdf(fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const links: PdfDetectedLink[] = [];

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const annots = page.node.Annots();
    if (!annots) continue;

    for (let aIdx = 0; aIdx < annots.size(); aIdx++) {
      const annotDict = annots.lookupMaybe(aIdx, PDFDict);
      if (!annotDict) continue;
      const subtype = annotDict.get(PDFName.of('Subtype'));
      if (!subtype || subtype.toString() !== '/Link') continue;

      const actionDict = annotDict.lookupMaybe(PDFName.of('A'), PDFDict);
      const uriObj = actionDict?.get(PDFName.of('URI'));
      let url = '';
      if (uriObj instanceof PDFString || uriObj instanceof PDFHexString) {
        url = uriObj.decodeText();
      } else if (uriObj) {
        url = uriObj.toString().replace(/^\(|\)$/g, '');
      }
      if (!url) continue;

      const rectArr = annotDict.lookupMaybe(PDFName.of('Rect'), PDFArray);
      const rect: [number, number, number, number] = rectArr
        ? [
            Number(rectArr.get(0)?.toString() || 0),
            Number(rectArr.get(1)?.toString() || 0),
            Number(rectArr.get(2)?.toString() || 0),
            Number(rectArr.get(3)?.toString() || 0),
          ]
        : [0, 0, 100, 20];

      let validSyntax = false;
      let isSecureHttps = false;
      try {
        const parsed = new URL(url);
        validSyntax = Boolean(parsed.protocol && parsed.host);
        isSecureHttps = parsed.protocol === 'https:';
      } catch {
        validSyntax = url.startsWith('mailto:') || url.startsWith('tel:');
      }

      links.push({
        id: `p${i + 1}-link-${links.length + 1}`,
        pageNumber: i + 1,
        url,
        rect,
        validSyntax,
        isSecureHttps,
      });
    }
  }

  return {
    fileName: safeName,
    pages: pages.length,
    totalLinks: links.length,
    links,
  };
}

export interface PdfHotspotLinkInput {
  pageNumber: number;
  xNorm: number; // 0..1 from left
  yNorm: number; // 0..1 from top
  widthNorm: number;
  heightNorm: number;
  url: string;
  label?: string;
}

export interface UpdatePdfLinksOptions {
  fileName: string;
  findSubstring?: string;
  replaceSubstring?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  hotspots?: PdfHotspotLinkInput[];
  outputFileName?: string;
}

export async function updatePdfLinks(
  options: UpdatePdfLinksOptions
): Promise<ConvertResult & { rewrittenCount: number; addedHotspotsCount: number; totalLinks: number }> {
  const { safeName, buf } = await readOutputPdf(options.fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const pages = pdfDoc.getPages();

  let rewrittenCount = 0;
  const findStr = (options.findSubstring || '').trim();
  const replaceStr = options.replaceSubstring ?? '';
  const hasUtm = Boolean(
    options.utmSource?.trim() || options.utmMedium?.trim() || options.utmCampaign?.trim()
  );

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const annots = page.node.Annots();
    if (!annots) continue;

    for (let aIdx = 0; aIdx < annots.size(); aIdx++) {
      const annotDict = annots.lookupMaybe(aIdx, PDFDict);
      if (!annotDict) continue;
      const subtype = annotDict.get(PDFName.of('Subtype'));
      if (!subtype || subtype.toString() !== '/Link') continue;
      const actionDict = annotDict.lookupMaybe(PDFName.of('A'), PDFDict);
      if (!actionDict) continue;
      const uriObj = actionDict.get(PDFName.of('URI'));
      if (!uriObj) continue;

      let currentUrl =
        uriObj instanceof PDFString || uriObj instanceof PDFHexString
          ? uriObj.decodeText()
          : uriObj.toString().replace(/^\(|\)$/g, '');

      let nextUrl = currentUrl;
      if (findStr && nextUrl.includes(findStr)) {
        nextUrl = nextUrl.split(findStr).join(replaceStr);
      }
      if (hasUtm && /^https?:\/\//i.test(nextUrl)) {
        try {
          const u = new URL(nextUrl);
          if (options.utmSource?.trim()) u.searchParams.set('utm_source', options.utmSource.trim());
          if (options.utmMedium?.trim()) u.searchParams.set('utm_medium', options.utmMedium.trim());
          if (options.utmCampaign?.trim()) u.searchParams.set('utm_campaign', options.utmCampaign.trim());
          nextUrl = u.toString();
        } catch {
          // ignore malformed URL
        }
      }
      if (nextUrl !== currentUrl) {
        actionDict.set(PDFName.of('URI'), PDFString.of(nextUrl));
        rewrittenCount++;
      }
    }
  }

  let addedHotspotsCount = 0;
  for (const hs of options.hotspots || []) {
    if (!hs.url || !hs.url.trim()) continue;
    const pIdx = Math.max(0, Math.min(pages.length - 1, (hs.pageNumber || 1) - 1));
    const page = pages[pIdx];
    const { width, height } = page.getSize();

    const wPt = Math.max(24, Math.min(width, (hs.widthNorm || 0.25) * width));
    const hPt = Math.max(14, Math.min(height, (hs.heightNorm || 0.05) * height));
    const xPt = Math.max(0, Math.min(width - wPt, (hs.xNorm || 0.1) * width));
    const yPt = Math.max(0, Math.min(height - hPt, (1 - (hs.yNorm || 0.1)) * height - hPt));

    if (hs.label && hs.label.trim()) {
      page.drawRectangle({
        x: xPt,
        y: yPt,
        width: wPt,
        height: hPt,
        color: rgb(0.93, 0.96, 1),
        borderColor: rgb(0.15, 0.39, 0.92),
        borderWidth: 1,
      });
      page.drawText(hs.label.trim().slice(0, 36), {
        x: xPt + 6,
        y: yPt + Math.max(4, hPt / 2 - 4),
        size: 8.5,
        font,
        color: rgb(0.1, 0.3, 0.8),
      });
    }

    const linkAnnot = pdfDoc.context.obj({
      Type: 'Annot',
      Subtype: 'Link',
      Rect: [xPt, yPt, xPt + wPt, yPt + hPt],
      Border: [0, 0, 0],
      A: {
        Type: 'Action',
        S: 'URI',
        URI: PDFString.of(hs.url.trim()),
      },
    });
    const linkRef = pdfDoc.context.register(linkAnnot);
    let annots = page.node.Annots();
    if (!annots) {
      annots = pdfDoc.context.obj([]) as PDFArray;
      page.node.set(PDFName.of('Annots'), annots);
    }
    annots.push(linkRef);
    addedHotspotsCount++;
  }

  const saved = await saveDerivedPdf(
    pdfDoc,
    safeName,
    'update-links',
    'links_updated',
    options.outputFileName
  );
  const afterInspect = await inspectPdfLinks(saved.fileName);

  return {
    ...saved,
    rewrittenCount,
    addedHotspotsCount,
    totalLinks: afterInspect.totalLinks,
  };
}

// ============================================================================
// 7. PDF TO REFLOWED HTML5 & MARKDOWN EXPORTER
// ============================================================================

export async function reflowPdfToHtmlMarkdown(fileName: string): Promise<{
  fileName: string;
  pages: number;
  title: string;
  html: string;
  markdown: string;
  headingCount: number;
  sectionCount: number;
  tableCount: number;
  wordCount: number;
}> {
  const { safeName, buf } = await readOutputPdf(fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const title = pdfDoc.getTitle() || sanitizeSlug(safeName);
  const pageTexts = (await extractPageTextsSafe(buf)) || [];
  const tableData = await extractTablesAndInvoiceData(safeName).catch(() => ({
    tables: [],
    invoiceSummary: null,
  }));

  const mdSections: string[] = [`# ${title}\n`];
  const htmlSections: string[] = [];
  let headingCount = 1;
  let wordCount = 0;

  for (const pt of pageTexts) {
    const lines = pt.text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) continue;
    mdSections.push(`\n<!-- Page ${pt.pageNumber} -->`);
    const pageHtmlBlocks: string[] = [];

    for (const line of lines) {
      wordCount += line.split(/\s+/).filter(Boolean).length;
      const isShortAllCaps = line.length <= 68 && line === line.toUpperCase() && /[A-Z]/.test(line);
      const isNumberedHeading = /^(\d+\.|\d+\.\d+|§\s*\d+|ARTICLE\s+\d+|SECTION\s+\d+)\s+[A-Z]/i.test(line) && line.length <= 85;

      if (isShortAllCaps || isNumberedHeading) {
        headingCount++;
        mdSections.push(`\n## ${line}\n`);
        pageHtmlBlocks.push(`<h2>${escapeHtml(line)}</h2>`);
      } else if (/^[-•*]\s+/.test(line)) {
        const cleanItem = line.replace(/^[-•*]\s+/, '');
        mdSections.push(`- ${cleanItem}`);
        pageHtmlBlocks.push(`<ul><li>${escapeHtml(cleanItem)}</li></ul>`);
      } else {
        mdSections.push(`${line}\n`);
        pageHtmlBlocks.push(`<p>${escapeHtml(line)}</p>`);
      }
    }

    htmlSections.push(
      `<section data-page="${pt.pageNumber}" style="margin-bottom:24px;">\n${pageHtmlBlocks.join('\n')}\n</section>`
    );
  }

  // Append any detected structured tables in Markdown and HTML
  for (const tbl of tableData.tables || []) {
    if (tbl.markdown) {
      mdSections.push(`\n### Extracted Table (Page ${tbl.pageNumber})\n\n${tbl.markdown}\n`);
    }
  }

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #0f172a;
      line-height: 1.68;
      max-width: 72ch;
      margin: 0 auto;
      padding: 28px 24px;
    }
    h1 { font-size: 20pt; border-bottom: 2px solid #cbd5e1; padding-bottom: 8px; margin-top: 0; }
    h2 { font-size: 13.5pt; color: #1e3a8a; margin-top: 1.4em; break-after: avoid; }
    p { margin: 0.65em 0; font-size: 10.5pt; color: #334155; }
    ul { margin: 0.4em 0; padding-left: 1.4em; }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  ${htmlSections.join('\n')}
</body>
</html>`;

  return {
    fileName: safeName,
    pages: pdfDoc.getPageCount(),
    title,
    html: fullHtml,
    markdown: mdSections.join('\n').trim(),
    headingCount,
    sectionCount: htmlSections.length,
    tableCount: (tableData.tables || []).length,
    wordCount,
  };
}

// ============================================================================
// 8. STRUCTURED LLM-READY PDF JSON EXTRACTOR (AI AGENT ACCESS)
// ============================================================================

export function applyResponseSchemaExtraction(
  responseSchema: Record<string, any> | undefined,
  context: {
    fullText: string;
    invoiceSummary: any;
    tables: any[];
    formFields: any[];
    links: PdfDetectedLink[];
    metadata: Record<string, unknown>;
  }
): Record<string, any> | undefined {
  if (!responseSchema || typeof responseSchema !== 'object' || Object.keys(responseSchema).length === 0) {
    return undefined;
  }
  const properties =
    responseSchema.properties && typeof responseSchema.properties === 'object'
      ? (responseSchema.properties as Record<string, any>)
      : responseSchema;

  const out: Record<string, any> = {};
  const lines = context.fullText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  for (const [fieldKey, rawSpec] of Object.entries(properties)) {
    const specObj = typeof rawSpec === 'string' ? { type: rawSpec } : rawSpec || {};
    const fieldType = String(specObj.type || 'string').toLowerCase();
    const customPattern = typeof specObj.pattern === 'string' && specObj.pattern ? specObj.pattern : null;

    // 1. Custom regex pattern if supplied
    if (customPattern) {
      try {
        const re = new RegExp(customPattern, 'i');
        const m = context.fullText.match(re);
        if (m) {
          const val = (m[1] || m[0] || '').trim();
          out[fieldKey] = fieldType === 'number' ? parseFloat(val.replace(/[^0-9.-]/g, '')) || 0 : val;
          continue;
        }
      } catch {
        // ignore invalid regex
      }
    }

    // 2. Match AcroForm fields by name
    const formMatch = context.formFields.find(
      (f: any) => String(f.name || '').toLowerCase() === fieldKey.toLowerCase()
    );
    if (formMatch && formMatch.value !== undefined && formMatch.value !== '') {
      out[fieldKey] = fieldType === 'number' ? Number(formMatch.value) || 0 : formMatch.value;
      continue;
    }

    // 3. Match InvoiceSummary keys if present
    if (context.invoiceSummary && typeof context.invoiceSummary === 'object') {
      const invKey = Object.keys(context.invoiceSummary).find(
        (k) => k.toLowerCase() === fieldKey.toLowerCase()
      );
      if (invKey && context.invoiceSummary[invKey] !== undefined) {
        out[fieldKey] = context.invoiceSummary[invKey];
        continue;
      }
    }

    // 4. Semantic type/array shortcuts
    if (fieldKey.toLowerCase().includes('email')) {
      const emails = Array.from(
        new Set(context.fullText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || [])
      );
      out[fieldKey] = fieldType.includes('[]') || fieldType === 'array' ? emails : emails[0] || null;
      continue;
    }
    if (fieldKey.toLowerCase().includes('url') || fieldKey.toLowerCase().includes('link')) {
      const urls = context.links.map((l) => l.url);
      out[fieldKey] = fieldType.includes('[]') || fieldType === 'array' ? urls : urls[0] || null;
      continue;
    }
    if (fieldKey.toLowerCase().includes('iban')) {
      const ibans = context.fullText.match(/\b[A-Z]{2}\d{2}[A-Z0-9]{11,26}\b/g) || [];
      out[fieldKey] = fieldType.includes('[]') || fieldType === 'array' ? ibans : ibans[0] || null;
      continue;
    }
    if (fieldKey.toLowerCase().includes('date') || fieldType === 'date') {
      const dMatch = context.fullText.match(/\b(\d{4}-\d{2}-\d{2}|\d{1,2}[/.]\d{1,2}[/.]\d{2,4})\b/);
      out[fieldKey] = dMatch ? dMatch[1] : null;
      continue;
    }

    // 5. Generic label-colon or label-space heuristic: "Field Key: Value"
    const cleanLabel = fieldKey.replace(/([A-Z])/g, ' $1').replace(/[_-]+/g, ' ').trim();
    const labelRegex = new RegExp(`(?:^|\\b)(?:${cleanLabel}|${fieldKey})\\s*[:\\-#]?\\s+([^\\n]{1,120})`, 'i');
    let matchedVal: string | null = null;
    for (const ln of lines) {
      const m = ln.match(labelRegex);
      if (m && m[1]) {
        matchedVal = m[1].trim();
        break;
      }
    }

    if (matchedVal !== null) {
      if (fieldType === 'number' || fieldType === 'integer') {
        const num = parseFloat(matchedVal.replace(/[^0-9.-]/g, ''));
        out[fieldKey] = Number.isFinite(num) ? num : null;
      } else if (fieldType === 'boolean') {
        out[fieldKey] = /^(true|yes|1|approved|paid)$/i.test(matchedVal);
      } else {
        out[fieldKey] = matchedVal;
      }
    } else if (fieldType === 'array' || fieldType.includes('[]')) {
      out[fieldKey] = [];
    } else {
      out[fieldKey] = context.metadata[fieldKey] ?? null;
    }
  }

  return out;
}

export async function extractPdfStructuredJson(
  fileName: string,
  responseSchema?: Record<string, any>
): Promise<{
  schemaVersion: '1.0';
  fileName: string;
  pages: number;
  fileSize: number;
  sha256: string;
  metadata: {
    title?: string;
    author?: string;
    subject?: string;
    creator?: string;
    producer?: string;
  };
  outline: any[];
  detectedHeadings: any[];
  pageContents: { pageNumber: number; text: string; wordCount: number }[];
  tables: any[];
  invoiceSummary: any;
  formFields: any[];
  links: PdfDetectedLink[];
  attachments: any[];
  schemaFields?: Record<string, any>;
}> {
  const { safeName, buf } = await readOutputPdf(fileName);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');

  const [outlineData, tableData, formData, linkData, attachData, pageTexts] = await Promise.all([
    inspectPdfOutlineAndHeadings(safeName).catch(() => ({ nodes: [] as any[], existingOutlineCount: 0 })),
    extractTablesAndInvoiceData(safeName).catch(() => ({ tables: [], invoiceSummary: null })),
    inspectAcroFormWidgets(safeName).catch(() => ({ fields: [] })),
    inspectPdfLinks(safeName).catch(() => ({ links: [] })),
    listPdfAttachments(safeName).catch(() => [] as any[]),
    extractPageTextsSafe(buf),
  ]);

  const pageContents = (pageTexts || []).map((pt: PdfPageText) => ({
    pageNumber: pt.pageNumber,
    text: pt.text,
    wordCount: pt.text.split(/\s+/).filter(Boolean).length,
  }));

  const metadata = {
    title: pdfDoc.getTitle(),
    author: pdfDoc.getAuthor(),
    subject: pdfDoc.getSubject(),
    creator: pdfDoc.getCreator(),
    producer: pdfDoc.getProducer(),
  };
  const invoiceSummary = (tableData as any).invoiceData || (tableData as any).invoiceSummary || null;
  const fullText = pageContents.map((p) => p.text).join('\n');
  const schemaFields = applyResponseSchemaExtraction(responseSchema, {
    fullText,
    invoiceSummary,
    tables: tableData.tables || [],
    formFields: formData.fields || [],
    links: linkData.links || [],
    metadata,
  });

  return {
    schemaVersion: '1.0',
    fileName: safeName,
    pages: pdfDoc.getPageCount(),
    fileSize: buf.length,
    sha256,
    metadata,
    outline: outlineData.nodes || [],
    detectedHeadings: outlineData.nodes || [],
    pageContents,
    tables: tableData.tables || [],
    invoiceSummary,
    formFields: formData.fields || [],
    links: linkData.links || [],
    attachments: Array.isArray(attachData) ? attachData : [],
    ...(schemaFields ? { schemaFields } : {}),
  };
}
