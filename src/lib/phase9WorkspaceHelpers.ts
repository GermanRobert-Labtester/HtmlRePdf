/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface StudioDocumentTab {
  id: string;
  title: string;
  html: string;
  css: string;
  isDirty: boolean;
  createdAt: number;
  pinned: boolean;
  tag?: string;
  pdfFileName?: string | null;
}

export const SEED_DOCUMENT_TABS: StudioDocumentTab[] = [
  {
    id: 'tab-main',
    title: 'Executive Briefing',
    html: `<div class="p-8 max-w-4xl mx-auto font-sans text-slate-800">
  <div class="border-b border-slate-200 pb-4 mb-6">
    <div class="text-xs uppercase tracking-widest text-indigo-600 font-mono font-semibold">Universal PDF Studio // Phase 9</div>
    <h1 class="text-3xl font-extrabold tracking-tight mt-1 text-slate-900">Fedora Enterprise Systems Audit & Provenance Report</h1>
    <p class="text-sm text-slate-500 mt-1 font-mono">Document Ref: AUDIT-2026-F41-09 // RFC-3161 Timestamped</p>
  </div>

  <div class="grid grid-cols-3 gap-4 mb-8">
    <div class="border border-slate-200 p-4 rounded-none bg-slate-50">
      <div class="text-xs text-slate-500 font-mono">Kernel Security Policy</div>
      <div class="text-xl font-bold font-mono text-emerald-600 mt-1">SELinux Enforcing</div>
      <div class="text-xs text-slate-500 mt-1">Targeted policy v3.15</div>
    </div>
    <div class="border border-slate-200 p-4 rounded-none bg-slate-50">
      <div class="text-xs text-slate-500 font-mono">Memory Shield</div>
      <div class="text-xl font-bold font-mono text-indigo-600 mt-1">systemd-oomd + zRAM</div>
      <div class="text-xs text-slate-500 mt-1">zstd compression 4:1</div>
    </div>
    <div class="border border-slate-200 p-4 rounded-none bg-slate-50">
      <div class="text-xs text-slate-500 font-mono">Tool Catalog</div>
      <div class="text-xl font-bold font-mono text-amber-600 mt-1">127 MCP Tools</div>
      <div class="text-xs text-slate-500 mt-1">Deterministic receipts & replay</div>
    </div>
  </div>

  <section class="mb-6">
    <h2 class="text-lg font-bold text-slate-900 border-b border-slate-200 pb-2 mb-3">1. Executive Summary</h2>
    <p class="text-sm leading-relaxed text-slate-700 mb-3">
      This dossier summarizes the infrastructure state and prepress readiness across Linux container runtimes and AI Agent workflows. Utilizing subvolume reflink copy-on-write isolation, CPU task pinning, and post-quantum cryptographic digests, the environment delivers microsecond PDF rendering resilience.
    </p>
    <p class="text-sm leading-relaxed text-slate-700">
      All compiled AcroForms and multi-column publications conform to PDF/X-4 and PDF/UA-2 ISO accessibility standards.
    </p>
  </section>
</div>`,
    css: `@page {
  size: letter portrait;
  margin: 18mm 16mm 20mm 16mm;
  @bottom-right {
    content: "Page " counter(page) " of " counter(pages);
    font-size: 8pt;
    font-family: monospace;
    color: #64748b;
  }
}`,
    isDirty: false,
    createdAt: Date.now() - 3600000,
    pinned: true,
    tag: 'Executive',
  },
  {
    id: 'tab-magazine',
    title: 'Magazine 3-Column',
    html: `<div class="magazine-container max-w-5xl mx-auto p-6 font-serif">
  <header class="text-center border-b-2 border-black pb-4 mb-6">
    <div class="text-xs uppercase tracking-widest font-sans font-bold">The Prepress Review // Issue 42</div>
    <h1 class="text-4xl font-black mt-2">Harmonic Typography & Precision Grids</h1>
    <p class="text-sm italic text-gray-600 mt-1">By Lead Architect, Studio Systems Division</p>
  </header>
  <div class="magazine-grid" style="column-count: 3; column-gap: 24px; column-rule: 1px solid #e2e8f0;">
    <p class="text-xs leading-relaxed text-justify mb-4">
      <span class="float-left text-4xl font-bold font-sans leading-none pr-2 pt-1">M</span>odern document composition demands an uncompromising bridge between continuous screen layouts and the deterministic physics of physical paper. In high-density editorial publishing, columns must balance dynamically.
    </p>
    <p class="text-xs leading-relaxed text-justify mb-4">
      When mathematical grids intersect with automated hyphenation and line justification, rag variations diminish. The typesetting engine must compute baseline grids and distribute vertical whitespace across multiple columns simultaneously.
    </p>
    <p class="text-xs leading-relaxed text-justify mb-4">
      Prepress separation plates for spot colors (Pantone Reflex Blue, metallic foils) are validated directly against total area ink coverage (TAC) curves to eliminate offset printing press smudging.
    </p>
  </div>
</div>`,
    css: `@page {
  size: A4 portrait;
  margin: 15mm;
}`,
    isDirty: false,
    createdAt: Date.now() - 1800000,
    pinned: false,
    tag: 'Editorial',
  },
  {
    id: 'tab-dataroom',
    title: 'Data-Room Deal Binder',
    html: `<div class="p-8 max-w-4xl mx-auto font-sans">
  <div class="border-2 border-slate-900 p-6 mb-6">
    <div class="text-xs font-mono uppercase tracking-widest text-slate-500">Project Apex // Confidential Binder</div>
    <h1 class="text-2xl font-bold mt-1 text-slate-950">Master Acquisition & Asset Schedule</h1>
    <div class="text-xs font-mono text-slate-600 mt-2">Bates Range: APEX-00001 to APEX-00450</div>
  </div>
  <table class="w-full text-xs font-mono border-collapse border border-slate-300">
    <thead>
      <tr class="bg-slate-100 text-left">
        <th class="p-2 border border-slate-300">Section</th>
        <th class="p-2 border border-slate-300">Exhibit</th>
        <th class="p-2 border border-slate-300">Description</th>
        <th class="p-2 border border-slate-300">Security Clearance</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="p-2 border border-slate-300 font-bold">Tab 1</td>
        <td class="p-2 border border-slate-300">EX-01</td>
        <td class="p-2 border border-slate-300">Asset Purchase Agreement (Final)</td>
        <td class="p-2 border border-slate-300 text-emerald-700">Level 4 Redacted</td>
      </tr>
      <tr>
        <td class="p-2 border border-slate-300 font-bold">Tab 2</td>
        <td class="p-2 border border-slate-300">EX-02</td>
        <td class="p-2 border border-slate-300">Audited Financial Statements (FY24-25)</td>
        <td class="p-2 border border-slate-300 text-amber-700">Strictly Confidential</td>
      </tr>
      <tr>
        <td class="p-2 border border-slate-300 font-bold">Tab 3</td>
        <td class="p-2 border border-slate-300">EX-03</td>
        <td class="p-2 border border-slate-300">Intellectual Property & Patents Schedule</td>
        <td class="p-2 border border-slate-300 text-indigo-700">Proprietary</td>
      </tr>
    </tbody>
  </table>
</div>`,
    css: `@page {
  size: letter landscape;
  margin: 15mm;
}`,
    isDirty: false,
    createdAt: Date.now() - 900000,
    pinned: false,
    tag: 'Legal',
  },
];

export function createNewDocumentTab(title = 'Untitled Document', template?: string): StudioDocumentTab {
  const id = `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    title,
    html: template || `<div class="p-8 max-w-4xl mx-auto font-sans text-slate-800">
  <h1 class="text-2xl font-bold tracking-tight mb-4">${title}</h1>
  <p class="text-sm text-slate-600 leading-relaxed">
    Start editing this document using the studio workspace editor.
  </p>
</div>`,
    css: `@page {\n  size: letter portrait;\n  margin: 20mm 15mm;\n}`,
    isDirty: true,
    createdAt: Date.now(),
    pinned: false,
    tag: 'Custom',
  };
}

export interface FacingSpreadConfig {
  enabled: boolean;
  gutterMm: number;
  bindingType: 'perfect' | 'saddle-stitch' | 'wire-o' | 'case-bound';
  creepMm: number;
  totalPages: number;
  zoom: number;
  currentSpread: number;
}

export const DEFAULT_FACING_SPREAD_CONFIG: FacingSpreadConfig = {
  enabled: false,
  gutterMm: 8,
  bindingType: 'perfect',
  creepMm: 0.25,
  totalPages: 16,
  zoom: 1.0,
  currentSpread: 1,
};

export function buildFacingSpreadPageHtml(
  leftHtml: string,
  rightHtml: string,
  spreadIndex: number,
  config: FacingSpreadConfig
): string {
  const leftPageNum = spreadIndex * 2;
  const rightPageNum = spreadIndex * 2 + 1;
  const gutterPx = Math.round(config.gutterMm * 3.7795); // 1mm ~= 3.78px

  return `
<div class="facing-spread-container flex items-stretch justify-center bg-slate-900/60 p-6 gap-0 select-none" data-spread="${spreadIndex}">
  <!-- Left Page (Verso) -->
  <div class="spread-page verso flex-1 max-w-[460px] min-h-[620px] bg-white border border-slate-300 shadow-xl relative overflow-hidden flex flex-col"
       style="padding-right: ${gutterPx}px; border-right: 2px dashed #94a3b8;">
    <div class="page-running-head px-6 pt-4 pb-2 border-b border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-400">
      <span>${leftPageNum}</span>
      <span class="uppercase tracking-wider">Document Master Preview // Verso</span>
    </div>
    <div class="page-content flex-1 p-6 overflow-hidden text-xs text-slate-800">
      ${leftHtml}
    </div>
    <div class="page-running-foot px-6 py-3 border-t border-slate-100 flex items-center justify-between text-[9px] font-mono text-slate-400">
      <span>BINDING GUTTER: +${config.gutterMm}mm (${config.bindingType})</span>
      <span>Page ${leftPageNum}</span>
    </div>
  </div>

  <!-- Spine / Fold Indicator -->
  <div class="spine-line w-3 bg-gradient-to-r from-slate-400 via-slate-500 to-slate-400 border-y border-slate-600 relative flex items-center justify-center">
    <div class="text-[8px] font-mono text-slate-200 rotate-90 whitespace-nowrap tracking-widest opacity-70">
      FOLD // ${config.bindingType.toUpperCase()}
    </div>
  </div>

  <!-- Right Page (Recto) -->
  <div class="spread-page recto flex-1 max-w-[460px] min-h-[620px] bg-white border border-slate-300 shadow-xl relative overflow-hidden flex flex-col"
       style="padding-left: ${gutterPx}px; border-left: 2px dashed #94a3b8;">
    <div class="page-running-head px-6 pt-4 pb-2 border-b border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-400">
      <span class="uppercase tracking-wider">Document Master Preview // Recto</span>
      <span>${rightPageNum}</span>
    </div>
    <div class="page-content flex-1 p-6 overflow-hidden text-xs text-slate-800">
      ${rightHtml}
    </div>
    <div class="page-running-foot px-6 py-3 border-t border-slate-100 flex items-center justify-between text-[9px] font-mono text-slate-400">
      <span>Page ${rightPageNum}</span>
      <span>PREPRESS READY</span>
    </div>
  </div>
</div>
`;
}

export interface PrintCssRuleAuditItem {
  id: string;
  selector: string;
  specificity: number;
  mediaScope: string;
  declarations: Array<{ property: string; value: string; isImportant: boolean; isPrintSafe: boolean }>;
  issue?: string;
  severity?: 'warning' | 'error' | 'info';
  recommendation?: string;
}

export function calculateSelectorSpecificity(selector: string): number {
  let a = 0; // ID count
  let b = 0; // Class, attribute, pseudo-class count
  let c = 0; // Type, pseudo-element count

  const clean = selector.replace(/:not\((.*?)\)/g, ' $1 ');
  const ids = clean.match(/#[A-Za-z0-9_-]+/g) || [];
  a += ids.length;

  const classes = clean.match(/\.[A-Za-z0-9_-]+/g) || [];
  const attrs = clean.match(/\[[^\]]+\]/g) || [];
  const pseudoClasses = clean.match(/:[A-Za-z0-9_-]+(?!\()/g) || [];
  b += classes.length + attrs.length + pseudoClasses.length;

  const types = clean.replace(/#[A-Za-z0-9_-]+/g, '')
    .replace(/\.[A-Za-z0-9_-]+/g, '')
    .replace(/\[[^\]]+\]/g, '')
    .replace(/:[A-Za-z0-9_-]+/g, '')
    .match(/[A-Za-z0-9_-]+/g) || [];
  c += types.length;

  return a * 100 + b * 10 + c;
}

export function auditDocumentPrintCss(css: string): {
  items: PrintCssRuleAuditItem[];
  summary: {
    totalRules: number;
    printMediaRules: number;
    highSpecificityWarnings: number;
    problematicProperties: number;
  };
  score: number;
} {
  const items: PrintCssRuleAuditItem[] = [];
  const rules = css.split('}').map((r) => r.trim()).filter(Boolean);

  let printMediaRules = 0;
  let highSpecificityWarnings = 0;
  let problematicProperties = 0;

  const problematicKeywords = ['position: fixed', 'overflow: scroll', 'vh', 'vw', 'backdrop-filter', 'mix-blend-mode'];

  rules.forEach((ruleChunk, idx) => {
    const parts = ruleChunk.split('{');
    if (parts.length < 2) return;
    const selector = parts[0].trim();
    const body = parts[1].trim();

    const isMediaPrint = selector.includes('@media print') || selector.startsWith('@page');
    if (isMediaPrint) printMediaRules++;

    const spec = calculateSelectorSpecificity(selector);
    const decls = body.split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [prop, ...valParts] = d.split(':');
        const p = (prop || '').trim().toLowerCase();
        const v = valParts.join(':').trim();
        const isImportant = v.includes('!important');
        const isPrintSafe = !problematicKeywords.some((kw) => `${p}: ${v}`.includes(kw));
        if (!isPrintSafe) problematicProperties++;
        return { property: p, value: v, isImportant, isPrintSafe };
      });

    let issue: string | undefined;
    let severity: 'warning' | 'error' | 'info' | undefined;
    let recommendation: string | undefined;

    if (spec >= 100) {
      issue = `ID selector used in print stylesheet (specificity: ${spec}). Prevents override cascading.`;
      severity = 'warning';
      recommendation = 'Refactor IDs to class names or attribute selectors for cleaner print cascading.';
      highSpecificityWarnings++;
    } else if (decls.some((d) => d.isImportant)) {
      issue = '!important declaration detected in print styles. May conflict with browser print margins.';
      severity = 'warning';
      recommendation = 'Remove !important and increase selector specificity hierarchically if needed.';
      highSpecificityWarnings++;
    } else if (body.includes('vh') || body.includes('vw')) {
      issue = 'Viewport units (vh/vw) detected. In print rendering, viewport sizes can collapse or clip.';
      severity = 'error';
      recommendation = 'Use physical units (mm, cm, pt, in) or explicit percentage heights with page margins.';
      problematicProperties++;
    } else if (!isMediaPrint && idx === 0) {
      issue = 'Rule is defined outside @media print scope. May affect interactive UI preview.';
      severity = 'info';
      recommendation = 'Wrap print-specific layout overrides inside @media print { ... } or @page { ... }.';
    }

    items.push({
      id: `rule-${idx + 1}`,
      selector,
      specificity: spec,
      mediaScope: isMediaPrint ? 'print-media' : 'global',
      declarations: decls,
      issue,
      severity,
      recommendation,
    });
  });

  const baseScore = 100 - highSpecificityWarnings * 5 - problematicProperties * 10;
  const score = Math.max(20, Math.min(100, baseScore));

  return {
    items,
    summary: {
      totalRules: items.length,
      printMediaRules,
      highSpecificityWarnings,
      problematicProperties,
    },
    score,
  };
}

export function compilePrintCssRemediationBlock(auditItems: PrintCssRuleAuditItem[]): string {
  const fixes: string[] = [];
  fixes.push('/* Auto-Compiled Clean Print Baseline // Phase 9 */');
  fixes.push('@media print {');
  fixes.push('  *, *::before, *::after {');
  fixes.push('    box-sizing: border-box;');
  fixes.push('    text-rendering: geometricPrecision;');
  fixes.push('    -webkit-print-color-adjust: exact !important;');
  fixes.push('    print-color-adjust: exact !important;');
  fixes.push('  }');
  fixes.push('  html, body {');
  fixes.push('    background-color: #ffffff !important;');
  fixes.push('    color: #0f172a !important;');
  fixes.push('    font-variant-numeric: tabular-nums;');
  fixes.push('  }');
  fixes.push('  img, svg, canvas {');
  fixes.push('    break-inside: avoid;');
  fixes.push('    page-break-inside: avoid;');
  fixes.push('  }');
  fixes.push('}');
  return fixes.join('\n');
}
