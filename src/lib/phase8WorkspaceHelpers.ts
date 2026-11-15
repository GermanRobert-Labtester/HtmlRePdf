/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface PrintSheetProfile {
  id: 'A4' | 'Letter' | 'Legal' | 'Receipt';
  label: string;
  pageSizeValue: string;
  orientation: 'portrait' | 'landscape';
  widthMm: number;
  heightMm: number;
  viewportPx: number;
}

export const PRINT_SHEET_PROFILES: PrintSheetProfile[] = [
  {
    id: 'A4',
    label: 'A4 Portrait (210×297mm)',
    pageSizeValue: 'A4',
    orientation: 'portrait',
    widthMm: 210,
    heightMm: 297,
    viewportPx: 794,
  },
  {
    id: 'Letter',
    label: 'US Letter (8.5×11in)',
    pageSizeValue: 'Letter',
    orientation: 'portrait',
    widthMm: 216,
    heightMm: 279,
    viewportPx: 816,
  },
  {
    id: 'Legal',
    label: 'US Legal (8.5×14in)',
    pageSizeValue: 'Legal',
    orientation: 'portrait',
    widthMm: 216,
    heightMm: 356,
    viewportPx: 816,
  },
  {
    id: 'Receipt',
    label: 'Thermal Receipt (80mm Roll)',
    pageSizeValue: 'Receipt-80mm',
    orientation: 'portrait',
    widthMm: 80,
    heightMm: 220,
    viewportPx: 302,
  },
];

export function buildSheetSimulatorSrcDoc(rawHtml: string, profile: PrintSheetProfile, extraCss = ''): string {
  const baseBody =
    rawHtml && rawHtml.trim().length > 0
      ? rawHtml
      : '<html><body><h1>Document Preview</h1><p>Start typing HTML or Markdown to inspect multi-breakpoint print sheets.</p></body></html>';

  const sheetCss = `<style data-sheet-matrix="${profile.id}">
    html, body {
      margin: 0;
      padding: ${profile.id === 'Receipt' ? '6px 8px' : '14px 16px'};
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: #ffffff;
      color: #0f172a;
      font-size: ${profile.id === 'Receipt' ? '10px' : '11.5px'};
      line-height: 1.42;
      box-sizing: border-box;
    }
    img, svg, table { max-width: 100%; height: auto; }
    ${extraCss}
  </style>`;

  if (/<\/head>/i.test(baseBody)) {
    return baseBody.replace(/<\/head>/i, `${sheetCss}</head>`);
  }
  return `<!DOCTYPE html><html><head>${sheetCss}</head><body>${baseBody}</body></html>`;
}

export interface PageMarginBoxesConfig {
  topLeft: string;
  topCenter: string;
  topRight: string;
  bottomLeft: string;
  bottomCenter: string;
  bottomRight: string;
  fontSizePt: number;
  colorHex: string;
  borderRule: boolean;
}

export const DEFAULT_MARGIN_BOX_CONFIG: PageMarginBoxesConfig = {
  topLeft: '{{title}}',
  topCenter: 'CONFIDENTIAL BRIEFING',
  topRight: '{{date}}',
  bottomLeft: 'HTML2PDF Studio · Provenance Verified',
  bottomCenter: 'Page counter(page) of counter(pages)',
  bottomRight: 'Doc ID: {{doc_id}}',
  fontSizePt: 8.5,
  colorHex: '#475569',
  borderRule: true,
};

export const MARGIN_BOX_PRESETS: Record<
  'legal-footer' | 'academic-running-head' | 'confidential-audit' | 'minimal-folio',
  { label: string; config: PageMarginBoxesConfig }
> = {
  'legal-footer': {
    label: 'Legal Footer & Bates',
    config: {
      topLeft: 'PRIVILEGED & CONFIDENTIAL',
      topCenter: '',
      topRight: 'MATTER NO. 2026-CV-0412',
      bottomLeft: 'Attorney-Client Work Product',
      bottomCenter: 'Page counter(page) of counter(pages)',
      bottomRight: 'Produced via HTML2PDF Studio',
      fontSizePt: 8,
      colorHex: '#334155',
      borderRule: true,
    },
  },
  'academic-running-head': {
    label: 'Academic Running Head',
    config: {
      topLeft: '{{title}}',
      topCenter: '',
      topRight: 'Peer-Reviewed Manuscript',
      bottomLeft: '',
      bottomCenter: '— counter(page) —',
      bottomRight: '',
      fontSizePt: 8.5,
      colorHex: '#1e293b',
      borderRule: false,
    },
  },
  'confidential-audit': {
    label: 'ISO Audit & Release',
    config: {
      topLeft: 'ISO-9001 CONTROLLED DOC',
      topCenter: '{{title}}',
      topRight: 'REV 4.2 · {{date}}',
      bottomLeft: 'Authorized Distribution Only',
      bottomCenter: 'Page counter(page) / counter(pages)',
      bottomRight: 'SHA-256 Verified',
      fontSizePt: 8,
      colorHex: '#475569',
      borderRule: true,
    },
  },
  'minimal-folio': {
    label: 'Minimal Folio Numbers',
    config: {
      topLeft: '',
      topCenter: '',
      topRight: '',
      bottomLeft: '{{title}}',
      bottomCenter: '',
      bottomRight: 'counter(page) / counter(pages)',
      fontSizePt: 8.5,
      colorHex: '#64748b',
      borderRule: false,
    },
  },
};

function formatMarginCssContent(val: string): string {
  const trimmed = val.trim();
  if (!trimmed) return 'none';
  if (trimmed.includes('counter(page)') || trimmed.includes('counter(pages)')) {
    const tokens = trimmed.split(/(counter\(page\)|counter\(pages\))/g);
    const expr = tokens
      .filter((t) => t.length > 0)
      .map((t) =>
        t === 'counter(page)' || t === 'counter(pages)'
          ? t
          : `"${t.replace(/"/g, '\\"')}"`
      )
      .join(' ');
    return expr || 'none';
  }
  return `"${trimmed.replace(/"/g, '\\"')}"`;
}

export function compilePageMarginBoxesCss(cfg: PageMarginBoxesConfig): string {
  const borderTop = cfg.borderRule ? `border-top: 0.5pt solid #cbd5e1; padding-top: 4pt;` : '';
  const borderBottom = cfg.borderRule ? `border-bottom: 0.5pt solid #cbd5e1; padding-bottom: 4pt;` : '';
  const common = `font-size: ${cfg.fontSizePt}pt; color: ${cfg.colorHex}; font-family: Inter, system-ui, sans-serif;`;
  return `/* HTML2PDF Studio @page Margin Boxes */
@page {
  @top-left { content: ${formatMarginCssContent(cfg.topLeft)}; ${common} ${borderBottom} }
  @top-center { content: ${formatMarginCssContent(cfg.topCenter)}; ${common} ${borderBottom} }
  @top-right { content: ${formatMarginCssContent(cfg.topRight)}; ${common} ${borderBottom} }
  @bottom-left { content: ${formatMarginCssContent(cfg.bottomLeft)}; ${common} ${borderTop} }
  @bottom-center { content: ${formatMarginCssContent(cfg.bottomCenter)}; ${common} ${borderTop} }
  @bottom-right { content: ${formatMarginCssContent(cfg.bottomRight)}; ${common} ${borderTop} }
}`;
}

export function compileMarginBoxesHeaderFooterTemplates(cfg: PageMarginBoxesConfig): {
  headerHtml: string;
  footerHtml: string;
} {
  const tokenToSpan = (s: string) =>
    s
      .replace(/counter\(page\)/g, '<span class="pageNumber"></span>')
      .replace(/counter\(pages\)/g, '<span class="totalPages"></span>')
      .replace(/\{\{title\}\}/gi, '<span class="title"></span>')
      .replace(/\{\{date\}\}/gi, '<span class="date"></span>');

  const headerHtml = `<div style="width:100%;font-size:${cfg.fontSizePt}pt;color:${cfg.colorHex};display:flex;justify-content:space-between;align-items:center;padding:0 12mm;${cfg.borderRule ? 'border-bottom:0.5pt solid #cbd5e1;padding-bottom:3pt;' : ''}"><span>${tokenToSpan(cfg.topLeft)}</span><span>${tokenToSpan(cfg.topCenter)}</span><span>${tokenToSpan(cfg.topRight)}</span></div>`;
  const footerHtml = `<div style="width:100%;font-size:${cfg.fontSizePt}pt;color:${cfg.colorHex};display:flex;justify-content:space-between;align-items:center;padding:0 12mm;${cfg.borderRule ? 'border-top:0.5pt solid #cbd5e1;padding-top:3pt;' : ''}"><span>${tokenToSpan(cfg.bottomLeft)}</span><span>${tokenToSpan(cfg.bottomCenter)}</span><span>${tokenToSpan(cfg.bottomRight)}</span></div>`;
  return { headerHtml, footerHtml };
}

export interface DocumentRevisionEntry {
  id: string;
  label: string;
  createdAt: string;
  mode: 'code' | 'markdown';
  content: string;
  customCss: string;
  wordCount: number;
  shaPreview: string;
}

export const VERSION_TIMELINE_STORAGE_KEY = 'html2pdf_version_timeline_v1';

function quickHash(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0').slice(0, 8);
}

const SEED_TIMELINE_VERSIONS: DocumentRevisionEntry[] = [
  {
    id: 'rev-seed-1',
    label: 'v1.0 — Initial Financial Outline',
    createdAt: '2026-01-12T09:15:00.000Z',
    mode: 'code',
    content: `<!DOCTYPE html>
<html>
<head><title>Annual Architecture & Financial Brief</title></head>
<body style="font-family: Inter, sans-serif; padding: 24px; color: #0f172a;">
  <h1>Annual Architecture Brief</h1>
  <p>Baseline Q1 infrastructure capacity was sized at 18,000 renders/day with 99.5% SLA.</p>
  <h2>Key Objectives</h2>
  <ul>
    <li>Stabilize Chromium headless memory pool</li>
    <li>Add deterministic PDF verification checks</li>
  </ul>
</body>
</html>`,
    customCss: 'body { line-height: 1.45; }',
    wordCount: 31,
    shaPreview: 'a1b2c3d4',
  },
  {
    id: 'rev-seed-2',
    label: 'v1.1 — Added Security & Compliance Section',
    createdAt: '2026-01-14T13:40:00.000Z',
    mode: 'code',
    content: `<!DOCTYPE html>
<html>
<head><title>Annual Architecture & Financial Brief</title></head>
<body style="font-family: Inter, sans-serif; padding: 24px; color: #0f172a;">
  <h1>Annual Architecture Brief</h1>
  <p>Updated Q2 infrastructure capacity targets 42,000 renders/day with 99.95% SLA.</p>
  <h2>Key Objectives</h2>
  <ul>
    <li>Stabilize Chromium headless memory pool using /dev/shm tmpfs</li>
    <li>Add deterministic PDF verification & X.509 certificate checks</li>
    <li>Enforce zero-PII redaction preflight gates</li>
  </ul>
</body>
</html>`,
    customCss: 'body { line-height: 1.5; }',
    wordCount: 44,
    shaPreview: 'e5f6a7b8',
  },
  {
    id: 'rev-seed-3',
    label: 'v2.0 — Board Release Candidate',
    createdAt: '2026-01-16T17:05:00.000Z',
    mode: 'code',
    content: `<!DOCTYPE html>
<html>
<head><title>Annual Architecture & Financial Brief</title></head>
<body style="font-family: Inter, sans-serif; padding: 24px; color: #0f172a;">
  <h1>Annual Architecture Brief — Board Release</h1>
  <p>Production Q4 infrastructure capacity reached 85,000 renders/day with 99.99% SLA.</p>
  <h2>Key Objectives & Provenance</h2>
  <ul>
    <li>Stabilize Chromium headless memory pool using /dev/shm tmpfs ring cache</li>
    <li>Add deterministic PDF verification, X.509 signatures & HMAC provenance stamps</li>
    <li>Enforce zero-PII redaction preflight gates across all pipelines</li>
  </ul>
</body>
</html>`,
    customCss: 'body { line-height: 1.5; }\nh1 { border-bottom: 2px solid #0f172a; padding-bottom: 6px; }',
    wordCount: 54,
    shaPreview: '9c8d7e6f',
  },
];

export function loadVersionTimeline(): DocumentRevisionEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(VERSION_TIMELINE_STORAGE_KEY) || 'null');
    if (Array.isArray(raw) && raw.length > 0) return raw;
  } catch {
    // ignore storage errors
  }
  return SEED_TIMELINE_VERSIONS;
}

export function saveVersionTimeline(entries: DocumentRevisionEntry[]): void {
  try {
    localStorage.setItem(VERSION_TIMELINE_STORAGE_KEY, JSON.stringify(entries.slice(0, 40)));
  } catch {
    // ignore storage quota errors
  }
}

export function createRevisionEntry(
  label: string,
  mode: 'code' | 'markdown',
  content: string,
  customCss: string
): DocumentRevisionEntry {
  const words = content
    .replace(/<[^>]+>/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return {
    id: `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    label: label.trim() || `Revision ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
    createdAt: new Date().toISOString(),
    mode,
    content,
    customCss,
    wordCount: words,
    shaPreview: quickHash(content + '\n' + customCss),
  };
}

export interface DiffLineItem {
  kind: 'context' | 'added' | 'removed';
  oldLine?: number;
  newLine?: number;
  text: string;
}

export function computeLineDiff(beforeText: string, afterText: string): {
  lines: DiffLineItem[];
  additions: number;
  deletions: number;
} {
  const a = beforeText.split('\n');
  const b = afterText.split('\n');
  const m = a.length;
  const n = b.length;

  // Guard huge docs cleanly
  if (m * n > 250000) {
    const out: DiffLineItem[] = [];
    const maxLen = Math.max(m, n);
    let additions = 0;
    let deletions = 0;
    for (let i = 0; i < maxLen; i++) {
      if (i < m && i < n && a[i] === b[i]) {
        out.push({ kind: 'context', oldLine: i + 1, newLine: i + 1, text: a[i] });
      } else {
        if (i < m) {
          deletions++;
          out.push({ kind: 'removed', oldLine: i + 1, text: a[i] });
        }
        if (i < n) {
          additions++;
          out.push({ kind: 'added', newLine: i + 1, text: b[i] });
        }
      }
    }
    return { lines: out, additions, deletions };
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const out: DiffLineItem[] = [];
  let i = 0;
  let j = 0;
  let additions = 0;
  let deletions = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ kind: 'context', oldLine: i + 1, newLine: j + 1, text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      deletions++;
      out.push({ kind: 'removed', oldLine: i + 1, text: a[i] });
      i++;
    } else {
      additions++;
      out.push({ kind: 'added', newLine: j + 1, text: b[j] });
      j++;
    }
  }
  while (i < m) {
    deletions++;
    out.push({ kind: 'removed', oldLine: i + 1, text: a[i] });
    i++;
  }
  while (j < n) {
    additions++;
    out.push({ kind: 'added', newLine: j + 1, text: b[j] });
    j++;
  }
  return { lines: out, additions, deletions };
}

export type SmartTableThemeId = 'swiss-grid' | 'sec-financial' | 'modern-zebra' | 'minimal-rules';
export type SmartTableFormulaId = 'none' | 'sum' | 'average' | 'variance';

export interface SmartTableColumn {
  header: string;
  align: 'left' | 'right' | 'center';
}

function parseNumericCell(raw: string): number | null {
  const cleaned = raw.replace(/[$,%\s]/g, '').replace(/,/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function generateSmartTableHtml(opts: {
  caption: string;
  columns: SmartTableColumn[];
  rows: string[][];
  theme: SmartTableThemeId;
  formula: SmartTableFormulaId;
}): string {
  const { caption, columns, rows, theme, formula } = opts;
  const headerBg =
    theme === 'sec-financial'
      ? '#f1f5f9'
      : theme === 'swiss-grid'
      ? '#0f172a'
      : theme === 'modern-zebra'
      ? '#1e3a8a'
      : 'transparent';
  const headerFg =
    theme === 'sec-financial' || theme === 'minimal-rules' ? '#0f172a' : '#ffffff';
  const headerBorder =
    theme === 'sec-financial'
      ? 'border-top:2px solid #0f172a;border-bottom:2px solid #0f172a;'
      : theme === 'minimal-rules'
      ? 'border-bottom:1.5px solid #0f172a;'
      : '';

  const ths = columns
    .map(
      (col) =>
        `<th style="padding:7px 10px;text-align:${col.align};background:${headerBg};color:${headerFg};${headerBorder}font-weight:700;">${col.header}</th>`
    )
    .join('');

  const trs = rows
    .map((r, rIdx) => {
      const rowBg = theme === 'modern-zebra' && rIdx % 2 === 1 ? '#f8fafc' : '#ffffff';
      const tds = columns
        .map((col, cIdx) => {
          const val = r[cIdx] ?? '';
          const numericStyle = col.align === 'right' ? 'font-variant-numeric:tabular-nums;' : '';
          return `<td style="padding:6px 10px;text-align:${col.align};border-bottom:1px solid #e2e8f0;${numericStyle}">${val}</td>`;
        })
        .join('');
      return `<tr style="background:${rowBg};">${tds}</tr>`;
    })
    .join('\n    ');

  let tfoot = '';
  if (formula !== 'none' && rows.length > 0) {
    const footerCells = columns
      .map((col, cIdx) => {
        if (cIdx === 0) {
          const label = formula === 'sum' ? 'TOTAL' : formula === 'average' ? 'AVERAGE' : 'RANGE / DELTA';
          return `<td style="padding:7px 10px;text-align:left;font-weight:800;border-top:1.5px solid #0f172a;">${label}</td>`;
        }
        const nums = rows.map((r) => parseNumericCell(r[cIdx] ?? '')).filter((v): v is number => v !== null);
        if (nums.length === 0) {
          return `<td style="padding:7px 10px;text-align:${col.align};border-top:1.5px solid #0f172a;">—</td>`;
        }
        let val = 0;
        if (formula === 'sum') val = nums.reduce((a, b) => a + b, 0);
        else if (formula === 'average') val = nums.reduce((a, b) => a + b, 0) / nums.length;
        else val = Math.max(...nums) - Math.min(...nums);
        const formatted = Number.isInteger(val) ? val.toLocaleString() : val.toFixed(2);
        return `<td style="padding:7px 10px;text-align:${col.align};font-weight:800;font-variant-numeric:tabular-nums;border-top:1.5px solid #0f172a;">${formatted}</td>`;
      })
      .join('');
    tfoot = `\n  <tfoot>\n    <tr style="background:#f8fafc;">${footerCells}</tr>\n  </tfoot>`;
  }

  return `<figure style="margin:16px 0;break-inside:avoid;">
  ${caption.trim() ? `<figcaption style="font-size:11px;font-weight:700;color:#334155;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.04em;">${caption.trim()}</figcaption>\n  ` : ''}<table style="width:100%;border-collapse:collapse;font-size:11px;font-family:Inter,system-ui,sans-serif;">
  <thead>
    <tr>${ths}</tr>
  </thead>
  <tbody>
    ${trs}
  </tbody>${tfoot}
</table>
</figure>`;
}

export function generateSmartTableMarkdown(opts: {
  columns: SmartTableColumn[];
  rows: string[][];
}): string {
  const header = `| ${opts.columns.map((c) => c.header).join(' | ')} |`;
  const sep = `| ${opts.columns
    .map((c) => (c.align === 'right' ? '---:' : c.align === 'center' ? ':---:' : ':---'))
    .join(' | ')} |`;
  const body = opts.rows
    .map((r) => `| ${opts.columns.map((_, idx) => (r[idx] ?? '').replace(/\|/g, '\\|')).join(' | ')} |`)
    .join('\n');
  return `${header}\n${sep}\n${body}`;
}

export interface CmykSwatchInfo {
  hex: string;
  rgb: string;
  c: number;
  m: number;
  y: number;
  k: number;
  tacPercent: number;
  severity: 'safe' | 'warning' | 'critical';
}

export function estimateRgbToCmykTac(hex: string): CmykSwatchInfo {
  const normalized = hex.replace('#', '');
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : normalized.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;

  const kRaw = 1 - Math.max(r, g, b);
  let cRaw = 0;
  let mRaw = 0;
  let yRaw = 0;
  if (kRaw < 0.999) {
    cRaw = (1 - r - kRaw) / (1 - kRaw);
    mRaw = (1 - g - kRaw) / (1 - kRaw);
    yRaw = (1 - b - kRaw) / (1 - kRaw);
  }
  const c = Math.round(Math.max(0, Math.min(1, cRaw)) * 100);
  const m = Math.round(Math.max(0, Math.min(1, mRaw)) * 100);
  const y = Math.round(Math.max(0, Math.min(1, yRaw)) * 100);
  const k = Math.round(Math.max(0, Math.min(1, kRaw)) * 100);
  const tacPercent = c + m + y + k;
  const severity: CmykSwatchInfo['severity'] =
    tacPercent > 300 ? 'critical' : tacPercent > 240 ? 'warning' : 'safe';
  return {
    hex: `#${full.toUpperCase()}`,
    rgb: `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`,
    c,
    m,
    y,
    k,
    tacPercent,
    severity,
  };
}

export function extractDocumentColorsForCmyk(html: string, css: string): CmykSwatchInfo[] {
  const combined = `${html}\n${css}`;
  const matches = combined.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g) || [];
  const unique = Array.from(new Set(matches.map((m) => m.toUpperCase())));
  if (unique.length === 0) {
    unique.push('#0F172A', '#1E3A8A', '#047857');
  }
  return unique
    .slice(0, 24)
    .map((hex) => estimateRgbToCmykTac(hex))
    .sort((a, b) => b.tacPercent - a.tacPercent);
}

export function applySelectionTransform(
  action: 'keep-together' | 'to-variable' | 'callout' | 'citation' | 'divider',
  selectedText: string,
  mode: 'code' | 'markdown'
): { replacement: string; message: string } {
  const clean = selectedText.trim() || 'Selected Block';
  switch (action) {
    case 'keep-together':
      return {
        replacement:
          mode === 'markdown'
            ? `\n<div style="break-inside: avoid; page-break-inside: avoid;">\n\n${selectedText}\n\n</div>\n`
            : `<div style="break-inside: avoid; page-break-inside: avoid;">${selectedText}</div>`,
        message: 'Wrapped selection in break-inside: avoid container.',
      };
    case 'to-variable': {
      const slug =
        clean
          .replace(/<[^>]+>/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '')
          .slice(0, 24) || 'custom_var';
      return {
        replacement: `{{${slug}}}`,
        message: `Refactored selection into {{${slug}}} variable token.`,
      };
    }
    case 'callout':
      return {
        replacement:
          mode === 'markdown'
            ? `\n<Callout type="info" title="Key Note">\n${clean}\n</Callout>\n`
            : `<aside style="border-left: 4px solid #2563eb; background: #eff6ff; padding: 10px 14px; border-radius: 0 6px 6px 0; margin: 12px 0; break-inside: avoid;">\n  <strong style="display:block;color:#1e40af;margin-bottom:3px;">Key Note</strong>\n  ${selectedText}\n</aside>`,
        message: 'Promoted selection into print admonition callout.',
      };
    case 'citation':
      return {
        replacement:
          mode === 'markdown'
            ? `${selectedText} [^ref_1]`
            : `${selectedText}<sup class="citation-ref" data-cite="ref_1">[1]</sup>`,
        message: 'Attached inline academic citation marker.',
      };
    case 'divider':
      return {
        replacement:
          mode === 'markdown'
            ? `${selectedText}\n\n---\n\n`
            : `${selectedText}\n<hr style="border:none;border-top:1.5px solid #cbd5e1;margin:18px 0;" />\n`,
        message: 'Appended editorial section divider rule.',
      };
  }
}
