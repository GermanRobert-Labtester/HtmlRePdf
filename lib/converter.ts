/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import path from 'node:path';
import fs from 'node:fs/promises';
import { existsSync, mkdirSync } from 'node:fs';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import {
  PDFDocument,
  PDFName,
  PDFArray,
  PDFDict,
  PDFHexString,
  PDFString,
  StandardFonts,
  degrees,
  rgb,
} from 'pdf-lib';
import { extractText } from 'unpdf';
import QRCode from 'qrcode';
import AdmZip from 'adm-zip';
import { createRenderPage } from './browser.ts';
import {
  resolveDataDirs,
  withShmScratchFile,
  getCustomFontsCssBundle,
  evaluateUrlAgainstNftables,
  getFedoraNftablesState,
} from './linux.ts';
import { hydrateChartsAndBarcodesInHtml } from './chartBarcodeEngine.ts';
import {
  getStudioPhase10SettingsSync,
  type RenderEngineDpi,
  type RenderWaitStrategy,
  type RenderFontHinting,
  type RenderPdfStandard,
} from './studioSettings.ts';

const requireFromHere = createRequire(import.meta.url);

function drawPrepressMarksOnPdfDoc(pdfDoc: PDFDocument): void {
  const pages = pdfDoc.getPages();
  const markColor = rgb(0.08, 0.08, 0.08);
  const inset = 18;
  const len = 10;

  for (const page of pages) {
    const { width, height } = page.getSize();
    // 1. Corner Crop Marks
    // Bottom-Left
    page.drawLine({ start: { x: 4, y: inset }, end: { x: inset - 2, y: inset }, thickness: 0.6, color: markColor });
    page.drawLine({ start: { x: inset, y: 4 }, end: { x: inset, y: inset - 2 }, thickness: 0.6, color: markColor });
    // Bottom-Right
    page.drawLine({ start: { x: width - inset + 2, y: inset }, end: { x: width - 4, y: inset }, thickness: 0.6, color: markColor });
    page.drawLine({ start: { x: width - inset, y: 4 }, end: { x: width - inset, y: inset - 2 }, thickness: 0.6, color: markColor });
    // Top-Left
    page.drawLine({ start: { x: 4, y: height - inset }, end: { x: inset - 2, y: height - inset }, thickness: 0.6, color: markColor });
    page.drawLine({ start: { x: inset, y: height - inset + 2 }, end: { x: inset, y: height - 4 }, thickness: 0.6, color: markColor });
    // Top-Right
    page.drawLine({ start: { x: width - inset + 2, y: height - inset }, end: { x: width - 4, y: height - inset }, thickness: 0.6, color: markColor });
    page.drawLine({ start: { x: width - inset, y: height - inset + 2 }, end: { x: width - inset, y: height - 4 }, thickness: 0.6, color: markColor });

    // 2. Center Registration Crosshairs (Top, Bottom, Left, Right)
    const regTargets = [
      { cx: width / 2, cy: height - 9 },
      { cx: width / 2, cy: 9 },
      { cx: 9, cy: height / 2 },
      { cx: width - 9, cy: height / 2 },
    ];
    for (const t of regTargets) {
      page.drawCircle({ x: t.cx, y: t.cy, size: 3.5, borderWidth: 0.5, borderColor: markColor });
      page.drawLine({ start: { x: t.cx - 5, y: t.cy }, end: { x: t.cx + 5, y: t.cy }, thickness: 0.45, color: markColor });
      page.drawLine({ start: { x: t.cx, y: t.cy - 5 }, end: { x: t.cx, y: t.cy + 5 }, thickness: 0.45, color: markColor });
    }

    // 3. CMYK + Grayscale Calibration Step Bars (Top-Left & Top-Right Trim Strip)
    const cmykSwatches = [
      rgb(0, 0.68, 0.94), // Cyan
      rgb(0.93, 0, 0.55), // Magenta
      rgb(1, 0.95, 0),    // Yellow
      rgb(0.05, 0.05, 0.05), // Key (Black)
      rgb(0.85, 0.15, 0.15), // Red overprint
      rgb(0.1, 0.65, 0.25),  // Green overprint
      rgb(0.15, 0.25, 0.78), // Blue overprint
    ];
    let sx = inset + 12;
    const sy = height - 12;
    for (const col of cmykSwatches) {
      page.drawRectangle({ x: sx, y: sy, width: len, height: 5, color: col, borderColor: markColor, borderWidth: 0.25 });
      sx += len + 1.5;
    }

    // Grayscale 10%..100% step wedge on Top-Right
    let gx = width - inset - 12 - 8 * (len + 1);
    for (let step = 1; step <= 8; step++) {
      const gray = 1 - step / 8;
      page.drawRectangle({
        x: gx,
        y: sy,
        width: len,
        height: 5,
        color: rgb(gray, gray, gray),
        borderColor: markColor,
        borderWidth: 0.25,
      });
      gx += len + 1;
    }
  }
}

async function hydrateRichDiagramsAndMath(page: any): Promise<void> {
  try {
    const needs = await page.evaluate(() => ({
      hasKatex: Boolean(document.querySelector('.katex')),
      hasMermaid: Boolean(document.querySelector('.mermaid')),
    }));
    if (needs.hasKatex) {
      const katexCss = requireFromHere.resolve('katex/dist/katex.min.css');
      await page.addStyleTag({ path: katexCss });
    }
    if (needs.hasMermaid) {
      const mermaidJs = requireFromHere.resolve('mermaid/dist/mermaid.min.js');
      await page.addScriptTag({ path: mermaidJs });
      await page.evaluate(async () => {
        const m = (window as any).mermaid;
        if (m) {
          m.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'loose' });
          await m.run({ querySelector: '.mermaid' });
        }
      });
    }
  } catch (err) {
    console.warn('[Converter] Mermaid/KaTeX hydration warning:', err);
  }
}

export interface PdfMetadata {
  title?: string;
  author?: string;
  subject?: string;
  keywords?: string | string[];
  creator?: string;
  producer?: string;
}

export interface WatermarkOptions {
  enabled?: boolean;
  type?: 'text' | 'image';
  text?: string;
  fontSize?: number;
  color?: string;
  imageUrl?: string;
  imageWidth?: number;
  opacity?: number;
  rotation?: number;
  layout?: 'center' | 'tiled' | 'absolute';
  x?: number | string;
  y?: number | string;
  coordinateUnit?: 'px' | 'mm' | '%';
  zIndex?: 'front' | 'back' | number;
}

export type CompressionLevel = 'high' | 'balanced' | 'small';

export interface TocOptions {
  enabled?: boolean;
  title?: string;
  maxLevel?: 1 | 2 | 3;
}

export type QrCodePosition = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'custom';

export interface QrCodeOptions {
  enabled?: boolean;
  content?: string;
  sizeMm?: number;
  position?: QrCodePosition;
  x?: number;
  y?: number;
  coordinateUnit?: 'mm' | '%' | 'px';
  marginMm?: number;
  pages?: 'all' | 'first' | 'last';
  label?: string;
  clickableLink?: boolean;
}

export type PageRangeRuleAction =
  | 'watermark_only'
  | 'watermark_exclude'
  | 'landscape'
  | 'portrait'
  | 'remove_header'
  | 'remove_footer'
  | 'remove_header_footer';

export interface PageRangeRule {
  id?: string;
  enabled?: boolean;
  pages: string;
  action: PageRangeRuleAction;
  watermarkText?: string;
}

export interface AccessibilityOptions {
  enabled?: boolean;
  highContrast?: boolean;
  screenReaderTags?: boolean;
  language?: string;
  displayDocTitle?: boolean;
}

export interface FontEmbedItem {
  id: string;
  name: string;
  source: 'google' | 'local';
  fontFamily: string;
  googleFontName?: string;
  localBase64?: string;
  localFormat?: 'woff2' | 'woff' | 'truetype' | 'opentype';
  weight?: string;
  style?: 'normal' | 'italic';
  applyTo: 'body' | 'headings' | 'monospace' | 'custom' | 'none';
  customSelector?: string;
  enabled?: boolean;
}

export interface FontEmbedOptions {
  enabled?: boolean;
  fonts?: FontEmbedItem[];
}

/**
 * Generates valid @import and @font-face rules and target element selectors
 * for embedded Google Fonts and local font assets.
 */
export function generateFontEmbedCss(fontEmbed?: FontEmbedOptions): string {
  if (!fontEmbed || !fontEmbed.enabled || !Array.isArray(fontEmbed.fonts) || fontEmbed.fonts.length === 0) {
    return '';
  }

  let css = '/* ── Font Embed & Typography Rules ── */\n';

  for (const font of fontEmbed.fonts) {
    if (font.enabled === false) continue;

    if (font.source === 'google') {
      const familyQuery = font.googleFontName || `${font.fontFamily}:wght@${font.weight || '400;600;700'}`;
      const encoded = familyQuery.replace(/\s+/g, '+');
      css += `@import url('https://fonts.googleapis.com/css2?family=${encoded}&display=swap');\n`;
    } else if (font.source === 'local' && font.localBase64) {
      css += `@font-face {\n  font-family: '${font.fontFamily}';\n  src: url('${font.localBase64}') format('${font.localFormat || 'woff2'}');\n  font-weight: ${font.weight || 'normal'};\n  font-style: ${font.style || 'normal'};\n  font-display: swap;\n}\n`;
    }

    if (font.applyTo === 'body') {
      css += `body, p, li, td, th, span, div, input, textarea { font-family: '${font.fontFamily}', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important; }\n`;
    } else if (font.applyTo === 'headings') {
      css += `h1, h2, h3, h4, h5, h6, .heading, .title { font-family: '${font.fontFamily}', Georgia, Cambria, serif !important; }\n`;
    } else if (font.applyTo === 'monospace') {
      css += `code, pre, kbd, samp, .font-mono, textarea.code { font-family: '${font.fontFamily}', 'Courier New', Courier, monospace !important; }\n`;
    } else if (font.applyTo === 'custom' && font.customSelector && font.customSelector.trim()) {
      css += `${font.customSelector} {\n  font-family: '${font.fontFamily}', sans-serif !important;\n}\n`;
    }
  }

  return css;
}

export interface HeaderFooterConditionalRules {
  enabled?: boolean;
  suppressFirstPage?: boolean;
  suppressLastPage?: boolean;
  skipPages?: string;
  oddEvenMirror?: boolean;
  evenHeaderTemplate?: string;
  evenFooterTemplate?: string;
}

export type PrintImageShaderPreset =
  | 'none'
  | 'duotone-navy-gold'
  | 'duotone-charcoal-crimson'
  | 'archival-sepia'
  | 'monochrome-high-contrast'
  | 'cmyk-halftone-sim';

export interface ConvertOptions {
  pageSize?: 'A4' | 'A3' | 'A5' | 'Letter' | 'Legal' | 'Tabloid' | 'Executive' | { width: string; height: string };
  orientation?: 'portrait' | 'landscape';
  pageRotation?: 0 | 90 | 180 | 270;
  margins?: {
    top?: string;
    bottom?: string;
    left?: string;
    right?: string;
  };
  scale?: number;
  background?: boolean;
  headerTemplate?: string;
  footerTemplate?: string;
  displayHeaderFooter?: boolean;
  headerFooterRules?: HeaderFooterConditionalRules;
  pageRanges?: string;
  pageRangeRules?: PageRangeRule[];
  css?: string;
  watermark?: WatermarkOptions;
  fontEmbed?: FontEmbedOptions;
  metadata?: PdfMetadata;
  compression?: CompressionLevel;
  toc?: TocOptions;
  qrCode?: QrCodeOptions;
  accessibility?: AccessibilityOptions;
  prepressMarks?: boolean;
  widowOrphanPolish?: boolean;
  svgAutoScale?: boolean;
  printCssTheme?: string;
  printImageShader?: PrintImageShaderPreset;
  rasterMode?: boolean;
  waitForSelector?: string;
  delayMs?: number;
  outputFileName?: string;
  renderDpi?: RenderEngineDpi;
  waitStrategy?: RenderWaitStrategy;
  fontHinting?: RenderFontHinting;
  pdfStandard?: RenderPdfStandard;
}

export interface ConvertSource {
  html?: string;
  url?: string;
  filePath?: string;
}

export interface PdfPageMetric {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  widthMm: number;
  heightMm: number;
  widthIn: number;
  heightIn: number;
  paperName: string;
  rotation: number;
  orientation: 'portrait' | 'landscape';
}

export interface PdfPageText {
  pageNumber: number;
  text: string;
}

export interface ConvertResult {
  pdfPath: string;
  fileName: string;
  pages: number;
  fileSize: number;
  durationMs: number;
  downloadUrl: string;
  metadata?: PdfMetadata;
  pageMetrics?: PdfPageMetric[];
  pageTexts?: PdfPageText[];
}

export interface PreviewResult {
  title: string;
  screenshotBase64: string;
  consoleErrors: string[];
  consoleLogs: string[];
  durationMs: number;
}

const { outputDir: OUTPUT_DIR } = resolveDataDirs();
if (!existsSync(OUTPUT_DIR)) {
  mkdirSync(OUTPUT_DIR, { recursive: true });
}

function resolveSourceUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const resolved = trimmed.startsWith('/')
    ? `http://127.0.0.1:${process.env.HTML2PDF_ACTIVE_PORT || '3000'}${trimmed}`
    : trimmed;

  // B5 -> E4 Studio Settings SSRF Loopback Strict Mode wiring
  const studioSettings = getStudioPhase10SettingsSync();
  const activeProfile = studioSettings.fedoraSandboxPolicy.ssrfLoopbackStrictMode
    ? 'strict-loopback-only'
    : getFedoraNftablesState().activeProfile;
  const check = evaluateUrlAgainstNftables(resolved, activeProfile);
  if (check.verdict === 'DROPPED_SSRF') {
    throw new Error(`SSRF Firewall Blocked (${check.reason}, profile=${check.profile}): ${resolved}`);
  }
  return resolved;
}

/**
 * Identifies standard paper name from millimeter dimensions.
 */
function identifyPaperSize(widthMm: number, heightMm: number): string {
  const shortSide = Math.min(widthMm, heightMm);
  const longSide = Math.max(widthMm, heightMm);
  const matches = (w: number, h: number, tolerance = 3) =>
    Math.abs(shortSide - w) <= tolerance && Math.abs(longSide - h) <= tolerance;

  if (matches(210, 297)) return 'A4';
  if (matches(215.9, 279.4)) return 'Letter';
  if (matches(297, 420)) return 'A3';
  if (matches(148, 210)) return 'A5';
  if (matches(215.9, 355.6)) return 'Legal';
  if (matches(279.4, 431.8)) return 'Tabloid';
  if (matches(184.15, 266.7)) return 'Executive';
  return `${Math.round(shortSide)} × ${Math.round(longSide)} mm`;
}

/**
 * Extracts page-specific metrics (dimensions in pt/mm/in, rotation, paper name, orientation) from a PDFDocument.
 */
export function extractPageMetricsFromDoc(pdfDoc: PDFDocument): PdfPageMetric[] {
  const allPages = pdfDoc.getPages();
  return allPages.map((page, idx) => {
    const size = page.getSize();
    const widthPt = Math.round(size.width * 100) / 100;
    const heightPt = Math.round(size.height * 100) / 100;
    const widthMm = Math.round((size.width * 25.4 / 72) * 10) / 10;
    const heightMm = Math.round((size.height * 25.4 / 72) * 10) / 10;
    const widthIn = Math.round((size.width / 72) * 100) / 100;
    const heightIn = Math.round((size.height / 72) * 100) / 100;
    const rotation = page.getRotation().angle;
    const paperName = identifyPaperSize(widthMm, heightMm);
    const orientation: 'portrait' | 'landscape' = widthPt > heightPt ? 'landscape' : 'portrait';

    return {
      pageNumber: idx + 1,
      widthPt,
      heightPt,
      widthMm,
      heightMm,
      widthIn,
      heightIn,
      paperName,
      rotation,
      orientation,
    };
  });
}

/**
 * Counts PDF pages from raw binary content by scanning standard PDF object dictionaries.
 */
function extractPdfPageCount(buffer: Buffer): number {
  try {
    const text = buffer.toString('latin1');
    // Match /Type /Page (excluding /Pages)
    const matches = text.match(/\/Type\s*\/Page(?!\w)/g);
    if (matches && matches.length > 0) {
      return matches.length;
    }

    // Secondary fallback: check /Count
    const countMatch = text.match(/\/Count\s+(\d+)/);
    if (countMatch && countMatch[1]) {
      const parsed = parseInt(countMatch[1], 10);
      if (parsed > 0) return parsed;
    }
  } catch (err) {
    console.warn('[Converter] Failed to parse page count from buffer, fallback to 1:', err);
  }
  return 1;
}

/**
 * Normalizes margins into CSS-compatible units (e.g. "10mm", "0.5in").
 */
function normalizeMargins(margins?: ConvertOptions['margins'], ensureHeaderFooterRoom = false) {
  const formatUnit = (val?: string | number, fallback = '10mm') => {
    if (val === undefined || val === null || val === '') return fallback;
    if (typeof val === 'number') return `${val}mm`;
    if (/^\d+(\.\d+)?$/.test(val.trim())) return `${val.trim()}mm`;
    return val.trim();
  };

  const topDefault = ensureHeaderFooterRoom ? '15mm' : '10mm';
  const bottomDefault = ensureHeaderFooterRoom ? '15mm' : '10mm';

  if (!margins) {
    return { top: topDefault, bottom: bottomDefault, left: '10mm', right: '10mm' };
  }

  const top = formatUnit(margins.top, topDefault);
  const bottom = formatUnit(margins.bottom, bottomDefault);

  return {
    top: ensureHeaderFooterRoom && (top === '0mm' || top === '0') ? '15mm' : top,
    bottom: ensureHeaderFooterRoom && (bottom === '0mm' || bottom === '0') ? '15mm' : bottom,
    left: formatUnit(margins.left, '10mm'),
    right: formatUnit(margins.right, '10mm'),
  };
}

/**
 * Normalizes and styles Chromium header/footer templates.
 * Translates {{pageNumber}}, {{totalPages}}, {{date}}, {{title}}, {{url}} tokens
 * into Chromium-recognized <span class="..."></span> tags, and guarantees explicit font-size
 * so text is rendered cleanly (Chromium defaults to 0px font size in header/footers).
 */
export function formatChromiumTemplate(rawTemplate?: string, defaultFontSize = '10px'): string {
  if (!rawTemplate || !rawTemplate.trim()) return '<div></div>';

  let processed = rawTemplate
    .replace(/\{\{pageNumber\}\}/g, '<span class="pageNumber"></span>')
    .replace(/\{\{totalPages\}\}/g, '<span class="totalPages"></span>')
    .replace(/\{\{date\}\}/g, '<span class="date"></span>')
    .replace(/\{\{title\}\}/g, '<span class="title"></span>')
    .replace(/\{\{url\}\}/g, '<span class="url"></span>');

  // Chromium templates require explicit font-size and width on the root element
  if (!processed.includes('font-size:') && !processed.includes('fontSize')) {
    processed = `<div style="font-size: ${defaultFontSize}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; width: 100%; box-sizing: border-box; -webkit-print-color-adjust: exact;">${processed}</div>`;
  }
  return processed;
}

/**
 * Converts HTML, a local file, or a URL into a high-fidelity PDF.
 */
export async function convert(
  source: ConvertSource,
  options: ConvertOptions = {},
  mode: 'convert' | 'print' = 'convert'
): Promise<ConvertResult> {
  const startTime = Date.now();
  const studioSettings = getStudioPhase10SettingsSync();
  const effectiveDpi = options.renderDpi ?? studioSettings.renderEngineProfile.defaultDpi;
  const effectiveWaitStrategy = options.waitStrategy ?? studioSettings.renderEngineProfile.waitStrategy;
  const effectiveHinting = options.fontHinting ?? studioSettings.renderEngineProfile.fontHinting;
  const validatedSourceUrl = source.url ? resolveSourceUrl(source.url) : undefined;

  const { page, cleanup } = await createRenderPage({
    deviceScaleFactor: effectiveDpi >= 600 ? 4 : effectiveDpi >= 300 ? 2 : 1,
    emulateMedia: mode === 'print' ? 'print' : undefined,
  });

  try {
    // 1. Navigate or load content
    if (validatedSourceUrl) {
      console.log(`[Converter] Loading URL: ${validatedSourceUrl}`);
      await page.goto(validatedSourceUrl, {
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      });
    } else if (source.filePath) {
      const absPath = path.isAbsolute(source.filePath)
        ? source.filePath
        : path.resolve(process.cwd(), source.filePath);
      console.log(`[Converter] Loading file path: ${absPath}`);
      await page.goto(`file://${absPath}`, {
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      });
    } else if (source.html !== undefined) {
      console.log('[Converter] Setting raw HTML content');
      const hydratedHtml = hydrateChartsAndBarcodesInHtml(source.html);
      await page.setContent(hydratedHtml, {
        waitUntil: 'domcontentloaded',
        timeout: 30000,
      });
    } else {
      throw new Error('Invalid input: Provide either "html", "filePath", or "url".');
    }

    // 2. Wait according to configured waitStrategy (skip extra networkidle wait if domcontentloaded)
    if (effectiveWaitStrategy !== 'domcontentloaded') {
      try {
        await page.waitForLoadState('networkidle', {
          timeout: effectiveWaitStrategy === 'networkidle2' ? 2500 : 6000,
        });
      } catch {
        // Network idle timed out, continue anyway as DOM is loaded
      }
    }

    // 3. Wait for all webfonts to finish loading
    try {
      await page.evaluate(() => document.fonts.ready);
    } catch (err) {
      console.warn('[Converter] Font readiness check skipped or timed out:', err);
    }

    // 4. Inject quality preservation CSS rules (exact color reproduction, vector text, print breaks)
    const hintingCss =
      effectiveHinting === 'full-prepress'
        ? 'text-rendering: geometricPrecision; -webkit-font-smoothing: antialiased;'
        : effectiveHinting === 'slight'
        ? 'text-rendering: optimizeLegibility; -webkit-font-smoothing: subpixel-antialiased;'
        : 'text-rendering: optimizeSpeed;';
    const injectedQualityCss = `
      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      body {
        ${hintingCss}
      }
      @page {
        margin: auto;
      }
    `;
    await page.addStyleTag({ content: injectedQualityCss });
    await hydrateRichDiagramsAndMath(page);

    // 4b. Inject embedded custom fonts (@font-face & Google Fonts) & Linux /dev/shm hot-loaded fonts
    const linuxHotFontsCss = getCustomFontsCssBundle();
    const fontEmbedCss = generateFontEmbedCss(options.fontEmbed);
    const combinedFontCss = [linuxHotFontsCss, fontEmbedCss].filter(Boolean).join('\n');
    if (combinedFontCss) {
      await page.addStyleTag({ content: combinedFontCss });
      try {
        await page.evaluate(() => document.fonts.ready);
      } catch (fontErr) {
        console.warn('[Converter] Font embed readiness warning:', fontErr);
      }
    }

    // 4c. Inject High-DPI Duotone, Monochrome, or Halftone Print Image Shader if enabled
    if (options.printImageShader && options.printImageShader !== 'none') {
      const shader = options.printImageShader;
      await page.evaluate((preset) => {
        if (!document.getElementById('studio-print-shader-defs')) {
          const ns = 'http://www.w3.org/2000/svg';
          const svg = document.createElementNS(ns, 'svg');
          svg.setAttribute('id', 'studio-print-shader-defs');
          svg.setAttribute('width', '0');
          svg.setAttribute('height', '0');
          svg.style.position = 'absolute';
          svg.innerHTML = `
            <defs>
              <filter id="shader-duotone-navy-gold" color-interpolation-filters="sRGB">
                <feColorMatrix type="matrix" values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 1 0"/>
                <feComponentTransfer>
                  <feFuncR type="table" tableValues="0.06 0.96"/>
                  <feFuncG type="table" tableValues="0.09 0.62"/>
                  <feFuncB type="table" tableValues="0.16 0.04"/>
                </feComponentTransfer>
              </filter>
              <filter id="shader-duotone-charcoal-crimson" color-interpolation-filters="sRGB">
                <feColorMatrix type="matrix" values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 1 0"/>
                <feComponentTransfer>
                  <feFuncR type="table" tableValues="0.09 0.86"/>
                  <feFuncG type="table" tableValues="0.09 0.15"/>
                  <feFuncB type="table" tableValues="0.11 0.15"/>
                </feComponentTransfer>
              </filter>
            </defs>`;
          document.body?.appendChild(svg);
        }
        const cssFilter =
          preset === 'duotone-navy-gold'
            ? 'url(#shader-duotone-navy-gold)'
            : preset === 'duotone-charcoal-crimson'
            ? 'url(#shader-duotone-charcoal-crimson)'
            : preset === 'archival-sepia'
            ? 'sepia(88%) contrast(1.08) brightness(0.96)'
            : preset === 'monochrome-high-contrast'
            ? 'grayscale(100%) contrast(1.65) brightness(1.04)'
            : 'grayscale(35%) contrast(1.22) saturate(1.15)';
        const st = document.createElement('style');
        st.textContent = `img, figure img { filter: ${cssFilter} !important; }`;
        document.head.appendChild(st);
      }, shader);
    }

    // 5. Inject custom user CSS if provided
    if (options.css && options.css.trim().length > 0) {
      await page.addStyleTag({ content: options.css });
    }

    // 5b. Inject watermark if enabled (defer when watermark_only Page Range Rules restrict it to specific pages)
    const activePageRules: PageRangeRule[] = Array.isArray(options.pageRangeRules)
      ? options.pageRangeRules.filter(
          (r) => r && r.enabled !== false && typeof r.pages === 'string' && r.pages.trim().length > 0
        )
      : [];
    const hasWatermarkOnlyRule = activePageRules.some((r) => r.action === 'watermark_only');
    const baseWatermarkEnabled = hasWatermarkOnlyRule ? false : Boolean(options.watermark && options.watermark.enabled);

    if (baseWatermarkEnabled && options.watermark) {
      await injectWatermark(page, options.watermark);
    }

    // 5c. Inject document metadata into DOM if specified
    if (options.metadata) {
      await page.evaluate((meta) => {
        if (meta.title) document.title = meta.title;
        if (meta.author) {
          let authorMeta = document.querySelector('meta[name="author"]');
          if (!authorMeta) {
            authorMeta = document.createElement('meta');
            authorMeta.setAttribute('name', 'author');
            document.head.appendChild(authorMeta);
          }
          authorMeta.setAttribute('content', meta.author);
        }
        if (meta.subject) {
          let descMeta = document.querySelector('meta[name="description"]');
          if (!descMeta) {
            descMeta = document.createElement('meta');
            descMeta.setAttribute('name', 'description');
            document.head.appendChild(descMeta);
          }
          descMeta.setAttribute('content', meta.subject);
        }
        if (meta.keywords) {
          const kwStr = Array.isArray(meta.keywords) ? meta.keywords.join(', ') : meta.keywords;
          let kwMeta = document.querySelector('meta[name="keywords"]');
          if (!kwMeta) {
            kwMeta = document.createElement('meta');
            kwMeta.setAttribute('name', 'keywords');
            document.head.appendChild(kwMeta);
          }
          kwMeta.setAttribute('content', kwStr);
        }
      }, options.metadata);
    }

    // 5d. Optimize & downsample images according to compression settings
    const compression = options.compression || 'high';
    if (compression !== 'high') {
      console.log(`[Converter] Applying image compression & downsampling (level: ${compression})`);
      await optimizeDocumentImages(page, compression);
    }

    // 5e. Automatically generate & inject Table of Contents (TOC) page if requested
    if (options.toc && options.toc.enabled) {
      console.log('[Converter] Generating Table of Contents from headings <h1>-<h3>...');
      await generateAndInjectToc(page, options.toc, options.margins);
    }

    // 5f. Accessibility (WCAG High-Contrast CSS & Screen-Reader Semantic DOM Normalization)
    const a11yEnabled = Boolean(options.accessibility?.enabled);
    const a11yHighContrast = a11yEnabled && options.accessibility?.highContrast !== false;
    const a11yTagged = a11yEnabled && options.accessibility?.screenReaderTags !== false;
    const a11yLang = (options.accessibility?.language || 'en-US').trim() || 'en-US';
    const a11yDisplayDocTitle = a11yEnabled && options.accessibility?.displayDocTitle !== false;

    if (a11yEnabled) {
      if (a11yHighContrast) {
        await page.addStyleTag({
          content: `
            html, body {
              background: #ffffff !important;
              background-color: #ffffff !important;
              color: #000000 !important;
              forced-color-adjust: none !important;
            }
            body *:not(img):not(svg):not(svg *):not(canvas):not(video) {
              color: #000000 !important;
              background-color: #ffffff !important;
              background-image: none !important;
              border-color: #000000 !important;
              box-shadow: none !important;
              text-shadow: none !important;
              opacity: 1 !important;
            }
            a, a * {
              color: #0000cc !important;
              text-decoration: underline !important;
              font-weight: 600 !important;
            }
            table, th, td {
              border: 1.5px solid #000000 !important;
              border-collapse: collapse !important;
            }
            th, thead th {
              background-color: #f1f5f9 !important;
              color: #000000 !important;
              font-weight: 800 !important;
            }
            pre, code, kbd {
              background-color: #f8fafc !important;
              border: 1px solid #000000 !important;
              color: #000000 !important;
            }
          `,
        });
      }

      if (a11yTagged) {
        await page.evaluate((langCode: string) => {
          if (!document.documentElement.getAttribute('lang') || langCode) {
            document.documentElement.setAttribute('lang', langCode);
          }
          if (!document.title || !document.title.trim()) {
            const firstH1 = document.querySelector('h1');
            document.title = firstH1?.textContent?.trim() || 'Accessible Document';
          }
          document.querySelectorAll('img').forEach((img) => {
            if (!img.hasAttribute('alt')) {
              const label = img.getAttribute('aria-label') || img.getAttribute('title') || '';
              img.setAttribute('alt', label.trim());
            }
          });
          document.querySelectorAll('thead th').forEach((th) => {
            if (!th.hasAttribute('scope')) {
              th.setAttribute('scope', 'col');
            }
          });
        }, a11yLang);
      }
    }

    // 6. Optional waitForSelector, widow/orphan polish, SVG print auto-scaler, or delay
    if (options.widowOrphanPolish) {
      await page.addStyleTag({
        content: `
          p, li, blockquote, dd { orphans: 3; widows: 3; hyphens: auto; text-wrap: pretty; }
          h1, h2, h3, h4, h5, h6 { break-after: avoid; page-break-after: avoid; text-wrap: balance; }
          tr, figure, table, pre { break-inside: avoid; page-break-inside: avoid; }
        `,
      });
    }
    if (options.svgAutoScale) {
      await page.addStyleTag({
        content: `
          svg { max-width: 100% !important; height: auto !important; break-inside: avoid; page-break-inside: avoid; }
        `,
      });
      await page.evaluate(() => {
        document.querySelectorAll('svg').forEach((svg) => {
          if (!svg.getAttribute('viewBox')) {
            const rect = svg.getBoundingClientRect();
            const wAttr = parseFloat(svg.getAttribute('width') || '') || rect.width || 600;
            const hAttr = parseFloat(svg.getAttribute('height') || '') || rect.height || 300;
            if (wAttr > 0 && hAttr > 0) {
              svg.setAttribute('viewBox', `0 0 ${Math.round(wAttr)} ${Math.round(hAttr)}`);
            }
          }
        });
      });
    }
    if (options.waitForSelector) {
      await page.waitForSelector(options.waitForSelector, { timeout: 10000 });
    }
    if (options.delayMs && options.delayMs > 0) {
      await page.waitForTimeout(Math.min(options.delayMs, 10000));
    }

    // 7. Configure PDF layout & margins
    const landscape = options.orientation === 'landscape';
    const scale = options.scale ? Math.max(0.1, Math.min(2.0, options.scale)) : 1.0;
    const printBackground = options.background !== false; // default true

    let format: any = undefined;
    let width: string | undefined = undefined;
    let height: string | undefined = undefined;

    if (options.pageSize) {
      if (typeof options.pageSize === 'string') {
        const standardSizes = ['A4', 'A3', 'A5', 'Letter', 'Legal', 'Tabloid', 'Executive'];
        if (standardSizes.includes(options.pageSize)) {
          format = options.pageSize;
        } else {
          format = 'A4';
        }
      } else if (typeof options.pageSize === 'object') {
        width = options.pageSize.width;
        height = options.pageSize.height;
      }
    } else {
      format = 'A4';
    }

    const hasHeaderOrFooter = Boolean(
      options.displayHeaderFooter ||
      (options.headerTemplate && options.headerTemplate.trim()) ||
      (options.footerTemplate && options.footerTemplate.trim())
    );

    const margins = normalizeMargins(options.margins, hasHeaderOrFooter);

    // 8. Generate the PDF buffer via Linux /dev/shm ramdisk scratch pipeline (and apply Page Range Rules if configured)
    const baseHeaderHtml = hasHeaderOrFooter ? formatChromiumTemplate(options.headerTemplate) : '<div></div>';
    const baseFooterHtml = hasHeaderOrFooter ? formatChromiumTemplate(options.footerTemplate) : '<div></div>';
    const basePdfCallOptions = {
      format,
      width,
      height,
      landscape,
      margin: margins,
      scale,
      printBackground,
      displayHeaderFooter: hasHeaderOrFooter,
      headerTemplate: baseHeaderHtml,
      footerTemplate: baseFooterHtml,
      pageRanges: options.pageRanges && options.pageRanges.trim() ? options.pageRanges.trim() : undefined,
      preferCSSPageSize: true,
      ...(a11yTagged ? { tagged: true, outline: true } : {}),
    };

    const hfCondRules = options.headerFooterRules;
    const hasConditionalHfRules = Boolean(
      hasHeaderOrFooter &&
      hfCondRules &&
      hfCondRules.enabled !== false &&
      (hfCondRules.suppressFirstPage ||
        hfCondRules.suppressLastPage ||
        hfCondRules.oddEvenMirror ||
        (hfCondRules.skipPages && hfCondRules.skipPages.trim().length > 0))
    );

    console.log(`[Converter] Rendering PDF (mode: ${mode}, format: ${format || `${width}x${height}`}, landscape: ${landscape}, headerFooter: ${hasHeaderOrFooter}, pageRules: ${activePageRules.length}, hfCondRules: ${hasConditionalHfRules}, a11yTagged: ${a11yTagged}, highContrast: ${a11yHighContrast})`);
    const { result: stagedBuffer } = await withShmScratchFile('.pdf', async (scratchPath) => {
      return await page.pdf({ ...basePdfCallOptions, path: scratchPath });
    });
    let pdfBuffer: Buffer = Buffer.isBuffer(stagedBuffer) ? stagedBuffer : Buffer.from(stagedBuffer);

    if (activePageRules.length > 0 || hasConditionalHfRules) {
      pdfBuffer = await applyPageRangeRulesToPdf(page, pdfBuffer, options, activePageRules, {
        basePdfCallOptions,
        baseWatermarkEnabled,
        hasHeaderOrFooter,
        landscape,
      });
    }

    let pages = extractPdfPageCount(pdfBuffer);

    // 8b. Embed Document Info Dictionary (Metadata & SEO), apply page rotation, extract page-level metrics, and optimize PDF streams
    const hasMetadata = Boolean(
      options.metadata &&
      (options.metadata.title || options.metadata.author || options.metadata.subject || options.metadata.keywords)
    );
    const hasRotation = options.pageRotation && [90, 180, 270].includes(options.pageRotation);

    let pageMetrics: PdfPageMetric[] | undefined = undefined;

    try {
      const pdfDoc = await PDFDocument.load(pdfBuffer);

      // Apply rotation to all pages in the PDF if requested
      if (hasRotation && options.pageRotation) {
        const rotationAngle = options.pageRotation;
        const allPages = pdfDoc.getPages();
        for (const p of allPages) {
          const currentAngle = p.getRotation().angle;
          p.setRotation(degrees((currentAngle + rotationAngle) % 360));
        }
        console.log(`[Converter] Applied ${rotationAngle}° page rotation across ${allPages.length} pages`);
      }

      // Embed custom QR Code onto PDF pages if requested
      if (options.qrCode?.enabled && options.qrCode.content?.trim()) {
        await embedQrCodeOnPdfDoc(pdfDoc, options.qrCode);
      }

      // Draw Prepress Crop Marks, Registration Targets & Color Calibration Bars if requested
      if (options.prepressMarks) {
        drawPrepressMarksOnPdfDoc(pdfDoc);
      }

      if (options.metadata?.title) {
        pdfDoc.setTitle(options.metadata.title);
      } else if (a11yTagged && !pdfDoc.getTitle()) {
        pdfDoc.setTitle('Accessible Document');
      }
      if (options.metadata?.author) pdfDoc.setAuthor(options.metadata.author);
      if (options.metadata?.subject) pdfDoc.setSubject(options.metadata.subject);
      if (options.metadata?.keywords) {
        const kwList = Array.isArray(options.metadata.keywords)
          ? options.metadata.keywords
          : options.metadata.keywords.split(',').map((k) => k.trim()).filter(Boolean);
        pdfDoc.setKeywords(kwList);
      }
      pdfDoc.setProducer(options.metadata?.producer || 'HTML2PDF Studio');
      pdfDoc.setCreator(options.metadata?.creator || 'HTML2PDF Studio (Playwright)');
      pdfDoc.setModificationDate(new Date());

      // Embed WCAG / PDF-UA Catalog Accessibility attributes (/Lang and /ViewerPreferences DisplayDocTitle)
      if (a11yTagged) {
        pdfDoc.catalog.set(PDFName.of('Lang'), PDFString.of(a11yLang));
        if (a11yDisplayDocTitle) {
          const existingVp = pdfDoc.catalog.lookupMaybe(PDFName.of('ViewerPreferences'), PDFDict);
          if (existingVp) {
            existingVp.set(PDFName.of('DisplayDocTitle'), pdfDoc.context.obj(true));
          } else {
            pdfDoc.catalog.set(
              PDFName.of('ViewerPreferences'),
              pdfDoc.context.obj({ DisplayDocTitle: true })
            );
          }
        }
        // Ensure /MarkInfo << /Marked true >> is present for screen readers
        if (!pdfDoc.catalog.has(PDFName.of('MarkInfo'))) {
          pdfDoc.catalog.set(
            PDFName.of('MarkInfo'),
            pdfDoc.context.obj({ Marked: true })
          );
        }
      }

      pages = pdfDoc.getPageCount();

      // Extract precise page metrics for interactive UI inspecting
      pageMetrics = extractPageMetricsFromDoc(pdfDoc);

      const modifiedBytes = await pdfDoc.save({
        useObjectStreams: compression === 'small',
      });
      pdfBuffer = Buffer.from(modifiedBytes);
      if (hasMetadata) {
        console.log(`[Converter] Embedded PDF Metadata: Title="${options.metadata?.title || ''}", Author="${options.metadata?.author || ''}"`);
      }
    } catch (docErr) {
      console.warn('[Converter] Error in PDF post-processing or metrics extraction:', docErr);
    }

    // 8c. Extract searchable text per page for interactive keyword search and jumping
    let pageTexts: PdfPageText[] | undefined = undefined;
    try {
      const { text } = await extractText(new Uint8Array(pdfBuffer));
      if (Array.isArray(text)) {
        pageTexts = text.map((t, idx) => ({
          pageNumber: idx + 1,
          text: t || '',
        }));
      } else if (typeof text === 'string') {
        pageTexts = [{ pageNumber: 1, text }];
      }
    } catch (textErr) {
      console.warn('[Converter] Error extracting text from PDF:', textErr);
    }

    // 9. Save PDF to ./output/ (with dynamic token expansion support)
    let fileName: string;
    if (options.outputFileName && options.outputFileName.trim().length > 0) {
      const now = new Date();
      const dateTok = now.toISOString().slice(0, 10);
      const timeTok = now.toISOString().slice(11, 16).replace(':', '');
      const pageSizeTok = typeof options.pageSize === 'string' ? options.pageSize : 'Custom';
      const themeTok = options.printCssTheme || 'default';
      const sha8 = crypto.createHash('sha256').update(pdfBuffer).digest('hex').slice(0, 8);
      const titleTok = sanitizePdfBaseName(options.metadata?.title || 'document', 'document');
      const expandedRaw = options.outputFileName
        .trim()
        .replace(/\{title\}/gi, titleTok)
        .replace(/\{date\}/gi, dateTok)
        .replace(/\{time\}/gi, timeTok)
        .replace(/\{pageSize\}/gi, pageSizeTok)
        .replace(/\{theme\}/gi, themeTok)
        .replace(/\{pages\}/gi, String(pages))
        .replace(/\{sha8\}/gi, sha8);
      const baseSlug = sanitizePdfBaseName(expandedRaw, 'doc');
      let candidate = `${baseSlug}.pdf`;
      if (existsSync(path.join(OUTPUT_DIR, candidate))) {
        const shortId = crypto.randomUUID().slice(0, 6);
        candidate = `${baseSlug}_${shortId}.pdf`;
      }
      fileName = candidate;
    } else {
      const id = crypto.randomUUID().slice(0, 12);
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      fileName = `doc_${timestamp}_${id}.pdf`;
    }
    const pdfPath = path.join(OUTPUT_DIR, fileName);

    await fs.writeFile(pdfPath, pdfBuffer);

    const durationMs = Date.now() - startTime;
    const fileSize = pdfBuffer.length;

    console.log(`[Converter] Generated ${fileName} (${pages} pages, ${(fileSize / 1024).toFixed(1)} KB) in ${durationMs}ms`);

    return {
      pdfPath,
      fileName,
      pages,
      fileSize,
      durationMs,
      downloadUrl: `/api/download/${fileName}`,
      metadata: options.metadata,
      pageMetrics,
      pageTexts,
    };
  } finally {
    await cleanup();
  }
}

/**
 * Captures a 2x crisp screenshot and diagnostic metadata from an HTML string or URL.
 * Designed for the MCP preview_html tool and UI live preview.
 */
export async function previewHtml(
  source: ConvertSource,
  options: {
    viewport?: { width: number; height: number };
    emulateMedia?: 'screen' | 'print';
    css?: string;
    watermark?: WatermarkOptions;
    fontEmbed?: FontEmbedOptions;
  } = {}
): Promise<PreviewResult> {
  const startTime = Date.now();
  const consoleErrors: string[] = [];
  const consoleLogs: string[] = [];
  const validatedPreviewUrl = source.url ? resolveSourceUrl(source.url) : undefined;

  const { page, cleanup } = await createRenderPage({
    viewport: options.viewport || { width: 1200, height: 800 },
    deviceScaleFactor: 2,
    emulateMedia: options.emulateMedia,
  });

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    } else {
      consoleLogs.push(`[${msg.type()}] ${msg.text()}`);
    }
  });

  page.on('pageerror', (err) => {
    consoleErrors.push(err.message);
  });

  try {
    if (validatedPreviewUrl) {
      await page.goto(validatedPreviewUrl, { waitUntil: 'domcontentloaded', timeout: 25000 });
    } else if (source.filePath) {
      const absPath = path.isAbsolute(source.filePath)
        ? source.filePath
        : path.resolve(process.cwd(), source.filePath);
      await page.goto(`file://${absPath}`, { waitUntil: 'domcontentloaded', timeout: 25000 });
    } else if (source.html !== undefined) {
      await page.setContent(source.html, { waitUntil: 'domcontentloaded', timeout: 25000 });
    } else {
      throw new Error('Invalid input: Provide html, filePath, or url.');
    }

    try {
      await page.waitForLoadState('networkidle', { timeout: 5000 });
    } catch {}

    const fontEmbedCss = generateFontEmbedCss(options.fontEmbed);
    if (fontEmbedCss) {
      await page.addStyleTag({ content: fontEmbedCss });
    }

    try {
      await page.evaluate(() => document.fonts.ready);
    } catch {}

    if (options.css) {
      await page.addStyleTag({ content: options.css });
    }
    await hydrateRichDiagramsAndMath(page);

    if (options.watermark && options.watermark.enabled) {
      await injectWatermark(page, options.watermark);
    }

    const title = await page.title();
    const screenshotBuffer = await page.screenshot({
      fullPage: true,
      type: 'png',
    });

    return {
      title: title || 'Untitled Document',
      screenshotBase64: screenshotBuffer.toString('base64'),
      consoleErrors,
      consoleLogs: consoleLogs.slice(-20),
      durationMs: Date.now() - startTime,
    };
  } finally {
    await cleanup();
  }
}

/**
 * Injects a vector text or image watermark into the page DOM.
 * Utilizes CSS position: fixed to ensure repeat display on every printed page in Chromium.
 */
export async function injectWatermark(page: any, watermark?: WatermarkOptions): Promise<void> {
  if (!watermark || !watermark.enabled) return;

  await page.evaluate((wm: WatermarkOptions) => {
    const existing = document.getElementById('html2pdf-watermark-container');
    if (existing) existing.remove();

    const container = document.createElement('div');
    container.id = 'html2pdf-watermark-container';
    container.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      pointer-events: none;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    `;

    const opacity = typeof wm.opacity === 'number' ? Math.max(0.01, Math.min(1.0, wm.opacity)) : 0.15;
    const rotation = typeof wm.rotation === 'number' ? wm.rotation : -45;

    // Determine z-index: front (overlay) vs back (underlay behind body content)
    let computedZIndex = '2147483647';
    if (wm.zIndex === 'back') {
      computedZIndex = '0';
      // In print rendering, ensure body is transparent if watermark is in back
      document.body.style.backgroundColor = 'transparent';
    } else if (typeof wm.zIndex === 'number') {
      computedZIndex = String(wm.zIndex);
    }

    container.style.zIndex = computedZIndex;

    if (wm.layout === 'tiled') {
      const grid = document.createElement('div');
      grid.style.cssText = `
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        grid-template-rows: repeat(4, 1fr);
        width: 180vw;
        height: 180vh;
        gap: 80px;
        align-items: center;
        justify-items: center;
        opacity: ${opacity};
        transform: rotate(${rotation}deg);
        user-select: none;
      `;
      for (let i = 0; i < 16; i++) {
        if (wm.type === 'image' && wm.imageUrl) {
          const img = document.createElement('img');
          img.src = wm.imageUrl;
          img.style.cssText = `
            width: ${wm.imageWidth || 160}px;
            max-width: 100%;
            object-fit: contain;
          `;
          grid.appendChild(img);
        } else {
          const item = document.createElement('div');
          item.textContent = wm.text || 'CONFIDENTIAL';
          item.style.cssText = `
            font-size: ${wm.fontSize ? Math.round(wm.fontSize * 0.5) : 28}px;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            font-weight: 800;
            letter-spacing: 3px;
            color: ${wm.color || '#ef4444'};
            text-transform: uppercase;
            white-space: nowrap;
          `;
          grid.appendChild(item);
        }
      }
      container.appendChild(grid);
    } else if (wm.layout === 'absolute') {
      // Absolute placement using X & Y coordinates
      const unit = wm.coordinateUnit || 'px';
      const xVal = wm.x !== undefined && wm.x !== '' ? wm.x : 20;
      const yVal = wm.y !== undefined && wm.y !== '' ? wm.y : 20;
      const posX = typeof xVal === 'number' ? `${xVal}${unit}` : xVal;
      const posY = typeof yVal === 'number' ? `${yVal}${unit}` : yVal;

      const absWrapper = document.createElement('div');
      absWrapper.style.cssText = `
        position: absolute;
        left: ${posX};
        top: ${posY};
        opacity: ${opacity};
        transform: rotate(${rotation}deg);
        transform-origin: center center;
        user-select: none;
        display: inline-block;
      `;

      if (wm.type === 'image' && wm.imageUrl) {
        const img = document.createElement('img');
        img.src = wm.imageUrl;
        img.style.cssText = `
          width: ${wm.imageWidth || 180}px;
          display: block;
          object-fit: contain;
        `;
        absWrapper.appendChild(img);
      } else {
        const textElem = document.createElement('div');
        textElem.textContent = wm.text || 'STAMP';
        const color = wm.color || '#ef4444';
        textElem.style.cssText = `
          font-size: ${wm.fontSize || 36}px;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          font-weight: 800;
          letter-spacing: 4px;
          color: ${color};
          text-transform: uppercase;
          white-space: nowrap;
          border: 3.5px solid ${color};
          padding: 8px 24px;
          border-radius: 6px;
        `;
        absWrapper.appendChild(textElem);
      }
      container.appendChild(absWrapper);
    } else {
      // Default center layout
      const inner = document.createElement('div');
      inner.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: ${opacity};
        transform: rotate(${rotation}deg);
        user-select: none;
      `;

      if (wm.type === 'image' && wm.imageUrl) {
        const img = document.createElement('img');
        img.src = wm.imageUrl;
        img.style.cssText = `
          width: ${wm.imageWidth || 320}px;
          max-width: 80vw;
          object-fit: contain;
        `;
        inner.appendChild(img);
      } else {
        const textElem = document.createElement('div');
        textElem.textContent = wm.text || 'CONFIDENTIAL';
        const color = wm.color || '#ef4444';
        textElem.style.cssText = `
          font-size: ${wm.fontSize || 64}px;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          font-weight: 800;
          letter-spacing: 6px;
          color: ${color};
          text-transform: uppercase;
          white-space: nowrap;
          border: 4px solid ${color};
          padding: 10px 32px;
          border-radius: 8px;
        `;
        inner.appendChild(textElem);
      }
      container.appendChild(inner);
    }

    document.body.appendChild(container);
  }, watermark);
}

/**
 * Parses comma-separated page indices and optional ranges (e.g., "1, 3, 5-7") into a Set of 1-based page numbers.
 */
export function parsePageIndicesList(expr: string, maxPages?: number): Set<number> {
  const result = new Set<number>();
  if (!expr || typeof expr !== 'string') return result;

  for (const rawPart of expr.split(',')) {
    const part = rawPart.trim();
    if (!part) continue;
    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(part);
    if (rangeMatch) {
      const start = parseInt(rangeMatch[1], 10);
      const end = parseInt(rangeMatch[2], 10);
      if (!Number.isNaN(start) && !Number.isNaN(end) && start >= 1 && end >= start) {
        const cappedEnd = maxPages ? Math.min(end, maxPages) : end;
        for (let p = start; p <= cappedEnd; p++) {
          result.add(p);
        }
      }
      continue;
    }
    const single = parseInt(part, 10);
    if (!Number.isNaN(single) && single >= 1) {
      if (!maxPages || single <= maxPages) {
        result.add(single);
      }
    }
  }
  return result;
}

async function applyPageRangeRulesToPdf(
  page: any,
  baseBuffer: Buffer,
  options: ConvertOptions,
  activeRules: PageRangeRule[],
  ctx: {
    basePdfCallOptions: Record<string, any>;
    baseWatermarkEnabled: boolean;
    hasHeaderOrFooter: boolean;
    landscape: boolean;
  }
): Promise<Buffer> {
  const baseDoc = await PDFDocument.load(baseBuffer);
  const totalPages = baseDoc.getPageCount();
  if (totalPages === 0) return baseBuffer;

  const hasNonBlankHeader =
    ctx.hasHeaderOrFooter &&
    (!options.headerTemplate ||
      (options.headerTemplate.trim().length > 0 && options.headerTemplate.trim() !== '<div></div>'));
  const hasNonBlankFooter =
    ctx.hasHeaderOrFooter &&
    (!options.footerTemplate ||
      (options.footerTemplate.trim().length > 0 && options.footerTemplate.trim() !== '<div></div>'));

  const baseWmConfig: WatermarkOptions = {
    type: 'text',
    text: 'CONFIDENTIAL',
    fontSize: 64,
    color: '#ef4444',
    opacity: 0.16,
    rotation: -45,
    layout: 'center',
    zIndex: 'front',
    ...(options.watermark || {}),
    enabled: true,
  };

  interface PageSpec {
    pageNumber: number;
    wantWatermark: boolean;
    watermarkText: string;
    wantLandscape: boolean;
    wantHeader: boolean;
    wantFooter: boolean;
    isEvenMirror: boolean;
  }

  const hfCond = options.headerFooterRules;
  const hfCondActive = Boolean(ctx.hasHeaderOrFooter && hfCond && hfCond.enabled !== false);
  const skipHfPages =
    hfCondActive && hfCond?.skipPages?.trim() ? parsePageIndicesList(hfCond.skipPages, totalPages) : new Set<number>();

  const pageSpecs: PageSpec[] = [];
  for (let p = 1; p <= totalPages; p++) {
    const spec: PageSpec = {
      pageNumber: p,
      wantWatermark: ctx.baseWatermarkEnabled,
      watermarkText: baseWmConfig.text || 'CONFIDENTIAL',
      wantLandscape: ctx.landscape,
      wantHeader: hasNonBlankHeader,
      wantFooter: hasNonBlankFooter,
      isEvenMirror: Boolean(hfCondActive && hfCond?.oddEvenMirror && p % 2 === 0),
    };

    if (hfCondActive) {
      if (hfCond?.suppressFirstPage && p === 1) {
        spec.wantHeader = false;
        spec.wantFooter = false;
      }
      if (hfCond?.suppressLastPage && p === totalPages) {
        spec.wantHeader = false;
        spec.wantFooter = false;
      }
      if (skipHfPages.has(p)) {
        spec.wantHeader = false;
        spec.wantFooter = false;
      }
    }

    for (const rule of activeRules) {
      const targetPages = parsePageIndicesList(rule.pages, totalPages);
      if (!targetPages.has(p)) continue;

      switch (rule.action) {
        case 'watermark_only':
          spec.wantWatermark = true;
          if (rule.watermarkText && rule.watermarkText.trim()) {
            spec.watermarkText = rule.watermarkText.trim();
          }
          break;
        case 'watermark_exclude':
          spec.wantWatermark = false;
          break;
        case 'landscape':
          spec.wantLandscape = true;
          break;
        case 'portrait':
          spec.wantLandscape = false;
          break;
        case 'remove_header':
          spec.wantHeader = false;
          break;
        case 'remove_footer':
          spec.wantFooter = false;
          break;
        case 'remove_header_footer':
          spec.wantHeader = false;
          spec.wantFooter = false;
          break;
      }
    }

    pageSpecs.push(spec);
  }

  const baseKey = `${ctx.baseWatermarkEnabled}|${baseWmConfig.text || ''}|${ctx.landscape}|${hasNonBlankHeader}|${hasNonBlankFooter}|false`;
  const specKey = (s: PageSpec) =>
    `${s.wantWatermark}|${s.wantWatermark ? s.watermarkText : (baseWmConfig.text || '')}|${s.wantLandscape}|${s.wantHeader}|${s.wantFooter}|${s.isEvenMirror}`;

  const needsOverride = pageSpecs.some((s) => specKey(s) !== baseKey);
  if (!needsOverride) {
    return baseBuffer;
  }

  const groups = new Map<string, { spec: PageSpec; pages: number[] }>();
  for (const s of pageSpecs) {
    const key = specKey(s);
    if (key === baseKey) continue;
    const entry = groups.get(key);
    if (entry) {
      entry.pages.push(s.pageNumber);
    } else {
      groups.set(key, { spec: s, pages: [s.pageNumber] });
    }
  }

  // Map 1-based page number -> { doc, pageIndexInDoc, rotateFallback }
  const resolvedPageSource = new Map<
    number,
    { doc: PDFDocument; index: number; fallbackRotateLandscape?: boolean }
  >();

  for (const s of pageSpecs) {
    if (specKey(s) === baseKey) {
      resolvedPageSource.set(s.pageNumber, { doc: baseDoc, index: s.pageNumber - 1 });
    }
  }

  const buildMirroredTemplate = (rawHtml: string | undefined, fallbackHtml: string): string => {
    if (rawHtml && rawHtml.trim()) {
      return formatChromiumTemplate(rawHtml);
    }
    return fallbackHtml
      .replace(/justify-content:\s*space-between/gi, 'justify-content: space-between; flex-direction: row-reverse')
      .replace(/text-align:\s*right/gi, 'text-align: left')
      .replace(/text-align:\s*left/gi, 'text-align: right');
  };

  for (const [, group] of groups.entries()) {
    const { spec, pages } = group;
    if (spec.wantWatermark) {
      await injectWatermark(page, {
        ...baseWmConfig,
        text: spec.watermarkText,
        enabled: true,
      });
    } else {
      await page.evaluate(() => {
        const el = document.getElementById('html2pdf-watermark-container');
        if (el) el.remove();
      });
    }

    const wantDisplayHF = spec.wantHeader || spec.wantFooter;
    const activeHeaderTpl = spec.isEvenMirror
      ? buildMirroredTemplate(hfCond?.evenHeaderTemplate, ctx.basePdfCallOptions.headerTemplate)
      : ctx.basePdfCallOptions.headerTemplate;
    const activeFooterTpl = spec.isEvenMirror
      ? buildMirroredTemplate(hfCond?.evenFooterTemplate, ctx.basePdfCallOptions.footerTemplate)
      : ctx.basePdfCallOptions.footerTemplate;
    const headerTpl = wantDisplayHF ? (spec.wantHeader ? activeHeaderTpl : '<div></div>') : '<div></div>';
    const footerTpl = wantDisplayHF ? (spec.wantFooter ? activeFooterTpl : '<div></div>') : '<div></div>';

    // Try rendering the exact target pages in one variant batch
    let batchOk = false;
    try {
      const variantBuf: Buffer = await page.pdf({
        ...ctx.basePdfCallOptions,
        landscape: spec.wantLandscape,
        displayHeaderFooter: wantDisplayHF,
        headerTemplate: headerTpl,
        footerTemplate: footerTpl,
        pageRanges: pages.join(','),
      });
      const variantDoc = await PDFDocument.load(variantBuf);
      if (variantDoc.getPageCount() === pages.length) {
        pages.forEach((pNum, idx) => {
          resolvedPageSource.set(pNum, { doc: variantDoc, index: idx });
        });
        batchOk = true;
      }
    } catch {
      batchOk = false;
    }

    if (!batchOk) {
      // Per-page safe fallback (handles orientation reflow changing total page count)
      for (const pNum of pages) {
        let singleOk = false;
        try {
          const singleBuf: Buffer = await page.pdf({
            ...ctx.basePdfCallOptions,
            landscape: spec.wantLandscape,
            displayHeaderFooter: wantDisplayHF,
            headerTemplate: headerTpl,
            footerTemplate: footerTpl,
            pageRanges: String(pNum),
          });
          const singleDoc = await PDFDocument.load(singleBuf);
          if (singleDoc.getPageCount() >= 1) {
            resolvedPageSource.set(pNum, { doc: singleDoc, index: 0 });
            singleOk = true;
          }
        } catch {
          singleOk = false;
        }

        if (!singleOk) {
          try {
            const fallbackBuf: Buffer = await page.pdf({
              ...ctx.basePdfCallOptions,
              landscape: ctx.landscape,
              displayHeaderFooter: wantDisplayHF,
              headerTemplate: headerTpl,
              footerTemplate: footerTpl,
              pageRanges: String(pNum),
            });
            const fallbackDoc = await PDFDocument.load(fallbackBuf);
            resolvedPageSource.set(pNum, {
              doc: fallbackDoc,
              index: 0,
              fallbackRotateLandscape: spec.wantLandscape !== ctx.landscape,
            });
          } catch {
            resolvedPageSource.set(pNum, {
              doc: baseDoc,
              index: pNum - 1,
              fallbackRotateLandscape: spec.wantLandscape !== ctx.landscape,
            });
          }
        }
      }
    }
  }

  // Restore clean DOM watermark state if needed
  if (ctx.baseWatermarkEnabled && options.watermark) {
    await injectWatermark(page, options.watermark);
  } else {
    await page.evaluate(() => {
      const el = document.getElementById('html2pdf-watermark-container');
      if (el) el.remove();
    });
  }

  const composedDoc = await PDFDocument.create();
  for (let p = 1; p <= totalPages; p++) {
    const src = resolvedPageSource.get(p) || { doc: baseDoc, index: p - 1 };
    const [copiedPage] = await composedDoc.copyPages(src.doc, [src.index]);
    if (src.fallbackRotateLandscape) {
      const curAngle = copiedPage.getRotation().angle;
      copiedPage.setRotation(degrees((curAngle + 90) % 360));
    }
    composedDoc.addPage(copiedPage);
  }

  const outBytes = await composedDoc.save();
  console.log(`[Converter] Applied ${activeRules.length} Page Range Rule(s) across ${totalPages} page(s)`);
  return Buffer.from(outBytes);
}

/**
 * Returns a list of all generated PDF files stored in ./output/.
 */
export async function listGeneratedPdfs(): Promise<
  Array<{
    fileName: string;
    pdfPath: string;
    fileSizeBytes: number;
    fileSizeFormatted: string;
    createdAt: string;
    downloadUrl: string;
  }>
> {
  try {
    const entries = await fs.readdir(OUTPUT_DIR, { withFileTypes: true });
    const pdfFiles = entries.filter((e) => e.isFile() && e.name.endsWith('.pdf'));

    const results = await Promise.all(
      pdfFiles.map(async (file) => {
        const fullPath = path.join(OUTPUT_DIR, file.name);
        const stats = await fs.stat(fullPath);
        const kb = (stats.size / 1024).toFixed(1);
        return {
          fileName: file.name,
          pdfPath: fullPath,
          fileSizeBytes: stats.size,
          fileSizeFormatted: `${kb} KB`,
          createdAt: stats.mtime.toISOString(),
          downloadUrl: `/api/download/${file.name}`,
        };
      })
    );

    // Sort newest first
    return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    console.error('[Converter] Error listing output directory:', err);
    return [];
  }
}

/**
 * Extracts searchable text per page from a generated PDF file on disk.
 */
export async function extractPdfText(fileName: string): Promise<PdfPageText[]> {
  const safeName = path.basename(fileName);
  const filePath = path.join(OUTPUT_DIR, safeName);
  const buf = await fs.readFile(filePath);
  const { text } = await extractText(new Uint8Array(buf));
  if (Array.isArray(text)) {
    return text.map((t, idx) => ({
      pageNumber: idx + 1,
      text: t || '',
    }));
  } else if (typeof text === 'string') {
    return [{ pageNumber: 1, text }];
  }
  return [];
}

/**
 * Inspects any generated PDF on disk and returns page count, metadata, per-page metrics, and optional text.
 */
export async function inspectPdfFile(
  fileName: string,
  includeText = false
): Promise<{
  pdfPath: string;
  fileName: string;
  pages: number;
  fileSize: number;
  downloadUrl: string;
  metadata?: PdfMetadata;
  pageMetrics: PdfPageMetric[];
  pageTexts?: PdfPageText[];
}> {
  const safeName = path.basename(fileName);
  const pdfPath = path.join(OUTPUT_DIR, safeName);
  const buf = await fs.readFile(pdfPath);
  const pdfDoc = await PDFDocument.load(buf);
  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);

  const rawKeywords = pdfDoc.getKeywords();
  const metadata: PdfMetadata = {
    title: pdfDoc.getTitle() || undefined,
    author: pdfDoc.getAuthor() || undefined,
    subject: pdfDoc.getSubject() || undefined,
    keywords: rawKeywords ? rawKeywords : undefined,
    creator: pdfDoc.getCreator() || undefined,
    producer: pdfDoc.getProducer() || undefined,
  };

  let pageTexts: PdfPageText[] | undefined = undefined;
  if (includeText) {
    try {
      pageTexts = await extractPdfText(safeName);
    } catch {
      pageTexts = [];
    }
  }

  return {
    pdfPath,
    fileName: safeName,
    pages: pdfDoc.getPageCount(),
    fileSize: buf.length,
    downloadUrl: `/api/download/${safeName}`,
    metadata,
    pageMetrics,
    pageTexts,
  };
}

export type TitlePageTheme = 'modern-blue' | 'executive-dark' | 'classic' | 'minimal';

export interface TitlePageOptions {
  enabled?: boolean;
  title?: string;
  subtitle?: string;
  author?: string;
  organization?: string;
  date?: string;
  theme?: TitlePageTheme;
  accentColor?: string;
  includeDocumentList?: boolean;
  pageSize?: 'A4' | 'A3' | 'A5' | 'Letter' | 'Legal';
  orientation?: 'portrait' | 'landscape';
}

export interface MergePdfSource {
  fileName?: string;
  buffer?: Buffer;
  displayName?: string;
}

export interface MergePdfOptions {
  titlePage?: TitlePageOptions;
  outputFileName?: string;
  metadata?: PdfMetadata;
}

function escapeHtmlText(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizePdfBaseName(raw: string, fallback = 'merged'): string {
  const cleaned = raw
    .replace(/\.pdf$/i, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 100);
  return cleaned || fallback;
}

/**
 * Safely renames an existing generated PDF file inside OUTPUT_DIR.
 */
export async function renameOutputPdf(
  currentFileName: string,
  newOutputName: string
): Promise<{ fileName: string; pdfPath: string; downloadUrl: string }> {
  const safeOld = path.basename(currentFileName.trim());
  if (!safeOld || !safeOld.toLowerCase().endsWith('.pdf')) {
    throw new Error('Invalid source PDF fileName.');
  }
  const oldPath = path.join(OUTPUT_DIR, safeOld);
  if (!existsSync(oldPath)) {
    throw new Error(`Source PDF not found: ${safeOld}`);
  }

  const baseSlug = sanitizePdfBaseName(newOutputName, 'doc');
  let targetName = `${baseSlug}.pdf`;
  if (targetName !== safeOld && existsSync(path.join(OUTPUT_DIR, targetName))) {
    const shortId = crypto.randomUUID().slice(0, 6);
    targetName = `${baseSlug}_${shortId}.pdf`;
  }

  const newPath = path.join(OUTPUT_DIR, targetName);
  if (newPath !== oldPath) {
    await fs.rename(oldPath, newPath);
  }

  return {
    fileName: targetName,
    pdfPath: newPath,
    downloadUrl: `/api/download/${targetName}`,
  };
}

function parseHexRgb(hex?: string): { r: number; g: number; b: number } {
  const clean = (hex || '#2563eb').replace('#', '').trim();
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return {
      r: parseInt(clean.slice(0, 2), 16) / 255,
      g: parseInt(clean.slice(2, 4), 16) / 255,
      b: parseInt(clean.slice(4, 6), 16) / 255,
    };
  }
  return { r: 37 / 255, g: 99 / 255, b: 235 / 255 };
}

/**
 * Validates and saves uploaded existing PDF files into OUTPUT_DIR so they can be inspected, viewed, and merged.
 */
export async function uploadExistingPdfs(
  files: Array<{ originalName: string; buffer: Buffer }>
): Promise<
  Array<{
    fileName: string;
    originalName: string;
    pdfPath: string;
    pages: number;
    fileSizeBytes: number;
    fileSizeFormatted: string;
    createdAt: string;
    downloadUrl: string;
  }>
> {
  const results = [];

  for (const file of files) {
    let pdfDoc: PDFDocument;
    try {
      pdfDoc = await PDFDocument.load(file.buffer, { ignoreEncryption: true });
    } catch (err: any) {
      throw new Error(`"${file.originalName}" is not a valid PDF file: ${err?.message || 'corrupt header'}`);
    }

    const pages = pdfDoc.getPageCount();
    const baseName = sanitizePdfBaseName(file.originalName, 'uploaded');
    const shortId = crypto.randomUUID().slice(0, 6);
    const fileName = `uploaded_${baseName}_${shortId}.pdf`;
    const pdfPath = path.join(OUTPUT_DIR, fileName);

    await fs.writeFile(pdfPath, file.buffer);
    const kb = (file.buffer.length / 1024).toFixed(1);

    results.push({
      fileName,
      originalName: file.originalName,
      pdfPath,
      pages,
      fileSizeBytes: file.buffer.length,
      fileSizeFormatted: `${kb} KB`,
      createdAt: new Date().toISOString(),
      downloadUrl: `/api/download/${fileName}`,
    });
  }

  return results;
}

/**
 * Generates a single-page styled Title Page PDF buffer using Playwright HTML rendering,
 * with a clean pdf-lib vector fallback if Chromium is unavailable.
 */
async function generateTitlePageBuffer(
  titlePage: TitlePageOptions,
  docsSummary: Array<{ name: string; pages: number }>
): Promise<Buffer> {
  const title = (titlePage.title || 'Combined Document Package').trim();
  const subtitle = (titlePage.subtitle || '').trim();
  const author = (titlePage.author || '').trim();
  const organization = (titlePage.organization || '').trim();
  const dateStr = (titlePage.date || new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })).trim();
  const theme: TitlePageTheme = titlePage.theme || 'modern-blue';
  const accent = /^#[0-9a-fA-F]{6}$/.test(titlePage.accentColor || '') ? titlePage.accentColor! : '#2563eb';
  const includeList = titlePage.includeDocumentList !== false;
  const format = titlePage.pageSize || 'A4';
  const landscape = titlePage.orientation === 'landscape';
  const totalMergedPages = docsSummary.reduce((acc, d) => acc + d.pages, 0);

  const isDark = theme === 'executive-dark';
  const isClassic = theme === 'classic';
  const isMinimal = theme === 'minimal';

  const bgCss = isDark
    ? 'background: linear-gradient(145deg, #0f172a 0%, #1e293b 100%); color: #f8fafc;'
    : isClassic
    ? 'background: #fafaf9; color: #1c1917;'
    : 'background: #ffffff; color: #0f172a;';

  const mutedColor = isDark ? '#94a3b8' : '#64748b';
  const cardBg = isDark ? 'rgba(30, 41, 59, 0.72)' : isClassic ? '#ffffff' : '#f8fafc';
  const borderCol = isDark ? 'rgba(148, 163, 184, 0.22)' : '#e2e8f0';
  const headingFont = isClassic
    ? "Georgia, 'Times New Roman', serif"
    : "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

  const coverHtml = `<!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8" />
    <style>
      @page { size: ${format} ${landscape ? 'landscape' : 'portrait'}; margin: 0; }
      * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        ${bgCss}
      }
      .shell {
        position: relative;
        width: 100%;
        min-height: 100vh;
        padding: ${landscape ? '44px 64px' : '64px 56px'};
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .accent-bar {
        position: absolute;
        top: 0;
        left: 0;
        ${isMinimal ? 'height: 6px; width: 100%;' : 'width: 12px; height: 100%;'}
        background: ${accent};
      }
      .org-badge {
        display: inline-block;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.14em;
        text-transform: uppercase;
        color: ${isDark ? '#ffffff' : accent};
        ${isDark ? `background: ${accent}; padding: 5px 12px; border-radius: 4px;` : `border-left: 3px solid ${accent}; padding-left: 10px;`}
        margin-bottom: 24px;
      }
      h1.title {
        font-family: ${headingFont};
        font-size: ${title.length > 48 ? '34px' : '42px'};
        line-height: 1.15;
        font-weight: 800;
        margin: 0 0 18px 0;
        letter-spacing: -0.02em;
      }
      .subtitle {
        font-size: 17px;
        line-height: 1.55;
        color: ${mutedColor};
        max-width: 640px;
        margin: 0 0 28px 0;
      }
      .divider {
        width: 72px;
        height: 4px;
        background: ${accent};
        border-radius: 2px;
        margin: 12px 0 28px 0;
      }
      .index-card {
        background: ${cardBg};
        border: 1px solid ${borderCol};
        border-radius: 10px;
        padding: 18px 22px;
        margin-top: 12px;
      }
      .index-title {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: ${mutedColor};
        margin-bottom: 12px;
        display: flex;
        justify-content: space-between;
      }
      .doc-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 7px 0;
        border-bottom: 1px solid ${borderCol};
        font-size: 12.5px;
      }
      .doc-row:last-child { border-bottom: none; }
      .doc-name { font-weight: 600; display: flex; align-items: center; gap: 10px; }
      .doc-num {
        width: 20px; height: 20px; border-radius: 4px;
        background: ${accent}; color: #fff;
        font-size: 10px; font-weight: 700;
        display: inline-flex; align-items: center; justify-content: center;
      }
      .doc-pages { font-family: ui-monospace, monospace; font-size: 11px; color: ${mutedColor}; }
      .footer {
        border-top: 1px solid ${borderCol};
        padding-top: 18px;
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        font-size: 12px;
        color: ${mutedColor};
      }
      .meta-label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.75; margin-bottom: 2px; }
      .meta-value { font-weight: 600; color: ${isDark ? '#e2e8f0' : '#1e293b'}; font-size: 13px; }
    </style>
  </head>
  <body>
    <div class="shell">
      <div class="accent-bar"></div>
      <div>
        ${organization ? `<div class="org-badge">${escapeHtmlText(organization)}</div>` : `<div class="org-badge">Document Package</div>`}
        <h1 class="title">${escapeHtmlText(title)}</h1>
        ${subtitle ? `<p class="subtitle">${escapeHtmlText(subtitle)}</p>` : ''}
        <div class="divider"></div>
        ${
          includeList && docsSummary.length > 0
            ? `<div class="index-card">
                <div class="index-title">
                  <span>Included Documents (${docsSummary.length})</span>
                  <span>${totalMergedPages} Content Pages</span>
                </div>
                ${docsSummary
                  .slice(0, 12)
                  .map(
                    (doc, i) => `
                  <div class="doc-row">
                    <span class="doc-name"><span class="doc-num">${i + 1}</span><span>${escapeHtmlText(doc.name)}</span></span>
                    <span class="doc-pages">${doc.pages} ${doc.pages === 1 ? 'page' : 'pages'}</span>
                  </div>`
                  )
                  .join('')}
                ${
                  docsSummary.length > 12
                    ? `<div class="doc-row"><span class="doc-pages">+ ${docsSummary.length - 12} additional document(s)</span></div>`
                    : ''
                }
              </div>`
            : ''
        }
      </div>
      <div class="footer">
        <div>
          ${
            author
              ? `<div class="meta-label">Prepared By</div><div class="meta-value">${escapeHtmlText(author)}</div>`
              : `<div class="meta-label">Compiled With</div><div class="meta-value">HTML2PDF Studio</div>`
          }
        </div>
        <div style="text-align: right;">
          <div class="meta-label">Date</div>
          <div class="meta-value">${escapeHtmlText(dateStr)}</div>
        </div>
      </div>
    </div>
  </body>
  </html>`;

  try {
    const { page, cleanup } = await createRenderPage({ deviceScaleFactor: 2 });
    try {
      await page.setContent(coverHtml, { waitUntil: 'domcontentloaded', timeout: 15000 });
      const pdfBuf = await page.pdf({
        format,
        landscape,
        printBackground: true,
        margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' },
        pageRanges: '1',
      });
      return Buffer.from(pdfBuf);
    } finally {
      await cleanup();
    }
  } catch (err) {
    console.warn('[MergePDF] Playwright title page fallback to pdf-lib vector drawing:', err);
    const fallbackDoc = await PDFDocument.create();
    const dims: Record<string, [number, number]> = {
      A4: [595.28, 841.89],
      Letter: [612, 792],
      Legal: [612, 1008],
      A3: [841.89, 1190.55],
      A5: [419.53, 595.28],
    };
    const [rawW, rawH] = dims[format] || dims.A4;
    const width = landscape ? rawH : rawW;
    const height = landscape ? rawW : rawH;
    const p = fallbackDoc.addPage([width, height]);
    const fontBold = await fallbackDoc.embedFont(StandardFonts.HelveticaBold);
    const fontReg = await fallbackDoc.embedFont(StandardFonts.Helvetica);
    const { r, g, b } = parseHexRgb(accent);

    p.drawRectangle({ x: 0, y: 0, width: 14, height, color: rgb(r, g, b) });
    if (organization) {
      p.drawText(organization.toUpperCase().slice(0, 60), { x: 56, y: height - 90, size: 11, font: fontBold, color: rgb(r, g, b) });
    }
    p.drawText(title.slice(0, 65), { x: 56, y: height - 150, size: 28, font: fontBold, color: rgb(0.06, 0.09, 0.16) });
    if (subtitle) {
      p.drawText(subtitle.slice(0, 95), { x: 56, y: height - 190, size: 14, font: fontReg, color: rgb(0.39, 0.45, 0.55) });
    }
    if (author) {
      p.drawText(`Prepared by: ${author}`, { x: 56, y: 80, size: 11, font: fontReg, color: rgb(0.2, 0.25, 0.33) });
    }
    p.drawText(dateStr, { x: width - 180, y: 80, size: 11, font: fontReg, color: rgb(0.2, 0.25, 0.33) });
    const bytes = await fallbackDoc.save();
    return Buffer.from(bytes);
  }
}

/**
 * Merges multiple existing PDFs (from OUTPUT_DIR filenames or raw Buffers) into a single PDF,
 * optionally prepending a customizable title page.
 */
export async function mergePdfs(
  sources: MergePdfSource[],
  options: MergePdfOptions = {}
): Promise<ConvertResult> {
  const startTime = Date.now();
  if (!sources || sources.length < 2) {
    throw new Error('Select or upload at least 2 PDF files to merge.');
  }

  const loadedSources: Array<{ name: string; doc: PDFDocument; pages: number }> = [];

  for (const src of sources) {
    let buf: Buffer;
    let displayName: string;

    if (src.buffer) {
      buf = src.buffer;
      displayName = src.displayName || src.fileName || 'uploaded.pdf';
    } else if (src.fileName) {
      const safeName = path.basename(src.fileName);
      const fullPath = path.join(OUTPUT_DIR, safeName);
      try {
        buf = await fs.readFile(fullPath);
      } catch {
        throw new Error(`Source PDF "${safeName}" was not found in output storage.`);
      }
      displayName = src.displayName || safeName;
    } else {
      throw new Error('Each merge source must include either a fileName or a PDF buffer.');
    }

    try {
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      loadedSources.push({ name: displayName, doc, pages: doc.getPageCount() });
    } catch (err: any) {
      throw new Error(`Failed to parse PDF "${displayName}": ${err?.message || 'invalid PDF'}`);
    }
  }

  const mergedDoc = await PDFDocument.create();

  // Optional customizable title page prepended as page 1
  if (options.titlePage?.enabled) {
    const titleBuffer = await generateTitlePageBuffer(
      options.titlePage,
      loadedSources.map((s) => ({ name: s.name, pages: s.pages }))
    );
    const titleDoc = await PDFDocument.load(titleBuffer);
    const [coverPage] = await mergedDoc.copyPages(titleDoc, [0]);
    mergedDoc.addPage(coverPage);
  }

  // Copy all pages from each source PDF in sequence
  for (const src of loadedSources) {
    const indices = src.doc.getPageIndices();
    const copied = await mergedDoc.copyPages(src.doc, indices);
    for (const page of copied) {
      mergedDoc.addPage(page);
    }
  }

  // Embed metadata
  const docTitle = options.metadata?.title || (options.titlePage?.enabled ? options.titlePage.title : undefined) || 'Merged PDF Document';
  const docAuthor = options.metadata?.author || options.titlePage?.author;
  const docSubject = options.metadata?.subject || options.titlePage?.subtitle;

  mergedDoc.setTitle(docTitle);
  if (docAuthor) mergedDoc.setAuthor(docAuthor);
  if (docSubject) mergedDoc.setSubject(docSubject);
  if (options.metadata?.keywords) {
    const kwList = Array.isArray(options.metadata.keywords)
      ? options.metadata.keywords
      : options.metadata.keywords.split(',').map((k) => k.trim()).filter(Boolean);
    mergedDoc.setKeywords(kwList);
  }
  mergedDoc.setCreator('HTML2PDF Studio - Merge PDFs');
  mergedDoc.setProducer('HTML2PDF Studio');
  mergedDoc.setCreationDate(new Date());
  mergedDoc.setModificationDate(new Date());

  const pageMetrics = extractPageMetricsFromDoc(mergedDoc);
  const pages = mergedDoc.getPageCount();
  const mergedBytes = await mergedDoc.save();
  const pdfBuffer = Buffer.from(mergedBytes);

  let pageTexts: PdfPageText[] | undefined = undefined;
  try {
    const { text } = await extractText(new Uint8Array(pdfBuffer));
    if (Array.isArray(text)) {
      pageTexts = text.map((t, idx) => ({
        pageNumber: idx + 1,
        text: t || '',
      }));
    } else if (typeof text === 'string') {
      pageTexts = [{ pageNumber: 1, text }];
    }
  } catch (textErr) {
    console.warn('[MergePDF] Failed extracting text from merged PDF:', textErr);
  }

  const baseSlug = sanitizePdfBaseName(options.outputFileName || 'merged', 'merged');
  const shortId = crypto.randomUUID().slice(0, 8);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `${baseSlug}_${timestamp}_${shortId}.pdf`;
  const pdfPath = path.join(OUTPUT_DIR, fileName);

  await fs.writeFile(pdfPath, pdfBuffer);
  const durationMs = Date.now() - startTime;
  console.log(`[MergePDF] Joined ${loadedSources.length} PDFs -> ${fileName} (${pages} pages, ${(pdfBuffer.length / 1024).toFixed(1)} KB) in ${durationMs}ms`);

  return {
    pdfPath,
    fileName,
    pages,
    fileSize: pdfBuffer.length,
    durationMs,
    downloadUrl: `/api/download/${fileName}`,
    metadata: {
      title: docTitle,
      author: docAuthor,
      subject: docSubject,
    },
    pageMetrics,
    pageTexts,
  };
}

/**
 * Optimizes and downsamples images within the document page according to the compression level.
 * - 'high': Uncompressed, keeps original resolution and fidelity.
 * - 'balanced': Downsamples large images to max 1200px width/height and compresses JPEGs at 80% quality.
 * - 'small': Downsamples images to max 800px width/height and compresses JPEGs at 60% quality.
 */
export async function optimizeDocumentImages(page: any, compression: CompressionLevel = 'high'): Promise<void> {
  if (compression === 'high') return;

  await page.evaluate(async (level: CompressionLevel) => {
    const images = Array.from(document.querySelectorAll('img')) as HTMLImageElement[];
    const maxDim = level === 'small' ? 800 : 1200;
    const quality = level === 'small' ? 0.60 : 0.80;

    for (const img of images) {
      try {
        if (!img.complete || img.naturalWidth === 0 || img.naturalHeight === 0) continue;
        // Skip tiny icon graphics, SVG vector graphics or small badges
        if (img.naturalWidth <= 120 && img.naturalHeight <= 120) continue;
        if (img.src && img.src.startsWith('data:image/svg+xml')) continue;

        let targetW = img.naturalWidth;
        let targetH = img.naturalHeight;

        // Downsample if dimensions exceed max threshold
        if (Math.max(targetW, targetH) > maxDim) {
          const ratio = maxDim / Math.max(targetW, targetH);
          targetW = Math.round(targetW * ratio);
          targetH = Math.round(targetH * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;

        // Draw and compress image
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);

        // Only replace if successful and not empty
        if (compressedDataUrl && compressedDataUrl.length > 50) {
          img.src = compressedDataUrl;
        }
      } catch (err) {
        // Cross-origin tainted canvas or other silent issue; keep original image
        console.warn('Image optimization skipped for image:', err);
      }
    }
  }, compression);

  // Give Chromium a brief tick to decode updated compressed image buffers
  await page.waitForTimeout(100);
}

export interface TocHeadingItem {
  id: string;
  title: string;
  level: number;
  pageNumber: number;
}

/**
 * Automatically detects <h1>-<h3> headings within the page, calculates their
 * respective page numbers based on layout geometry and explicit page-breaks,
 * and generates a Table of Contents (TOC) page inserted at the beginning of the document.
 */
export async function generateAndInjectToc(
  page: any,
  tocOptions?: TocOptions,
  margins?: { top?: string; bottom?: string; left?: string; right?: string }
): Promise<TocHeadingItem[]> {
  if (!tocOptions || !tocOptions.enabled) return [];

  const maxLevel = tocOptions.maxLevel || 3;
  const tocTitle = tocOptions.title || 'Table of Contents';

  const headings = await page.evaluate(
    ({ maxLvl, titleText }: { maxLvl: number; titleText: string }) => {
      // 1. Remove previous TOC container if any exists
      const existing = document.getElementById('html2pdf-toc-page');
      if (existing) existing.remove();

      // 2. Select eligible headings according to maxLevel
      const selector = Array.from({ length: maxLvl }, (_, i) => `h${i + 1}`).join(', ');
      const rawHeadings = Array.from(document.querySelectorAll(selector)) as HTMLElement[];

      if (rawHeadings.length === 0) return [];

      // Approximate printable page height in 96DPI pixels (standard A4 = ~970px printable)
      const printableHeight = 970;

      // Check if document uses explicit .page or .pdf-page structures
      const pageContainers = Array.from(document.querySelectorAll('.page, .pdf-page, section.page')) as HTMLElement[];
      const hasPageContainers = pageContainers.length > 1;

      // 3. Process each heading
      const items: TocHeadingItem[] = rawHeadings.map((h, idx) => {
        if (!h.id || h.id.trim() === '') {
          h.id = `section-heading-${idx + 1}`;
        }

        let pageNum = 1;

        if (hasPageContainers) {
          const parentPage = h.closest('.page, .pdf-page, section.page');
          if (parentPage) {
            pageNum = pageContainers.indexOf(parentPage as HTMLElement) + 1;
          }
        } else {
          // Count explicit page breaks preceding this heading
          const allElements = Array.from(document.body.querySelectorAll('*')) as HTMLElement[];
          const hIdx = allElements.indexOf(h);
          let explicitBreakCount = 0;

          for (let i = 0; i < hIdx; i++) {
            const el = allElements[i];
            const style = window.getComputedStyle(el);
            if (
              style.pageBreakBefore === 'always' ||
              style.breakBefore === 'page' ||
              style.pageBreakAfter === 'always' ||
              style.breakAfter === 'page' ||
              el.classList.contains('page-break')
            ) {
              explicitBreakCount++;
            }
          }

          if (explicitBreakCount > 0) {
            pageNum = explicitBreakCount + 1;
          } else {
            const rect = h.getBoundingClientRect();
            const top = rect.top + window.scrollY;
            pageNum = Math.max(1, Math.floor(top / printableHeight) + 1);
          }
        }

        // Because inserting a TOC page will shift all content by +1 page,
        // we offset the target page reference by 1!
        const shiftedPage = pageNum + 1;

        return {
          id: h.id,
          title: (h.textContent || '').trim(),
          level: parseInt(h.tagName.substring(1), 10),
          pageNumber: shiftedPage,
        };
      });

      // 4. Construct high-fidelity Table of Contents HTML
      const tocWrapper = document.createElement('div');
      tocWrapper.id = 'html2pdf-toc-page';
      tocWrapper.className = 'html2pdf-toc-container';
      tocWrapper.style.pageBreakAfter = 'always';
      tocWrapper.style.breakAfter = 'page';
      tocWrapper.style.padding = '10px 0 35px 0';
      tocWrapper.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
      tocWrapper.style.color = '#0f172a';
      tocWrapper.style.boxSizing = 'border-box';

      let html = `
        <div style="border-bottom: 2.5px solid #2563eb; padding-bottom: 12px; margin-bottom: 24px;">
          <h2 style="margin: 0; font-size: 24px; font-weight: 700; color: #0f172a; letter-spacing: -0.02em;">
            ${titleText}
          </h2>
          <div style="font-size: 11px; color: #64748b; margin-top: 4px;">
            Document Outline & Page Index
          </div>
        </div>
        <div style="display: flex; flex-direction: column; gap: 10px;">
      `;

      for (const item of items) {
        const indent = (item.level - 1) * 22;
        const fontWeight = item.level === 1 ? '600' : item.level === 2 ? '500' : '400';
        const fontSize = item.level === 1 ? '13.5px' : item.level === 2 ? '12.5px' : '11.5px';
        const textColor = item.level === 1 ? '#0f172a' : item.level === 2 ? '#334155' : '#64748b';

        html += `
          <div style="display: flex; align-items: baseline; justify-content: space-between; padding-left: ${indent}px; font-size: ${fontSize}; line-height: 1.4;">
            <a href="#${item.id}" style="text-decoration: none; color: ${textColor}; font-weight: ${fontWeight}; flex-shrink: 0; max-width: 78%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
              ${item.title}
            </a>
            <div style="flex-grow: 1; border-bottom: 1.5px dotted #cbd5e1; margin: 0 10px; height: 1px; min-width: 15px;"></div>
            <a href="#${item.id}" style="text-decoration: none; font-weight: 600; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; color: #2563eb; flex-shrink: 0; font-size: 12px;">
              ${item.pageNumber}
            </a>
          </div>
        `;
      }

      html += '</div>';
      tocWrapper.innerHTML = html;

      // Insert at the very top of document body
      document.body.insertBefore(tocWrapper, document.body.firstChild);

      return items;
    },
    { maxLvl: maxLevel, titleText: tocTitle }
  );

  return headings;
}

// ============================================================================
// PDF Annotations (Sticky Notes & Text Highlights) Baking
// ============================================================================

export interface NormalizedRect {
  xNorm: number;
  yNorm: number;
  widthNorm: number;
  heightNorm: number;
}

export interface StickyNoteAnnotationInput {
  id?: string;
  type: 'sticky-note';
  pageNumber: number;
  xNorm: number;
  yNorm: number;
  text: string;
  author?: string;
  color?: string;
}

export interface TextHighlightAnnotationInput {
  id?: string;
  type: 'highlight';
  pageNumber: number;
  rects: NormalizedRect[];
  color?: string;
  opacity?: number;
  quotedText?: string;
  comment?: string;
  author?: string;
}

export type PdfAnnotationInput = StickyNoteAnnotationInput | TextHighlightAnnotationInput;

export interface OverlayTextLayerInput {
  id?: string;
  type: 'text';
  pageNumber: number;
  xNorm: number;
  yNorm: number;
  widthNorm: number;
  heightNorm: number;
  text: string;
  fontSizePt?: number;
  color?: string;
  backgroundColor?: string;
  borderColor?: string;
  bold?: boolean;
  rotation?: number;
  opacity?: number;
}

export interface OverlayImageLayerInput {
  id?: string;
  type: 'stamp' | 'signature';
  pageNumber: number;
  xNorm: number;
  yNorm: number;
  widthNorm: number;
  heightNorm: number;
  imageDataUrl: string;
  label?: string;
  rotation?: number;
  opacity?: number;
}

export type PdfOverlayLayerInput = OverlayTextLayerInput | OverlayImageLayerInput;

export interface BakeAnnotationsOptions {
  outputFileName?: string;
  overlays?: PdfOverlayLayerInput[];
}

export interface BakeAnnotationsResult extends ConvertResult {
  sourceFileName: string;
  annotationCount: number;
  stickyNoteCount: number;
  highlightCount: number;
  overlayCount: number;
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function normalizedPointToRawPdf(
  bx: number,
  by: number,
  bw: number,
  bh: number,
  rot: number,
  xNorm: number,
  yNorm: number
): [number, number] {
  const x = clamp01(xNorm);
  const y = clamp01(yNorm);
  if (rot === 90) return [bx + y * bw, by + x * bh];
  if (rot === 180) return [bx + (1 - x) * bw, by + y * bh];
  if (rot === 270) return [bx + (1 - y) * bw, by + (1 - x) * bh];
  return [bx + x * bw, by + (1 - y) * bh];
}

function normalizedRectToPdfQuadAndBounds(
  bx: number,
  by: number,
  bw: number,
  bh: number,
  rot: number,
  rect: NormalizedRect
): {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  quadPoints: [number, number, number, number, number, number, number, number];
} {
  const rx = clamp01(rect.xNorm);
  const ry = clamp01(rect.yNorm);
  const rw = Math.max(0.002, Math.min(1 - rx, Number.isFinite(rect.widthNorm) ? rect.widthNorm : 0.05));
  const rh = Math.max(0.002, Math.min(1 - ry, Number.isFinite(rect.heightNorm) ? rect.heightNorm : 0.02));

  const tl = normalizedPointToRawPdf(bx, by, bw, bh, rot, rx, ry);
  const tr = normalizedPointToRawPdf(bx, by, bw, bh, rot, rx + rw, ry);
  const bl = normalizedPointToRawPdf(bx, by, bw, bh, rot, rx, ry + rh);
  const br = normalizedPointToRawPdf(bx, by, bw, bh, rot, rx + rw, ry + rh);

  const xs = [tl[0], tr[0], bl[0], br[0]];
  const ys = [tl[1], tr[1], bl[1], br[1]];

  return {
    x1: Math.min(...xs),
    y1: Math.min(...ys),
    x2: Math.max(...xs),
    y2: Math.max(...ys),
    quadPoints: [tl[0], tl[1], tr[0], tr[1], bl[0], bl[1], br[0], br[1]],
  };
}

function parseColorRgb01(hex?: string, fallback: [number, number, number] = [0.99, 0.88, 0.28]): [number, number, number] {
  if (!hex || typeof hex !== 'string') return fallback;
  const cleaned = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return fallback;
  return [
    Math.round((parseInt(cleaned.slice(0, 2), 16) / 255) * 1000) / 1000,
    Math.round((parseInt(cleaned.slice(2, 4), 16) / 255) * 1000) / 1000,
    Math.round((parseInt(cleaned.slice(4, 6), 16) / 255) * 1000) / 1000,
  ];
}

function buildStickyNoteAppearanceOps(
  w: number,
  h: number,
  fill: [number, number, number],
  rot: number
): string {
  const [r, g, b] = fill;
  const sr = Math.max(0, r * 0.45).toFixed(3);
  const sg = Math.max(0, g * 0.45).toFixed(3);
  const sb = Math.max(0, b * 0.45).toFixed(3);
  const fr = r.toFixed(3);
  const fg = g.toFixed(3);
  const fb = b.toFixed(3);

  // Counter-rotate around icon center so sticky note icon stays upright even on rotated pages
  let pre = '';
  if (rot === 90) {
    pre = `0 1 -1 0 ${w} 0 cm `;
  } else if (rot === 180) {
    pre = `-1 0 0 -1 ${w} ${h} cm `;
  } else if (rot === 270) {
    pre = `0 -1 1 0 0 ${h} cm `;
  }

  return (
    `q ${pre}` +
    `${fr} ${fg} ${fb} rg ${sr} ${sg} ${sb} RG 1.2 w ` +
    `1.5 1.5 ${w - 3} ${h - 3} re B ` +
    `${sr} ${sg} ${sb} RG 1.1 w ` +
    `5 ${(h * 0.68).toFixed(2)} m ${w - 5} ${(h * 0.68).toFixed(2)} l S ` +
    `5 ${(h * 0.47).toFixed(2)} m ${w - 5} ${(h * 0.47).toFixed(2)} l S ` +
    `5 ${(h * 0.26).toFixed(2)} m ${(w * 0.64).toFixed(2)} ${(h * 0.26).toFixed(2)} l S ` +
    `Q`
  );
}

/**
 * Bakes sticky notes (/Subtype /Text) and text highlights (/Subtype /Highlight)
 * with compliant PDF appearance streams into a PDF stored in OUTPUT_DIR.
 */
export async function bakePdfAnnotations(
  sourceFileName: string,
  annotations: PdfAnnotationInput[],
  options: BakeAnnotationsOptions = {}
): Promise<BakeAnnotationsResult> {
  const startTime = Date.now();
  const safeSourceName = path.basename((sourceFileName || '').trim());
  if (!safeSourceName) {
    throw new Error('Source PDF fileName is required.');
  }
  const annotList = Array.isArray(annotations) ? annotations : [];
  const overlayList = Array.isArray(options.overlays) ? options.overlays : [];
  if (annotList.length === 0 && overlayList.length === 0) {
    throw new Error('Provide at least one annotation or overlay layer to bake into the PDF.');
  }

  const sourcePath = path.join(OUTPUT_DIR, safeSourceName);
  let buf: Buffer;
  try {
    buf = await fs.readFile(sourcePath);
  } catch {
    throw new Error(`Source PDF "${safeSourceName}" was not found.`);
  }

  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const pageCount = pages.length;

  let stickyNoteCount = 0;
  let highlightCount = 0;
  let overlayCount = 0;

  // Group new annotation refs by 0-based page index
  const newAnnotsByPage = new Map<number, ReturnType<typeof pdfDoc.context.register>[]>();

  for (let idx = 0; idx < annotList.length; idx++) {
    const ann = annotList[idx];
    if (!ann || (ann.type !== 'sticky-note' && ann.type !== 'highlight')) {
      throw new Error(`Annotation at index ${idx} must have type "sticky-note" or "highlight".`);
    }

    const pageNum = Number(ann.pageNumber);
    if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > pageCount) {
      throw new Error(`Annotation ${idx} references invalid pageNumber ${ann.pageNumber} (PDF has ${pageCount} pages).`);
    }

    const pageIdx = pageNum - 1;
    const page = pages[pageIdx];
    const box = page.getCropBox() || page.getMediaBox();
    const bx = box.x;
    const by = box.y;
    const bw = box.width;
    const bh = box.height;
    const rot = ((page.getRotation().angle % 360) + 360) % 360;
    const nowDate = PDFString.fromDate(new Date());

    if (ann.type === 'highlight') {
      if (!Array.isArray(ann.rects) || ann.rects.length === 0) {
        throw new Error(`Highlight annotation at index ${idx} must contain at least one rectangle.`);
      }

      const rgbColor = parseColorRgb01(ann.color, [0.99, 0.88, 0.28]);
      const opacity = Math.max(0.1, Math.min(0.85, typeof ann.opacity === 'number' && Number.isFinite(ann.opacity) ? ann.opacity : 0.36));
      const mappedRects = ann.rects.map((r) => normalizedRectToPdfQuadAndBounds(bx, by, bw, bh, rot, r));

      const minX = Math.min(...mappedRects.map((m) => m.x1));
      const minY = Math.min(...mappedRects.map((m) => m.y1));
      const maxX = Math.max(...mappedRects.map((m) => m.x2));
      const maxY = Math.max(...mappedRects.map((m) => m.y2));
      const bboxW = Math.max(1, maxX - minX);
      const bboxH = Math.max(1, maxY - minY);

      const allQuads: number[] = [];
      const drawRectOps: string[] = [];
      for (const m of mappedRects) {
        allQuads.push(...m.quadPoints);
        const lx = (m.x1 - minX).toFixed(2);
        const ly = (m.y1 - minY).toFixed(2);
        const lw = Math.max(1, m.x2 - m.x1).toFixed(2);
        const lh = Math.max(1, m.y2 - m.y1).toFixed(2);
        drawRectOps.push(`${lx} ${ly} ${lw} ${lh} re f`);
      }

      const gsDict = pdfDoc.context.obj({
        Type: 'ExtGState',
        ca: opacity,
        CA: opacity,
        BM: 'Multiply',
      });
      const gsRef = pdfDoc.context.register(gsDict);
      const apResources = pdfDoc.context.obj({
        ExtGState: { GS0: gsRef },
      });

      const ops = `q /GS0 gs ${rgbColor[0].toFixed(3)} ${rgbColor[1].toFixed(3)} ${rgbColor[2].toFixed(3)} rg ${drawRectOps.join(' ')} Q`;
      const apStream = pdfDoc.context.flateStream(ops, {
        Type: 'XObject',
        Subtype: 'Form',
        BBox: [0, 0, bboxW, bboxH],
        Resources: apResources,
      });
      const apRef = pdfDoc.context.register(apStream);

      const contentsText = [ann.comment?.trim(), ann.quotedText?.trim() ? `"${ann.quotedText.trim()}"` : '']
        .filter(Boolean)
        .join(' — ') || 'Highlighted text';

      const hlDict = pdfDoc.context.obj({
        Type: 'Annot',
        Subtype: 'Highlight',
        Rect: [minX, minY, maxX, maxY],
        QuadPoints: allQuads,
        C: rgbColor,
        CA: opacity,
        F: 4,
        T: PDFHexString.fromText((ann.author || 'HTML2PDF Studio').slice(0, 120)),
        Contents: PDFHexString.fromText(contentsText.slice(0, 4000)),
        M: nowDate,
        AP: { N: apRef },
      });

      const ref = pdfDoc.context.register(hlDict);
      const list = newAnnotsByPage.get(pageIdx) || [];
      list.push(ref);
      newAnnotsByPage.set(pageIdx, list);
      highlightCount++;
    } else {
      // Sticky Note (/Subtype /Text)
      const noteText = (ann.text || '').trim();
      if (!noteText) {
        throw new Error(`Sticky note at index ${idx} must include non-empty text.`);
      }

      const rgbColor = parseColorRgb01(ann.color, [0.99, 0.88, 0.28]);
      const [px, py] = normalizedPointToRawPdf(bx, by, bw, bh, rot, ann.xNorm, ann.yNorm);
      const iconSize = 22;
      const half = iconSize / 2;
      const rx1 = Math.max(bx, Math.min(bx + bw - iconSize, px - half));
      const ry1 = Math.max(by, Math.min(by + bh - iconSize, py - half));
      const rx2 = rx1 + iconSize;
      const ry2 = ry1 + iconSize;

      const ops = buildStickyNoteAppearanceOps(iconSize, iconSize, rgbColor, rot);
      const apStream = pdfDoc.context.flateStream(ops, {
        Type: 'XObject',
        Subtype: 'Form',
        BBox: [0, 0, iconSize, iconSize],
        Resources: {},
      });
      const apRef = pdfDoc.context.register(apStream);

      const noteDict = pdfDoc.context.obj({
        Type: 'Annot',
        Subtype: 'Text',
        Rect: [rx1, ry1, rx2, ry2],
        C: rgbColor,
        F: 4,
        Name: 'Comment',
        Open: false,
        T: PDFHexString.fromText((ann.author || 'HTML2PDF Studio').slice(0, 120)),
        Contents: PDFHexString.fromText(noteText.slice(0, 8000)),
        M: nowDate,
        AP: { N: apRef },
      });

      const ref = pdfDoc.context.register(noteDict);
      const list = newAnnotsByPage.get(pageIdx) || [];
      list.push(ref);
      newAnnotsByPage.set(pageIdx, list);
      stickyNoteCount++;
    }
  }

  // Append newly created annotations while preserving any existing page /Annots
  for (const [pageIdx, refs] of newAnnotsByPage.entries()) {
    const page = pages[pageIdx];
    const existingAnnots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (existingAnnots) {
      for (const ref of refs) {
        existingAnnots.push(ref);
      }
    } else {
      page.node.set(PDFName.of('Annots'), pdfDoc.context.obj(refs));
    }
  }

  // Bake absolute positioned Overlay Editor layers (text, stamps, signatures)
  if (overlayList.length > 0) {
    overlayCount = await drawOverlayLayersOnPdfDoc(pdfDoc, overlayList);
  }

  pdfDoc.setModificationDate(new Date());
  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const bakedBytes = await pdfDoc.save();
  const pdfBuffer = Buffer.from(bakedBytes);

  let pageTexts: PdfPageText[] | undefined = undefined;
  try {
    const { text } = await extractText(new Uint8Array(pdfBuffer));
    if (Array.isArray(text)) {
      pageTexts = text.map((t, i) => ({ pageNumber: i + 1, text: t || '' }));
    } else if (typeof text === 'string') {
      pageTexts = [{ pageNumber: 1, text }];
    }
  } catch (textErr) {
    console.warn('[AnnotatePDF] Text extraction skipped:', textErr);
  }

  const rawBase = safeSourceName.replace(/\.pdf$/i, '').replace(/_annotated_[0-9T-]+Z_[a-f0-9]+$/i, '');
  const baseSlug = sanitizePdfBaseName(options.outputFileName || `${rawBase}_annotated`, 'annotated');
  const shortId = crypto.randomUUID().slice(0, 8);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outFileName = `${baseSlug}_${timestamp}_${shortId}.pdf`;
  const pdfPath = path.join(OUTPUT_DIR, outFileName);

  await fs.writeFile(pdfPath, pdfBuffer);
  const durationMs = Date.now() - startTime;

  console.log(
    `[AnnotatePDF] Baked ${stickyNoteCount} sticky note(s), ${highlightCount} highlight(s), and ${overlayCount} overlay layer(s) into ${outFileName} in ${durationMs}ms`
  );

  return {
    sourceFileName: safeSourceName,
    annotationCount: stickyNoteCount + highlightCount,
    stickyNoteCount,
    highlightCount,
    overlayCount,
    pdfPath,
    fileName: outFileName,
    pages: pageCount,
    fileSize: pdfBuffer.length,
    durationMs,
    downloadUrl: `/api/download/${outFileName}`,
    metadata: {
      title: pdfDoc.getTitle() || undefined,
      author: pdfDoc.getAuthor() || undefined,
      subject: pdfDoc.getSubject() || undefined,
      keywords: pdfDoc.getKeywords() || undefined,
      creator: pdfDoc.getCreator() || undefined,
      producer: pdfDoc.getProducer() || undefined,
    },
    pageMetrics,
    pageTexts,
  };
}

export interface CropPdfOptions {
  rect: NormalizedRect;
  pageNumber?: number;
  applyToAll?: boolean;
  outputFileName?: string;
}

export interface CropPdfResult extends ConvertResult {
  sourceFileName: string;
  croppedPagesCount: number;
  appliedPages: number[];
}

/**
 * Crops the MediaBox and CropBox of one or all pages in a generated PDF stored in OUTPUT_DIR
 * using normalized [0..1] visual page coordinates (accounting for page rotation and existing CropBox).
 */
export async function cropPdfPages(
  sourceFileName: string,
  options: CropPdfOptions
): Promise<CropPdfResult> {
  const startTime = Date.now();
  const safeSourceName = path.basename((sourceFileName || '').trim());
  if (!safeSourceName) {
    throw new Error('Source PDF fileName is required.');
  }

  if (!options || !options.rect) {
    throw new Error('Crop rectangle coordinates are required.');
  }

  const rx = clamp01(Math.min(0.95, Number(options.rect.xNorm)));
  const ry = clamp01(Math.min(0.95, Number(options.rect.yNorm)));
  const rw = Math.max(
    0.05,
    Math.min(1 - rx, Number.isFinite(Number(options.rect.widthNorm)) ? Number(options.rect.widthNorm) : 1 - rx)
  );
  const rh = Math.max(
    0.05,
    Math.min(1 - ry, Number.isFinite(Number(options.rect.heightNorm)) ? Number(options.rect.heightNorm) : 1 - ry)
  );

  const sourcePath = path.join(OUTPUT_DIR, safeSourceName);
  let buf: Buffer;
  try {
    buf = await fs.readFile(sourcePath);
  } catch {
    throw new Error(`Source PDF "${safeSourceName}" was not found.`);
  }

  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const pageCount = pages.length;

  const applyToAll = Boolean(options.applyToAll);
  const targetIndices: number[] = [];

  if (applyToAll) {
    for (let i = 0; i < pageCount; i++) {
      targetIndices.push(i);
    }
  } else {
    const pageNum = Number(options.pageNumber ?? 1);
    if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > pageCount) {
      throw new Error(`Invalid pageNumber ${options.pageNumber} (PDF has ${pageCount} pages).`);
    }
    targetIndices.push(pageNum - 1);
  }

  const normRect: NormalizedRect = {
    xNorm: rx,
    yNorm: ry,
    widthNorm: rw,
    heightNorm: rh,
  };

  for (const pageIdx of targetIndices) {
    const page = pages[pageIdx];
    const box = page.getCropBox() || page.getMediaBox();
    const rot = ((page.getRotation().angle % 360) + 360) % 360;
    const bounds = normalizedRectToPdfQuadAndBounds(
      box.x,
      box.y,
      box.width,
      box.height,
      rot,
      normRect
    );

    const cropX = Math.round(bounds.x1 * 100) / 100;
    const cropY = Math.round(bounds.y1 * 100) / 100;
    const cropW = Math.max(12, Math.round((bounds.x2 - bounds.x1) * 100) / 100);
    const cropH = Math.max(12, Math.round((bounds.y2 - bounds.y1) * 100) / 100);

    page.setMediaBox(cropX, cropY, cropW, cropH);
    page.setCropBox(cropX, cropY, cropW, cropH);
    if (page.node.has(PDFName.of('TrimBox'))) {
      page.setTrimBox(cropX, cropY, cropW, cropH);
    }
    if (page.node.has(PDFName.of('BleedBox'))) {
      page.setBleedBox(cropX, cropY, cropW, cropH);
    }
    if (page.node.has(PDFName.of('ArtBox'))) {
      page.setArtBox(cropX, cropY, cropW, cropH);
    }
  }

  pdfDoc.setModificationDate(new Date());
  const pageMetrics = extractPageMetricsFromDoc(pdfDoc);
  const croppedBytes = await pdfDoc.save();
  const pdfBuffer = Buffer.from(croppedBytes);

  let pageTexts: PdfPageText[] | undefined = undefined;
  try {
    const { text } = await extractText(new Uint8Array(pdfBuffer));
    if (Array.isArray(text)) {
      pageTexts = text.map((t, i) => ({ pageNumber: i + 1, text: t || '' }));
    } else if (typeof text === 'string') {
      pageTexts = [{ pageNumber: 1, text }];
    }
  } catch (textErr) {
    console.warn('[CropPDF] Text extraction skipped:', textErr);
  }

  const rawBase = safeSourceName
    .replace(/\.pdf$/i, '')
    .replace(/_(cropped|annotated)_[0-9T-]+Z_[a-f0-9]+$/i, '');
  const baseSlug = sanitizePdfBaseName(options.outputFileName || `${rawBase}_cropped`, 'cropped');
  const shortId = crypto.randomUUID().slice(0, 8);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outFileName = `${baseSlug}_${timestamp}_${shortId}.pdf`;
  const pdfPath = path.join(OUTPUT_DIR, outFileName);

  await fs.writeFile(pdfPath, pdfBuffer);
  const durationMs = Date.now() - startTime;
  const appliedPages = targetIndices.map((idx) => idx + 1);

  console.log(
    `[CropPDF] Cropped page(s) [${appliedPages.join(', ')}] of ${safeSourceName} -> ${outFileName} in ${durationMs}ms`
  );

  return {
    sourceFileName: safeSourceName,
    croppedPagesCount: appliedPages.length,
    appliedPages,
    pdfPath,
    fileName: outFileName,
    pages: pageCount,
    fileSize: pdfBuffer.length,
    durationMs,
    downloadUrl: `/api/download/${outFileName}`,
    metadata: {
      title: pdfDoc.getTitle() || undefined,
      author: pdfDoc.getAuthor() || undefined,
      subject: pdfDoc.getSubject() || undefined,
      keywords: pdfDoc.getKeywords() || undefined,
      creator: pdfDoc.getCreator() || undefined,
      producer: pdfDoc.getProducer() || undefined,
    },
    pageMetrics,
    pageTexts,
  };
}

export interface ReorderPdfOptions {
  outputFileName?: string;
}

export interface ReorderPdfResult extends ConvertResult {
  sourceFileName: string;
  originalOrder: number[];
  newOrder: number[];
}

/**
 * Re-arranges the order of pages in a generated PDF stored in OUTPUT_DIR.
 * Takes a 1-indexed array of page numbers (e.g. [2, 1, 3]) and produces a new PDF revision.
 */
export async function reorderPdfPages(
  sourceFileName: string,
  newPageOrder: number[],
  options: ReorderPdfOptions = {}
): Promise<ReorderPdfResult> {
  const startTime = Date.now();
  const safeSourceName = path.basename((sourceFileName || '').trim());
  if (!safeSourceName) {
    throw new Error('Source PDF fileName is required.');
  }

  if (!Array.isArray(newPageOrder) || newPageOrder.length === 0) {
    throw new Error('New page order must be a non-empty array of page numbers.');
  }

  const sourcePath = path.join(OUTPUT_DIR, safeSourceName);
  let sourceBuf: Buffer;
  try {
    sourceBuf = await fs.readFile(sourcePath);
  } catch {
    throw new Error(`Source PDF "${safeSourceName}" not found in output directory.`);
  }

  const sourceDoc = await PDFDocument.load(sourceBuf, { ignoreEncryption: true });
  const totalPages = sourceDoc.getPageCount();

  // Validate that all requested page numbers are valid 1-indexed integers
  const pageIndices: number[] = [];
  for (let i = 0; i < newPageOrder.length; i++) {
    const pageNum = newPageOrder[i];
    if (typeof pageNum !== 'number' || !Number.isInteger(pageNum) || pageNum < 1 || pageNum > totalPages) {
      throw new Error(
        `Invalid page number ${pageNum} at index ${i}. Document has ${totalPages} page(s) (valid range: 1..${totalPages}).`
      );
    }
    pageIndices.push(pageNum - 1);
  }

  const newDoc = await PDFDocument.create();
  const copiedPages = await newDoc.copyPages(sourceDoc, pageIndices);
  for (const page of copiedPages) {
    newDoc.addPage(page);
  }

  // Preserve metadata
  const originalTitle = sourceDoc.getTitle();
  if (originalTitle) newDoc.setTitle(originalTitle);
  const originalAuthor = sourceDoc.getAuthor();
  if (originalAuthor) newDoc.setAuthor(originalAuthor);
  const originalSubject = sourceDoc.getSubject();
  if (originalSubject) newDoc.setSubject(originalSubject);
  const originalKeywords = sourceDoc.getKeywords();
  if (originalKeywords) {
    newDoc.setKeywords(Array.isArray(originalKeywords) ? originalKeywords : [originalKeywords]);
  }
  newDoc.setProducer(sourceDoc.getProducer() || 'PDFForge Reorder Engine');
  newDoc.setModificationDate(new Date());

  const pageMetrics = extractPageMetricsFromDoc(newDoc);
  const reorderedBytes = await newDoc.save();
  const pdfBuffer = Buffer.from(reorderedBytes);

  let pageTexts: PdfPageText[] | undefined = undefined;
  try {
    const { text } = await extractText(new Uint8Array(pdfBuffer));
    if (Array.isArray(text)) {
      pageTexts = text.map((t, i) => ({ pageNumber: i + 1, text: t || '' }));
    } else if (typeof text === 'string') {
      pageTexts = [{ pageNumber: 1, text }];
    }
  } catch (textErr) {
    console.warn('[ReorderPDF] Text extraction skipped:', textErr);
  }

  const rawBase = safeSourceName
    .replace(/\.pdf$/i, '')
    .replace(/_(reordered|cropped|annotated)_[0-9T-]+Z_[a-f0-9]+$/i, '');
  const baseSlug = sanitizePdfBaseName(options.outputFileName || `${rawBase}_reordered`, 'reordered');
  const shortId = crypto.randomUUID().slice(0, 8);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outFileName = `${baseSlug}_${timestamp}_${shortId}.pdf`;
  const pdfPath = path.join(OUTPUT_DIR, outFileName);

  await fs.writeFile(pdfPath, pdfBuffer);
  const durationMs = Date.now() - startTime;

  console.log(
    `[ReorderPDF] Reordered ${safeSourceName} pages from [${Array.from({ length: totalPages }, (_, i) => i + 1).join(', ')}] -> [${newPageOrder.join(', ')}] into ${outFileName} in ${durationMs}ms`
  );

  return {
    sourceFileName: safeSourceName,
    originalOrder: Array.from({ length: totalPages }, (_, i) => i + 1),
    newOrder: newPageOrder,
    pdfPath,
    fileName: outFileName,
    pages: copiedPages.length,
    fileSize: pdfBuffer.length,
    durationMs,
    downloadUrl: `/api/download/${outFileName}`,
    metadata: {
      title: newDoc.getTitle() || undefined,
      author: newDoc.getAuthor() || undefined,
      subject: newDoc.getSubject() || undefined,
      keywords: newDoc.getKeywords() || undefined,
      creator: newDoc.getCreator() || undefined,
      producer: newDoc.getProducer() || undefined,
    },
    pageMetrics,
    pageTexts,
  };
}

export interface ExtractPdfOptions {
  pageNumbers?: number[];
  rangeExpression?: string;
  outputFileName?: string;
}

export interface ExtractPdfResult extends ConvertResult {
  sourceFileName: string;
  sourceTotalPages: number;
  extractedPages: number[];
  rangeLabel: string;
}

export function parsePageRangeExpression(expr: string, maxPages: number): number[] {
  const result: number[] = [];
  const seen = new Set<number>();
  const parts = String(expr || '').split(',');
  for (const raw of parts) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (trimmed.includes('-')) {
      const [startStr, endStr] = trimmed.split('-');
      const start = parseInt((startStr || '').trim(), 10);
      const end = parseInt((endStr || '').trim(), 10);
      if (!isNaN(start) && !isNaN(end) && start >= 1 && end >= start) {
        const clampedEnd = Math.min(maxPages, end);
        for (let i = start; i <= clampedEnd; i++) {
          if (!seen.has(i)) {
            seen.add(i);
            result.push(i);
          }
        }
      }
    } else {
      const val = parseInt(trimmed, 10);
      if (!isNaN(val) && val >= 1 && val <= maxPages && !seen.has(val)) {
        seen.add(val);
        result.push(val);
      }
    }
  }
  return result.sort((a, b) => a - b);
}

export function formatPageNumbersLabel(pages: number[]): string {
  if (!pages.length) return '';
  const sorted = Array.from(new Set(pages)).sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === prev + 1) {
      prev = sorted[i];
    } else {
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = sorted[i];
      prev = sorted[i];
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
  return ranges.join(', ');
}

/**
 * Extracts a selected set or range of pages from a generated PDF stored in OUTPUT_DIR
 * and writes a new standalone PDF document preserving metadata and page geometry.
 */
export async function extractPdfPages(
  sourceFileName: string,
  options: ExtractPdfOptions = {}
): Promise<ExtractPdfResult> {
  const startTime = Date.now();
  const safeSourceName = path.basename((sourceFileName || '').trim());
  if (!safeSourceName) {
    throw new Error('Source PDF fileName is required.');
  }

  const sourcePath = path.join(OUTPUT_DIR, safeSourceName);
  let sourceBuf: Buffer;
  try {
    sourceBuf = await fs.readFile(sourcePath);
  } catch {
    throw new Error(`Source PDF "${safeSourceName}" not found in output directory.`);
  }

  const sourceDoc = await PDFDocument.load(sourceBuf, { ignoreEncryption: true });
  const totalPages = sourceDoc.getPageCount();

  let targetPages: number[] = [];
  if (Array.isArray(options.pageNumbers) && options.pageNumbers.length > 0) {
    const seen = new Set<number>();
    for (let i = 0; i < options.pageNumbers.length; i++) {
      const pageNum = options.pageNumbers[i];
      if (typeof pageNum !== 'number' || !Number.isInteger(pageNum) || pageNum < 1 || pageNum > totalPages) {
        throw new Error(
          `Invalid page number ${pageNum} at index ${i}. Document has ${totalPages} page(s) (valid range: 1..${totalPages}).`
        );
      }
      if (!seen.has(pageNum)) {
        seen.add(pageNum);
        targetPages.push(pageNum);
      }
    }
    targetPages.sort((a, b) => a - b);
  } else if (options.rangeExpression && options.rangeExpression.trim()) {
    targetPages = parsePageRangeExpression(options.rangeExpression, totalPages);
  }

  if (targetPages.length === 0) {
    throw new Error(`Please select at least one valid page between 1 and ${totalPages} to extract.`);
  }

  const pageIndices = targetPages.map((p) => p - 1);
  const newDoc = await PDFDocument.create();
  const copiedPages = await newDoc.copyPages(sourceDoc, pageIndices);
  for (const page of copiedPages) {
    newDoc.addPage(page);
  }

  const originalTitle = sourceDoc.getTitle();
  if (originalTitle) newDoc.setTitle(originalTitle);
  const originalAuthor = sourceDoc.getAuthor();
  if (originalAuthor) newDoc.setAuthor(originalAuthor);
  const originalSubject = sourceDoc.getSubject();
  if (originalSubject) newDoc.setSubject(originalSubject);
  const originalKeywords = sourceDoc.getKeywords();
  if (originalKeywords) {
    newDoc.setKeywords(Array.isArray(originalKeywords) ? originalKeywords : [originalKeywords]);
  }
  newDoc.setProducer(sourceDoc.getProducer() || 'HTML2PDF Studio Extractor');
  newDoc.setModificationDate(new Date());

  const pageMetrics = extractPageMetricsFromDoc(newDoc);
  const extractedBytes = await newDoc.save();
  const pdfBuffer = Buffer.from(extractedBytes);

  let pageTexts: PdfPageText[] | undefined = undefined;
  try {
    const { text } = await extractText(new Uint8Array(pdfBuffer));
    if (Array.isArray(text)) {
      pageTexts = text.map((t, i) => ({ pageNumber: i + 1, text: t || '' }));
    } else if (typeof text === 'string') {
      pageTexts = [{ pageNumber: 1, text }];
    }
  } catch (textErr) {
    console.warn('[ExtractPages] Text extraction skipped:', textErr);
  }

  const rangeLabel = formatPageNumbersLabel(targetPages);
  const rangeSlug = rangeLabel.replace(/[^0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
  const rawBase = safeSourceName
    .replace(/\.pdf$/i, '')
    .replace(/_(reordered|cropped|annotated|extracted(?:_p[0-9-]+)?)_[0-9T-]+Z_[a-f0-9]+$/i, '');
  const defaultSlug = `${rawBase}_extracted${rangeSlug ? `_p${rangeSlug}` : ''}`;
  const baseSlug = sanitizePdfBaseName(options.outputFileName || defaultSlug, 'extracted');
  const shortId = crypto.randomUUID().slice(0, 8);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const outFileName = `${baseSlug}_${timestamp}_${shortId}.pdf`;
  const pdfPath = path.join(OUTPUT_DIR, outFileName);

  await fs.writeFile(pdfPath, pdfBuffer);
  const durationMs = Date.now() - startTime;

  console.log(
    `[ExtractPages] Extracted pages [${rangeLabel}] (${copiedPages.length} of ${totalPages}) from ${safeSourceName} -> ${outFileName} in ${durationMs}ms`
  );

  return {
    sourceFileName: safeSourceName,
    sourceTotalPages: totalPages,
    extractedPages: targetPages,
    rangeLabel,
    pdfPath,
    fileName: outFileName,
    pages: copiedPages.length,
    fileSize: pdfBuffer.length,
    durationMs,
    downloadUrl: `/api/download/${outFileName}`,
    metadata: {
      title: newDoc.getTitle() || undefined,
      author: newDoc.getAuthor() || undefined,
      subject: newDoc.getSubject() || undefined,
      keywords: newDoc.getKeywords() || undefined,
      creator: newDoc.getCreator() || undefined,
      producer: newDoc.getProducer() || undefined,
    },
    pageMetrics,
    pageTexts,
  };
}

export interface SplitPdfPartInput {
  name: string;
  pageNumbers: number[]; // 1-indexed page numbers
}

export interface SplitPdfOutputItem {
  fileName: string;
  pdfPath: string;
  downloadUrl: string;
  pages: number;
  fileSize: number;
  fileSizeFormatted: string;
  label: string;
  pageRangeLabel: string;
  pageMetrics?: PdfPageMetric[];
}

export interface SplitPdfResult {
  sourceFileName: string;
  sourceTotalPages: number;
  parts: SplitPdfOutputItem[];
  zipFileName?: string;
  zipDownloadUrl?: string;
}

export interface ChapterHeadingMatch {
  title: string;
  pageNumber: number;
  level: number;
  snippet?: string;
}

/**
 * Analyzes searchable text across pages of a generated PDF to detect likely chapter/section headings.
 * Matches patterns like "Chapter 1", "Section A", "1. Introduction", all-caps lines, or bold titles.
 */
export async function analyzePdfChapters(fileName: string): Promise<ChapterHeadingMatch[]> {
  const safeName = path.basename(fileName.trim());
  const pageTexts = await extractPdfText(safeName);
  const headings: ChapterHeadingMatch[] = [];
  const seenTitles = new Set<string>();

  const headingPatterns = [
    /^(?:chapter|part|module|unit|section|appendix)\s+([0-9ivxlcdm]+|[a-z])[\s:.\-–—]+(.+)$/i,
    /^(?:chapter|part|module|unit|section|appendix)\s+([0-9ivxlcdm]+|[a-z])$/i,
    /^([0-9]{1,2}(?:\.[0-9]{1,2}){0,2})\s+([A-Z][A-Za-z0-9\s,.'"-]{2,60})$/,
    /^([A-Z0-9\s&,.'"-]{4,50})$/,
  ];

  for (const pt of pageTexts) {
    const rawLines = pt.text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 3 && l.length <= 80);

    for (let lineIdx = 0; lineIdx < Math.min(rawLines.length, 6); lineIdx++) {
      const line = rawLines[lineIdx];

      // Skip common non-heading lines (e.g. Page numbers, URLs, dates, single digits)
      if (/^(?:page\s+\d+|\d+\s+of\s+\d+|https?:\/\/|\d{1,4}[-/]\d{1,2}[-/]\d{1,4})/i.test(line)) {
        continue;
      }

      let matchedTitle: string | null = null;
      let level = 1;

      for (let pIdx = 0; pIdx < headingPatterns.length; pIdx++) {
        const pat = headingPatterns[pIdx];
        if (pat.test(line)) {
          matchedTitle = line;
          level = pIdx === 0 || pIdx === 1 ? 1 : pIdx === 2 ? 2 : 3;
          break;
        }
      }

      if (matchedTitle) {
        // Clean title
        const clean = matchedTitle.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
        const dedupeKey = `${clean.toLowerCase()}-${pt.pageNumber}`;
        if (!seenTitles.has(dedupeKey) && clean.length <= 60) {
          seenTitles.add(dedupeKey);
          headings.push({
            title: clean,
            pageNumber: pt.pageNumber,
            level,
            snippet: line,
          });
          break; // Take the primary heading per page start
        }
      }
    }
  }

  return headings;
}

/**
 * Splits a generated PDF into individual files based on custom page ranges or chapter boundaries.
 * Generates an optional ZIP archive containing all split parts.
 */
export async function splitPdfDocument(
  sourceFileName: string,
  parts: SplitPdfPartInput[],
  options: { createZip?: boolean; baseName?: string } = {}
): Promise<SplitPdfResult> {
  const safeSourceName = path.basename((sourceFileName || '').trim());
  if (!safeSourceName) {
    throw new Error('Source PDF fileName is required.');
  }

  if (!Array.isArray(parts) || parts.length === 0) {
    throw new Error('At least one split part definition is required.');
  }

  const sourcePath = path.join(OUTPUT_DIR, safeSourceName);
  let sourceBuf: Buffer;
  try {
    sourceBuf = await fs.readFile(sourcePath);
  } catch {
    throw new Error(`Source PDF "${safeSourceName}" not found in output directory.`);
  }

  const sourceDoc = await PDFDocument.load(sourceBuf, { ignoreEncryption: true });
  const totalPages = sourceDoc.getPageCount();

  const outputParts: SplitPdfOutputItem[] = [];
  const baseSlug = sanitizePdfBaseName(
    options.baseName || safeSourceName.replace(/\.pdf$/i, ''),
    'split'
  );
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const sessionShortId = crypto.randomUUID().slice(0, 6);

  const zip = options.createZip !== false ? new AdmZip() : null;

  for (let partIdx = 0; partIdx < parts.length; partIdx++) {
    const part = parts[partIdx];
    const rawPages = Array.isArray(part.pageNumbers) ? part.pageNumbers : [];

    // Filter valid, deduplicated 1-indexed pages
    const uniquePageNums = Array.from(new Set(rawPages))
      .filter((n) => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= totalPages)
      .sort((a, b) => a - b);

    if (uniquePageNums.length === 0) {
      continue;
    }

    const newDoc = await PDFDocument.create();
    const zeroIndexedIndices = uniquePageNums.map((p) => p - 1);
    const copiedPages = await newDoc.copyPages(sourceDoc, zeroIndexedIndices);
    for (const page of copiedPages) {
      newDoc.addPage(page);
    }

    const partLabel = (part.name || `Part_${partIdx + 1}`).trim();
    newDoc.setTitle(`${partLabel} - ${safeSourceName}`);
    newDoc.setProducer('HTML2PDF Studio Splitter');
    newDoc.setModificationDate(new Date());

    const partBytes = await newDoc.save();
    const partBuffer = Buffer.from(partBytes);

    const safePartLabel = sanitizePdfBaseName(partLabel, `part_${partIdx + 1}`);
    const outFileName = `${baseSlug}_${safePartLabel}_${timestamp}_${sessionShortId}.pdf`;
    const outFilePath = path.join(OUTPUT_DIR, outFileName);

    await fs.writeFile(outFilePath, partBuffer);

    const kb = (partBuffer.length / 1024).toFixed(1);
    const pageRangeLabel =
      uniquePageNums.length === 1
        ? `Page ${uniquePageNums[0]}`
        : uniquePageNums[uniquePageNums.length - 1] - uniquePageNums[0] + 1 === uniquePageNums.length
        ? `Pages ${uniquePageNums[0]}-${uniquePageNums[uniquePageNums.length - 1]}`
        : `Pages ${uniquePageNums.join(', ')}`;

    const partMetrics = extractPageMetricsFromDoc(newDoc);

    const item: SplitPdfOutputItem = {
      fileName: outFileName,
      pdfPath: outFilePath,
      downloadUrl: `/api/download/${outFileName}`,
      pages: uniquePageNums.length,
      fileSize: partBuffer.length,
      fileSizeFormatted: `${kb} KB`,
      label: partLabel,
      pageRangeLabel,
      pageMetrics: partMetrics,
    };

    outputParts.push(item);

    if (zip) {
      const zipEntryName = `${safePartLabel}.pdf`;
      zip.addFile(zipEntryName, partBuffer);
    }
  }

  if (outputParts.length === 0) {
    throw new Error('No valid pages found for the requested split parts.');
  }

  let zipFileName: string | undefined = undefined;
  let zipDownloadUrl: string | undefined = undefined;

  if (zip) {
    zipFileName = `${baseSlug}_split_bundle_${timestamp}_${sessionShortId}.zip`;
    const zipPath = path.join(OUTPUT_DIR, zipFileName);
    const zipBuf = zip.toBuffer();
    await fs.writeFile(zipPath, zipBuf);
    zipDownloadUrl = `/api/download/${zipFileName}`;
  }

  return {
    sourceFileName: safeSourceName,
    sourceTotalPages: totalPages,
    parts: outputParts,
    zipFileName,
    zipDownloadUrl,
  };
}

/**
 * Draws absolute-positioned Text, Image Stamp, and Signature overlay layers onto a PDFDocument.
 */
export async function drawOverlayLayersOnPdfDoc(
  pdfDoc: PDFDocument,
  overlays: PdfOverlayLayerInput[]
): Promise<number> {
  const pages = pdfDoc.getPages();
  const pageCount = pages.length;
  let count = 0;

  let fontReg: Awaited<ReturnType<typeof pdfDoc.embedFont>> | null = null;
  let fontBold: Awaited<ReturnType<typeof pdfDoc.embedFont>> | null = null;

  for (let idx = 0; idx < overlays.length; idx++) {
    const layer = overlays[idx];
    const pageNum = Number(layer.pageNumber);
    if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > pageCount) {
      throw new Error(`Overlay layer at index ${idx} references invalid pageNumber ${layer.pageNumber}.`);
    }

    const page = pages[pageNum - 1];
    const box = page.getCropBox() || page.getMediaBox();
    const bx = box.x;
    const by = box.y;
    const bw = box.width;
    const bh = box.height;
    const pageRot = ((page.getRotation().angle % 360) + 360) % 360;
    const visW = pageRot === 90 || pageRot === 270 ? bh : bw;
    const visH = pageRot === 90 || pageRot === 270 ? bw : bh;

    const xNorm = clamp01(layer.xNorm);
    const yNorm = clamp01(layer.yNorm);
    const wNorm = Math.max(0.02, Math.min(1, Number.isFinite(layer.widthNorm) ? layer.widthNorm : 0.25));
    const hNorm = Math.max(0.02, Math.min(1, Number.isFinite(layer.heightNorm) ? layer.heightNorm : 0.1));
    const layerRot = Number.isFinite(Number(layer.rotation)) ? Number(layer.rotation) : 0;
    const opacity = Math.max(0.05, Math.min(1, Number.isFinite(Number(layer.opacity)) ? Number(layer.opacity) : 1));

    const wPt = wNorm * visW;
    const hPt = hNorm * visH;
    const vcxNorm = clamp01(xNorm + wNorm / 2);
    const vcyNorm = clamp01(yNorm + hNorm / 2);
    const [cx, cy] = normalizedPointToRawPdf(bx, by, bw, bh, pageRot, vcxNorm, vcyNorm);

    const pdfAngleDeg = pageRot - layerRot;
    const alpha = (pdfAngleDeg * Math.PI) / 180;
    const cosA = Math.cos(alpha);
    const sinA = Math.sin(alpha);
    const rx = cx - (wPt / 2) * cosA + (hPt / 2) * sinA;
    const ry = cy - (wPt / 2) * sinA - (hPt / 2) * cosA;

    if (layer.type === 'text') {
      const textStr = (layer.text || '').trim();
      if (!textStr) continue;

      if (!fontReg) fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
      if (!fontBold) fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
      const font = layer.bold !== false ? fontBold : fontReg;

      if (layer.backgroundColor || layer.borderColor) {
        const bgRgb = layer.backgroundColor ? parseColorRgb01(layer.backgroundColor, [1, 1, 1]) : undefined;
        const borderRgb = layer.borderColor ? parseColorRgb01(layer.borderColor, [0.15, 0.39, 0.92]) : undefined;
        page.drawRectangle({
          x: rx,
          y: ry,
          width: wPt,
          height: hPt,
          color: bgRgb ? rgb(bgRgb[0], bgRgb[1], bgRgb[2]) : undefined,
          borderColor: borderRgb ? rgb(borderRgb[0], borderRgb[1], borderRgb[2]) : undefined,
          borderWidth: borderRgb ? 1.5 : 0,
          opacity: bgRgb ? opacity * 0.92 : 0,
          borderOpacity: borderRgb ? opacity : 0,
          rotate: degrees(pdfAngleDeg),
        });
      }

      const [tr, tg, tb] = parseColorRgb01(layer.color, [0.06, 0.09, 0.16]);
      const baseFontSize = Math.max(8, Math.min(72, Number(layer.fontSizePt) || 18));
      const lines = textStr.split(/\r?\n/).filter(Boolean);
      const lineHeight = baseFontSize * 1.25;
      const totalTextHeight = lines.length * lineHeight;

      for (let li = 0; li < lines.length; li++) {
        const line = lines[li];
        const textWidth = font.widthOfTextAtSize(line, baseFontSize);
        // Center line inside box in local rotated coordinates
        const localX = Math.max(4, (wPt - textWidth) / 2);
        const localY = hPt / 2 + totalTextHeight / 2 - (li + 0.82) * lineHeight;
        const tx = rx + localX * cosA - localY * sinA;
        const ty = ry + localX * sinA + localY * cosA;
        page.drawText(line, {
          x: tx,
          y: ty,
          size: baseFontSize,
          font,
          color: rgb(tr, tg, tb),
          opacity,
          rotate: degrees(pdfAngleDeg),
        });
      }
      count++;
    } else {
      const dataUrl = (layer.imageDataUrl || '').trim();
      const match = dataUrl.match(/^data:(image\/(?:png|jpe?g));base64,(.+)$/i);
      if (!match) {
        throw new Error(
          `Overlay layer at index ${idx} (${layer.type}) must provide a PNG or JPEG base64 data URL.`
        );
      }
      const mime = match[1].toLowerCase();
      const imgBytes = Buffer.from(match[2], 'base64');
      const embeddedImg = mime.includes('png')
        ? await pdfDoc.embedPng(imgBytes)
        : await pdfDoc.embedJpg(imgBytes);

      page.drawImage(embeddedImg, {
        x: rx,
        y: ry,
        width: wPt,
        height: hPt,
        opacity,
        rotate: degrees(pdfAngleDeg),
      });
      count++;
    }
  }

  return count;
}

export interface InspectedPdfAnnotation {
  pageNumber: number;
  subtype: string;
  title?: string;
  contents?: string;
  rect?: number[];
  hasAppearance: boolean;
}

/**
 * Reads embedded PDF annotations (/Annots) across all pages of a PDF in OUTPUT_DIR.
 */
export async function inspectPdfAnnotations(fileName: string): Promise<InspectedPdfAnnotation[]> {
  const safeName = path.basename(fileName);
  const fullPath = path.join(OUTPUT_DIR, safeName);
  const buf = await fs.readFile(fullPath);
  const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();
  const result: InspectedPdfAnnotation[] = [];

  for (let i = 0; i < pages.length; i++) {
    const annots = pages[i].node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (!annots) continue;

    for (let j = 0; j < annots.size(); j++) {
      const dict = annots.lookupMaybe(j, PDFDict);
      if (!dict) continue;
      const subtypeObj = dict.get(PDFName.of('Subtype'));
      const subtype = subtypeObj instanceof PDFName ? subtypeObj.decodeText() : String(subtypeObj || 'Unknown');
      const contentsObj = dict.get(PDFName.of('Contents'));
      const titleObj = dict.get(PDFName.of('T'));
      const rectObj = dict.lookupMaybe(PDFName.of('Rect'), PDFArray);
      const apObj = dict.get(PDFName.of('AP'));

      const decodePdfText = (obj: unknown): string | undefined => {
        if (obj instanceof PDFHexString || obj instanceof PDFString) {
          return obj.decodeText();
        }
        return undefined;
      };

      const rect = rectObj
        ? Array.from({ length: rectObj.size() }, (_, k) => Number(rectObj.get(k)?.toString() || 0))
        : undefined;

      result.push({
        pageNumber: i + 1,
        subtype,
        title: decodePdfText(titleObj),
        contents: decodePdfText(contentsObj),
        rect,
        hasAppearance: Boolean(apObj),
      });
    }
  }

  return result;
}

/**
 * Renders a crisp vector QR code (with optional label and clickable PDF /URI Link annotation)
 * onto the selected pages of a PDFDocument, respecting page rotation and CropBox.
 */
export async function embedQrCodeOnPdfDoc(pdfDoc: PDFDocument, qrOpts: QrCodeOptions): Promise<void> {
  const content = (qrOpts.content || '').trim();
  if (!content) return;

  const qrMatrix = QRCode.create(content, { errorCorrectionLevel: 'M' });
  const moduleCount = qrMatrix.modules.size;
  if (moduleCount <= 0) return;

  const MM_TO_PT = 72 / 25.4;
  const sizeMm = Math.max(8, Math.min(100, Number.isFinite(Number(qrOpts.sizeMm)) ? Number(qrOpts.sizeMm) : 24));
  const qrSizePt = sizeMm * MM_TO_PT;
  const quietPt = Math.max(3, qrSizePt * 0.08);
  const labelText = (qrOpts.label || '').trim().slice(0, 48);
  const labelBandPt = labelText ? 11 : 0;
  const cardW = qrSizePt + quietPt * 2;
  const cardH = qrSizePt + quietPt * 2 + labelBandPt;
  const edgePt = Math.max(0, Math.min(60, Number.isFinite(Number(qrOpts.marginMm)) ? Number(qrOpts.marginMm) : 10) * MM_TO_PT);

  const position: QrCodePosition = qrOpts.position || 'bottom-right';
  const pageScope = qrOpts.pages || 'all';
  const isUri = /^(https?:\/\/|mailto:)/i.test(content);
  const shouldAddLink = isUri && qrOpts.clickableLink !== false;

  const font = labelText ? await pdfDoc.embedFont(StandardFonts.Helvetica) : null;
  const allPages = pdfDoc.getPages();

  const targetIndices: number[] = [];
  if (pageScope === 'first') {
    if (allPages.length > 0) targetIndices.push(0);
  } else if (pageScope === 'last') {
    if (allPages.length > 0) targetIndices.push(allPages.length - 1);
  } else {
    for (let i = 0; i < allPages.length; i++) targetIndices.push(i);
  }

  for (const pageIdx of targetIndices) {
    const page = allPages[pageIdx];
    const box = page.getCropBox() || page.getMediaBox();
    const bx = box.x;
    const by = box.y;
    const bw = box.width;
    const bh = box.height;
    const rot = ((page.getRotation().angle % 360) + 360) % 360;

    const visW = rot === 90 || rot === 270 ? bh : bw;
    const visH = rot === 90 || rot === 270 ? bw : bh;

    let visX = Math.max(0, visW - edgePt - cardW);
    let visY = Math.max(0, visH - edgePt - cardH);

    if (position === 'top-left') {
      visX = Math.min(edgePt, Math.max(0, visW - cardW));
      visY = Math.min(edgePt, Math.max(0, visH - cardH));
    } else if (position === 'top-right') {
      visX = Math.max(0, visW - edgePt - cardW);
      visY = Math.min(edgePt, Math.max(0, visH - cardH));
    } else if (position === 'bottom-left') {
      visX = Math.min(edgePt, Math.max(0, visW - cardW));
      visY = Math.max(0, visH - edgePt - cardH);
    } else if (position === 'custom') {
      const unit = qrOpts.coordinateUnit || 'mm';
      const rawX = Number.isFinite(Number(qrOpts.x)) ? Number(qrOpts.x) : 15;
      const rawY = Number.isFinite(Number(qrOpts.y)) ? Number(qrOpts.y) : 15;
      const pxToPt = unit === '%' ? (rawX / 100) * visW : unit === 'px' ? rawX * 0.75 : rawX * MM_TO_PT;
      const pyToPt = unit === '%' ? (rawY / 100) * visH : unit === 'px' ? rawY * 0.75 : rawY * MM_TO_PT;
      visX = Math.max(0, Math.min(visW - cardW, pxToPt));
      visY = Math.max(0, Math.min(visH - cardH, pyToPt));
    }

    const visualRectToRaw = (vx: number, vy: number, vw: number, vh: number) => {
      const tl = normalizedPointToRawPdf(bx, by, bw, bh, rot, vx / visW, vy / visH);
      const br = normalizedPointToRawPdf(bx, by, bw, bh, rot, (vx + vw) / visW, (vy + vh) / visH);
      const minX = Math.min(tl[0], br[0]);
      const minY = Math.min(tl[1], br[1]);
      const maxX = Math.max(tl[0], br[0]);
      const maxY = Math.max(tl[1], br[1]);
      return {
        x: minX,
        y: minY,
        width: Math.max(0.2, maxX - minX),
        height: Math.max(0.2, maxY - minY),
        rect: [minX, minY, maxX, maxY] as [number, number, number, number],
      };
    };

    // 1. White quiet-zone card with subtle slate border
    const cardRaw = visualRectToRaw(visX, visY, cardW, cardH);
    page.drawRectangle({
      x: cardRaw.x,
      y: cardRaw.y,
      width: cardRaw.width,
      height: cardRaw.height,
      color: rgb(1, 1, 1),
      borderColor: rgb(0.82, 0.85, 0.9),
      borderWidth: 0.6,
    });

    // 2. Vector QR code dark modules
    const cellPt = qrSizePt / moduleCount;
    const darkColor = rgb(0.06, 0.09, 0.16);
    for (let row = 0; row < moduleCount; row++) {
      for (let col = 0; col < moduleCount; col++) {
        if (qrMatrix.modules.get(row, col)) {
          const modRaw = visualRectToRaw(
            visX + quietPt + col * cellPt,
            visY + quietPt + row * cellPt,
            cellPt + 0.04,
            cellPt + 0.04
          );
          page.drawRectangle({
            x: modRaw.x,
            y: modRaw.y,
            width: modRaw.width,
            height: modRaw.height,
            color: darkColor,
          });
        }
      }
    }

    // 3. Optional compact caption beneath QR code
    if (labelText && font) {
      const fontSize = 6.5;
      const maxChars = Math.max(8, Math.floor(qrSizePt / 3.4));
      const trimmedLabel = labelText.length > maxChars ? `${labelText.slice(0, maxChars - 1)}…` : labelText;
      const textWidth = font.widthOfTextAtSize(trimmedLabel, fontSize);
      const labelVisX = visX + Math.max(quietPt, (cardW - textWidth) / 2);
      const labelVisY = visY + cardH - 3.6;
      const [tx, ty] = normalizedPointToRawPdf(bx, by, bw, bh, rot, labelVisX / visW, labelVisY / visH);
      page.drawText(trimmedLabel, {
        x: tx,
        y: ty,
        size: fontSize,
        font,
        color: rgb(0.2, 0.25, 0.33),
        rotate: degrees(rot),
      });
    }

    // 4. Permanent clickable /URI Link annotation when content is a URL
    if (shouldAddLink) {
      const linkDict = pdfDoc.context.obj({
        Type: 'Annot',
        Subtype: 'Link',
        Rect: cardRaw.rect,
        Border: [0, 0, 0],
        F: 4,
        A: {
          Type: 'Action',
          S: 'URI',
          URI: PDFString.of(content),
        },
      });
      const linkRef = pdfDoc.context.register(linkDict);
      const existingAnnots = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
      if (existingAnnots) {
        existingAnnots.push(linkRef);
      } else {
        page.node.set(PDFName.of('Annots'), pdfDoc.context.obj([linkRef]));
      }
    }
  }

  console.log(
    `[Converter] Embedded vector QR code (${sizeMm}mm, pos=${position}, pages=${pageScope}, clickable=${shouldAddLink}) across ${targetIndices.length} page(s)`
  );
}

// ============================================================================
// PDF Preview Layout Analyzer & One-Click Optimization Suggestions
// ============================================================================

export interface LayoutOptimizationAction {
  type: 'page_range_rule' | 'custom_css' | 'update_options';
  rule?: {
    pages: string;
    action: PageRangeRuleAction;
  };
  cssSnippet?: string;
  selector?: string;
  optionPatch?: {
    orientation?: 'portrait' | 'landscape';
    marginPreset?: 'none' | 'normal' | 'minimal' | 'custom';
    scale?: number;
  };
}

export interface LayoutOptimizationSuggestion {
  id: string;
  category: 'orientation' | 'page-break' | 'overflow' | 'heading-orphan' | 'spacing';
  severity: 'high' | 'medium' | 'low';
  pageNumber: number;
  title: string;
  description: string;
  impactLabel: string;
  elementLabel?: string;
  action: LayoutOptimizationAction;
}

export interface LayoutAnalysisResult {
  analyzedAt: string;
  totalPages: number;
  suggestions: LayoutOptimizationSuggestion[];
  summary: {
    pagesAnalyzed: number;
    overflowCount: number;
    splitElementCount: number;
    orphanHeadingCount: number;
  };
}

function parseCssLengthToMm(val: string | number | undefined, fallbackMm: number): number {
  if (val === undefined || val === null || val === '') return fallbackMm;
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallbackMm;
  const trimmed = val.trim().toLowerCase();
  const m = /^(-?\d+(?:\.\d+)?)\s*(mm|cm|in|px|pt)?$/.exec(trimmed);
  if (!m) return fallbackMm;
  const num = parseFloat(m[1]);
  if (Number.isNaN(num)) return fallbackMm;
  const unit = m[2] || 'mm';
  switch (unit) {
    case 'mm':
      return num;
    case 'cm':
      return num * 10;
    case 'in':
      return num * 25.4;
    case 'pt':
      return (num * 25.4) / 72;
    case 'px':
      return (num * 25.4) / 96;
    default:
      return num;
  }
}

function resolvePageSizeMm(
  pageSize?: ConvertOptions['pageSize'],
  orientation: 'portrait' | 'landscape' = 'portrait'
): { widthMm: number; heightMm: number } {
  const STANDARD_MM: Record<string, [number, number]> = {
    A4: [210, 297],
    A3: [297, 420],
    A5: [148, 210],
    Letter: [215.9, 279.4],
    Legal: [215.9, 355.6],
    Tabloid: [279.4, 431.8],
    Executive: [184.15, 266.7],
  };

  let w = 210;
  let h = 297;
  if (typeof pageSize === 'string' && STANDARD_MM[pageSize]) {
    [w, h] = STANDARD_MM[pageSize];
  } else if (pageSize && typeof pageSize === 'object') {
    w = parseCssLengthToMm(pageSize.width, 210);
    h = parseCssLengthToMm(pageSize.height, 297);
  }

  return orientation === 'landscape'
    ? { widthMm: Math.max(w, h), heightMm: Math.min(w, h) }
    : { widthMm: Math.min(w, h), heightMm: Math.max(w, h) };
}

/**
 * Analyzes the rendered HTML & generated PDF metrics/text to suggest actionable,
 * one-click layout optimizations (e.g., rotating overflowing pages to landscape,
 * adding page-breaks before split images/tables, fixing orphan headings, or
 * eliminating sparse trailing pages).
 */
export async function analyzeLayoutOptimizations(
  source: ConvertSource,
  options: ConvertOptions = {},
  pdfFileName?: string
): Promise<LayoutAnalysisResult> {
  const hasSource = Boolean(source.html !== undefined || source.url || source.filePath);
  let pdfMetrics: PdfPageMetric[] = [];
  let pdfTexts: PdfPageText[] = [];

  if (pdfFileName && pdfFileName.trim()) {
    try {
      const safeName = path.basename(pdfFileName.trim());
      const pdfPath = path.join(OUTPUT_DIR, safeName);
      if (existsSync(pdfPath)) {
        const buf = await fs.readFile(pdfPath);
        const pdfDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
        pdfMetrics = extractPageMetricsFromDoc(pdfDoc);
        const extracted = await extractText(new Uint8Array(buf));
        if (Array.isArray(extracted.text)) {
          pdfTexts = extracted.text.map((t, idx) => ({ pageNumber: idx + 1, text: t || '' }));
        } else if (typeof extracted.text === 'string') {
          pdfTexts = [{ pageNumber: 1, text: extracted.text }];
        }
      }
    } catch (err) {
      console.warn('[LayoutAnalyzer] Could not inspect generated PDF metrics:', err);
    }
  }

  const baseOrientation = options.orientation === 'landscape' ? 'landscape' : 'portrait';
  const scale = options.scale ? Math.max(0.1, Math.min(2.0, options.scale)) : 1.0;
  const hasHeaderOrFooter = Boolean(
    options.displayHeaderFooter ||
      (options.headerTemplate && options.headerTemplate.trim()) ||
      (options.footerTemplate && options.footerTemplate.trim())
  );
  const normMargins = normalizeMargins(options.margins, hasHeaderOrFooter);
  const mTopMm = parseCssLengthToMm(normMargins.top, 10);
  const mBottomMm = parseCssLengthToMm(normMargins.bottom, 10);
  const mLeftMm = parseCssLengthToMm(normMargins.left, 10);
  const mRightMm = parseCssLengthToMm(normMargins.right, 10);

  const portraitDims = resolvePageSizeMm(options.pageSize, 'portrait');
  const landscapeDims = resolvePageSizeMm(options.pageSize, 'landscape');
  const activeDims = baseOrientation === 'landscape' ? landscapeDims : portraitDims;

  const MM_TO_PX = 96 / 25.4;
  const printableWidthPx = Math.max(200, ((activeDims.widthMm - mLeftMm - mRightMm) * MM_TO_PX) / scale);
  const printableHeightPx = Math.max(200, ((activeDims.heightMm - mTopMm - mBottomMm) * MM_TO_PX) / scale);
  const landscapePrintableWidthPx = Math.max(
    200,
    ((landscapeDims.widthMm - mLeftMm - mRightMm) * MM_TO_PX) / scale
  );

  // Determine per-page effective orientations from existing pageRangeRules + pdfMetrics
  const activeRules = Array.isArray(options.pageRangeRules)
    ? options.pageRangeRules.filter((r) => r && r.enabled !== false && r.pages?.trim())
    : [];
  const totalKnownPages = Math.max(pdfMetrics.length, pdfTexts.length, 1);
  const ruleLandscapePages = new Set<number>();
  const rulePortraitPages = new Set<number>();
  for (const r of activeRules) {
    const pages = parsePageIndicesList(r.pages, Math.max(totalKnownPages, 100));
    if (r.action === 'landscape') pages.forEach((p) => ruleLandscapePages.add(p));
    if (r.action === 'portrait') pages.forEach((p) => rulePortraitPages.add(p));
  }

  const pageOrientationMap: Record<number, 'portrait' | 'landscape'> = {};
  for (let p = 1; p <= Math.max(totalKnownPages, 30); p++) {
    const metric = pdfMetrics.find((m) => m.pageNumber === p);
    if (ruleLandscapePages.has(p)) {
      pageOrientationMap[p] = 'landscape';
    } else if (rulePortraitPages.has(p)) {
      pageOrientationMap[p] = 'portrait';
    } else if (metric) {
      pageOrientationMap[p] = metric.orientation;
    } else {
      pageOrientationMap[p] = baseOrientation;
    }
  }

  const suggestions: LayoutOptimizationSuggestion[] = [];
  let estimatedTotalPages = pdfMetrics.length || 1;
  let overflowCount = 0;
  let splitElementCount = 0;
  let orphanHeadingCount = 0;

  if (hasSource) {
    const { page, cleanup } = await createRenderPage({
      viewport: {
        width: Math.round(printableWidthPx),
        height: Math.round(printableHeightPx),
      },
      deviceScaleFactor: 1,
      emulateMedia: 'print',
    });

    try {
      if (source.url) {
        const targetUrl = resolveSourceUrl(source.url);
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 20000 });
      } else if (source.filePath) {
        const absPath = path.isAbsolute(source.filePath)
          ? source.filePath
          : path.resolve(process.cwd(), source.filePath);
        await page.goto(`file://${absPath}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
      } else if (source.html !== undefined) {
        await page.setContent(source.html, { waitUntil: 'domcontentloaded', timeout: 20000 });
      }

      try {
        await page.waitForLoadState('networkidle', { timeout: 4000 });
      } catch {}
      try {
        await page.evaluate(() => document.fonts.ready);
      } catch {}

      if (options.css && options.css.trim()) {
        await page.addStyleTag({ content: options.css });
      }
      if (options.toc && options.toc.enabled) {
        await generateAndInjectToc(page, options.toc, options.margins);
      }

      const evalParams = JSON.stringify({
        pWidth: printableWidthPx,
        pHeight: printableHeightPx,
        lWidth: landscapePrintableWidthPx,
        orientMap: pageOrientationMap,
      });

      const domFindings = await page.evaluate(`((params) => {
          const { pWidth, pHeight, lWidth, orientMap } = params;
          function buildUniqueSelector(el) {
            if (el.id && /^[A-Za-z_][A-Za-z0-9_-]*$/.test(el.id)) {
              const sel = '#' + el.id;
              if (document.querySelectorAll(sel).length === 1) return sel;
            }
            if (el.tagName === 'IMG') {
              const alt = el.getAttribute('alt');
              if (alt && !alt.includes('"')) {
                const sel = 'img[alt="' + alt + '"]';
                if (document.querySelectorAll(sel).length === 1) return sel;
              }
              const src = el.getAttribute('src');
              if (src && !src.startsWith('data:') && !src.includes('"') && src.length < 140) {
                const sel = 'img[src="' + src + '"]';
                if (document.querySelectorAll(sel).length === 1) return sel;
              }
            }
            const parts = [];
            let curr = el;
            while (curr && curr.nodeType === 1 && curr !== document.documentElement) {
              const tag = curr.tagName.toLowerCase();
              if (curr === document.body) {
                parts.unshift('body');
                break;
              }
              const parent = curr.parentElement;
              if (!parent) {
                parts.unshift(tag);
                break;
              }
              const siblings = Array.from(parent.children).filter((c) => c.tagName === curr.tagName);
              if (siblings.length === 1) {
                parts.unshift(tag);
              } else {
                parts.unshift(tag + ':nth-of-type(' + (siblings.indexOf(curr) + 1) + ')');
              }
              curr = parent;
            }
            return parts.join(' > ');
          }

          function describeElement(el, indexMap) {
            const tag = el.tagName.toLowerCase();
            indexMap[tag] = (indexMap[tag] || 0) + 1;
            const idx = indexMap[tag];
            if (tag === 'img') {
              const alt = (el.getAttribute('alt') || '').trim();
              if (alt) return 'image "' + alt.slice(0, 32) + '"';
              const title = (el.getAttribute('title') || '').trim();
              if (title) return 'image "' + title.slice(0, 32) + '"';
              const src = el.getAttribute('src') || '';
              if (src && !src.startsWith('data:')) {
                const base = (src.split('/').pop() || '').split('?')[0] || '';
                if (base) return 'image "' + base.slice(0, 28) + '"';
              }
              return 'Image #' + idx;
            }
            if (tag === 'table') {
              const capEl = el.querySelector('caption');
              const caption = capEl && capEl.textContent ? capEl.textContent.trim() : '';
              if (caption) return 'table "' + caption.slice(0, 30) + '"';
              const thEl = el.querySelector('th');
              const firstTh = thEl && thEl.textContent ? thEl.textContent.trim() : '';
              if (firstTh) return 'table (' + firstTh.slice(0, 24) + '…)';
              return 'Table #' + idx;
            }
            if (tag === 'figure') {
              const fcEl = el.querySelector('figcaption');
              const cap = fcEl && fcEl.textContent ? fcEl.textContent.trim() : '';
              if (cap) return 'figure "' + cap.slice(0, 30) + '"';
              return 'Figure #' + idx;
            }
            if (tag === 'svg' || tag === 'canvas') return 'chart/diagram #' + idx;
            if (tag === 'pre') return 'code block #' + idx;
            const hEl = el.querySelector('h1,h2,h3,h4');
            const heading = hEl && hEl.textContent ? hEl.textContent.trim() : '';
            if (heading) return 'section "' + heading.slice(0, 28) + '"';
            if (el.id) return '#' + el.id;
            return tag + ' block #' + idx;
          }

          const pageContainers = Array.from(
            document.querySelectorAll('.page, .pdf-page, section.page')
          );
          const pageStartsY = [0];

          if (pageContainers.length >= 2) {
            pageContainers.forEach((pc, idx) => {
              const top = pc.getBoundingClientRect().top + window.scrollY;
              if (idx > 0 && top > pageStartsY[pageStartsY.length - 1] + 20) {
                pageStartsY.push(top);
              }
            });
          } else {
            const allEls = Array.from(document.body.querySelectorAll('*'));
            for (const el of allEls) {
              const st = window.getComputedStyle(el);
              const rect = el.getBoundingClientRect();
              const top = rect.top + window.scrollY;
              const bottom = rect.bottom + window.scrollY;
              if (
                (st.pageBreakBefore === 'always' ||
                  st.breakBefore === 'page' ||
                  el.classList.contains('page-break')) &&
                top > pageStartsY[pageStartsY.length - 1] + 20
              ) {
                pageStartsY.push(top);
              }
              if (
                (st.pageBreakAfter === 'always' || st.breakAfter === 'page' || el.classList.contains('page-break')) &&
                bottom > pageStartsY[pageStartsY.length - 1] + 20
              ) {
                pageStartsY.push(bottom);
              }
            }
          }

          const docHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
          const fullPageStartsY = [];
          for (let i = 0; i < pageStartsY.length; i++) {
            const segStart = pageStartsY[i];
            const segEnd = i + 1 < pageStartsY.length ? pageStartsY[i + 1] : docHeight;
            let cursor = segStart;
            while (cursor < segEnd - 12 || (i === 0 && cursor === 0)) {
              fullPageStartsY.push(cursor);
              cursor += pHeight;
              if (segEnd - segStart <= 12) break;
            }
          }
          if (fullPageStartsY.length === 0) fullPageStartsY.push(0);

          function getPageAtY(y) {
            let pageIdx = 1;
            for (let i = 0; i < fullPageStartsY.length; i++) {
              if (y >= fullPageStartsY[i] - 4) {
                pageIdx = i + 1;
              } else {
                break;
              }
            }
            return pageIdx;
          }

          function getBoundaryAfterPage(pageNum) {
            if (pageNum < fullPageStartsY.length) {
              return fullPageStartsY[pageNum];
            }
            return fullPageStartsY[fullPageStartsY.length - 1] + pHeight;
          }

          const overflows = [];
          const splits = [];
          const orphanHeadings = [];
          const labelIndexMap = {};
          const overflowSeenPages = new Set();
          const splitSeenSelectors = new Set();

          const wideCandidates = Array.from(
            document.body.querySelectorAll('table, pre, svg, canvas, img, figure, .chart, .wide, section, div')
          );

          const priorityOrder = {
            TABLE: 1,
            IMG: 1,
            SVG: 1,
            CANVAS: 1,
            PRE: 1,
            FIGURE: 2,
            SECTION: 3,
            DIV: 4,
          };
          wideCandidates.sort((a, b) => (priorityOrder[a.tagName] || 5) - (priorityOrder[b.tagName] || 5));

          for (const el of wideCandidates) {
            const rect = el.getBoundingClientRect();
            if (rect.width < 20 || rect.height < 12) continue;
            const elTop = rect.top + window.scrollY;
            const pg = getPageAtY(elTop + 4);
            const curOrient = orientMap[pg] || 'portrait';
            const effectivePageW = curOrient === 'landscape' ? lWidth : pWidth;
            const actualW = Math.max(el.scrollWidth || 0, rect.width);

            if (actualW > effectivePageW * 1.04) {
              if (overflowSeenPages.has(pg)) continue;
              const hasWiderChild = Array.from(el.querySelectorAll('table, pre, svg, canvas, img')).some((child) => {
                const cr = child.getBoundingClientRect();
                return Math.max(child.scrollWidth || 0, cr.width) > effectivePageW * 1.04;
              });
              if (hasWiderChild && (el.tagName === 'DIV' || el.tagName === 'SECTION')) continue;

              overflowSeenPages.add(pg);
              const textHint = ((el.textContent || (el.previousElementSibling && el.previousElementSibling.textContent) || '')).replace(/\s+/g, ' ').trim().slice(0, 48);
              overflows.push({
                pageNumber: pg,
                elementWidth: Math.round(actualW),
                printableWidth: Math.round(effectivePageW),
                elementLabel: describeElement(el, Object.assign({}, labelIndexMap)),
                selector: buildUniqueSelector(el),
                currentOrientation: curOrient,
                fitsInLandscape: actualW <= lWidth * 1.05,
                textHint,
              });
            }
          }

          const breakCandidates = Array.from(
            document.body.querySelectorAll('img, figure, table, pre, svg, canvas, .card, .chart-container')
          );

          for (const el of breakCandidates) {
            const rect = el.getBoundingClientRect();
            if (rect.height < 42 || rect.width < 20) continue;
            if (rect.height > pHeight * 0.92) continue;

            const st = window.getComputedStyle(el);
            if (
              st.breakBefore === 'page' ||
              st.pageBreakBefore === 'always' ||
              st.breakInside === 'avoid' ||
              st.pageBreakInside === 'avoid'
            ) {
              continue;
            }

            const elTop = rect.top + window.scrollY;
            const elBottom = elTop + rect.height;
            const startPg = getPageAtY(elTop + 2);
            const endPg = getPageAtY(elBottom - 4);
            const boundaryY = getBoundaryAfterPage(startPg);

            const selector = buildUniqueSelector(el);
            if (splitSeenSelectors.has(selector)) continue;

            if (endPg > startPg && elTop < boundaryY - 6 && elBottom > boundaryY + 8) {
              splitSeenSelectors.add(selector);
              splits.push({
                pageNumber: startPg,
                nextPageNumber: startPg + 1,
                elementHeight: Math.round(rect.height),
                elementLabel: describeElement(el, labelIndexMap),
                selector,
                reason: 'straddle',
              });
            } else if (
              (el.tagName === 'IMG' || el.tagName === 'FIGURE') &&
              rect.height >= 70 &&
              elTop > fullPageStartsY[startPg - 1] + pHeight * 0.45 &&
              Math.abs(boundaryY - elBottom) <= 14
            ) {
              splitSeenSelectors.add(selector);
              splits.push({
                pageNumber: startPg,
                nextPageNumber: startPg + 1,
                elementHeight: Math.round(rect.height),
                elementLabel: describeElement(el, labelIndexMap),
                selector,
                reason: 'bottom-edge',
              });
            } else {
              describeElement(el, labelIndexMap);
            }
          }

          const headings = Array.from(document.body.querySelectorAll('h1, h2, h3, h4'));
          for (const h of headings) {
            const text = (h.textContent || '').trim();
            if (!text) continue;
            const st = window.getComputedStyle(h);
            if (st.breakAfter === 'avoid' || st.pageBreakAfter === 'avoid' || st.breakBefore === 'page') continue;
            const rect = h.getBoundingClientRect();
            const hTop = rect.top + window.scrollY;
            const hBottom = hTop + rect.height;
            const hPg = getPageAtY(hTop + 2);
            const boundaryY = getBoundaryAfterPage(hPg);

            if (boundaryY - hBottom >= -4 && boundaryY - hBottom <= 52) {
              let sib = h.nextElementSibling;
              while (sib && sib.getBoundingClientRect().height === 0) {
                sib = sib.nextElementSibling;
              }
              if (sib) {
                const sibTop = sib.getBoundingClientRect().top + window.scrollY;
                const sibPg = getPageAtY(sibTop + 2);
                if (sibPg > hPg) {
                  orphanHeadings.push({
                    pageNumber: hPg,
                    headingText: text.slice(0, 40),
                    selector: buildUniqueSelector(h),
                  });
                }
              }
            }
          }

          return {
            totalDomPages: fullPageStartsY.length,
            overflows,
            splits,
            orphanHeadings,
          };
      })(${evalParams})`) as {
        totalDomPages: number;
        overflows: Array<{
          pageNumber: number;
          elementWidth: number;
          printableWidth: number;
          elementLabel: string;
          selector: string;
          currentOrientation: 'portrait' | 'landscape';
          fitsInLandscape: boolean;
          textHint?: string;
        }>;
        splits: Array<{
          pageNumber: number;
          nextPageNumber: number;
          elementHeight: number;
          elementLabel: string;
          selector: string;
          reason: 'straddle' | 'bottom-edge';
        }>;
        orphanHeadings: Array<{
          pageNumber: number;
          headingText: string;
          selector: string;
        }>;
      };

      const maxRealPages = pdfMetrics.length > 0 ? pdfMetrics.length : domFindings.totalDomPages || 1;
      estimatedTotalPages = maxRealPages;

      const resolveActualPdfPage = (fallbackPage: number, hint?: string): number => {
        if (hint && pdfTexts.length > 0) {
          const tokens = hint
            .toLowerCase()
            .split(/\s+/)
            .filter((t) => t.length >= 3)
            .slice(0, 4);
          if (tokens.length > 0) {
            const matched = pdfTexts.find((pt) => {
              const lower = pt.text.toLowerCase();
              return tokens.every((tok) => lower.includes(tok));
            });
            if (matched) return matched.pageNumber;
          }
        }
        return Math.max(1, Math.min(maxRealPages, fallbackPage));
      };

      const existingCss = options.css || '';

      for (const ov of domFindings.overflows) {
        const realPage = resolveActualPdfPage(ov.pageNumber, ov.textHint);
        const realOrient = pageOrientationMap[realPage] || ov.currentOrientation;
        overflowCount++;
        if (realOrient === 'portrait' && !ruleLandscapePages.has(realPage)) {
          suggestions.push({
            id: `rotate-landscape-p${realPage}`,
            category: 'orientation',
            severity: 'high',
            pageNumber: realPage,
            title: `Rotate page ${realPage} to Landscape for better fit`,
            description: `${ov.elementLabel} (${ov.elementWidth}px wide) exceeds portrait printable width (${ov.printableWidth}px) on page ${realPage}.`,
            impactLabel: ov.fitsInLandscape ? 'Fits cleanly in Landscape' : 'Reduces horizontal clipping',
            elementLabel: ov.elementLabel,
            action: {
              type: 'page_range_rule',
              rule: {
                pages: String(realPage),
                action: 'landscape',
              },
            },
          });
        } else if ((options.margins?.left !== '5mm' && options.margins?.left !== '0mm')) {
          suggestions.push({
            id: `minimal-margins-p${realPage}`,
            category: 'overflow',
            severity: 'medium',
            pageNumber: realPage,
            title: `Use minimal margins (5mm) to widen page ${realPage}`,
            description: `${ov.elementLabel} (${ov.elementWidth}px wide) overflows printable width (${ov.printableWidth}px).`,
            impactLabel: '+10mm horizontal room',
            elementLabel: ov.elementLabel,
            action: {
              type: 'update_options',
              optionPatch: { marginPreset: 'minimal' },
            },
          });
        }
      }

      for (const sp of domFindings.splits) {
        if (existingCss.includes(sp.selector) && existingCss.includes('break-before')) continue;
        splitElementCount++;
        const cssSnippet = `/* Layout Optimization: page-break before ${sp.elementLabel} */\n${sp.selector} {\n  break-before: page !important;\n  page-break-before: always !important;\n  break-inside: avoid !important;\n}`;
        suggestions.push({
          id: `page-break-${sp.pageNumber}-${splitElementCount}`,
          category: 'page-break',
          severity: sp.reason === 'straddle' ? 'high' : 'medium',
          pageNumber: sp.pageNumber,
          title: `Add page-break before ${sp.elementLabel}`,
          description:
            sp.reason === 'straddle'
              ? `${sp.elementLabel} (${sp.elementHeight}px tall) spans across the Page ${sp.pageNumber} → Page ${sp.nextPageNumber} boundary.`
              : `${sp.elementLabel} sits tight against the bottom edge of Page ${sp.pageNumber} and risks awkward clipping.`,
          impactLabel: `Moves cleanly to Page ${sp.nextPageNumber}`,
          elementLabel: sp.elementLabel,
          action: {
            type: 'custom_css',
            selector: sp.selector,
            cssSnippet,
          },
        });
      }

      for (const oh of domFindings.orphanHeadings) {
        if (existingCss.includes(oh.selector) && existingCss.includes('break-before')) continue;
        orphanHeadingCount++;
        const cssSnippet = `/* Layout Optimization: keep heading "${oh.headingText}" with content */\n${oh.selector} {\n  break-before: page !important;\n  page-break-before: always !important;\n  break-after: avoid !important;\n  page-break-after: avoid !important;\n}`;
        suggestions.push({
          id: `orphan-heading-${oh.pageNumber}-${orphanHeadingCount}`,
          category: 'heading-orphan',
          severity: 'medium',
          pageNumber: oh.pageNumber,
          title: `Keep heading "${oh.headingText}" with next section`,
          description: `Heading sits near the bottom of page ${oh.pageNumber} while its body content starts on page ${oh.pageNumber + 1}.`,
          impactLabel: 'Fixes orphaned heading',
          elementLabel: oh.headingText,
          action: {
            type: 'custom_css',
            selector: oh.selector,
            cssSnippet,
          },
        });
      }
    } finally {
      await cleanup();
    }
  } else if (pdfMetrics.length > 0) {
    // Fallback PDF-only inspection when no HTML source is loaded (e.g. uploaded PDF from History)
    const firstOrient = pdfMetrics[0].orientation;
    for (const m of pdfMetrics) {
      if (m.orientation !== firstOrient && m.orientation === 'portrait' && !ruleLandscapePages.has(m.pageNumber)) {
        suggestions.push({
          id: `pdf-rotate-p${m.pageNumber}`,
          category: 'orientation',
          severity: 'low',
          pageNumber: m.pageNumber,
          title: `Rotate page ${m.pageNumber} to Landscape to match document`,
          description: `Page ${m.pageNumber} is Portrait (${m.widthMm}×${m.heightMm}mm) while Page 1 is Landscape.`,
          impactLabel: 'Consistent orientation',
          action: {
            type: 'page_range_rule',
            rule: { pages: String(m.pageNumber), action: 'landscape' },
          },
        });
      }
    }
  }

  // 4. Trailing sparse final page check (from actual PDF extracted text)
  if (pdfTexts.length >= 2 && hasSource) {
    const lastPt = pdfTexts[pdfTexts.length - 1];
    const lastChars = lastPt.text.replace(/\s+/g, '').length;
    const prevCharsAvg =
      pdfTexts
        .slice(0, -1)
        .reduce((acc, pt) => acc + pt.text.replace(/\s+/g, '').length, 0) /
      (pdfTexts.length - 1);

    if (lastChars > 0 && lastChars < 140 && prevCharsAvg > 280 && scale > 0.86) {
      const targetScale = Number(Math.max(0.85, scale - 0.08).toFixed(2));
      suggestions.push({
        id: `sparse-trailing-p${lastPt.pageNumber}`,
        category: 'spacing',
        severity: 'medium',
        pageNumber: lastPt.pageNumber,
        title: `Fit trailing page ${lastPt.pageNumber} onto page ${lastPt.pageNumber - 1}`,
        description: `Final page ${lastPt.pageNumber} has only ${lastChars} characters of overflow content (scale is ${scale}×). Scaling to ${targetScale}× consolidates the document.`,
        impactLabel: `Saves 1 trailing page`,
        action: {
          type: 'update_options',
          optionPatch: { scale: targetScale },
        },
      });
    }
  }

  return {
    analyzedAt: new Date().toISOString(),
    totalPages: estimatedTotalPages,
    suggestions,
    summary: {
      pagesAnalyzed: estimatedTotalPages,
      overflowCount,
      splitElementCount,
      orphanHeadingCount,
    },
  };
}

export interface ComplianceAuditItem {
  id: string;
  category: 'headings' | 'alt-tags' | 'reading-order' | 'metadata' | 'contrast' | 'tables';
  status: 'pass' | 'warn' | 'fail';
  wcagCriterion: string;
  wcagLevel: 'A' | 'AA' | 'AAA';
  title: string;
  description: string;
  pageEstimate?: number;
  selector?: string;
  snippet?: string;
  remediation?: string;
  quickFix?: {
    type:
      | 'add_alt_tags'
      | 'fix_suspicious_alt'
      | 'set_lang'
      | 'set_title'
      | 'enable_tags'
      | 'custom_css'
      | 'promote_h2_to_h1'
      | 'inject_h1'
      | 'fix_heading_sequence'
      | 'wrap_main_landmark'
      | 'fix_table_headers';
    label: string;
    patch?: Record<string, any>;
    cssSnippet?: string;
  };
}

export interface HeadingItem {
  level: number;
  text: string;
  selector: string;
  pageEstimate: number;
  isSkipped: boolean;
  isEmpty: boolean;
}

export interface ImageAltItem {
  src: string;
  alt: string | null;
  hasAlt: boolean;
  isEmpty: boolean;
  isSuspicious: boolean;
  selector: string;
  pageEstimate: number;
}

export interface ComplianceAuditResult {
  auditedAt: string;
  score: number; // 0 - 100
  wcagLevel: 'AA Compliant' | 'Needs Attention' | 'Non-Compliant';
  summary: {
    passedCount: number;
    warningCount: number;
    errorCount: number;
    totalChecks: number;
    headingsCount: number;
    imagesCount: number;
    landmarksCount: number;
    tablesCount: number;
  };
  headingsHierarchy: HeadingItem[];
  imagesList: ImageAltItem[];
  items: ComplianceAuditItem[];
}

/**
 * Scans the current document structure, heading levels, image alternative tags,
 * document landmarks, metadata, reading order, and contrast ratios against WCAG 2.1 AA / PDF/UA standards.
 */
export async function auditDocumentCompliance(
  source: ConvertSource,
  options: ConvertOptions = {},
  pdfFileName?: string
): Promise<ComplianceAuditResult> {
  const { page, cleanup } = await createRenderPage({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    emulateMedia: 'print',
  });

  try {
    if (source.html !== undefined) {
      await page.setContent(source.html, { waitUntil: 'domcontentloaded', timeout: 15000 });
    } else if (source.url) {
      const targetUrl = resolveSourceUrl(source.url);
      await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
    } else if (source.filePath) {
      const absPath = path.isAbsolute(source.filePath)
        ? source.filePath
        : path.resolve(process.cwd(), source.filePath);
      await page.goto(`file://${absPath}`, { waitUntil: 'domcontentloaded', timeout: 15000 });
    } else {
      await page.setContent('<html><body></body></html>');
    }

    const fontCss = generateFontEmbedCss(options.fontEmbed);
    if (fontCss) {
      await page.addStyleTag({ content: fontCss }).catch(() => {});
    }
    if (options.css && options.css.trim().length > 0) {
      await page.addStyleTag({ content: options.css }).catch(() => {});
    }

    try {
      await page.waitForLoadState('networkidle', { timeout: 3500 });
    } catch {}

    const rawAudit = await page.evaluate((opts) => {
      const items: any[] = [];
      const headingsHierarchy: any[] = [];
      const imagesList: any[] = [];

      const PAGE_PX = 1050;

      // ── 1. Headings Hierarchy (WCAG 1.3.1, 2.4.6) ────────────────────────
      const headingEls = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
      let hasH1 = false;
      let h1Count = 0;
      let prevLevel = 0;
      let hasSkippedLevel = false;
      let hasEmptyHeadings = false;

      headingEls.forEach((h, idx) => {
        const tag = h.tagName.toLowerCase();
        const level = parseInt(tag.charAt(1), 10);
        const text = (h.textContent || '').trim();
        const isEmpty = text.length === 0;
        const isSkipped = prevLevel > 0 && level > prevLevel + 1;
        const pageEst = Math.max(1, Math.floor((h.getBoundingClientRect().top + window.scrollY) / PAGE_PX) + 1);
        const selector = `${tag}:nth-of-type(${idx + 1})`;

        if (level === 1) {
          hasH1 = true;
          h1Count++;
        }
        if (isSkipped) hasSkippedLevel = true;
        if (isEmpty) hasEmptyHeadings = true;

        headingsHierarchy.push({
          level,
          text: text || '(Empty Heading)',
          selector,
          pageEstimate: pageEst,
          isSkipped,
          isEmpty,
        });

        if (isEmpty) {
          items.push({
            id: `empty-heading-${idx}`,
            category: 'headings',
            status: 'fail',
            wcagCriterion: 'WCAG 1.3.1 (Info and Relationships)',
            wcagLevel: 'A',
            title: `Empty <${tag.toUpperCase()}> Heading`,
            description: `Heading element contains no readable text, impeding screen reader navigation.`,
            pageEstimate: pageEst,
            selector,
            snippet: h.outerHTML.slice(0, 100),
            remediation: `Add descriptive text inside the <${tag.toUpperCase()}> or remove the empty element.`,
            quickFix: {
              type: 'fix_heading_sequence',
              label: 'Populate & Normalize Headings',
            },
          });
        }

        if (isSkipped) {
          items.push({
            id: `skipped-heading-${idx}`,
            category: 'headings',
            status: 'fail',
            wcagCriterion: 'WCAG 1.3.1 (Info and Relationships)',
            wcagLevel: 'A',
            title: `Skipped Heading Level (<H${prevLevel}> to <H${level}>)`,
            description: `Heading level skips from H${prevLevel} to H${level} without an intermediate H${prevLevel + 1}.`,
            pageEstimate: pageEst,
            selector,
            snippet: h.outerHTML.slice(0, 100),
            remediation: `Change <H${level}> to <H${prevLevel + 1}> or introduce a parent <H${prevLevel + 1}> heading.`,
            quickFix: {
              type: 'fix_heading_sequence',
              label: 'Fix Heading Levels Sequentially',
            },
          });
        }

        prevLevel = level;
      });

      if (!hasH1 && headingEls.length > 0) {
        items.push({
          id: 'missing-h1',
          category: 'headings',
          status: 'fail',
          wcagCriterion: 'WCAG 2.4.6 (Headings and Labels)',
          wcagLevel: 'AA',
          title: 'Missing Primary Page Heading (<H1>)',
          description: 'Document has subheadings but lacks a top-level <h1>, preventing users from quickly identifying page purpose.',
          pageEstimate: 1,
          remediation: 'Designate the main document title with an <h1> element.',
          quickFix: {
            type: 'promote_h2_to_h1',
            label: 'Promote First <H2> to <H1>',
          },
        });
      } else if (!hasH1 && headingEls.length === 0) {
        items.push({
          id: 'no-headings',
          category: 'headings',
          status: 'fail',
          wcagCriterion: 'WCAG 1.3.1 (Info and Relationships)',
          wcagLevel: 'A',
          title: 'No Heading Structure Found in Document',
          description: 'The document lacks headings (<H1>-<H6>). Non-sighted users cannot skim or jump across sections.',
          pageEstimate: 1,
          remediation: 'Structure your document using semantic <h1>, <h2>, and <h3> heading elements.',
          quickFix: {
            type: 'inject_h1',
            label: 'Insert Primary <H1> Heading',
          },
        });
      } else if (h1Count > 1) {
        items.push({
          id: 'multiple-h1',
          category: 'headings',
          status: 'warn',
          wcagCriterion: 'WCAG 2.4.6 (Headings and Labels)',
          wcagLevel: 'AA',
          title: `Multiple H1 Headings Detected (${h1Count})`,
          description: `Document contains ${h1Count} separate <h1> headings. Single H1 is best practice for PDF exports.`,
          pageEstimate: 1,
          remediation: 'Keep one primary <h1> and use <h2> for subsections.',
          quickFix: {
            type: 'fix_heading_sequence',
            label: 'Normalize Extra <H1> to <H2>',
          },
        });
      } else if (hasH1 && !hasSkippedLevel && !hasEmptyHeadings) {
        items.push({
          id: 'headings-pass',
          category: 'headings',
          status: 'pass',
          wcagCriterion: 'WCAG 1.3.1 (Info and Relationships)',
          wcagLevel: 'A',
          title: 'Semantic Heading Hierarchy Valid',
          description: `All ${headingEls.length} headings follow an orderly, unskipped hierarchy starting with <H1>.`,
          pageEstimate: 1,
        });
      }

      // ── 2. Image Alternative Text (WCAG 1.1.1) ───────────────────────────
      const imgEls = Array.from(document.querySelectorAll('img, svg[role="img"]'));
      let missingAltCount = 0;
      let suspiciousAltCount = 0;

      imgEls.forEach((img, idx) => {
        const alt = img.getAttribute('alt');
        const hasAlt = alt !== null;
        const isEmpty = hasAlt && alt.trim().length === 0;
        const isSuspicious =
          hasAlt &&
          /^(image|photo|pic|picture|graphic|icon|untitled|img_\d+|\d+\.(png|jpg|jpeg|webp))$/i.test(alt.trim());
        const src = img.getAttribute('src') || img.getAttribute('data-src') || `inline-image-${idx}`;
        const pageEst = Math.max(1, Math.floor((img.getBoundingClientRect().top + window.scrollY) / PAGE_PX) + 1);
        const selector = `img:nth-of-type(${idx + 1})`;

        imagesList.push({
          src,
          alt,
          hasAlt,
          isEmpty,
          isSuspicious,
          selector,
          pageEstimate: pageEst,
        });

        if (!hasAlt) {
          missingAltCount++;
          items.push({
            id: `missing-alt-${idx}`,
            category: 'alt-tags',
            status: 'fail',
            wcagCriterion: 'WCAG 1.1.1 (Non-text Content)',
            wcagLevel: 'A',
            title: `Image Missing 'alt' Tag: "${src.slice(0, 35)}..."`,
            description: `Visual asset lacks an alt attribute. Screen readers cannot describe the element.`,
            pageEstimate: pageEst,
            selector,
            snippet: img.outerHTML.slice(0, 100),
            remediation: `Add an alt="description" attribute, or alt="" if purely decorative.`,
            quickFix: {
              type: 'add_alt_tags',
              label: 'Add Descriptive Alt Tag',
            },
          });
        } else if (isSuspicious) {
          suspiciousAltCount++;
          items.push({
            id: `suspicious-alt-${idx}`,
            category: 'alt-tags',
            status: 'warn',
            wcagCriterion: 'WCAG 1.1.1 (Non-text Content)',
            wcagLevel: 'A',
            title: `Generic Placeholder Alt Text: "${alt}"`,
            description: `Alt text "${alt}" does not convey meaningful context for visually impaired readers.`,
            pageEstimate: pageEst,
            selector,
            snippet: img.outerHTML.slice(0, 100),
            remediation: `Replace generic placeholder with specific visual description.`,
            quickFix: {
              type: 'fix_suspicious_alt',
              label: 'Enhance Generic Alt Text',
            },
          });
        }
      });

      if (imgEls.length > 0 && missingAltCount === 0 && suspiciousAltCount === 0) {
        items.push({
          id: 'images-pass',
          category: 'alt-tags',
          status: 'pass',
          wcagCriterion: 'WCAG 1.1.1 (Non-text Content)',
          wcagLevel: 'A',
          title: 'All Visual Assets Contain Valid Alt Tags',
          description: `All ${imgEls.length} images have non-empty or appropriately configured alt text.`,
          pageEstimate: 1,
        });
      } else if (imgEls.length === 0) {
        items.push({
          id: 'images-none',
          category: 'alt-tags',
          status: 'pass',
          wcagCriterion: 'WCAG 1.1.1 (Non-text Content)',
          wcagLevel: 'A',
          title: 'No Images Requiring Alternative Text',
          description: 'Document is text-only without image tags requiring alt attributes.',
          pageEstimate: 1,
        });
      }

      // ── 3. Reading Order & Semantic Landmarks (WCAG 1.3.1, 1.3.2) ────────
      const landmarks = Array.from(
        document.querySelectorAll('header, nav, main, article, section, footer, aside, [role="banner"], [role="main"], [role="contentinfo"]')
      );
      if (landmarks.length === 0) {
        items.push({
          id: 'missing-landmarks',
          category: 'reading-order',
          status: 'warn',
          wcagCriterion: 'WCAG 1.3.1 (Info and Relationships)',
          wcagLevel: 'A',
          title: 'Missing HTML5 Structural Landmarks',
          description: 'Document contains no semantic landmarks (<main>, <header>, <footer>). Assistive navigation is hindered.',
          pageEstimate: 1,
          remediation: 'Wrap primary document contents in a <main> tag and header/footer in landmark tags.',
          quickFix: {
            type: 'wrap_main_landmark',
            label: 'Wrap Content in <main> Landmark',
          },
        });
      } else {
        items.push({
          id: 'landmarks-pass',
          category: 'reading-order',
          status: 'pass',
          wcagCriterion: 'WCAG 1.3.1 (Info and Relationships)',
          wcagLevel: 'A',
          title: `Semantic Landmarks Active (${landmarks.length})`,
          description: `Found ${landmarks.length} landmark regions enabling structured reading order.`,
          pageEstimate: 1,
        });
      }

      // ── 4. Document Metadata & Language (WCAG 3.1.1, 2.4.2) ──────────────
      const docLang = document.documentElement.getAttribute('lang') || (opts?.accessibility?.language);
      const hasLang = Boolean(docLang && docLang.trim().length >= 2);
      if (!hasLang) {
        items.push({
          id: 'missing-lang',
          category: 'metadata',
          status: 'fail',
          wcagCriterion: 'WCAG 3.1.1 (Language of Page)',
          wcagLevel: 'A',
          title: 'Missing Document Language Attribute',
          description: 'The root <html> tag lacks a "lang" attribute (e.g. <html lang="en">). Text-to-speech engines cannot determine language rules.',
          pageEstimate: 1,
          remediation: 'Add lang="en" to <html> or configure Language under Accessibility options.',
          quickFix: {
            type: 'set_lang',
            label: 'Set Document Language to English (en)',
          },
        });
      } else {
        items.push({
          id: 'lang-pass',
          category: 'metadata',
          status: 'pass',
          wcagCriterion: 'WCAG 3.1.1 (Language of Page)',
          wcagLevel: 'A',
          title: `Document Language Configured: "${docLang}"`,
          description: `Language "${docLang}" is active for speech synthesizers.`,
          pageEstimate: 1,
        });
      }

      const docTitle = document.title || opts?.metadata?.title || '';
      const hasValidTitle = docTitle.trim().length > 0 && !/^untitled/i.test(docTitle.trim());
      if (!hasValidTitle) {
        items.push({
          id: 'missing-title',
          category: 'metadata',
          status: 'fail',
          wcagCriterion: 'WCAG 2.4.2 (Page Titled)',
          wcagLevel: 'A',
          title: 'Missing or Generic Document Title',
          description: 'PDF has no title defined in <title> or document metadata. PDF/UA requires an explicit document title.',
          pageEstimate: 1,
          remediation: 'Set a descriptive title in <title> or the Document Metadata options.',
          quickFix: {
            type: 'set_title',
            label: 'Set Document Title to "Executive Document"',
          },
        });
      } else {
        items.push({
          id: 'title-pass',
          category: 'metadata',
          status: 'pass',
          wcagCriterion: 'WCAG 2.4.2 (Page Titled)',
          wcagLevel: 'A',
          title: `Document Title Defined: "${docTitle.slice(0, 40)}"`,
          description: 'Descriptive title is set for PDF viewer tabs and screen reader announcements.',
          pageEstimate: 1,
        });
      }

      const screenReaderTagsEnabled = Boolean(opts?.accessibility?.screenReaderTags);
      if (!screenReaderTagsEnabled) {
        items.push({
          id: 'disabled-screen-reader-tags',
          category: 'metadata',
          status: 'warn',
          wcagCriterion: 'PDF/UA & WCAG PDF Techniques',
          wcagLevel: 'AA',
          title: 'Screen Reader Tagging is Disabled',
          description: 'PDF/UA structured tagging is disabled. Screen readers rely on tagged element trees to navigate tables, paragraphs, and lists.',
          pageEstimate: 1,
          remediation: 'Enable "Tagged Document & Screen-Reader Compatibility" under Accessibility settings.',
          quickFix: {
            type: 'enable_tags',
            label: 'Enable PDF/UA Screen Reader Tags',
          },
        });
      } else {
        items.push({
          id: 'tags-pass',
          category: 'metadata',
          status: 'pass',
          wcagCriterion: 'PDF/UA & WCAG PDF Techniques',
          wcagLevel: 'AA',
          title: 'PDF/UA Screen Reader Tag Structure Enabled',
          description: 'Document export produces tagged PDF structure trees.',
          pageEstimate: 1,
        });
      }

      // ── 5. Tables Accessibility (WCAG 1.3.1) ─────────────────────────────
      const tableEls = Array.from(document.querySelectorAll('table'));
      let tablesWithoutHeaders = 0;
      tableEls.forEach((tbl, idx) => {
        const thCount = tbl.querySelectorAll('th').length;
        if (thCount === 0) {
          tablesWithoutHeaders++;
          items.push({
            id: `table-no-th-${idx}`,
            category: 'tables',
            status: 'warn',
            wcagCriterion: 'WCAG 1.3.1 (Info and Relationships)',
            wcagLevel: 'A',
            title: `Table #${idx + 1} Missing Header Cells (<th>)`,
            description: `Table has only <td> data cells and no <th> header cells. Non-visual users cannot determine column associations.`,
            pageEstimate: Math.max(1, Math.floor((tbl.getBoundingClientRect().top + window.scrollY) / PAGE_PX) + 1),
            selector: `table:nth-of-type(${idx + 1})`,
            remediation: 'Use <th> cells with scope="col" for table header rows.',
            quickFix: {
              type: 'fix_table_headers',
              label: 'Promote First Row to <th scope="col">',
            },
          });
        }
      });
      if (tableEls.length > 0 && tablesWithoutHeaders === 0) {
        items.push({
          id: 'tables-pass',
          category: 'tables',
          status: 'pass',
          wcagCriterion: 'WCAG 1.3.1 (Info and Relationships)',
          wcagLevel: 'A',
          title: `All Tables (${tableEls.length}) Include Header Cells`,
          description: 'Tables contain proper semantic <th> headers for column associations.',
          pageEstimate: 1,
        });
      }

      return {
        items,
        headingsHierarchy,
        imagesList,
        landmarksCount: landmarks.length,
        tablesCount: tableEls.length,
      };
    }, options);

    const totalChecks = rawAudit.items.length;
    const passedCount = rawAudit.items.filter((i: any) => i.status === 'pass').length;
    const warningCount = rawAudit.items.filter((i: any) => i.status === 'warn').length;
    const errorCount = rawAudit.items.filter((i: any) => i.status === 'fail').length;

    let score = 100 - errorCount * 14 - warningCount * 6;
    score = Math.max(10, Math.min(100, score));

    const wcagLevel: 'AA Compliant' | 'Needs Attention' | 'Non-Compliant' =
      errorCount === 0 && score >= 88
        ? 'AA Compliant'
        : score >= 65
        ? 'Needs Attention'
        : 'Non-Compliant';

    return {
      auditedAt: new Date().toISOString(),
      score,
      wcagLevel,
      summary: {
        passedCount,
        warningCount,
        errorCount,
        totalChecks,
        headingsCount: rawAudit.headingsHierarchy.length,
        imagesCount: rawAudit.imagesList.length,
        landmarksCount: rawAudit.landmarksCount,
        tablesCount: rawAudit.tablesCount,
      },
      headingsHierarchy: rawAudit.headingsHierarchy,
      imagesList: rawAudit.imagesList,
      items: rawAudit.items,
    };
  } finally {
    await cleanup();
  }
}

export interface SidecarBookmarkItem {
  id: string;
  title: string;
  level: number;
  pageNumber: number;
  anchor: string;
  children: SidecarBookmarkItem[];
}

export interface PdfMetadataSidecarReport {
  schemaVersion: '1.0';
  exportedAt: string;
  document: {
    fileName: string;
    pageCount: number;
    fileSizeBytes: number;
    language: string;
    taggedPdf: boolean;
    displayDocTitle: boolean;
  };
  metadata: {
    title: string;
    author: string;
    subject: string;
    keywords: string[];
    creator: string;
    producer: string;
  };
  complianceSummary: {
    score: number;
    wcagLevel: 'AA Compliant' | 'Needs Attention' | 'Non-Compliant';
    passedCount: number;
    warningCount: number;
    errorCount: number;
    headingsCount: number;
    bookmarksCount: number;
    altTagsCount: number;
    missingAltCount: number;
    landmarksCount: number;
    tablesCount: number;
  };
  headings: Array<{
    index: number;
    level: number;
    tag: string;
    text: string;
    id: string;
    selector: string;
    pageNumber: number;
    isSkipped: boolean;
    isEmpty: boolean;
  }>;
  bookmarks: SidecarBookmarkItem[];
  altTags: Array<{
    index: number;
    src: string;
    alt: string | null;
    hasAlt: boolean;
    isDecorative: boolean;
    isSuspicious: boolean;
    status: 'valid' | 'decorative' | 'missing' | 'suspicious';
    selector: string;
    pageNumber: number;
  }>;
  auditFindings: ComplianceAuditItem[];
}

function escapeXml(str: string | number | boolean | null | undefined): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function slugifyAnchor(text: string, idx: number): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `#${slug || `section-${idx + 1}`}`;
}

function buildNestedBookmarks(
  headings: Array<{
    index: number;
    level: number;
    tag: string;
    text: string;
    id: string;
    selector: string;
    pageNumber: number;
  }>
): { tree: SidecarBookmarkItem[]; totalCount: number } {
  const root: SidecarBookmarkItem[] = [];
  const stack: SidecarBookmarkItem[] = [];
  let totalCount = 0;

  for (const h of headings) {
    if (!h.text || h.text === '(Empty Heading)') continue;
    const node: SidecarBookmarkItem = {
      id: `bm-${h.index}`,
      title: h.text,
      level: h.level,
      pageNumber: h.pageNumber,
      anchor: h.id ? `#${h.id}` : slugifyAnchor(h.text, h.index),
      children: [],
    };
    totalCount++;

    while (stack.length > 0 && stack[stack.length - 1].level >= node.level) {
      stack.pop();
    }

    if (stack.length === 0) {
      root.push(node);
    } else {
      stack[stack.length - 1].children.push(node);
    }
    stack.push(node);
  }

  return { tree: root, totalCount };
}

function renderBookmarkXmlNodes(nodes: SidecarBookmarkItem[], indent: string): string {
  let out = '';
  for (const node of nodes) {
    if (node.children.length === 0) {
      out += `${indent}<bookmark id="${escapeXml(node.id)}" level="${node.level}" page="${node.pageNumber}" anchor="${escapeXml(node.anchor)}" title="${escapeXml(node.title)}" />\n`;
    } else {
      out += `${indent}<bookmark id="${escapeXml(node.id)}" level="${node.level}" page="${node.pageNumber}" anchor="${escapeXml(node.anchor)}" title="${escapeXml(node.title)}">\n`;
      out += renderBookmarkXmlNodes(node.children, `${indent}  `);
      out += `${indent}</bookmark>\n`;
    }
  }
  return out;
}

/**
 * Serializes a PdfMetadataSidecarReport into a well-formed XML sidecar document
 * for external accessibility and compliance reporting pipelines.
 */
export function serializeSidecarToXml(report: PdfMetadataSidecarReport): string {
  const lines: string[] = [];
  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  lines.push(
    `<pdfAuditSidecar schemaVersion="${escapeXml(report.schemaVersion)}" exportedAt="${escapeXml(report.exportedAt)}">`
  );

  // Document node
  lines.push(
    `  <document fileName="${escapeXml(report.document.fileName)}" pageCount="${report.document.pageCount}" fileSizeBytes="${report.document.fileSizeBytes}" language="${escapeXml(report.document.language)}" taggedPdf="${report.document.taggedPdf}" displayDocTitle="${report.document.displayDocTitle}" />`
  );

  // Metadata node
  lines.push('  <metadata>');
  lines.push(`    <title>${escapeXml(report.metadata.title)}</title>`);
  lines.push(`    <author>${escapeXml(report.metadata.author)}</author>`);
  lines.push(`    <subject>${escapeXml(report.metadata.subject)}</subject>`);
  lines.push('    <keywords>');
  for (const kw of report.metadata.keywords) {
    lines.push(`      <keyword>${escapeXml(kw)}</keyword>`);
  }
  lines.push('    </keywords>');
  lines.push(`    <creator>${escapeXml(report.metadata.creator)}</creator>`);
  lines.push(`    <producer>${escapeXml(report.metadata.producer)}</producer>`);
  lines.push('  </metadata>');

  // Compliance Summary
  const cs = report.complianceSummary;
  lines.push(
    `  <complianceSummary score="${cs.score}" wcagLevel="${escapeXml(cs.wcagLevel)}" passedCount="${cs.passedCount}" warningCount="${cs.warningCount}" errorCount="${cs.errorCount}" headingsCount="${cs.headingsCount}" bookmarksCount="${cs.bookmarksCount}" altTagsCount="${cs.altTagsCount}" missingAltCount="${cs.missingAltCount}" landmarksCount="${cs.landmarksCount}" tablesCount="${cs.tablesCount}" />`
  );

  // Headings
  lines.push(`  <headings count="${report.headings.length}">`);
  for (const h of report.headings) {
    lines.push(
      `    <heading index="${h.index}" level="${h.level}" tag="${escapeXml(h.tag)}" id="${escapeXml(h.id)}" selector="${escapeXml(h.selector)}" page="${h.pageNumber}" isSkipped="${h.isSkipped}" isEmpty="${h.isEmpty}">${escapeXml(h.text)}</heading>`
    );
  }
  lines.push('  </headings>');

  // Bookmarks Outline Tree
  lines.push(`  <bookmarks count="${cs.bookmarksCount}">`);
  lines.push(renderBookmarkXmlNodes(report.bookmarks, '    ').trimEnd());
  lines.push('  </bookmarks>');

  // Alt-Tags Inventory
  lines.push(`  <altTags count="${report.altTags.length}">`);
  for (const img of report.altTags) {
    lines.push(
      `    <image index="${img.index}" status="${escapeXml(img.status)}" page="${img.pageNumber}" hasAlt="${img.hasAlt}" isDecorative="${img.isDecorative}" isSuspicious="${img.isSuspicious}" selector="${escapeXml(img.selector)}" src="${escapeXml(img.src)}">${escapeXml(img.alt ?? '')}</image>`
    );
  }
  lines.push('  </altTags>');

  // Audit Findings
  lines.push(`  <auditFindings count="${report.auditFindings.length}">`);
  for (const f of report.auditFindings) {
    lines.push(
      `    <finding id="${escapeXml(f.id)}" category="${escapeXml(f.category)}" status="${escapeXml(f.status)}" wcagCriterion="${escapeXml(f.wcagCriterion)}" wcagLevel="${escapeXml(f.wcagLevel)}" page="${f.pageEstimate ?? 1}">`
    );
    lines.push(`      <title>${escapeXml(f.title)}</title>`);
    lines.push(`      <description>${escapeXml(f.description)}</description>`);
    if (f.remediation) {
      lines.push(`      <remediation>${escapeXml(f.remediation)}</remediation>`);
    }
    lines.push('    </finding>');
  }
  lines.push('  </auditFindings>');

  lines.push('</pdfAuditSidecar>');
  return lines.join('\n');
}

function escapeCsv(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function flattenBookmarksForCsv(nodes: SidecarBookmarkItem[]): SidecarBookmarkItem[] {
  const flat: SidecarBookmarkItem[] = [];
  const walk = (items: SidecarBookmarkItem[]) => {
    for (const item of items) {
      flat.push(item);
      if (item.children.length > 0) walk(item.children);
    }
  };
  walk(nodes);
  return flat;
}

/**
 * Serializes a PdfMetadataSidecarReport into an RFC-4180 CSV document
 * for spreadsheet review and external compliance reporting pipelines.
 */
export function serializeSidecarToCsv(report: PdfMetadataSidecarReport): string {
  const row = (cols: Array<string | number | boolean | null | undefined>) => cols.map(escapeCsv).join(',');
  const lines: string[] = [
    row([
      'section',
      'index',
      'level_or_status',
      'tag_or_criterion',
      'title_or_alt',
      'page_number',
      'selector_or_id',
      'details',
    ]),
  ];

  const doc = report.document;
  lines.push(
    row([
      'document',
      1,
      doc.taggedPdf ? 'tagged' : 'untagged',
      doc.language,
      doc.fileName,
      doc.pageCount,
      'document',
      `fileSizeBytes=${doc.fileSizeBytes};displayDocTitle=${doc.displayDocTitle}`,
    ])
  );

  const cs = report.complianceSummary;
  lines.push(
    row([
      'compliance_summary',
      1,
      cs.wcagLevel,
      `score=${cs.score}%`,
      `headings=${cs.headingsCount};bookmarks=${cs.bookmarksCount};altTags=${cs.altTagsCount};missingAlt=${cs.missingAltCount}`,
      1,
      'summary',
      `passed=${cs.passedCount};warnings=${cs.warningCount};errors=${cs.errorCount};landmarks=${cs.landmarksCount};tables=${cs.tablesCount}`,
    ])
  );

  lines.push(
    row([
      'metadata',
      1,
      'title',
      'dc:title',
      report.metadata.title,
      1,
      'meta-title',
      `author=${report.metadata.author};subject=${report.metadata.subject};keywords=${report.metadata.keywords.join('|')};creator=${report.metadata.creator}`,
    ])
  );

  for (const h of report.headings) {
    lines.push(
      row([
        'heading',
        h.index,
        `H${h.level}`,
        h.tag,
        h.text,
        h.pageNumber,
        h.selector,
        `id=${h.id};isSkipped=${h.isSkipped};isEmpty=${h.isEmpty}`,
      ])
    );
  }

  const flatBookmarks = flattenBookmarksForCsv(report.bookmarks);
  flatBookmarks.forEach((bm, idx) => {
    lines.push(
      row([
        'bookmark',
        idx + 1,
        `H${bm.level}`,
        'outline',
        bm.title,
        bm.pageNumber,
        bm.anchor,
        `id=${bm.id}`,
      ])
    );
  });

  for (const img of report.altTags) {
    lines.push(
      row([
        'alt_tag',
        img.index,
        img.status,
        'WCAG-1.1.1',
        img.hasAlt ? (img.alt ?? '') : '',
        img.pageNumber,
        img.selector,
        `src=${img.src};hasAlt=${img.hasAlt};isDecorative=${img.isDecorative};isSuspicious=${img.isSuspicious}`,
      ])
    );
  }

  report.auditFindings.forEach((f, idx) => {
    lines.push(
      row([
        'audit_finding',
        idx + 1,
        f.status,
        `${f.wcagCriterion} (${f.wcagLevel})`,
        f.title,
        f.pageEstimate ?? 1,
        f.id,
        `${f.description}${f.remediation ? ` | Remediation: ${f.remediation}` : ''}`,
      ])
    );
  });

  return lines.join('\n');
}

/**
 * Generates a complete sidecar metadata & structure report (headings, bookmarks, alt-tags,
 * document catalog metadata, and WCAG findings) in JSON, XML, and CSV formats.
 */
export async function generatePdfMetadataSidecar(
  source: ConvertSource,
  options: ConvertOptions = {},
  pdfFileName?: string
): Promise<{
  report: PdfMetadataSidecarReport;
  json: string;
  xml: string;
  csv: string;
}> {
  const audit = await auditDocumentCompliance(source, options, pdfFileName);

  let inspected: Awaited<ReturnType<typeof inspectPdfFile>> | null = null;
  if (pdfFileName) {
    try {
      inspected = await inspectPdfFile(pdfFileName, true);
    } catch {
      inspected = null;
    }
  }

  let headings = audit.headingsHierarchy.map((h, idx) => {
    const tag = `h${h.level}`;
    const idSlug = h.text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    return {
      index: idx + 1,
      level: h.level,
      tag,
      text: h.text,
      id: idSlug || `heading-${idx + 1}`,
      selector: h.selector,
      pageNumber: h.pageEstimate || 1,
      isSkipped: h.isSkipped,
      isEmpty: h.isEmpty,
    };
  });

  // Fallback to chapter/heading detection from extracted PDF text if no DOM headings found
  if (headings.length === 0 && pdfFileName) {
    try {
      const chapters = await analyzePdfChapters(pdfFileName);
      if (Array.isArray(chapters) && chapters.length > 0) {
        headings = chapters.map((ch, idx) => ({
          index: idx + 1,
          level: ch.level || 1,
          tag: `h${ch.level || 1}`,
          text: ch.title,
          id: `chapter-${idx + 1}`,
          selector: `page-${ch.pageNumber}-heading`,
          pageNumber: ch.pageNumber,
          isSkipped: false,
          isEmpty: false,
        }));
      }
    } catch {
      // ignore fallback errors
    }
  }

  const { tree: bookmarks, totalCount: bookmarksCount } = buildNestedBookmarks(headings);

  const altTags = audit.imagesList.map((img, idx) => {
    const isDecorative = img.hasAlt && img.isEmpty;
    const status: 'valid' | 'decorative' | 'missing' | 'suspicious' = !img.hasAlt
      ? 'missing'
      : img.isSuspicious
      ? 'suspicious'
      : isDecorative
      ? 'decorative'
      : 'valid';
    return {
      index: idx + 1,
      src: img.src,
      alt: img.alt,
      hasAlt: img.hasAlt,
      isDecorative,
      isSuspicious: img.isSuspicious,
      status,
      selector: img.selector,
      pageNumber: img.pageEstimate || 1,
    };
  });

  const missingAltCount = altTags.filter((a) => a.status === 'missing').length;

  const rawKeywords = inspected?.metadata?.keywords || options.metadata?.keywords || '';
  const keywordsList: string[] = Array.isArray(rawKeywords)
    ? rawKeywords.map((k: string) => String(k).trim()).filter(Boolean)
    : rawKeywords
    ? String(rawKeywords)
        .split(',')
        .map((k: string) => k.trim())
        .filter(Boolean)
    : [];

  const report: PdfMetadataSidecarReport = {
    schemaVersion: '1.0',
    exportedAt: new Date().toISOString(),
    document: {
      fileName: inspected?.fileName || pdfFileName || 'document.pdf',
      pageCount: inspected?.pages || 1,
      fileSizeBytes: inspected?.fileSize || 0,
      language: options.accessibility?.language || 'en-US',
      taggedPdf: Boolean(options.accessibility?.screenReaderTags ?? true),
      displayDocTitle: Boolean(options.accessibility?.displayDocTitle ?? true),
    },
    metadata: {
      title:
        inspected?.metadata?.title ||
        options.metadata?.title ||
        headings.find((h) => h.level === 1)?.text ||
        'Untitled Document',
      author: inspected?.metadata?.author || options.metadata?.author || 'HTML2PDF Studio',
      subject:
        inspected?.metadata?.subject ||
        options.metadata?.subject ||
        'Accessibility & Structure Sidecar Audit',
      keywords: keywordsList,
      creator: inspected?.metadata?.creator || 'HTML2PDF Studio Engine',
      producer: inspected?.metadata?.producer || 'Playwright Chromium + pdf-lib',
    },
    complianceSummary: {
      score: audit.score,
      wcagLevel: audit.wcagLevel,
      passedCount: audit.summary.passedCount,
      warningCount: audit.summary.warningCount,
      errorCount: audit.summary.errorCount,
      headingsCount: headings.length,
      bookmarksCount,
      altTagsCount: altTags.length,
      missingAltCount,
      landmarksCount: audit.summary.landmarksCount,
      tablesCount: audit.summary.tablesCount,
    },
    headings,
    bookmarks,
    altTags,
    auditFindings: audit.items,
  };

  return {
    report,
    json: JSON.stringify(report, null, 2),
    xml: serializeSidecarToXml(report),
    csv: serializeSidecarToCsv(report),
  };
}




