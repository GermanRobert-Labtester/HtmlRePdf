/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { PrintImageShaderMode } from '../components/Phase7StudioModals';

export type StudioUiTheme =
  | 'obsidian-carbon'
  | 'nordic-frost'
  | 'solarized-paper'
  | 'swiss-crimson'
  | 'emerald-terminal'
  | 'tokyo-night-neon'
  | 'warm-parchment'
  | 'bauhaus-monochrome'
  | 'cyberpunk-amber'
  | 'high-contrast-daylight'
  | 'fedora-workstation-blue'
  | 'swiss-grid-international'
  | 'oxford-vellum-scholar'
  | 'titanium-industrial-dark'
  | 'solarized-prepress-light';

export const STUDIO_UI_THEMES: Array<{
  id: StudioUiTheme;
  label: string;
  isDark: boolean;
}> = [
  { id: 'obsidian-carbon', label: 'Obsidian Carbon', isDark: true },
  { id: 'nordic-frost', label: 'Nordic Frost', isDark: false },
  { id: 'solarized-paper', label: 'Solarized Paper', isDark: false },
  { id: 'swiss-crimson', label: 'Swiss Crimson', isDark: false },
  { id: 'emerald-terminal', label: 'Emerald Terminal', isDark: true },
  { id: 'tokyo-night-neon', label: 'Tokyo Night Neon', isDark: true },
  { id: 'warm-parchment', label: 'Warm Parchment', isDark: false },
  { id: 'bauhaus-monochrome', label: 'Bauhaus Monochrome', isDark: false },
  { id: 'cyberpunk-amber', label: 'Cyberpunk Amber', isDark: true },
  { id: 'high-contrast-daylight', label: 'High-Contrast Daylight', isDark: false },
  { id: 'fedora-workstation-blue', label: 'Fedora Workstation Blue', isDark: true },
  { id: 'swiss-grid-international', label: 'Swiss Grid International', isDark: false },
  { id: 'oxford-vellum-scholar', label: 'Oxford Vellum Scholar', isDark: false },
  { id: 'titanium-industrial-dark', label: 'Titanium Industrial Dark', isDark: true },
  { id: 'solarized-prepress-light', label: 'Solarized Prepress Light', isDark: false },
];

export type WorkspaceLayoutMode =
  | 'split-50-50'
  | 'three-column'
  | 'focus-authoring'
  | 'presentation-theater'
  | 'quad-grid-command'
  | 'vertical-ultrawide'
  | 'zen-print-proof'
  | 'agent-ops-cockpit'
  | 'fedora-kernel-noc'
  | 'magazine-spread-facing'
  | 'dataroom-binder-desk'
  | 'prepress-separation-bench'
  | 'contract-redline-bench'
  | 'scientific-stem-workbench';

export const WORKSPACE_LAYOUT_MODES: Array<{
  id: WorkspaceLayoutMode;
  label: string;
  shortcut: string;
  description: string;
}> = [
  { id: 'split-50-50', label: 'Split 50/50', shortcut: 'Alt+1', description: 'Balanced side-by-side editor and live preview' },
  { id: 'three-column', label: '3-Col Outline', shortcut: 'Alt+2', description: 'DOM outline tree, source editor, and live preview' },
  { id: 'focus-authoring', label: 'Focus Author', shortcut: 'Alt+3', description: 'Full-width distraction-free HTML/Markdown editor' },
  { id: 'presentation-theater', label: 'Theater Preview', shortcut: 'Alt+4', description: 'Full-width PDF and live preview proofing stage' },
  { id: 'quad-grid-command', label: 'Quad Grid Command', shortcut: 'Alt+5', description: 'Outline, source, live preview, and embedded Linux PSI telemetry' },
  { id: 'vertical-ultrawide', label: 'Vertical Stack', shortcut: 'Alt+6', description: 'Top-to-bottom stacked editor and full-width print sheet preview' },
  { id: 'zen-print-proof', label: 'Zen Print Proof', shortcut: 'Alt+7', description: 'Full-screen proof mode with floating zoom and sheet toggle pill' },
  { id: 'agent-ops-cockpit', label: 'Agent Ops Cockpit', shortcut: 'Alt+8', description: 'Source and preview paired with live MCP, locks, and circuit breaker rail' },
  { id: 'fedora-kernel-noc', label: 'Fedora Kernel NOC', shortcut: 'Alt+9', description: 'Subsystem telemetry, transient cgroups, auditd & SELinux monitor' },
  { id: 'magazine-spread-facing', label: 'Facing Spread Studio', shortcut: 'Alt+0', description: 'Dual-page verso/recto spread preview with spine fold & gutter simulation' },
  { id: 'dataroom-binder-desk', label: 'Data-Room Binder Desk', shortcut: 'Alt+-', description: 'Deal-room exhibit tabs, Bates stamp verification, and multi-document scratchpad' },
  { id: 'prepress-separation-bench', label: 'Prepress Separation Bench', shortcut: 'Alt+=', description: 'Spot-color plates, Pantone/foil preview, and CMYK ink density inspection' },
  { id: 'contract-redline-bench', label: 'Contract Redline Bench', shortcut: 'Alt+[', description: 'Legal clause risk matrix, X.509 signing, and redline diff cockpit' },
  { id: 'scientific-stem-workbench', label: 'Scientific STEM Workbench', shortcut: 'Alt+]', description: 'KaTeX equations, parametric plots, and geospatial grid workbench' },
];

export interface WorkspaceSnapshot {
  id: string;
  name: string;
  createdAt: string;
  inputMode: 'upload' | 'code' | 'markdown' | 'slides' | 'invoice' | 'bilingual' | 'url';
  rawHtml: string;
  markdownCode: string;
  markdownTheme: 'editorial' | 'technical' | 'executive';
  options: Record<string, any>;
  studioTheme: StudioUiTheme;
  workspaceLayout: WorkspaceLayoutMode;
  filenameTemplate: string;
  previewTab: 'screen' | 'print' | 'pdf';
  wordCount: number;
}

export const SEED_WORKSPACE_SNAPSHOTS: WorkspaceSnapshot[] = [
  {
    id: 'seed-q4-exec',
    name: 'Executive Q4 Financial Report',
    createdAt: '2026-01-15T09:30:00.000Z',
    inputMode: 'code',
    rawHtml: `<!DOCTYPE html>
<html>
<head><title>Q4 Financial & Operational Review</title></head>
<body style="font-family: Inter, system-ui, sans-serif; color:#0f172a; padding:24px;">
  <h1>Q4 Executive Financial Summary</h1>
  <p>Prepared for {{organization}} Board Review on {{reportDate}}.</p>
  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:16px 0;break-inside:avoid;">
    <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;"><strong>ARR</strong><div style="font-size:20px;font-weight:800;">$48.6M</div></div>
    <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;"><strong>Gross Margin</strong><div style="font-size:20px;font-weight:800;">79.4%</div></div>
    <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;"><strong>Net Retention</strong><div style="font-size:20px;font-weight:800;">124%</div></div>
  </div>
  <h2>Regional Revenue Breakdown</h2>
  <p>North America and EMEA enterprise expansions drove 84% of net new annual recurring bookings.</p>
</body>
</html>`,
    markdownCode: '# Q4 Executive Financial Summary\n\nPrepared for **{{organization}}**.\n',
    markdownTheme: 'executive',
    options: { pageSize: 'A4', orientation: 'portrait' },
    studioTheme: 'nordic-frost',
    workspaceLayout: 'split-50-50',
    filenameTemplate: '{title}_{date}_{theme}',
    previewTab: 'screen',
    wordCount: 42,
  },
  {
    id: 'seed-legal-msa',
    name: 'Legal MSA Discovery Draft',
    createdAt: '2026-01-16T14:15:00.000Z',
    inputMode: 'code',
    rawHtml: `<!DOCTYPE html>
<html>
<head><title>Master Services Agreement — Discovery Exhibit</title></head>
<body style="font-family: Georgia, serif; color:#111827; padding:24px; line-height:1.5;">
  <h1>Master Services Agreement</h1>
  <p>Entered into between <strong>{{clientName}}</strong> and Provider, effective {{effectiveDate}}.</p>
  <h2>1. Scope of Services & Confidentiality</h2>
  <p>All deliverables marked confidential remain subject to the Mutual Protective Order.</p>
  <div style="margin-top:28px;display:grid;grid-template-columns:1fr 1fr;gap:24px;break-inside:avoid;">
    <div style="border-top:1px solid #334155;padding-top:6px;"><strong>Client Authorized Signatory</strong><br/>Date: ____________</div>
    <div style="border-top:1px solid #334155;padding-top:6px;"><strong>Provider Counsel</strong><br/>Date: ____________</div>
  </div>
</body>
</html>`,
    markdownCode: '# Master Services Agreement\n\nConfidential discovery exhibit for {{clientName}}.\n',
    markdownTheme: 'editorial',
    options: { pageSize: 'Letter', orientation: 'portrait' },
    studioTheme: 'solarized-paper',
    workspaceLayout: 'split-50-50',
    filenameTemplate: '{title}_{pageSize}_{sha8}',
    previewTab: 'screen',
    wordCount: 48,
  },
];

export interface DomOutlineNode {
  id: string;
  kind: 'heading' | 'page-break' | 'table' | 'variable';
  level: number;
  label: string;
  line: number;
  offset: number;
  varName?: string;
}

export function extractDomOutlineNodes(
  mode: 'code' | 'markdown' | string,
  source: string
): DomOutlineNode[] {
  const nodes: DomOutlineNode[] = [];
  if (!source) return nodes;

  const lines = source.split('\n');
  let charOffset = 0;

  if (mode === 'markdown') {
    const seenVars = new Set<string>();
    lines.forEach((lineText, idx) => {
      const lineNum = idx + 1;
      const headingMatch = lineText.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        nodes.push({
          id: `md-h-${lineNum}-${nodes.length}`,
          kind: 'heading',
          level: headingMatch[1].length,
          label: headingMatch[2].replace(/[*_`#]+/g, '').trim().slice(0, 60),
          line: lineNum,
          offset: charOffset,
        });
      }
      if (/^---+$|<PageBreak|page-break-before\s*:\s*always/i.test(lineText.trim())) {
        nodes.push({
          id: `md-pb-${lineNum}-${nodes.length}`,
          kind: 'page-break',
          level: 1,
          label: 'Page Break',
          line: lineNum,
          offset: charOffset,
        });
      }
      if (/^\|.+\|.+\|/.test(lineText.trim()) && (idx === 0 || !/^\|/.test(lines[idx - 1].trim()))) {
        nodes.push({
          id: `md-tbl-${lineNum}-${nodes.length}`,
          kind: 'table',
          level: 2,
          label: 'Markdown Table',
          line: lineNum,
          offset: charOffset,
        });
      }
      const varRx = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;
      let m: RegExpExecArray | null;
      while ((m = varRx.exec(lineText)) !== null) {
        if (!seenVars.has(m[1])) {
          seenVars.add(m[1]);
          nodes.push({
            id: `md-var-${m[1]}-${lineNum}`,
            kind: 'variable',
            level: 3,
            label: `{{${m[1]}}}`,
            line: lineNum,
            offset: charOffset + m.index,
            varName: m[1],
          });
        }
      }
      charOffset += lineText.length + 1;
    });
    return nodes;
  }

  // HTML source outline extraction
  const seenVars = new Set<string>();
  lines.forEach((lineText, idx) => {
    const lineNum = idx + 1;
    const hRx = /<h([1-4])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
    let hm: RegExpExecArray | null;
    while ((hm = hRx.exec(lineText)) !== null) {
      const clean = hm[2].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      if (clean) {
        nodes.push({
          id: `html-h-${lineNum}-${hm.index}`,
          kind: 'heading',
          level: Number(hm[1]),
          label: clean.slice(0, 60),
          line: lineNum,
          offset: charOffset + hm.index,
        });
      }
    }
    if (/page-break-(?:before|after)\s*:\s*always|break-(?:before|after)\s*:\s*page|class=["'][^"']*page-break/i.test(lineText)) {
      nodes.push({
        id: `html-pb-${lineNum}-${nodes.length}`,
        kind: 'page-break',
        level: 1,
        label: 'Page Break',
        line: lineNum,
        offset: charOffset,
      });
    }
    if (/<table\b/i.test(lineText)) {
      nodes.push({
        id: `html-tbl-${lineNum}-${nodes.length}`,
        kind: 'table',
        level: 2,
        label: 'HTML Table',
        line: lineNum,
        offset: charOffset,
      });
    }
    const varRx = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;
    let vm: RegExpExecArray | null;
    while ((vm = varRx.exec(lineText)) !== null) {
      if (!seenVars.has(vm[1])) {
        seenVars.add(vm[1]);
        nodes.push({
          id: `html-var-${vm[1]}-${lineNum}`,
          kind: 'variable',
          level: 3,
          label: `{{${vm[1]}}}`,
          line: lineNum,
          offset: charOffset + vm.index,
          varName: vm[1],
        });
      }
    }
    charOffset += lineText.length + 1;
  });

  return nodes;
}

export interface PrintBlockItem {
  id: string;
  title: string;
  subtitle: string;
  html: string;
  markdown: string;
}

export const PRINT_BLOCKS_GALLERY: PrintBlockItem[] = [
  {
    id: 'signature-block',
    title: 'Two-Party Signature Grid',
    subtitle: 'Print-safe execution lines with break-inside: avoid',
    html: `\n<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:20px 0;padding-top:16px;break-inside:avoid;">
  <div style="border-top:1.5px solid #334155;padding-top:8px;">
    <div style="font-size:11px;font-weight:700;color:#0f172a;">Authorized Signatory (Party A)</div>
    <div style="font-size:10px;color:#64748b;margin-top:4px;">Name / Title / Date: _____________________</div>
  </div>
  <div style="border-top:1.5px solid #334155;padding-top:8px;">
    <div style="font-size:11px;font-weight:700;color:#0f172a;">Authorized Signatory (Party B)</div>
    <div style="font-size:10px;color:#64748b;margin-top:4px;">Name / Title / Date: _____________________</div>
  </div>
</div>\n`,
    markdown: `\n<div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:20px 0;break-inside:avoid;">
  <div><strong>Party A Signature:</strong> ______________________<br/><small>Date: ____________</small></div>
  <div><strong>Party B Signature:</strong> ______________________<br/><small>Date: ____________</small></div>
</div>\n`,
  },
  {
    id: 'confidential-banner',
    title: 'Confidential Notice Banner',
    subtitle: 'High-contrast legal & board distribution header',
    html: `\n<div style="border:1.5px solid #991b1b;background:#fef2f2;color:#7f1d1d;padding:10px 14px;border-radius:6px;margin:14px 0;font-size:11px;break-inside:avoid;">
  <strong>CONFIDENTIAL — RESTRICTED DISTRIBUTION:</strong> Prepared exclusively for authorized recipients. Unauthorized reproduction or distribution is prohibited.
</div>\n`,
    markdown: `\n> **CONFIDENTIAL — RESTRICTED DISTRIBUTION:** Prepared exclusively for authorized recipients.\n`,
  },
  {
    id: 'kpi-metric-strip',
    title: '4-Column Executive KPI Strip',
    subtitle: 'Balanced financial metrics grid for reports',
    html: `\n<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:16px 0;break-inside:avoid;">
  <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
    <div style="font-size:9px;text-transform:uppercase;color:#64748b;font-weight:700;">Annual Revenue</div>
    <div style="font-size:18px;font-weight:800;color:#0f172a;margin-top:2px;">$14.8M</div>
  </div>
  <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
    <div style="font-size:9px;text-transform:uppercase;color:#64748b;font-weight:700;">Gross Margin</div>
    <div style="font-size:18px;font-weight:800;color:#047857;margin-top:2px;">81.2%</div>
  </div>
  <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
    <div style="font-size:9px;text-transform:uppercase;color:#64748b;font-weight:700;">Active Customers</div>
    <div style="font-size:18px;font-weight:800;color:#1d4ed8;margin-top:2px;">1,420</div>
  </div>
  <div style="border:1px solid #cbd5e1;border-radius:8px;padding:10px;background:#f8fafc;">
    <div style="font-size:9px;text-transform:uppercase;color:#64748b;font-weight:700;">SLA Uptime</div>
    <div style="font-size:18px;font-weight:800;color:#0f172a;margin-top:2px;">99.98%</div>
  </div>
</div>\n`,
    markdown: `\n| Annual Revenue | Gross Margin | Active Customers | SLA Uptime |\n| :---: | :---: | :---: | :---: |\n| **$14.8M** | **81.2%** | **1,420** | **99.98%** |\n`,
  },
  {
    id: 'two-col-comparison',
    title: 'Two-Column Comparison Card',
    subtitle: 'Side-by-side option breakdown',
    html: `\n<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 0;break-inside:avoid;">
  <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;">
    <h4 style="margin:0 0 6px 0;font-size:13px;color:#0f172a;">Standard Tier</h4>
    <ul style="margin:0;padding-left:16px;font-size:11px;color:#334155;"><li>Up to 50,000 renders / mo</li><li>99.5% SLA guarantee</li></ul>
  </div>
  <div style="border:1.5px solid #2563eb;border-radius:8px;padding:12px;background:#eff6ff;">
    <h4 style="margin:0 0 6px 0;font-size:13px;color:#1e3a8a;">Enterprise Cluster</h4>
    <ul style="margin:0;padding-left:16px;font-size:11px;color:#1e40af;"><li>Unlimited isolated Chromium pool</li><li>Dedicated 99.99% SLA + X.509 signing</li></ul>
  </div>
</div>\n`,
    markdown: `\n| Feature | Standard Tier | Enterprise Cluster |\n| :--- | :--- | :--- |\n| Monthly Renders | 50,000 | Unlimited Pool |\n| Security & SLA | 99.5% SLA | 99.99% + X.509 Signing |\n`,
  },
  {
    id: 'pricing-summary-table',
    title: 'Pricing & Tax Summary Table',
    subtitle: 'Right-aligned financial invoice ledger',
    html: `\n<table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:11px;break-inside:avoid;">
  <thead>
    <tr style="background:#0f172a;color:#ffffff;">
      <th style="padding:7px 10px;text-align:left;">Line Item</th>
      <th style="padding:7px 10px;text-align:right;">Qty</th>
      <th style="padding:7px 10px;text-align:right;">Unit Price</th>
      <th style="padding:7px 10px;text-align:right;">Amount</th>
    </tr>
  </thead>
  <tbody>
    <tr><td style="padding:7px 10px;border-bottom:1px solid #e2e8f0;">Enterprise PDF Platform License</td><td style="padding:7px 10px;text-align:right;border-bottom:1px solid #e2e8f0;">1</td><td style="padding:7px 10px;text-align:right;border-bottom:1px solid #e2e8f0;">$4,500.00</td><td style="padding:7px 10px;text-align:right;border-bottom:1px solid #e2e8f0;">$4,500.00</td></tr>
    <tr><td colspan="3" style="padding:7px 10px;text-align:right;font-weight:700;">Total Due (Net 30)</td><td style="padding:7px 10px;text-align:right;font-weight:800;">$4,500.00</td></tr>
  </tbody>
</table>\n`,
    markdown: `\n| Line Item | Qty | Unit Price | Amount |\n| :--- | ---: | ---: | ---: |\n| Enterprise PDF Platform License | 1 | $4,500.00 | $4,500.00 |\n| **Total Due (Net 30)** | | | **$4,500.00** |\n`,
  },
  {
    id: 'callout-admonition',
    title: 'Print Admonition Callout',
    subtitle: 'Left-accented executive note box',
    html: `\n<aside style="border-left:4px solid #2563eb;background:#f8fafc;padding:10px 14px;border-radius:0 6px 6px 0;margin:14px 0;font-size:11px;break-inside:avoid;">
  <strong style="color:#1e40af;display:block;margin-bottom:3px;">Key Takeaway</strong>
  All compliance figures were reconciled against primary ledger extracts prior to publication.
</aside>\n`,
    markdown: `\n<Callout type="info" title="Key Takeaway">\nAll compliance figures were reconciled against primary ledger extracts prior to publication.\n</Callout>\n`,
  },
];

export async function optimizeImageFileForPrint(
  file: File,
  opts: {
    maxWidthPx?: number;
    quality?: number;
    targetShader?: PrintImageShaderMode;
  } = {}
): Promise<{
  dataUrl: string;
  originalBytes: number;
  optimizedBytes: number;
  width: number;
  height: number;
  savingsPercent: number;
}> {
  const maxWidthPx = opts.maxWidthPx ?? 1600;
  const quality = opts.quality ?? 0.86;
  const originalBytes = file.size;

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode pasted/selected image'));
      el.src = bitmapUrl;
    });

    const scale = img.naturalWidth > maxWidthPx ? maxWidthPx / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D canvas unavailable');
    }

    if (opts.targetShader === 'monochrome-high-contrast') {
      ctx.filter = 'grayscale(100%) contrast(155%)';
    } else if (opts.targetShader === 'archival-sepia') {
      ctx.filter = 'sepia(85%) contrast(106%)';
    }
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/webp', quality);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', quality);
    }
    const b64 = dataUrl.split(',')[1] || '';
    const optimizedBytes = Math.round((b64.length * 3) / 4);
    const savingsPercent =
      originalBytes > 0
        ? Math.max(0, Math.round(((originalBytes - optimizedBytes) / originalBytes) * 100))
        : 0;

    return {
      dataUrl,
      originalBytes,
      optimizedBytes,
      width,
      height,
      savingsPercent,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function generateSamplePrintFigureFile(): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = 2200;
  canvas.height = 1100;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 2200, 1100);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(140, 420, 320, 520);
    ctx.fillStyle = '#818cf8';
    ctx.fillRect(580, 280, 320, 660);
    ctx.fillStyle = '#34d399';
    ctx.fillRect(1020, 190, 320, 750);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(1460, 320, 320, 620);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('High-DPI Print Revenue Benchmark (300 DPI Sample)', 140, 120);
  }
  const blob = await new Promise<Blob>((resolve) =>
    canvas.toBlob((b) => resolve(b || new Blob([''], { type: 'image/png' })), 'image/png')
  );
  return new File([blob], 'sample-print-benchmark.png', { type: 'image/png' });
}

export function resolvePhase7FilenameTemplate(
  template: string,
  ctx: {
    title?: string;
    preset?: string;
    index?: number;
    theme?: string;
    pageSize?: string;
    mode?: string;
    tab?: string;
    contentSeed?: string;
  }
): string {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const timeStr = now.toTimeString().slice(0, 8).replace(/:/g, '');
  const slug = (v: string | undefined, fallback: string) =>
    (v || fallback).replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '') || fallback;

  const seed = ctx.contentSeed || `${ctx.title || 'doc'}:${ctx.mode || 'code'}`;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const sha8 = (h >>> 0).toString(16).padStart(8, '0').slice(0, 8);

  const raw = (template || '{title}_{date}')
    .replace(/\{title\}/gi, slug(ctx.title, 'document'))
    .replace(/\{date\}/gi, dateStr)
    .replace(/\{time\}/gi, timeStr)
    .replace(/\{theme\}/gi, slug(ctx.theme, 'default'))
    .replace(/\{pageSize\}/gi, slug(ctx.pageSize, 'A4'))
    .replace(/\{mode\}/gi, slug(ctx.mode, 'code'))
    .replace(/\{tab\}/gi, slug(ctx.tab, 'Main'))
    .replace(/\{sha8\}/gi, sha8)
    .replace(/\{preset\}/gi, slug(ctx.preset, 'custom'))
    .replace(/\{index\}/gi, String(ctx.index ?? 1))
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');

  return (raw || 'document').slice(0, 80);
}

export function buildPrintImageShaderHeadMarkup(preset: PrintImageShaderMode | undefined): string {
  if (!preset || preset === 'none') return '';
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

  return `<svg id="studio-print-shader-defs" width="0" height="0" style="position:absolute" aria-hidden="true">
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
  </defs>
</svg>
<style data-studio-print-shader="${preset}">
  img, figure img { filter: ${cssFilter} !important; }
</style>`;
}

export const SCROLL_SYNC_BRIDGE_SCRIPT = `
<script data-studio-scroll-sync="1">
(function() {
  var lastHighlightEl = null;
  window.addEventListener('message', function(ev) {
    if (!ev || !ev.data) return;
    if (ev.data.type === 'STUDIO_SCROLL_RATIO') {
      var docEl = document.documentElement;
      var bodyEl = document.body;
      var maxScroll = Math.max(1, Math.max(docEl.scrollHeight, bodyEl ? bodyEl.scrollHeight : 0) - window.innerHeight);
      window.scrollTo({ top: (ev.data.ratio || 0) * maxScroll, behavior: 'auto' });
      if (typeof ev.data.targetText === 'string' && ev.data.targetText.trim().length > 1) {
        var needle = ev.data.targetText.trim().toLowerCase();
        var candidates = document.querySelectorAll('h1,h2,h3,h4,p,table');
        for (var i = 0; i < candidates.length; i++) {
          var el = candidates[i];
          if ((el.textContent || '').trim().toLowerCase().indexOf(needle) !== -1) {
            if (lastHighlightEl) lastHighlightEl.style.outline = '';
            el.style.outline = '2px solid #f59e0b';
            el.style.outlineOffset = '4px';
            lastHighlightEl = el;
            setTimeout(function(target) {
              if (target) target.style.outline = '';
            }, 1200, el);
            break;
          }
        }
      }
    }
    if (ev.data.type === 'STUDIO_SCROLL_TO_NODE') {
      var needle2 = (ev.data.text || '').trim().toLowerCase();
      var els = document.querySelectorAll('h1,h2,h3,h4,table,p,.page-break,[style*="page-break-before"]');
      for (var j = 0; j < els.length; j++) {
        var node = els[j];
        if (needle2 && (node.textContent || '').trim().toLowerCase().indexOf(needle2) !== -1) {
          node.scrollIntoView({ behavior: 'smooth', block: 'center' });
          node.style.outline = '2px solid #3b82f6';
          node.style.outlineOffset = '4px';
          setTimeout(function(t) { if (t) t.style.outline = ''; }, 1400, node);
          break;
        }
      }
    }
  });
})();
</script>`;
