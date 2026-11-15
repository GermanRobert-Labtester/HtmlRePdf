/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Braces, Plus, X } from 'lucide-react';

export interface StudioSnippetItem {
  id: string;
  title: string;
  desc: string;
  mode: 'both' | 'html' | 'markdown';
  code: string;
}

export const STUDIO_SNIPPETS: StudioSnippetItem[] = [
  {
    id: 'page-break',
    title: 'Explicit Page Break',
    desc: 'Forces a clean new PDF page immediately after this block.',
    mode: 'both',
    code: '\n<div style="page-break-before: always;"></div>\n',
  },
  {
    id: 'avoid-split',
    title: 'Page-Break Keep-Together Guard',
    desc: 'Prevents figures or clauses from splitting across two PDF pages.',
    mode: 'html',
    code: `\n<section style="break-inside: avoid; page-break-inside: avoid; padding: 14px; border: 1px solid #cbd5e1; border-radius: 8px; margin: 14px 0;">\n  <h3 style="margin-top:0;">Keep Together Section</h3>\n  <p>This block stays intact on a single print page.</p>\n</section>\n`,
  },
  {
    id: 'kpi-grid',
    title: '2-Column Executive KPI Grid',
    desc: 'Responsive crisp print grid with tabular numbers.',
    mode: 'html',
    code: `\n<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 0;break-inside:avoid;">\n  <div style="padding:14px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;">\n    <div style="font-size:10px;text-transform:uppercase;color:#64748b;font-weight:700;">Net Revenue</div>\n    <div style="font-size:22px;font-weight:800;color:#0f172a;margin-top:4px;">$148,920.00</div>\n  </div>\n  <div style="padding:14px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;">\n    <div style="font-size:10px;text-transform:uppercase;color:#64748b;font-weight:700;">On-Time Delivery</div>\n    <div style="font-size:22px;font-weight:800;color:#059669;margin-top:4px;">99.4%</div>\n  </div>\n</div>\n`,
  },
  {
    id: 'signature-block',
    title: 'Dual Signature Execution Block',
    desc: 'Legal party sign-off lines ready for wet or digital signatures.',
    mode: 'html',
    code: `\n<div style="display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-top:32px;break-inside:avoid;">\n  <div><div style="border-bottom:1.5px solid #0f172a;height:38px;"></div><div style="font-size:9pt;color:#475569;margin-top:6px;">Authorized Signatory (Party A) · Date</div></div>\n  <div><div style="border-bottom:1.5px solid #0f172a;height:38px;"></div><div style="font-size:9pt;color:#475569;margin-top:6px;">Authorized Signatory (Party B) · Date</div></div>\n</div>\n`,
  },
  {
    id: 'mdx-callout',
    title: 'MDX Callout Notice Box',
    desc: 'Highlighted info or warning callout parsed in Markdown/MDX.',
    mode: 'markdown',
    code: `\n<Callout type="info" title="Implementation Note">\nAll print conversions execute via deterministic offline Chromium + KaTeX rendering.\n</Callout>\n`,
  },
  {
    id: 'mermaid-flow',
    title: 'Mermaid Architecture Flowchart',
    desc: 'Vector flowchart rendered directly inside HTML preview and PDF.',
    mode: 'markdown',
    code: `\n\`\`\`mermaid\ngraph LR\n  Source[Source Draft] --> Render[Chromium Render]\n  Render --> Verify[Preflight & Seal]\n  Verify --> Archive[(Signed PDF)]\n\`\`\`\n`,
  },
  {
    id: 'katex-formula',
    title: 'KaTeX Display Equation',
    desc: 'Typeset mathematical expression rendered with local KaTeX fonts.',
    mode: 'markdown',
    code: `\n$$\n\\sigma = \\sqrt{\\frac{1}{N} \\sum_{i=1}^{N} (x_i - \\mu)^2}\n$$\n`,
  },
  {
    id: 'vector-chart',
    title: 'Native Vector Bar / Line / Donut Chart',
    desc: 'Offline crisp vector <svg> chart rendered in HTML & Markdown.',
    mode: 'both',
    code: `\n<div data-chart='{"type":"bar","title":"Quarterly Print Output (K Pages)","labels":["Q1","Q2","Q3","Q4"],"values":[42,68,85,112]}'></div>\n`,
  },
  {
    id: 'sparkline',
    title: 'Inline Vector KPI Sparkline',
    desc: 'Compact trend sparkline rendered as vector SVG.',
    mode: 'both',
    code: `\n<div data-chart='{"type":"sparkline","values":[18,24,21,35,42,39,54]}'></div>\n`,
  },
  {
    id: 'barcode',
    title: 'Native 1D / 2D Vector Barcode (Code128 / DataMatrix)',
    desc: 'Crisp vector Code128, EAN-13, or DataMatrix barcode.',
    mode: 'both',
    code: `\n<div data-barcode="code128" data-value="INV-2026-9941" data-label="INV-2026-9941"></div>\n`,
  },
];

interface SnippetLibraryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  editorMode: 'html' | 'markdown';
  onInsertSnippet: (code: string) => void;
}

export const SnippetLibraryDrawer: React.FC<SnippetLibraryDrawerProps> = ({
  isOpen,
  onClose,
  editorMode,
  onInsertSnippet,
}) => {
  if (!isOpen) return null;

  const visibleSnippets = STUDIO_SNIPPETS.filter(
    (s) => s.mode === 'both' || s.mode === editorMode
  );

  return (
    <div
      data-testid="snippet-library-drawer"
      className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/90 p-3 space-y-2 shrink-0"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
          <Braces className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Inline {editorMode === 'markdown' ? 'Markdown / MDX' : 'HTML / CSS Print'} Snippets</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"
          title="Close Snippets"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
        {visibleSnippets.map((snip) => (
          <button
            key={snip.id}
            type="button"
            data-testid={`insert-snippet-${snip.id}`}
            onClick={() => onInsertSnippet(snip.code)}
            className="text-left p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-blue-400 dark:hover:border-blue-500/50 transition group"
          >
            <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-900 dark:text-slate-100">
              <span>{snip.title}</span>
              <Plus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 opacity-70 group-hover:opacity-100 shrink-0" />
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
              {snip.desc}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
