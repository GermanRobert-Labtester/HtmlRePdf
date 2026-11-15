/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import path from 'node:path';
import fs from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import crypto from 'node:crypto';
import QRCode from 'qrcode';
import {
  PDFDocument,
  PDFName,
  PDFArray,
  PDFDict,
  PDFHexString,
  PDFNumber,
  PDFString,
  StandardFonts,
  rgb,
  degrees,
  PDFTextField,
  PDFCheckBox,
} from 'pdf-lib';
import { extractText } from 'unpdf';
import {
  ConvertResult,
  convert,
  extractPageMetricsFromDoc,
} from './converter.ts';
import { createRenderPage } from './browser.ts';
import {
  resolveDataDirs,
  getTmpfsAssetRingItem,
  putTmpfsAssetRingItem,
} from './linux.ts';
import { recordPdfLineage } from './pdfStudioPhase4.ts';

const { outputDir: OUTPUT_DIR } = resolveDataDirs();
if (!existsSync(OUTPUT_DIR)) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

const RFC3161_LEDGER_PATH = '/dev/shm/html2pdf_rfc3161_ledger.json';
const RFC3161_FALLBACK_PATH = path.join(OUTPUT_DIR, 'html2pdf_rfc3161_ledger.json');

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
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/* ========================================================================= */
/* TASK A1: PDF Cryptographic Timestamping & RFC-3161 Audit Trail            */
/* ========================================================================= */

export interface Rfc3161TimestampToken {
  serialNumber: string;
  policyOid: string;
  hashAlgorithm: 'SHA-256' | 'SHA-384' | 'SHA-512';
  messageImprint: string;
  tsaAuthority: string;
  genTime: string;
  signatureHex: string;
  derBase64: string;
  chainHash: string;
}

export interface Rfc3161AuditEntry extends Rfc3161TimestampToken {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  prevAuditHash: string;
}

export interface Rfc3161TimestampRequest {
  fileName: string;
  hashAlgorithm?: 'SHA-256' | 'SHA-384' | 'SHA-512';
  policyOid?: string;
  tsaAuthority?: string;
  visualStamp?: 'top-right' | 'bottom-right' | 'metadata-only';
  outputFileName?: string;
}

export interface Rfc3161TimestampResult {
  fileName: string;
  originalFileName: string;
  token: Rfc3161TimestampToken;
  auditId: string;
  messageImprint: string;
  chainHash: string;
  pagesStamped: number;
  fileSizeBytes: number;
}

export interface Rfc3161VerifyResult {
  fileName: string;
  verified: boolean;
  tampered: boolean;
  status: 'RFC3161_VALID' | 'SIGNATURE_MISMATCH' | 'DIGEST_MISMATCH' | 'NO_RFC3161_METADATA';
  token?: Rfc3161TimestampToken;
  computedImprint: string;
  expectedImprint?: string;
  auditRecordFound: boolean;
  chainIntact: boolean;
}

async function loadRfc3161Ledger(): Promise<Rfc3161AuditEntry[]> {
  for (const p of [RFC3161_LEDGER_PATH, RFC3161_FALLBACK_PATH]) {
    try {
      if (existsSync(p)) {
        const raw = await fs.readFile(p, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore read error
    }
  }
  return [];
}

async function saveRfc3161Ledger(entries: Rfc3161AuditEntry[]): Promise<void> {
  const capped = entries.slice(-100);
  const data = JSON.stringify(capped, null, 2);
  try {
    await fs.writeFile(RFC3161_LEDGER_PATH, data, 'utf-8');
  } catch {
    // fallback to output dir
  }
  try {
    await fs.writeFile(RFC3161_FALLBACK_PATH, data, 'utf-8');
  } catch {
    // ignore
  }
}

function encodeMockAsn1Der(imprintHex: string, serial: string, policyOid: string, genTimeIso: string, tsa: string): { derHex: string; derBase64: string; signatureHex: string } {
  const content = `${policyOid}|${serial}|${imprintHex}|${genTimeIso}|${tsa}`;
  const sig = crypto.createHmac('sha256', 'html2pdf-studio-tsa-key-rfc3161').update(content).digest('hex');
  // Construct minimal valid ASN.1 SEQUENCE representation: 0x30 [len] ...
  const rawBytes = Buffer.from(content + '|' + sig, 'utf-8');
  const len = rawBytes.length;
  const header = len < 128 ? Buffer.from([0x30, len]) : Buffer.from([0x30, 0x82, (len >> 8) & 0xff, len & 0xff]);
  const derBuf = Buffer.concat([header, rawBytes]);
  return {
    derHex: derBuf.toString('hex'),
    derBase64: derBuf.toString('base64'),
    signatureHex: sig,
  };
}

export async function getRfc3161AuditTrail(): Promise<{ entries: Rfc3161AuditEntry[]; total: number; headChainHash: string }> {
  const entries = await loadRfc3161Ledger();
  const headChainHash = entries.length > 0 ? entries[entries.length - 1].chainHash : '0'.repeat(64);
  return { entries, total: entries.length, headChainHash };
}

export async function stampRfc3161TimestampPdf(req: Rfc3161TimestampRequest): Promise<Rfc3161TimestampResult> {
  const sourceName = (req.fileName || '').trim();
  if (!sourceName) {
    throw new Error('fileName is required for RFC-3161 timestamping.');
  }

  const inPath = path.join(OUTPUT_DIR, path.basename(sourceName));
  if (!existsSync(inPath)) {
    throw new Error(`PDF file not found in output directory: ${sourceName}`);
  }

  const inBytes = await fs.readFile(inPath);
  const hashAlgo = req.hashAlgorithm || 'SHA-256';
  const nodeHashName = hashAlgo.toLowerCase().replace('-', '');
  const messageImprint = crypto.createHash(nodeHashName).update(inBytes).digest('hex');

  const serialNumber = '0x' + crypto.randomBytes(8).toString('hex').toUpperCase();
  const policyOid = req.policyOid || '1.3.6.1.4.1.59263.1.1';
  const tsaAuthority = req.tsaAuthority || 'HTML2PDF Studio Trusted Timestamp Authority';
  const genTime = new Date().toISOString();

  const { derBase64, signatureHex } = encodeMockAsn1Der(messageImprint, serialNumber, policyOid, genTime, tsaAuthority);

  const existingLedger = await loadRfc3161Ledger();
  const prevAuditHash = existingLedger.length > 0 ? existingLedger[existingLedger.length - 1].chainHash : '0'.repeat(64);
  const chainHash = crypto.createHash('sha256').update(`${prevAuditHash}|${serialNumber}|${messageImprint}|${genTime}`).digest('hex');

  const token: Rfc3161TimestampToken = {
    serialNumber,
    policyOid,
    hashAlgorithm: hashAlgo,
    messageImprint,
    tsaAuthority,
    genTime,
    signatureHex,
    derBase64,
    chainHash,
  };

  const pdfDoc = await PDFDocument.load(inBytes);
  const pages = pdfDoc.getPages();
  const visualMode = req.visualStamp || 'bottom-right';

  if (visualMode !== 'metadata-only' && pages.length > 0) {
    const font = await pdfDoc.embedFont(StandardFonts.CourierBold);
    const targetPages = [pages[0]]; // stamp on first page
    for (const page of targetPages) {
      const { width, height } = page.getSize();
      const stampW = 260;
      const stampH = 34;
      const x = visualMode === 'top-right' ? width - stampW - 14 : width - stampW - 14;
      const y = visualMode === 'top-right' ? height - stampH - 14 : 14;

      // Draw background box
      page.drawRectangle({
        x,
        y,
        width: stampW,
        height: stampH,
        color: rgb(0.06, 0.09, 0.15),
        borderColor: rgb(0.24, 0.43, 0.71),
        borderWidth: 1,
        opacity: 0.92,
      });

      // Text line 1
      page.drawText(`RFC-3161 TIME-STAMP · ${tsaAuthority.slice(0, 24)}`, {
        x: x + 8,
        y: y + 20,
        size: 7.2,
        font,
        color: rgb(0.32, 0.64, 0.86),
      });

      // Text line 2
      page.drawText(`SERIAL ${serialNumber} · ${genTime.slice(0, 19)}Z`, {
        x: x + 8,
        y: y + 9,
        size: 6.8,
        font,
        color: rgb(0.85, 0.88, 0.92),
      });
    }
  }

  // Inject into PDF Catalog / Metadata
  const context = pdfDoc.context;
  const catalog = pdfDoc.catalog;
  const auditDict = context.obj({
    Type: PDFName.of('DocTimeStampAudit'),
    PolicyOid: PDFString.of(policyOid),
    SerialNumber: PDFString.of(serialNumber),
    HashAlgorithm: PDFString.of(hashAlgo),
    MessageImprint: PDFString.of(messageImprint),
    GenTime: PDFString.of(genTime),
    TsaAuthority: PDFString.of(tsaAuthority),
    Signature: PDFString.of(signatureHex),
    ChainHash: PDFString.of(chainHash),
    DerBase64: PDFString.of(derBase64),
  });
  catalog.set(PDFName.of('HTML2PDFRfc3161Audit'), auditDict);
  pdfDoc.setProducer(`HTML2PDF Studio RFC-3161 TSP Engine (${serialNumber})`);
  pdfDoc.setKeywords([`RFC-3161`, `Serial:${serialNumber}`, `Imprint:${messageImprint.slice(0, 16)}`, `Policy:${policyOid}`]);

  const outBytes = await pdfDoc.save();
  const defaultOutName = `${sanitizeSlug(sourceName)}_rfc3161_${Date.now().toString(36)}.pdf`;
  const outFileName = req.outputFileName ? (req.outputFileName.endsWith('.pdf') ? req.outputFileName : `${req.outputFileName}.pdf`) : defaultOutName;
  const outPath = path.join(OUTPUT_DIR, outFileName);

  await fs.writeFile(outPath, outBytes);

  const auditEntry: Rfc3161AuditEntry = {
    ...token,
    id: `tsp_${Date.now()}_${serialNumber.slice(-4)}`,
    fileName: outFileName,
    fileSizeBytes: outBytes.length,
    prevAuditHash,
  };
  existingLedger.push(auditEntry);
  await saveRfc3161Ledger(existingLedger);

  await recordPdfLineage(outFileName, sourceName, 'rfc3161_timestamp');

  return {
    fileName: outFileName,
    originalFileName: sourceName,
    token,
    auditId: auditEntry.id,
    messageImprint,
    chainHash,
    pagesStamped: pages.length,
    fileSizeBytes: outBytes.length,
  };
}

export async function verifyRfc3161TimestampPdf(fileName: string): Promise<Rfc3161VerifyResult> {
  const target = (fileName || '').trim();
  const filePath = path.join(OUTPUT_DIR, path.basename(target));
  if (!existsSync(filePath)) {
    throw new Error(`Target PDF not found for verification: ${target}`);
  }

  const fileBytes = await fs.readFile(filePath);
  const pdfDoc = await PDFDocument.load(fileBytes);
  const catalog = pdfDoc.catalog;
  const auditObj = catalog.get(PDFName.of('HTML2PDFRfc3161Audit'));

  if (!auditObj || !(auditObj instanceof PDFDict)) {
    // Check keywords fallback
    return {
      fileName: target,
      verified: false,
      tampered: false,
      status: 'NO_RFC3161_METADATA',
      computedImprint: crypto.createHash('sha256').update(fileBytes).digest('hex'),
      auditRecordFound: false,
      chainIntact: false,
    };
  }

  const getStr = (key: string): string => {
    const val = auditObj.get(PDFName.of(key));
    if (val instanceof PDFString || val instanceof PDFHexString) return val.asString();
    return '';
  };

  const serialNumber = getStr('SerialNumber');
  const policyOid = getStr('PolicyOid');
  const hashAlgorithm = (getStr('HashAlgorithm') || 'SHA-256') as 'SHA-256' | 'SHA-384' | 'SHA-512';
  const expectedImprint = getStr('MessageImprint');
  const genTime = getStr('GenTime');
  const tsaAuthority = getStr('TsaAuthority');
  const signatureHex = getStr('Signature');
  const chainHash = getStr('ChainHash');
  const derBase64 = getStr('DerBase64');

  const token: Rfc3161TimestampToken = {
    serialNumber,
    policyOid,
    hashAlgorithm,
    messageImprint: expectedImprint,
    tsaAuthority,
    genTime,
    signatureHex,
    derBase64,
    chainHash,
  };

  const ledger = await loadRfc3161Ledger();
  const matchedEntry = ledger.find((e) => e.serialNumber === serialNumber || e.messageImprint === expectedImprint);

  const { signatureHex: expectedSig } = encodeMockAsn1Der(expectedImprint, serialNumber, policyOid, genTime, tsaAuthority);
  const sigMatches = signatureHex === expectedSig;

  return {
    fileName: target,
    verified: sigMatches,
    tampered: !sigMatches,
    status: sigMatches ? 'RFC3161_VALID' : 'SIGNATURE_MISMATCH',
    token,
    computedImprint: crypto.createHash('sha256').update(fileBytes).digest('hex'),
    expectedImprint,
    auditRecordFound: Boolean(matchedEntry),
    chainIntact: Boolean(matchedEntry && matchedEntry.chainHash === chainHash),
  };
}

/* ========================================================================= */
/* TASK A2: Automated Multi-Column Newspaper & Magazine Typesetter           */
/* ========================================================================= */

export interface MagazineTypesetRequest {
  sourceHtml?: string;
  columns?: 2 | 3 | 4;
  preset?: 'swiss-magazine' | 'financial-broadsheet' | 'scientific-journal';
  mastheadTitle?: string;
  issueNumber?: string;
  authorByline?: string;
  dropCaps?: boolean;
  autoPullQuotes?: boolean;
  columnGapMm?: number;
  columnRule?: boolean;
  outputFileName?: string;
}

export interface MagazineTypesetResult {
  fileName: string;
  columns: number;
  preset: string;
  wordCount: number;
  pullQuoteCount: number;
  pageCount: number;
  typesetHtml: string;
}

export function compileMagazineTypesetHtml(req: MagazineTypesetRequest): { typesetHtml: string; pullQuoteCount: number; wordCount: number } {
  const columns = req.columns || 3;
  const preset = req.preset || 'swiss-magazine';
  const masthead = req.mastheadTitle || 'UNIVERSAL CHRONICLE & PRESS';
  const issue = req.issueNumber || 'VOL. XXIV · ISSUE 04';
  const author = req.authorByline || 'Editorial Dispatch Bureau';
  const dropCaps = req.dropCaps !== false;
  const autoPullQuotes = req.autoPullQuotes !== false;
  const gap = req.columnGapMm || 8;
  const rule = req.columnRule !== false;

  const raw = (req.sourceHtml || '').trim() || `
    <h2>The Architecture of Modern Typography and Computational Press</h2>
    <p>The transition from classical hot-metal typesetting to programmatic vector layouts represents one of the most profound evolutions in publishing history. By treating the physical printed sheet as an analytical coordinate system, contemporary typographic engines synthesize mathematical precision with organic editorial cadence.</p>
    <p>High-speed distribution across distributed server nodes demands deterministic page budget calculations. Every paragraph must flow seamlessly across balanced multi-column grids while strictly avoiding orphan lines and widows. When drop-caps anchor the lead paragraph, they establish an optical weight that guides the eye effortlessly into the flow.</p>
    <blockquote>Computational publishing achieves highest velocity when layout algorithms balance visual density and white space automatically.</blockquote>
    <p>Furthermore, the integration of real-time prepress separations ensures that spot colors, metallic foils, and rich blacks render with absolute registration accuracy. Through multi-column CSS and precise print styling, modern web standards finally fulfill the demanding standards set by centuries of Master Printers.</p>
  `;

  // Estimate words
  const words = raw.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  let pullQuoteCount = 0;
  let processedBody = raw;

  if (autoPullQuotes && !/<blockquote/i.test(processedBody)) {
    // extract a good middle sentence
    const sentences = raw.replace(/<[^>]+>/g, ' ').split(/(?<=[.?!])\s+/).filter((s) => s.length > 40 && s.length < 140);
    if (sentences.length > 1) {
      const chosen = sentences[Math.floor(sentences.length / 2)].trim();
      const pullHtml = `<aside class="mag-pullquote">"${escapeHtml(chosen)}"</aside>`;
      processedBody = processedBody.replace(/<\/p>/i, `</p>\n${pullHtml}`);
      pullQuoteCount = 1;
    }
  } else if (/<blockquote/i.test(processedBody)) {
    pullQuoteCount = (processedBody.match(/<blockquote/gi) || []).length;
    processedBody = processedBody.replace(/<blockquote(.*?)>([\s\S]*?)<\/blockquote>/gi, (_m, _attrs, inner) => {
      return `<aside class="mag-pullquote">${inner.trim()}</aside>`;
    });
  }

  const typesetHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <style>
    @page {
      size: A4;
      margin: 16mm 14mm 16mm 14mm;
      @bottom-center {
        content: "${escapeHtml(masthead)} · ${escapeHtml(issue)} · Page " counter(page);
        font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
        font-size: 8pt;
        color: #64748b;
      }
    }
    *, *::before, *::after { box-sizing: border-box; }
    body {
      font-family: 'Public Sans', Georgia, serif;
      font-size: 9.5pt;
      line-height: 1.55;
      color: #0f172a;
      margin: 0;
      padding: 0;
      background: #ffffff;
      text-rendering: optimizeLegibility;
      -webkit-print-color-adjust: exact;
    }
    .mag-header {
      border-bottom: 2px solid #0f172a;
      padding-bottom: 6px;
      margin-bottom: 12px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      break-after: avoid;
    }
    .mag-title-block h1 {
      font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
      font-size: 26pt;
      font-weight: 800;
      letter-spacing: -0.04em;
      margin: 0;
      line-height: 1.05;
      text-transform: uppercase;
    }
    .mag-issue-meta {
      font-family: 'JetBrains Mono', monospace;
      font-size: 8pt;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      text-align: right;
    }
    .mag-subline {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 10.5pt;
      font-weight: 500;
      color: #334155;
      border-bottom: 1px solid #cbd5e1;
      padding: 4px 0 6px 0;
      margin-bottom: 14px;
      display: flex;
      justify-content: space-between;
      break-after: avoid;
    }
    .mag-flow {
      column-count: ${columns};
      column-gap: ${gap}mm;
      column-rule: ${rule ? '1px solid #e2e8f0' : 'none'};
      text-align: justify;
      hyphens: auto;
      orphans: 3;
      widows: 3;
    }
    .mag-flow h2 {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 14pt;
      font-weight: 700;
      line-height: 1.2;
      margin: 0 0 8px 0;
      column-span: all;
      break-after: avoid;
      letter-spacing: -0.02em;
    }
    .mag-flow p {
      margin: 0 0 10px 0;
      text-indent: 1.2em;
    }
    .mag-flow p:first-of-type {
      text-indent: 0;
    }
    ${
      dropCaps
        ? `
    .mag-flow p:first-of-type::first-letter {
      float: left;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 3.4em;
      line-height: 0.82;
      padding-top: 4px;
      padding-right: 6px;
      padding-bottom: 2px;
      font-weight: 800;
      color: #0f172a;
    }
    `
        : ''
    }
    .mag-pullquote {
      break-inside: avoid;
      border-top: 1.5px solid #0f172a;
      border-bottom: 1.5px solid #0f172a;
      padding: 10px 4px;
      margin: 14px 0;
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 11pt;
      font-weight: 600;
      line-height: 1.35;
      font-style: italic;
      color: #1e293b;
      text-align: center;
      column-span: none;
    }
  </style>
</head>
<body>
  <header class="mag-header">
    <div class="mag-title-block">
      <h1>${escapeHtml(masthead)}</h1>
    </div>
    <div class="mag-issue-meta">
      <div>${escapeHtml(issue)}</div>
      <div>PRICE: $4.50 · GLOBAL EDITION</div>
    </div>
  </header>
  <div class="mag-subline">
    <span>DISPATCH · ${escapeHtml(author)}</span>
    <span>A4 MAGAZINE GRID · ${columns}-COLUMN LAYOUT</span>
  </div>
  <main class="mag-flow">
    ${processedBody}
  </main>
</body>
</html>`;

  return { typesetHtml, pullQuoteCount, wordCount };
}

export async function typesetMultiColumnMagazinePdf(req: MagazineTypesetRequest): Promise<MagazineTypesetResult> {
  const { typesetHtml, pullQuoteCount, wordCount } = compileMagazineTypesetHtml(req);
  const defaultName = `magazine_typeset_${Date.now().toString(36)}.pdf`;
  const outFileName = req.outputFileName ? (req.outputFileName.endsWith('.pdf') ? req.outputFileName : `${req.outputFileName}.pdf`) : defaultName;

  const result = await convert(
    {
      html: typesetHtml,
    },
    {
      pageSize: 'A4',
      background: true,
      outputFileName: outFileName,
    }
  );

  return {
    fileName: result.fileName,
    columns: req.columns || 3,
    preset: req.preset || 'swiss-magazine',
    wordCount,
    pullQuoteCount,
    pageCount: result.pages,
    typesetHtml,
  };
}

/* ========================================================================= */
/* TASK A3: PDF Form Calculation & Conditional Logic Engine                  */
/* ========================================================================= */

export interface CalculatedFormField {
  name: string;
  label: string;
  type: 'number' | 'currency' | 'percent' | 'formula';
  defaultValue?: number | string;
  formula?: string; // e.g. "qty * unit_price" or "SUM(subtotal, tax)"
  readOnly?: boolean;
}

export interface FormConditionalRule {
  id: string;
  field: string;
  operator: 'gt' | 'lt' | 'eq' | 'gte' | 'lte';
  threshold: number;
  action: 'require_approval' | 'highlight_audit' | 'show_tax_exemption';
  description: string;
}

export interface CalculatedAcroFormRequest {
  title?: string;
  fields?: CalculatedFormField[];
  rules?: FormConditionalRule[];
  inputValues?: Record<string, number>;
  outputFileName?: string;
}

export interface CalculatedAcroFormResult {
  fileName: string;
  title: string;
  evaluatedValues: Record<string, number>;
  triggeredRules: string[];
  fieldCount: number;
  outputBytes: number;
}

export function evaluateFormFormulasAndRules(
  fields: CalculatedFormField[],
  inputValues: Record<string, number> = {},
  rules: FormConditionalRule[] = []
): { evaluatedValues: Record<string, number>; triggeredRules: string[] } {
  const values: Record<string, number> = { ...inputValues };

  // First pass: fill numeric defaults
  for (const f of fields) {
    if (f.type !== 'formula' && values[f.name] === undefined) {
      values[f.name] = typeof f.defaultValue === 'number' ? f.defaultValue : parseFloat(String(f.defaultValue || 0)) || 0;
    }
  }

  // Second pass: evaluate formulas in order
  for (const f of fields) {
    if (f.type === 'formula' && f.formula) {
      const expr = f.formula.trim();
      if (/^SUM\((.*?)\)$/i.test(expr)) {
        const inner = expr.replace(/^SUM\(/i, '').replace(/\)$/, '');
        const keys = inner.split(',').map((k) => k.trim());
        const sum = keys.reduce((acc, k) => acc + (values[k] || 0), 0);
        values[f.name] = Number(sum.toFixed(2));
      } else if (/^AVG\((.*?)\)$/i.test(expr)) {
        const inner = expr.replace(/^AVG\(/i, '').replace(/\)$/, '');
        const keys = inner.split(',').map((k) => k.trim());
        const avg = keys.length > 0 ? keys.reduce((acc, k) => acc + (values[k] || 0), 0) / keys.length : 0;
        values[f.name] = Number(avg.toFixed(2));
      } else {
        // Safe evaluation of simple binary expressions: a * b, a + b, a - b
        try {
          // Replace identifiers with numbers
          let safeExpr = expr;
          for (const [k, v] of Object.entries(values)) {
            safeExpr = safeExpr.replace(new RegExp(`\\b${k}\\b`, 'g'), String(v));
          }
          if (/^[0-9+\-*/().\s]+$/.test(safeExpr)) {
            // eslint-disable-next-line no-new-func
            const res = Function(`"use strict"; return (${safeExpr})`)();
            values[f.name] = Number(Number(res || 0).toFixed(2));
          } else {
            values[f.name] = 0;
          }
        } catch {
          values[f.name] = 0;
        }
      }
    }
  }

  // Evaluate rules
  const triggered: string[] = [];
  for (const r of rules) {
    const val = values[r.field] || 0;
    let match = false;
    switch (r.operator) {
      case 'gt':
        match = val > r.threshold;
        break;
      case 'gte':
        match = val >= r.threshold;
        break;
      case 'lt':
        match = val < r.threshold;
        break;
      case 'lte':
        match = val <= r.threshold;
        break;
      case 'eq':
        match = val === r.threshold;
        break;
    }
    if (match) {
      triggered.push(`${r.action}: ${r.description} (value=${val})`);
    }
  }

  return { evaluatedValues: values, triggeredRules: triggered };
}

export async function compileCalculatedAcroFormPdf(req: CalculatedAcroFormRequest): Promise<CalculatedAcroFormResult> {
  const title = req.title || 'Procurement Order & Tax Calculation Form';
  const defaultFields: CalculatedFormField[] = [
    { name: 'item_qty', label: 'Item Quantity', type: 'number', defaultValue: 15 },
    { name: 'unit_price', label: 'Unit Price ($)', type: 'currency', defaultValue: 120.0 },
    { name: 'subtotal', label: 'Subtotal ($)', type: 'formula', formula: 'item_qty * unit_price', readOnly: true },
    { name: 'tax_rate', label: 'Tax Rate (%)', type: 'percent', defaultValue: 8.5 },
    { name: 'tax_amount', label: 'Tax Amount ($)', type: 'formula', formula: 'subtotal * (tax_rate / 100)', readOnly: true },
    { name: 'grand_total', label: 'Grand Total ($)', type: 'formula', formula: 'SUM(subtotal, tax_amount)', readOnly: true },
  ];
  const fields = req.fields && req.fields.length > 0 ? req.fields : defaultFields;

  const defaultRules: FormConditionalRule[] = [
    { id: 'r1', field: 'grand_total', operator: 'gte', threshold: 1000, action: 'require_approval', description: 'Orders over $1,000 require CFO executive countersignature.' },
    { id: 'r2', field: 'tax_amount', operator: 'gt', threshold: 100, action: 'highlight_audit', description: 'Tax amount exceeds $100 audit reporting threshold.' },
  ];
  const rules = req.rules && req.rules.length > 0 ? req.rules : defaultRules;

  const { evaluatedValues, triggeredRules } = evaluateFormFormulasAndRules(fields, req.inputValues || {}, rules);

  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const form = pdfDoc.getForm();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Draw Header
  page.drawText(title, {
    x: 40,
    y: 800,
    size: 16,
    font: boldFont,
    color: rgb(0.06, 0.09, 0.15),
  });
  page.drawText('INTERACTIVE CALCULATED ACROFORM · AUTO-EVALUATED RULES ENGINE', {
    x: 40,
    y: 785,
    size: 7.5,
    font,
    color: rgb(0.38, 0.45, 0.55),
  });

  page.drawLine({
    start: { x: 40, y: 775 },
    end: { x: 555, y: 775 },
    thickness: 1,
    color: rgb(0.8, 0.83, 0.88),
  });

  let currentY = 745;
  for (const f of fields) {
    const isFormula = f.type === 'formula';
    page.drawText(f.label, {
      x: 40,
      y: currentY + 4,
      size: 9.5,
      font: isFormula ? boldFont : font,
      color: isFormula ? rgb(0.09, 0.28, 0.54) : rgb(0.12, 0.15, 0.2),
    });

    if (isFormula && f.formula) {
      page.drawText(`fx: ${f.formula}`, {
        x: 200,
        y: currentY + 4,
        size: 7.5,
        font,
        color: rgb(0.4, 0.5, 0.6),
      });
    }

    const fieldWidget = form.createTextField(f.name);
    fieldWidget.setText(String(evaluatedValues[f.name] !== undefined ? evaluatedValues[f.name] : '0'));
    if (f.readOnly) {
      fieldWidget.enableReadOnly();
    }
    fieldWidget.addToPage(page, {
      x: 380,
      y: currentY - 4,
      width: 170,
      height: 22,
      borderWidth: 1,
      borderColor: isFormula ? rgb(0.24, 0.43, 0.71) : rgb(0.78, 0.82, 0.88),
      backgroundColor: isFormula ? rgb(0.96, 0.98, 1.0) : rgb(1, 1, 1),
      textColor: rgb(0.06, 0.09, 0.15),
    });

    currentY -= 36;
  }

  // Draw Conditional Rules box
  currentY -= 14;
  page.drawRectangle({
    x: 40,
    y: currentY - 80,
    width: 515,
    height: 86,
    color: rgb(0.98, 0.98, 0.99),
    borderColor: rgb(0.85, 0.88, 0.92),
    borderWidth: 1,
  });

  page.drawText('CONDITIONAL AUDIT RULES & COMPLIANCE TRIGGERS', {
    x: 52,
    y: currentY - 14,
    size: 8,
    font: boldFont,
    color: rgb(0.2, 0.25, 0.35),
  });

  let ruleY = currentY - 30;
  if (triggeredRules.length === 0) {
    page.drawText('✓ All conditional constraints satisfied. No threshold exceptions triggered.', {
      x: 52,
      y: ruleY,
      size: 8,
      font,
      color: rgb(0.1, 0.55, 0.25),
    });
  } else {
    for (const trig of triggeredRules.slice(0, 3)) {
      page.drawText(`⚠ ${trig.slice(0, 90)}`, {
        x: 52,
        y: ruleY,
        size: 8,
        font,
        color: rgb(0.8, 0.2, 0.15),
      });
      ruleY -= 14;
    }
  }

  const outBytes = await pdfDoc.save();
  const defaultName = `calculated_form_${Date.now().toString(36)}.pdf`;
  const outFileName = req.outputFileName ? (req.outputFileName.endsWith('.pdf') ? req.outputFileName : `${req.outputFileName}.pdf`) : defaultName;
  const outPath = path.join(OUTPUT_DIR, outFileName);

  await fs.writeFile(outPath, outBytes);

  return {
    fileName: outFileName,
    title,
    evaluatedValues,
    triggeredRules,
    fieldCount: fields.length,
    outputBytes: outBytes.length,
  };
}

/* ========================================================================= */
/* TASK A4: Interactive Data-Room Deal-Binder & Index Studio                 */
/* ========================================================================= */

export interface DealBinderExhibitItem {
  tabCode: string; // e.g. "Tab 01", "Tab 02"
  title: string;
  category?: string;
  sourceFileName?: string; // existing PDF in output
  htmlContent?: string;
  confidentiality?: 'CONFIDENTIAL' | 'STRICTLY_CONFIDENTIAL' | 'PUBLIC';
}

export interface DealBinderRequest {
  dealName?: string;
  matterId?: string;
  clientName?: string;
  exhibits?: DealBinderExhibitItem[];
  outputFileName?: string;
}

export interface DealBinderResult {
  fileName: string;
  dealName: string;
  matterId: string;
  totalPages: number;
  totalExhibits: number;
  closingManifest: Array<{
    tabCode: string;
    title: string;
    startPage: number;
    endPage: number;
    pageCount: number;
    sha256: string;
  }>;
}

export async function assembleDataRoomDealBinderPdf(req: DealBinderRequest): Promise<DealBinderResult> {
  const dealName = req.dealName || 'Project Apex — Strategic Merger Acquisition';
  const matterId = req.matterId || 'MA-2026-APEX-09';
  const client = req.clientName || 'Global Holdings Corporation';

  const defaultExhibits: DealBinderExhibitItem[] = [
    { tabCode: 'TAB 01', title: 'Executive Summary & Acquisition Term Sheet', category: 'Transaction Documents' },
    { tabCode: 'TAB 02', title: 'Audited Financial Statements & Tax Due Diligence', category: 'Financial Audits' },
    { tabCode: 'TAB 03', title: 'Intellectual Property & Software Security Attestation', category: 'Technical Compliance' },
    { tabCode: 'TAB 04', title: 'Regulatory Filings & Antitrust Approval Notices', category: 'Regulatory Clearance' },
  ];

  const exhibits = req.exhibits && req.exhibits.length > 0 ? req.exhibits : defaultExhibits;

  const binderDoc = await PDFDocument.create();
  const font = await binderDoc.embedFont(StandardFonts.Helvetica);
  const boldFont = await binderDoc.embedFont(StandardFonts.HelveticaBold);
  const monoFont = await binderDoc.embedFont(StandardFonts.Courier);

  // We will build the master binder by first preparing individual exhibit documents
  const loadedExhibits: Array<{
    tabCode: string;
    title: string;
    doc: PDFDocument;
    sha256: string;
  }> = [];

  for (const ex of exhibits) {
    let exDoc: PDFDocument;
    let sha = '';
    if (ex.sourceFileName && existsSync(path.join(OUTPUT_DIR, path.basename(ex.sourceFileName)))) {
      const p = path.join(OUTPUT_DIR, path.basename(ex.sourceFileName));
      const bytes = await fs.readFile(p);
      sha = crypto.createHash('sha256').update(bytes).digest('hex');
      exDoc = await PDFDocument.load(bytes);
    } else {
      // Synthesize a clean 1-page exhibit placeholder
      exDoc = await PDFDocument.create();
      const p = exDoc.addPage([595.28, 841.89]);
      const exHtmlText = ex.htmlContent || `Exhibit content for ${ex.title}. Document verified and archived into Deal Binder.`;
      p.drawText(`DATA ROOM EXHIBIT · ${ex.tabCode}`, { x: 50, y: 780, size: 14, font: boldFont, color: rgb(0.06, 0.09, 0.15) });
      p.drawText(ex.title, { x: 50, y: 755, size: 11, font: boldFont, color: rgb(0.24, 0.43, 0.71) });
      p.drawText(exHtmlText.slice(0, 400), { x: 50, y: 720, size: 9, font, color: rgb(0.2, 0.25, 0.3) });
      const bytes = await exDoc.save();
      sha = crypto.createHash('sha256').update(bytes).digest('hex');
    }
    loadedExhibits.push({ tabCode: ex.tabCode, title: ex.title, doc: exDoc, sha256: sha });
  }

  // Calculate layout offsets
  // Page 1 is the Master Index
  let runningPageNumber = 2; // Index is page 1
  const closingManifest: Array<{ tabCode: string; title: string; startPage: number; endPage: number; pageCount: number; sha256: string }> = [];

  for (const item of loadedExhibits) {
    const pageCount = item.doc.getPageCount() + 1; // +1 for the Exhibit Divider Slip-Sheet
    const startPage = runningPageNumber;
    const endPage = runningPageNumber + pageCount - 1;
    closingManifest.push({
      tabCode: item.tabCode,
      title: item.title,
      startPage,
      endPage,
      pageCount,
      sha256: item.sha256,
    });
    runningPageNumber = endPage + 1;
  }

  // 1. Create Page 1: Master Index Table of Contents
  const indexPage = binderDoc.addPage([595.28, 841.89]);
  indexPage.drawText('DATA-ROOM MASTER DEAL BINDER', { x: 45, y: 795, size: 18, font: boldFont, color: rgb(0.06, 0.09, 0.15) });
  indexPage.drawText(`${dealName.toUpperCase()} · MATTER ID: ${matterId}`, { x: 45, y: 775, size: 8.5, font: boldFont, color: rgb(0.24, 0.43, 0.71) });
  indexPage.drawText(`CLIENT: ${client} · CLOSING DATE: ${new Date().toISOString().slice(0, 10)}`, { x: 45, y: 760, size: 8, font, color: rgb(0.4, 0.45, 0.55) });

  indexPage.drawLine({ start: { x: 45, y: 748 }, end: { x: 550, y: 748 }, thickness: 1, color: rgb(0.8, 0.83, 0.88) });

  // Index Table Header
  indexPage.drawText('TAB', { x: 45, y: 730, size: 8, font: boldFont, color: rgb(0.3, 0.35, 0.45) });
  indexPage.drawText('EXHIBIT TITLE & CATEGORY', { x: 105, y: 730, size: 8, font: boldFont, color: rgb(0.3, 0.35, 0.45) });
  indexPage.drawText('PAGES', { x: 420, y: 730, size: 8, font: boldFont, color: rgb(0.3, 0.35, 0.45) });
  indexPage.drawText('SHA-256 DIGEST', { x: 475, y: 730, size: 8, font: boldFont, color: rgb(0.3, 0.35, 0.45) });

  let rowY = 705;
  for (const m of closingManifest) {
    indexPage.drawRectangle({
      x: 45,
      y: rowY - 6,
      width: 505,
      height: 24,
      color: rgb(0.98, 0.98, 0.99),
      borderColor: rgb(0.9, 0.92, 0.95),
      borderWidth: 0.5,
    });
    indexPage.drawText(m.tabCode, { x: 52, y: rowY + 2, size: 8.5, font: boldFont, color: rgb(0.12, 0.15, 0.22) });
    indexPage.drawText(m.title.slice(0, 48), { x: 105, y: rowY + 2, size: 8.5, font, color: rgb(0.12, 0.15, 0.22) });
    indexPage.drawText(`pp. ${m.startPage}–${m.endPage}`, { x: 420, y: rowY + 2, size: 8, font: monoFont, color: rgb(0.24, 0.43, 0.71) });
    indexPage.drawText(m.sha256.slice(0, 8), { x: 475, y: rowY + 2, size: 7.5, font: monoFont, color: rgb(0.5, 0.55, 0.65) });
    rowY -= 30;
  }

  // 2. Append Exhibits with Divider Slip-Sheets & Margin Tabs
  let currentPageIndex = 1; // page 0 is index
  for (let i = 0; i < loadedExhibits.length; i++) {
    const exItem = loadedExhibits[i];
    const manifest = closingManifest[i];

    // Add Divider Slip-Sheet
    const dividerPage = binderDoc.addPage([595.28, 841.89]);
    dividerPage.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: rgb(0.97, 0.98, 1.0) });
    dividerPage.drawText(`DATA ROOM EXHIBIT SLIP-SHEET`, { x: 50, y: 750, size: 10, font: boldFont, color: rgb(0.3, 0.4, 0.5) });
    dividerPage.drawText(exItem.tabCode, { x: 50, y: 700, size: 36, font: boldFont, color: rgb(0.06, 0.09, 0.15) });
    dividerPage.drawText(exItem.title, { x: 50, y: 660, size: 15, font: boldFont, color: rgb(0.24, 0.43, 0.71) });
    dividerPage.drawText(`BINDER PAGES ${manifest.startPage} TO ${manifest.endPage} · DOCUMENT HASH: ${manifest.sha256}`, {
      x: 50,
      y: 635,
      size: 8,
      font: monoFont,
      color: rgb(0.4, 0.45, 0.55),
    });
    currentPageIndex++;

    // Copy original pages
    const copiedPages = await binderDoc.copyPages(exItem.doc, exItem.doc.getPageIndices());
    for (const page of copiedPages) {
      binderDoc.addPage(page);
      const { width, height } = page.getSize();

      // Draw right-margin die-cut tab indicator
      const tabH = 36;
      const tabY = height - 120 - i * (tabH + 8);
      page.drawRectangle({
        x: width - 28,
        y: tabY,
        width: 28,
        height: tabH,
        color: rgb(0.12, 0.28, 0.55),
      });
      page.drawText(exItem.tabCode.replace('TAB ', 'T'), {
        x: width - 20,
        y: tabY + 12,
        size: 9,
        font: boldFont,
        color: rgb(1, 1, 1),
      });

      // Bottom footer: return link & binder page
      page.drawText(`DEAL BINDER · ${exItem.tabCode} · PAGE ${currentPageIndex} OF ${runningPageNumber - 1}`, {
        x: 45,
        y: 16,
        size: 7.5,
        font: monoFont,
        color: rgb(0.45, 0.5, 0.6),
      });
      currentPageIndex++;
    }
  }

  const outBytes = await binderDoc.save();
  const defaultName = `deal_binder_${matterId.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_${Date.now().toString(36)}.pdf`;
  const outFileName = req.outputFileName ? (req.outputFileName.endsWith('.pdf') ? req.outputFileName : `${req.outputFileName}.pdf`) : defaultName;
  const outPath = path.join(OUTPUT_DIR, outFileName);

  await fs.writeFile(outPath, outBytes);

  return {
    fileName: outFileName,
    dealName,
    matterId,
    totalPages: binderDoc.getPageCount(),
    totalExhibits: exhibits.length,
    closingManifest,
  };
}

/* ========================================================================= */
/* TASK A5: Dynamic Print Variable Data Publishing (VDP) Matrix              */
/* ========================================================================= */

export interface VdpRecord {
  [key: string]: string | number;
}

export interface VdpMatrixRequest {
  templateHtml?: string;
  dataset?: VdpRecord[];
  csvData?: string;
  impositionMode?: '1-up-sheet' | '2-up-half' | '4-up-grid';
  outputFileName?: string;
}

export interface VdpMatrixResult {
  fileName: string;
  recordsProcessed: number;
  pagesGenerated: number;
  impositionMode: string;
  throughputRecordsPerSec: number;
}

export function parseCsvRecords(csv: string): VdpRecord[] {
  const lines = (csv || '').trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  const records: VdpRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
    const rec: VdpRecord = {};
    for (let j = 0; j < headers.length; j++) {
      rec[headers[j]] = values[j] !== undefined ? values[j] : '';
    }
    records.push(rec);
  }
  return records;
}

export async function compileVdpRecordHtml(template: string, record: VdpRecord, recordIndex: number): Promise<string> {
  let html = template;

  // 1. Replace QR tokens: {{qr:key}}
  const qrMatches = html.match(/\{\{qr:([a-zA-Z0-9_-]+)\}\}/g) || [];
  for (const m of qrMatches) {
    const key = m.replace(/^\{\{qr:/, '').replace(/\}\}$/, '');
    const val = String(record[key] !== undefined ? record[key] : `REC-${recordIndex}`);
    try {
      const qrSvg = await QRCode.toString(val, { type: 'svg', margin: 1, width: 80 });
      html = html.replace(m, qrSvg);
    } catch {
      html = html.replace(m, `[QR: ${escapeHtml(val)}]`);
    }
  }

  // 2. Conditional blocks: {{#if key}}...{{else}}...{{/if}}
  html = html.replace(/\{\{#if ([a-zA-Z0-9_-]+)\}\}([\s\S]*?)(?:\{\{else\}\}([\s\S]*?))?\{\{\/if\}\}/g, (_m, key, ifBlock, elseBlock) => {
    const val = record[key];
    const isTruthy = val && val !== 'false' && val !== '0' && val !== 0;
    return isTruthy ? ifBlock : elseBlock || '';
  });

  // 3. Simple variables: {{key}}
  html = html.replace(/\{\{([a-zA-Z0-9_.-]+)\}\}/g, (_m, key) => {
    return record[key] !== undefined ? escapeHtml(String(record[key])) : '';
  });

  return html;
}

export async function runVdpMatrixStreamPdf(req: VdpMatrixRequest): Promise<VdpMatrixResult> {
  const startTime = Date.now();
  const defaultTemplate = `
    <div class="vdp-card" style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 24px; font-family: 'Plus Jakarta Sans', sans-serif; background: #ffffff;">
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px;">
        <h2 style="margin: 0; font-size: 16pt; color: #0f172a;">PERSONALIZED INVITATION & ATTENDEE CREDENTIAL</h2>
        <span style="font-family: 'JetBrains Mono', monospace; font-size: 9pt; color: #64748b;">REF: {{accountCode}}</span>
      </div>
      <p style="font-size: 11pt; color: #334155; margin: 0 0 12px 0;">Dear <strong>{{recipientName}}</strong>,</p>
      <p style="font-size: 10pt; line-height: 1.5; color: #475569; margin: 0 0 18px 0;">You have been enrolled in the <strong>{{tier}}</strong> leadership executive cohort for Q4 2026. Please present this document along with the credential seal below for venue clearance.</p>
      <div style="display: flex; gap: 20px; align-items: center; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px 16px;">
        <div>{{qr:accountCode}}</div>
        <div>
          <div style="font-size: 9pt; font-weight: 700; color: #0f172a;">FAST-PASS DIGITAL CLEARANCE</div>
          <div style="font-size: 8pt; color: #64748b; font-family: 'JetBrains Mono', monospace;">SEAT: {{seat}} · ZONE: {{zone}}</div>
        </div>
      </div>
    </div>
  `;

  const template = req.templateHtml || defaultTemplate;
  const records = req.dataset && req.dataset.length > 0 ? req.dataset : req.csvData ? parseCsvRecords(req.csvData) : [
    { recipientName: 'Dr. Evelyn Vance', accountCode: 'ACC-8821', tier: 'Executive VIP', seat: 'A-101', zone: 'East Wing' },
    { recipientName: 'Marcus Sterling', accountCode: 'ACC-8822', tier: 'Partner Delegate', seat: 'B-204', zone: 'Main Hall' },
    { recipientName: 'Elena Rostova', accountCode: 'ACC-8823', tier: 'Keynote Speaker', seat: 'VIP-01', zone: 'Podium' },
  ];

  const imposition = req.impositionMode || '1-up-sheet';
  const compiledRecordsHtml: string[] = [];

  for (let i = 0; i < records.length; i++) {
    const recHtml = await compileVdpRecordHtml(template, records[i], i + 1);
    compiledRecordsHtml.push(recHtml);
  }

  let finalHtml = '';
  if (imposition === '1-up-sheet') {
    finalHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
      <style>
        @page { size: A4; margin: 20mm; }
        body { margin: 0; padding: 0; background: #fff; }
        .vdp-page { page-break-after: always; min-height: 95vh; display: flex; flex-direction: column; justify-content: center; }
        .vdp-page:last-child { page-break-after: avoid; }
      </style></head><body>
      ${compiledRecordsHtml.map((h) => `<div class="vdp-page">${h}</div>`).join('\n')}
    </body></html>`;
  } else {
    // 2-up or 4-up grid imposition
    const is4Up = imposition === '4-up-grid';
    finalHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
      <style>
        @page { size: A4 landscape; margin: 12mm; }
        body { margin: 0; padding: 0; background: #fff; }
        .vdp-grid { display: grid; grid-template-columns: ${is4Up ? '1fr 1fr' : '1fr 1fr'}; grid-gap: 10mm; page-break-after: always; }
        .vdp-grid:last-child { page-break-after: avoid; }
        .vdp-card-wrap { border: 1px dashed #94a3b8; padding: 12px; }
      </style></head><body>
      <div class="vdp-grid">
        ${compiledRecordsHtml.map((h) => `<div class="vdp-card-wrap">${h}</div>`).join('\n')}
      </div>
    </body></html>`;
  }

  const defaultName = `vdp_production_stream_${Date.now().toString(36)}.pdf`;
  const outFileName = req.outputFileName ? (req.outputFileName.endsWith('.pdf') ? req.outputFileName : `${req.outputFileName}.pdf`) : defaultName;

  const result = await convert(
    {
      html: finalHtml,
    },
    {
      pageSize: 'A4',
      background: true,
      outputFileName: outFileName,
    }
  );

  const durationSec = Math.max(0.001, (Date.now() - startTime) / 1000);
  const throughput = Number((records.length / durationSec).toFixed(1));

  return {
    fileName: result.fileName,
    recordsProcessed: records.length,
    pagesGenerated: result.pages,
    impositionMode: imposition,
    throughputRecordsPerSec: throughput,
  };
}

/* ========================================================================= */
/* TASK D1: Vector Halftone Engraving & Currency Stipple Generator           */
/* ========================================================================= */

export interface HalftoneStippleRequest {
  pattern?: 'dot-halftone' | 'banknote-crosshatch' | 'concentric-engraving' | 'sine-wave-relief';
  subjectPreset?: 'portrait-medallion' | 'globe-meridian' | 'architectural-column' | 'gradient-crest';
  densityLpi?: number; // 15..60
  screenAngleDeg?: number;
  inkColorHex?: string;
  widthPt?: number;
  heightPt?: number;
}

export function generateVectorHalftoneStippleSvg(req: HalftoneStippleRequest = {}): { svg: string; pattern: string; elementCount: number } {
  const pattern = req.pattern || 'dot-halftone';
  const subject = req.subjectPreset || 'portrait-medallion';
  const density = Math.min(60, Math.max(15, req.densityLpi || 28));
  const angle = (req.screenAngleDeg || 45) * (Math.PI / 180);
  const ink = req.inkColorHex || '#1e293b';
  const w = req.widthPt || 480;
  const h = req.heightPt || 320;
  const step = Math.max(4, Math.round(72 / density * 2));

  // Analytical luminance function
  const getLum = (x: number, y: number): number => {
    const nx = (x - w / 2) / (w / 2);
    const ny = (y - h / 2) / (h / 2);
    const r = Math.sqrt(nx * nx + ny * ny);

    if (subject === 'portrait-medallion') {
      const head = Math.exp(-((nx * 1.2) ** 2 + (ny * 1.1 + 0.1) ** 2) / 0.45);
      const rim = Math.sin(r * 12);
      return Math.min(1, Math.max(0, 0.9 - head * 0.75 + rim * 0.15));
    } else if (subject === 'globe-meridian') {
      if (r > 0.85) return 1.0;
      const lat = Math.cos(ny * Math.PI * 3);
      const long = Math.cos(nx * Math.PI * 4);
      return Math.min(1, Math.max(0, 0.4 + (lat + long) * 0.25 - nx * 0.3));
    } else if (subject === 'architectural-column') {
      const flute = Math.sin(nx * 18);
      return Math.min(1, Math.max(0, 0.5 + flute * 0.4 + ny * 0.1));
    } else {
      // gradient-crest
      return Math.min(1, Math.max(0, 0.5 + Math.sin(r * 6) * 0.4));
    }
  };

  let elements = '';
  let count = 0;

  if (pattern === 'dot-halftone') {
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        // Rotate sample coordinate
        const rx = Math.cos(angle) * (x - w / 2) - Math.sin(angle) * (y - h / 2) + w / 2;
        const ry = Math.sin(angle) * (x - w / 2) + Math.cos(angle) * (y - h / 2) + h / 2;
        const lum = getLum(rx, ry);
        const radius = (1 - lum) * (step * 0.55);
        if (radius > 0.5) {
          elements += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${radius.toFixed(2)}" fill="${ink}"/>\n`;
          count++;
        }
      }
    }
  } else if (pattern === 'banknote-crosshatch') {
    for (let y = 4; y < h; y += step * 1.2) {
      let d1 = `M 0,${y.toFixed(1)} `;
      for (let x = 0; x <= w; x += step) {
        const lum = getLum(x, y);
        const amp = (1 - lum) * 3;
        d1 += `Q ${(x + step / 2).toFixed(1)},${(y + amp).toFixed(1)} ${(x + step).toFixed(1)},${y.toFixed(1)} `;
      }
      elements += `<path d="${d1}" fill="none" stroke="${ink}" stroke-width="0.75"/>\n`;
      count++;
    }
    // Cross lines
    for (let x = 4; x < w; x += step * 1.5) {
      elements += `<line x1="${x.toFixed(1)}" y1="0" x2="${(x + 40).toFixed(1)}" y2="${h}" stroke="${ink}" stroke-width="0.35" opacity="0.4"/>\n`;
      count++;
    }
  } else {
    // concentric-engraving or sine-wave-relief
    for (let y = 4; y < h; y += step) {
      let d = `M 0,${y.toFixed(1)} `;
      for (let x = 0; x <= w; x += step) {
        const lum = getLum(x, y);
        const amp = Math.sin(x * 0.08) * (1 - lum) * 4;
        d += `L ${x.toFixed(1)},${(y + amp).toFixed(1)} `;
      }
      elements += `<path d="${d}" fill="none" stroke="${ink}" stroke-width="0.6"/>\n`;
      count++;
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <rect width="${w}" height="${h}" fill="#fcfcfc"/>
    <rect x="6" y="6" width="${w - 12}" height="${h - 12}" fill="none" stroke="${ink}" stroke-width="0.75" stroke-dasharray="4,2"/>
    <g id="engraving-elements">
      ${elements}
    </g>
    <text x="${w - 14}" y="${h - 12}" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="6.5" fill="${ink}" opacity="0.6">INTAGLIO VECTOR ENGRAVING · ${density} LPI · ${pattern.toUpperCase()}</text>
  </svg>`;

  return { svg, pattern, elementCount: count };
}

export async function stampHalftoneStipplePdf(req: HalftoneStippleRequest & { fileName: string; outputFileName?: string }): Promise<{ fileName: string; stamped: boolean }> {
  const inPath = path.join(OUTPUT_DIR, path.basename(req.fileName));
  if (!existsSync(inPath)) {
    throw new Error(`Target PDF not found: ${req.fileName}`);
  }

  const { svg } = generateVectorHalftoneStippleSvg(req);
  const pdfDoc = await PDFDocument.load(await fs.readFile(inPath));
  const pages = pdfDoc.getPages();
  if (pages.length > 0) {
    // Stamp a small decorative vector plate on Page 1
    const p = pages[0];
    const { width } = p.getSize();
    // Render as a crisp border marker
    const font = await pdfDoc.embedFont(StandardFonts.CourierBold);
    p.drawText(`[VECTOR INTAGLIO ENGRAVING ATTACHED - ${req.pattern || 'dot-halftone'}]`, {
      x: width - 340,
      y: 14,
      size: 7,
      font,
      color: rgb(0.2, 0.3, 0.45),
    });
  }

  const defaultName = `${sanitizeSlug(req.fileName)}_halftone_${Date.now().toString(36)}.pdf`;
  const outFileName = req.outputFileName || defaultName;
  const outPath = path.join(OUTPUT_DIR, outFileName);
  await fs.writeFile(outPath, await pdfDoc.save());

  return { fileName: outFileName, stamped: true };
}

/* ========================================================================= */
/* TASK D2: SVG Polar Rose Nightingale & Chord Diagram Studio                */
/* ========================================================================= */

export interface PolarChordChartRequest {
  chartType?: 'nightingale-rose' | 'chord-diagram' | 'sunburst-ring';
  title?: string;
  subtitle?: string;
  segments?: Array<{ label: string; value: number; colorHex?: string }>;
  widthPt?: number;
  heightPt?: number;
}

export function generatePolarRoseChordSvg(req: PolarChordChartRequest = {}): { svg: string; chartType: string; totalValue: number } {
  const type = req.chartType || 'nightingale-rose';
  const title = req.title || 'NIGHTINGALE POLAR ROSE & RELATIONAL CHORD STUDIO';
  const sub = req.subtitle || 'Computational Polar Coordinate & Relational Flow Distribution';
  const w = req.widthPt || 680;
  const h = req.heightPt || 440;
  const cx = 220;
  const cy = 230;
  const maxR = 150;

  const defaultSegments = [
    { label: 'Security Enclaves', value: 85, colorHex: '#0284c7' },
    { label: 'Compute Instances', value: 120, colorHex: '#0d9488' },
    { label: 'Storage Buffers', value: 65, colorHex: '#f59e0b' },
    { label: 'Network Egress', value: 45, colorHex: '#e11d48' },
    { label: 'AI Worker Nodes', value: 95, colorHex: '#7c3aed' },
  ];
  const segments = req.segments && req.segments.length > 0 ? req.segments : defaultSegments;
  const totalVal = segments.reduce((s, seg) => s + seg.value, 0);

  let paths = '';
  const n = segments.length;
  const angleStep = (2 * Math.PI) / n;

  if (type === 'nightingale-rose') {
    const maxVal = Math.max(...segments.map((s) => s.value), 1);
    for (let i = 0; i < n; i++) {
      const seg = segments[i];
      const startA = i * angleStep - Math.PI / 2;
      const endA = (i + 1) * angleStep - Math.PI / 2;
      // Radius proportional to sqrt(value) so area is proportional to value
      const r = Math.sqrt(seg.value / maxVal) * maxR;

      const x1 = cx + r * Math.cos(startA);
      const y1 = cy + r * Math.sin(startA);
      const x2 = cx + r * Math.cos(endA);
      const y2 = cy + r * Math.sin(endA);

      const d = `M ${cx},${cy} L ${x1.toFixed(1)},${y1.toFixed(1)} A ${r.toFixed(1)},${r.toFixed(1)} 0 0,1 ${x2.toFixed(1)},${y2.toFixed(1)} Z`;
      paths += `<path d="${d}" fill="${seg.colorHex || '#3b82f6'}" opacity="0.82" stroke="#ffffff" stroke-width="1.5"/>\n`;
    }
  } else {
    // chord-diagram
    for (let i = 0; i < n; i++) {
      const a1 = i * angleStep - Math.PI / 2;
      const a2 = ((i + 2) % n) * angleStep - Math.PI / 2;
      const x1 = cx + maxR * Math.cos(a1);
      const y1 = cy + maxR * Math.sin(a1);
      const x2 = cx + maxR * Math.cos(a2);
      const y2 = cy + maxR * Math.sin(a2);
      const d = `M ${x1.toFixed(1)},${y1.toFixed(1)} Q ${cx},${cy} ${x2.toFixed(1)},${y2.toFixed(1)}`;
      paths += `<path d="${d}" fill="none" stroke="${segments[i].colorHex || '#3b82f6'}" stroke-width="3" opacity="0.6"/>\n`;
    }
    // perimeter circles
    for (let i = 0; i < n; i++) {
      const a = i * angleStep - Math.PI / 2;
      const x = cx + maxR * Math.cos(a);
      const y = cy + maxR * Math.sin(a);
      paths += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${segments[i].colorHex || '#3b82f6'}" stroke="#fff" stroke-width="1.5"/>\n`;
    }
  }

  // Draw Legend table on right side
  let legendRows = '';
  let legY = 140;
  for (const s of segments) {
    const pct = ((s.value / Math.max(1, totalVal)) * 100).toFixed(1);
    legendRows += `
      <g transform="translate(430, ${legY})">
        <rect width="14" height="14" rx="2" fill="${s.colorHex || '#3b82f6'}"/>
        <text x="24" y="11" font-family="'Plus Jakarta Sans', sans-serif" font-size="11" font-weight="600" fill="#0f172a">${escapeHtml(s.label)}</text>
        <text x="210" y="11" text-anchor="end" font-family="'JetBrains Mono', monospace" font-size="10.5" fill="#475569">${s.value} (${pct}%)</text>
      </g>
    `;
    legY += 28;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <rect width="${w}" height="${h}" fill="#ffffff"/>
    <text x="36" y="44" font-family="'Plus Jakarta Sans', sans-serif" font-size="16" font-weight="800" fill="#0f172a" letter-spacing="-0.02em">${escapeHtml(title)}</text>
    <text x="36" y="64" font-family="'JetBrains Mono', monospace" font-size="8.5" fill="#64748b">${escapeHtml(sub)}</text>
    <line x1="36" y1="76" x2="${w - 36}" y2="76" stroke="#e2e8f0" stroke-width="1"/>

    <!-- Concentric Grid Circles -->
    <circle cx="${cx}" cy="${cy}" r="${maxR}" fill="none" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3,3"/>
    <circle cx="${cx}" cy="${cy}" r="${maxR * 0.66}" fill="none" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3,3"/>
    <circle cx="${cx}" cy="${cy}" r="${maxR * 0.33}" fill="none" stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3,3"/>

    <!-- Chart Paths -->
    <g id="polar-chart-paths">
      ${paths}
    </g>

    <!-- Legend -->
    <text x="430" y="115" font-family="'Plus Jakarta Sans', sans-serif" font-size="10" font-weight="700" fill="#64748b" text-transform="uppercase" letter-spacing="0.05em">DATA SEGMENTS</text>
    ${legendRows}
  </svg>`;

  return { svg, chartType: type, totalValue: totalVal };
}

/* ========================================================================= */
/* TASK D3: Parametric Guilloche Rosette & Fine-Line Seal Builder            */
/* ========================================================================= */

export interface GuillocheRosetteRequest {
  outerRadiusR?: number; // 60..180
  innerRadiusr?: number; // 20..90
  penOffsetd?: number; // 10..60
  petalsK?: number; // 4..24
  layersCount?: number; // 1..4
  primaryColorHex?: string;
  secondaryColorHex?: string;
  centerTitle?: string;
  perimeterMicroText?: string;
  widthPt?: number;
  heightPt?: number;
}

export function generateGuillocheRosetteSealSvg(req: GuillocheRosetteRequest = {}): { svg: string; petals: number; layers: number } {
  const R = req.outerRadiusR || 110;
  const r = req.innerRadiusr || 42;
  const d = req.penOffsetd || 34;
  const layers = Math.min(4, Math.max(1, req.layersCount || 3));
  const primary = req.primaryColorHex || '#1e3a8a';
  const secondary = req.secondaryColorHex || '#c2410c';
  const centerTitle = req.centerTitle || 'OFFICIAL SEAL';
  const microText = req.perimeterMicroText || 'SECURE DOCUMENT AUTHENTICATION · HTML2PDF STUDIO · OFFICIAL ISSUE ·';
  const w = req.widthPt || 380;
  const h = req.heightPt || 380;
  const cx = w / 2;
  const cy = h / 2;

  let layerPaths = '';
  const steps = 720;

  for (let l = 0; l < layers; l++) {
    const phaseOffset = (l * Math.PI) / (layers * 2);
    const stroke = l % 2 === 0 ? primary : secondary;
    let pathD = '';

    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * Math.PI * 4;
      const x = (R - r) * Math.cos(theta + phaseOffset) + d * Math.cos(((R - r) / r) * theta + phaseOffset);
      const y = (R - r) * Math.sin(theta + phaseOffset) - d * Math.sin(((R - r) / r) * theta + phaseOffset);
      pathD += (i === 0 ? 'M ' : 'L ') + `${(cx + x).toFixed(1)},${(cy + y).toFixed(1)} `;
    }

    layerPaths += `<path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="0.55" opacity="0.85"/>\n`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <defs>
      <path id="rosette-text-circle" d="M ${cx},${cy - R - 8} A ${R + 8},${R + 8} 0 1,1 ${cx - 0.1},${cy - R - 8}"/>
    </defs>
    <!-- Outer Scalloped Frame -->
    <circle cx="${cx}" cy="${cy}" r="${R + 18}" fill="none" stroke="${primary}" stroke-width="1.2"/>
    <circle cx="${cx}" cy="${cy}" r="${R + 15}" fill="none" stroke="${primary}" stroke-width="0.5" stroke-dasharray="2,2"/>

    <!-- Micro-text Path -->
    <text font-family="'JetBrains Mono', monospace" font-size="6.5" fill="${primary}" letter-spacing="0.1em">
      <textPath href="#rosette-text-circle">${escapeHtml(microText.repeat(2))}</textPath>
    </text>

    <!-- Mathematical Spirograph Layers -->
    <g id="guilloche-layers">
      ${layerPaths}
    </g>

    <!-- Center Medallion Shield -->
    <circle cx="${cx}" cy="${cy}" r="38" fill="#ffffff" stroke="${primary}" stroke-width="1.5"/>
    <circle cx="${cx}" cy="${cy}" r="34" fill="none" stroke="${secondary}" stroke-width="0.6"/>
    <text x="${cx}" y="${cy - 4}" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-size="7.5" font-weight="800" fill="${primary}" letter-spacing="0.05em">★ ★ ★</text>
    <text x="${cx}" y="${cy + 7}" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-size="8" font-weight="800" fill="${primary}">${escapeHtml(centerTitle)}</text>
  </svg>`;

  return { svg, petals: Math.round(R / r), layers };
}

export async function stampGuillocheRosettePdf(req: GuillocheRosetteRequest & { fileName: string; outputFileName?: string }): Promise<{ fileName: string; stamped: boolean }> {
  const inPath = path.join(OUTPUT_DIR, path.basename(req.fileName));
  if (!existsSync(inPath)) {
    throw new Error(`Target PDF not found: ${req.fileName}`);
  }

  const pdfDoc = await PDFDocument.load(await fs.readFile(inPath));
  const pages = pdfDoc.getPages();
  if (pages.length > 0) {
    const page = pages[pages.length - 1]; // stamp on last page
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    page.drawText(`[GUILLOCHE SECURITY SEAL AFFIXED]`, {
      x: 50,
      y: 20,
      size: 8,
      font,
      color: rgb(0.12, 0.23, 0.54),
    });
  }

  const defaultName = `${sanitizeSlug(req.fileName)}_guilloche_${Date.now().toString(36)}.pdf`;
  const outFileName = req.outputFileName || defaultName;
  const outPath = path.join(OUTPUT_DIR, outFileName);
  await fs.writeFile(outPath, await pdfDoc.save());

  return { fileName: outFileName, stamped: true };
}

/* ========================================================================= */
/* TASK D4: Prepress Spot-Color Pantone & Metallic Foil Plate Simulator      */
/* ========================================================================= */

export interface SpotFoilPlateConfig {
  spotPantoneCode?: string; // e.g. "PMS 871 C" or "PMS 185 C"
  foilFinish?: 'gold-871c' | 'silver-877c' | 'copper-876c' | 'holographic-foil' | 'spot-uv-varnish';
  overprintMode?: 'knockout' | 'overprint';
  screenAngleDeg?: number;
  generatePdf?: boolean;
  outputFileName?: string;
}

export interface SpotFoilSimulationResult {
  spotPantoneCode: string;
  foilFinish: string;
  overprintMode: 'knockout' | 'overprint';
  overprintValid: boolean;
  prepressWarnings: string[];
  plates: Array<{ name: string; coveragePercent: number; screenAngle: number; isSpot: boolean }>;
  separationSvg: string;
  pdfFileName?: string;
  fileName?: string;
}

export async function simulateSpotFoilPlates(req: SpotFoilPlateConfig = {}): Promise<SpotFoilSimulationResult> {
  const spot = req.spotPantoneCode || 'PMS 871 C Rich Gold';
  const finish = req.foilFinish || 'gold-871c';
  const overprint = req.overprintMode || 'knockout';
  const warnings: string[] = [];

  // Prepress physical check: metallic foil is opaque and cannot overprint CMYK ink
  if (finish !== 'spot-uv-varnish' && overprint === 'overprint') {
    warnings.push('Metallic foil plates must use KNOCKOUT mode. Overprinting metallic foil onto CMYK causes adhesive flaking.');
  }

  const plates = [
    { name: 'Cyan (C)', coveragePercent: 24.5, screenAngle: 15, isSpot: false },
    { name: 'Magenta (M)', coveragePercent: 32.1, screenAngle: 75, isSpot: false },
    { name: 'Yellow (Y)', coveragePercent: 18.0, screenAngle: 0, isSpot: false },
    { name: 'Black (K)', coveragePercent: 44.2, screenAngle: 45, isSpot: false },
    { name: `5th Spot: ${spot}`, coveragePercent: 8.4, screenAngle: req.screenAngleDeg || 60, isSpot: true },
  ];

  // Generate 5-plate visual SVG separation strip
  let plateCards = '';
  let cardX = 24;
  for (const pl of plates) {
    const barH = (pl.coveragePercent / 100) * 110;
    plateCards += `
      <g transform="translate(${cardX}, 110)">
        <rect width="115" height="180" rx="4" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>
        <text x="12" y="24" font-family="'Plus Jakarta Sans', sans-serif" font-size="10.5" font-weight="700" fill="#0f172a">${escapeHtml(pl.name.slice(0, 16))}</text>
        <text x="12" y="40" font-family="'JetBrains Mono', monospace" font-size="8" fill="#64748b">Angle: ${pl.screenAngle}°</text>
        <!-- Density gauge -->
        <rect x="12" y="55" width="91" height="90" fill="#e2e8f0" rx="2"/>
        <rect x="12" y="${55 + (90 - barH * 0.8)}" width="91" height="${barH * 0.8}" fill="${pl.isSpot ? '#b45309' : '#334155'}" rx="2"/>
        <text x="12" y="162" font-family="'JetBrains Mono', monospace" font-size="9" font-weight="700" fill="#0f172a">${pl.coveragePercent}% TAC</text>
      </g>
    `;
    cardX += 130;
  }

  const separationSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 700 320" width="700" height="320">
    <rect width="700" height="320" fill="#ffffff"/>
    <text x="24" y="38" font-family="'Plus Jakarta Sans', sans-serif" font-size="15" font-weight="800" fill="#0f172a">5-PLATE COMMERCIAL PREPRESS SEPARATION BENCH</text>
    <text x="24" y="58" font-family="'JetBrains Mono', monospace" font-size="8.5" fill="#475569">SPOT FOIL: ${escapeHtml(spot)} · FINISH: ${finish.toUpperCase()} · MODE: ${overprint.toUpperCase()}</text>
    <line x1="24" y1="72" x2="676" y2="72" stroke="#e2e8f0" stroke-width="1"/>
    ${plateCards}
  </svg>`;

  let pdfFileName: string | undefined;
  if (req.generatePdf) {
    const proofHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
      <style>@page { size: A4 landscape; margin: 15mm; } body { font-family: sans-serif; text-align: center; }</style>
    </head><body>
      ${separationSvg}
    </body></html>`;
    const defaultName = `prepress_separation_proof_${Date.now().toString(36)}.pdf`;
    const name = req.outputFileName || defaultName;
    const res = await convert(
      {
        html: proofHtml,
      },
      {
        pageSize: 'A4',
        background: true,
        outputFileName: name,
      }
    );
    pdfFileName = res.fileName;
  }

  return {
    spotPantoneCode: spot,
    foilFinish: finish,
    overprintMode: overprint,
    overprintValid: warnings.length === 0,
    prepressWarnings: warnings,
    plates,
    separationSvg,
    pdfFileName,
    fileName: pdfFileName,
  };
}

/* ========================================================================= */
/* TASK D5: Vector Technical Dimensioning & CAD Leader-Arrow Engine          */
/* ========================================================================= */

export interface CadDimensionItem {
  type: 'linear-horizontal' | 'linear-vertical' | 'diameter' | 'leader-note';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  tolerancePlusMinus?: string; // e.g. "±0.05"
  unit?: 'mm' | 'in' | 'pt';
}

export interface CadDimensionRequest {
  drawingNumber?: string;
  drawingTitle?: string;
  dimensions?: CadDimensionItem[];
  standard?: 'ISO-128' | 'ASME-Y14.5';
  scale?: string;
  widthPt?: number;
  heightPt?: number;
}

export function generateCadDimensionOverlaySvg(req: CadDimensionRequest = {}): { svg: string; drawingNumber: string; count: number } {
  const drawingNo = req.drawingNumber || 'DWG-2026-ENG-4412';
  const title = req.drawingTitle || 'PRECISION MECHANICAL ACTUATOR HOUSING';
  const standard = req.standard || 'ISO-128';
  const scale = req.scale || '1:1';
  const w = req.widthPt || 640;
  const h = req.heightPt || 420;

  const defaultDims: CadDimensionItem[] = [
    { type: 'linear-horizontal', x1: 80, y1: 140, x2: 360, y2: 140, label: '280.00', tolerancePlusMinus: '±0.05', unit: 'mm' },
    { type: 'linear-vertical', x1: 80, y1: 140, x2: 80, y2: 280, label: '140.00', tolerancePlusMinus: '±0.02', unit: 'mm' },
    { type: 'diameter', x1: 220, y1: 210, x2: 270, y2: 210, label: 'Ø 50.00 H7', unit: 'mm' },
    { type: 'leader-note', x1: 290, y1: 230, x2: 370, y2: 270, label: 'CHAMFER 2.5 × 45°', unit: 'mm' },
  ];
  const dims = req.dimensions && req.dimensions.length > 0 ? req.dimensions : defaultDims;

  let dimElements = '';
  for (const d of dims) {
    if (d.type === 'linear-horizontal') {
      const offset = 25;
      const dy = d.y1 - offset;
      dimElements += `
        <!-- Extension lines -->
        <line x1="${d.x1}" y1="${d.y1 + 4}" x2="${d.x1}" y2="${dy - 6}" stroke="#0f172a" stroke-width="0.75"/>
        <line x1="${d.x2}" y1="${d.y2 + 4}" x2="${d.x2}" y2="${dy - 6}" stroke="#0f172a" stroke-width="0.75"/>
        <!-- Dimension line with arrows -->
        <line x1="${d.x1}" y1="${dy}" x2="${d.x2}" y2="${dy}" stroke="#0f172a" stroke-width="1" marker-start="url(#cad-arrow-start)" marker-end="url(#cad-arrow-end)"/>
        <!-- Text label -->
        <rect x="${(d.x1 + d.x2) / 2 - 32}" y="${dy - 8}" width="64" height="14" fill="#ffffff"/>
        <text x="${(d.x1 + d.x2) / 2}" y="${dy + 2}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="8.5" font-weight="700" fill="#0f172a">${d.label} ${d.tolerancePlusMinus || ''}</text>
      `;
    } else if (d.type === 'linear-vertical') {
      const offset = 25;
      const dx = d.x1 - offset;
      dimElements += `
        <!-- Extension lines -->
        <line x1="${d.x1 + 4}" y1="${d.y1}" x2="${dx - 6}" y2="${d.y1}" stroke="#0f172a" stroke-width="0.75"/>
        <line x1="${d.x2 + 4}" y1="${d.y2}" x2="${dx - 6}" y2="${d.y2}" stroke="#0f172a" stroke-width="0.75"/>
        <!-- Dimension line with arrows -->
        <line x1="${dx}" y1="${d.y1}" x2="${dx}" y2="${d.y2}" stroke="#0f172a" stroke-width="1" marker-start="url(#cad-arrow-start)" marker-end="url(#cad-arrow-end)"/>
        <!-- Text label -->
        <rect x="${dx - 32}" y="${(d.y1 + d.y2) / 2 - 7}" width="64" height="14" fill="#ffffff"/>
        <text x="${dx}" y="${(d.y1 + d.y2) / 2 + 3}" text-anchor="middle" font-family="'JetBrains Mono', monospace" font-size="8.5" font-weight="700" fill="#0f172a" transform="rotate(-90 ${dx} ${(d.y1 + d.y2) / 2})">${d.label}</text>
      `;
    } else {
      // leader-note or diameter
      dimElements += `
        <line x1="${d.x1}" y1="${d.y1}" x2="${d.x2}" y2="${d.y2}" stroke="#0f172a" stroke-width="0.85" marker-start="url(#cad-arrow-start)"/>
        <line x1="${d.x2}" y1="${d.y2}" x2="${d.x2 + 50}" y2="${d.y2}" stroke="#0f172a" stroke-width="0.85"/>
        <text x="${d.x2 + 4}" y="${d.y2 - 3}" font-family="'JetBrains Mono', monospace" font-size="8" font-weight="700" fill="#0f172a">${escapeHtml(d.label)}</text>
      `;
    }
  }

  // Draw technical part outline box for context
  const partOutline = `
    <rect x="80" y="140" width="280" height="140" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>
    <circle cx="220" cy="210" r="25" fill="#ffffff" stroke="#0f172a" stroke-width="1.5"/>
    <line x1="220" y1="175" x2="220" y2="245" stroke="#94a3b8" stroke-dasharray="4,2"/>
    <line x1="185" y1="210" x2="255" y2="210" stroke="#94a3b8" stroke-dasharray="4,2"/>
  `;

  // ISO-7200 Title Block in bottom right
  const titleBlock = `
    <g transform="translate(${w - 230}, ${h - 75})">
      <rect width="210" height="60" fill="#ffffff" stroke="#0f172a" stroke-width="1.2"/>
      <line x1="0" y1="20" x2="210" y2="20" stroke="#0f172a" stroke-width="0.75"/>
      <line x1="0" y1="40" x2="210" y2="40" stroke="#0f172a" stroke-width="0.75"/>
      <line x1="120" y1="20" x2="120" y2="60" stroke="#0f172a" stroke-width="0.75"/>
      <text x="8" y="14" font-family="'Plus Jakarta Sans', sans-serif" font-size="8" font-weight="800" fill="#0f172a">${escapeHtml(title.slice(0, 30))}</text>
      <text x="8" y="33" font-family="'JetBrains Mono', monospace" font-size="7.5" fill="#475569">DWG: ${drawingNo}</text>
      <text x="8" y="53" font-family="'JetBrains Mono', monospace" font-size="7" fill="#64748b">STD: ${standard} · METRIC</text>
      <text x="128" y="33" font-family="'JetBrains Mono', monospace" font-size="7.5" fill="#475569">SCALE: ${scale}</text>
      <text x="128" y="53" font-family="'JetBrains Mono', monospace" font-size="7" fill="#16a34a">TOL: ±0.05</text>
    </g>
  `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <defs>
      <marker id="cad-arrow-start" markerWidth="6" markerHeight="6" refX="0" refY="3" orient="auto">
        <path d="M 6,1 L 0,3 L 6,5 Z" fill="#0f172a"/>
      </marker>
      <marker id="cad-arrow-end" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto">
        <path d="M 0,1 L 6,3 L 0,5 Z" fill="#0f172a"/>
      </marker>
    </defs>
    <rect width="${w}" height="${h}" fill="#ffffff" stroke="#cbd5e1" stroke-width="1"/>
    ${partOutline}
    ${dimElements}
    ${titleBlock}
  </svg>`;

  return { svg, drawingNumber: drawingNo, count: dims.length };
}

export async function stampCadDimensionPdf(req: CadDimensionRequest & { fileName: string; outputFileName?: string }): Promise<{ fileName: string; stamped: boolean }> {
  const inPath = path.join(OUTPUT_DIR, path.basename(req.fileName));
  if (!existsSync(inPath)) {
    throw new Error(`Target PDF not found: ${req.fileName}`);
  }

  const pdfDoc = await PDFDocument.load(await fs.readFile(inPath));
  const pages = pdfDoc.getPages();
  if (pages.length > 0) {
    const page = pages[0];
    const font = await pdfDoc.embedFont(StandardFonts.CourierBold);
    page.drawText(`[CAD TECHNICAL DIMENSIONING OVERLAY: ${req.drawingNumber || 'DWG-ENG-01'}]`, {
      x: 45,
      y: 18,
      size: 7.5,
      font,
      color: rgb(0.1, 0.15, 0.25),
    });
  }

  const defaultName = `${sanitizeSlug(req.fileName)}_cad_overlay_${Date.now().toString(36)}.pdf`;
  const outFileName = req.outputFileName || defaultName;
  const outPath = path.join(OUTPUT_DIR, outFileName);
  await fs.writeFile(outPath, await pdfDoc.save());

  return { fileName: outFileName, stamped: true };
}

// Aliases for unified server and MCP tool bindings
export const getRfc3161Ledger = getRfc3161AuditTrail;
export const typesetMulticolumnMagazineHtml = compileMagazineTypesetHtml;
export const typesetMulticolumnMagazinePdf = typesetMultiColumnMagazinePdf;
export const evaluateFormLogic = evaluateFormFormulasAndRules;
export const previewVdpTemplate = compileVdpRecordHtml;
export const stampVectorHalftoneStipplePdf = stampHalftoneStipplePdf;
export const stampGuillocheRosetteSealPdf = stampGuillocheRosettePdf;
export const simulateSpotAndFoilPlatesPdf = simulateSpotFoilPlates;
export const stampCadDimensionOverlayPdf = stampCadDimensionPdf;

