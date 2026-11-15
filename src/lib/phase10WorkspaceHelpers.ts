/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type MinimapBlockType = 'heading' | 'paragraph' | 'table' | 'figure' | 'page-break';

export interface MinimapBlockItem {
  id: string;
  type: MinimapBlockType;
  label: string;
  lineNumber: number;
  offsetRatio: number;
  heightRatio: number;
}

export interface MinimapPageMarker {
  pageNumber: number;
  offsetRatio: number;
  explicit: boolean;
}

export interface DocumentMinimapModel {
  blocks: MinimapBlockItem[];
  pageMarkers: MinimapPageMarker[];
  totalLines: number;
  estimatedPages: number;
}

const MAX_PROSE_BARS = 400;

function stripTags(fragment: string): string {
  return fragment.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < 0) return 0;
  if (value > 1) return 1;
  return value;
}

export function clampMinimapRatio(value: number): number {
  return clamp01(value);
}

// Phase 10 Task E2: Floating Quick-Insert Command Bar & Variable Pill Autocomplete catalog
export type QuickInsertTrigger = 'slash' | 'variable';

export type QuickInsertTriggerFilter = 'all' | 'slash' | 'variable';

export type QuickInsertCategory = 'Layout' | 'Legal' | 'STEM' | 'Variable' | 'Prepress';

export interface QuickInsertSnippetItem {
  id: string;
  trigger: QuickInsertTrigger;
  label: string;
  category: QuickInsertCategory;
  shortcutHint: string;
  description: string;
  insertText: string;
  markdownInsertText?: string;
}

export const QUICK_INSERT_CATALOG: QuickInsertSnippetItem[] = [
  {
    id: 'executive-callout',
    trigger: 'slash',
    label: 'Executive Callout',
    category: 'Layout',
    shortcutHint: '/callout',
    description: 'Bordered executive highlight box for key takeaways',
    insertText:
      '<aside class="executive-callout" style="border-left: 4px solid #1d4ed8; background: #eff6ff; padding: 12px 16px; margin: 12px 0;">\n  <strong>Key takeaway:</strong> Replace this text with your highlight.\n</aside>',
    markdownInsertText: '> **Key takeaway:** Replace this text with your highlight.',
  },
  {
    id: 'page-break-block',
    trigger: 'slash',
    label: 'Page Break',
    category: 'Layout',
    shortcutHint: '/break',
    description: 'Explicit print page-break boundary block',
    insertText:
      '<div class="page-break" style="page-break-before: always; break-before: page;"></div>',
    markdownInsertText: '\n---\n',
  },
  {
    id: 'signature-block',
    trigger: 'slash',
    label: 'Signature Block',
    category: 'Legal',
    shortcutHint: '/sign',
    description: 'Dual signatory signature lines with date field',
    insertText:
      '<div class="signature-block" style="display: flex; gap: 48px; margin: 32px 0;">\n  <div style="flex: 1; border-top: 1px solid #0f172a; padding-top: 6px;">Signed: ______________________<br/>Name / Title</div>\n  <div style="flex: 1; border-top: 1px solid #0f172a; padding-top: 6px;">Date: ______________________<br/>{{invoice_date}}</div>\n</div>',
    markdownInsertText:
      'Signed: ______________________\n\nDate: ______________________ ({{invoice_date}})',
  },
  {
    id: 'three-column-grid',
    trigger: 'slash',
    label: '3-Column Grid',
    category: 'Layout',
    shortcutHint: '/grid',
    description: 'Responsive three-column content grid section',
    insertText:
      '<div class="three-col-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin: 12px 0;">\n  <div>Column 1</div>\n  <div>Column 2</div>\n  <div>Column 3</div>\n</div>',
    markdownInsertText: '| Column 1 | Column 2 | Column 3 |\n| --- | --- | --- |\n|  |  |  |',
  },
  {
    id: 'katex-equation',
    trigger: 'slash',
    label: 'KaTeX Equation',
    category: 'STEM',
    shortcutHint: '/tex',
    description: 'Centered display-math block rendered by KaTeX',
    insertText:
      '<div class="katex-equation" style="text-align: center; margin: 12px 0;">$$E = mc^2$$</div>',
    markdownInsertText: '$$E = mc^2$$',
  },
  {
    id: 'qr-code-tag',
    trigger: 'slash',
    label: 'QR Code Tag',
    category: 'Prepress',
    shortcutHint: '/qr',
    description: 'Verification QR placeholder bound to the document reference',
    insertText:
      '<div class="qr-code-tag" data-qr-value="{{document_ref}}" style="text-align: center; margin: 12px 0;">[QR:{{document_ref}}]</div>',
    markdownInsertText: '[QR:{{document_ref}}]',
  },
  {
    id: 'bates-footer',
    trigger: 'slash',
    label: 'Bates Footer',
    category: 'Prepress',
    shortcutHint: '/bates',
    description: 'Bates-stamped running footer with page reference',
    insertText:
      '<div class="bates-footer" style="border-top: 1px solid #94a3b8; font-size: 8pt; color: #475569; margin-top: 24px; padding-top: 4px;">{{document_ref}} &mdash; Page {{pageNumber}} of {{totalPages}}</div>',
    markdownInsertText: '{{document_ref}} — Page {{pageNumber}} of {{totalPages}}',
  },
  {
    id: 'risk-table',
    trigger: 'slash',
    label: 'Risk Table',
    category: 'Legal',
    shortcutHint: '/risk',
    description: 'Clause risk matrix table for contract review',
    insertText:
      '<table class="risk-table" style="width: 100%; border-collapse: collapse; margin: 12px 0;">\n  <thead><tr><th style="border: 1px solid #cbd5e1; padding: 6px 8px;">Clause</th><th style="border: 1px solid #cbd5e1; padding: 6px 8px;">Risk</th><th style="border: 1px solid #cbd5e1; padding: 6px 8px;">Mitigation</th></tr></thead>\n  <tbody><tr><td style="border: 1px solid #cbd5e1; padding: 6px 8px;">—</td><td style="border: 1px solid #cbd5e1; padding: 6px 8px;">—</td><td style="border: 1px solid #cbd5e1; padding: 6px 8px;">—</td></tr></tbody>\n</table>',
    markdownInsertText:
      '| Clause | Risk | Mitigation |\n| --- | --- | --- |\n|  |  |  |',
  },
  {
    id: 'var-client-name',
    trigger: 'variable',
    label: '{{client_name}}',
    category: 'Variable',
    shortcutHint: '{{client}}',
    description: 'Client display name template variable',
    insertText: '{{client_name}}',
  },
  {
    id: 'var-invoice-date',
    trigger: 'variable',
    label: '{{invoice_date}}',
    category: 'Variable',
    shortcutHint: '{{date}}',
    description: 'Invoice issue date template variable',
    insertText: '{{invoice_date}}',
  },
  {
    id: 'var-document-ref',
    trigger: 'variable',
    label: '{{document_ref}}',
    category: 'Variable',
    shortcutHint: '{{ref}}',
    description: 'Document reference number template variable',
    insertText: '{{document_ref}}',
  },
  {
    id: 'var-total-amount',
    trigger: 'variable',
    label: '{{total_amount}}',
    category: 'Variable',
    shortcutHint: '{{total}}',
    description: 'Invoice total amount template variable',
    insertText: '{{total_amount}}',
  },
  {
    id: 'var-company-name',
    trigger: 'variable',
    label: '{{company_name}}',
    category: 'Variable',
    shortcutHint: '{{company}}',
    description: 'Issuing company name template variable',
    insertText: '{{company_name}}',
  },
  {
    id: 'var-due-date',
    trigger: 'variable',
    label: '{{due_date}}',
    category: 'Variable',
    shortcutHint: '{{due}}',
    description: 'Payment due date template variable',
    insertText: '{{due_date}}',
  },
];

export function resolveQuickInsertText(item: QuickInsertSnippetItem, inputMode: string): string {
  if (inputMode === 'markdown' && typeof item.markdownInsertText === 'string') {
    return item.markdownInsertText;
  }
  return item.insertText;
}

export function filterQuickInsertCatalog(
  query: string | null | undefined,
  triggerFilter: QuickInsertTriggerFilter = 'all',
  customVars: string[] = []
): QuickInsertSnippetItem[] {
  const seen = new Set<string>(QUICK_INSERT_CATALOG.map((item) => item.id));
  const knownVariableNames = new Set<string>(
    QUICK_INSERT_CATALOG.filter((item) => item.trigger === 'variable').map((item) =>
      item.insertText.replace(/^\{\{\s*|\s*\}\}$/g, '')
    )
  );
  const merged: QuickInsertSnippetItem[] = [...QUICK_INSERT_CATALOG];
  const sortedCustom = Array.from(
    new Set(
      (Array.isArray(customVars) ? customVars : [])
        .map((v) => (typeof v === 'string' ? v.trim() : ''))
        .filter((v) => v.length > 0)
    )
  ).sort((a, b) => a.localeCompare(b));
  for (const name of sortedCustom) {
    const id = `var-custom-${name}`;
    if (seen.has(id) || knownVariableNames.has(name)) continue;
    seen.add(id);
    merged.push({
      id,
      trigger: 'variable',
      label: `{{${name}}}`,
      category: 'Variable',
      shortcutHint: `{{${name}}}`,
      description: `Custom variable detected in the current document`,
      insertText: `{{${name}}}`,
    });
  }
  const normalized = (query || '').trim().toLowerCase();
  return merged.filter((item) => {
    if (triggerFilter !== 'all' && item.trigger !== triggerFilter) return false;
    if (!normalized) return true;
    const haystack = `${item.label} ${item.category} ${item.id} ${item.description} ${item.shortcutHint}`.toLowerCase();
    return normalized.split(/\s+/).every((token) => token.length === 0 || haystack.includes(token));
  });
}

export function minimapClientYToRatio(clientY: number, trackTop: number, trackHeight: number): number {
  if (!Number.isFinite(clientY) || !Number.isFinite(trackTop) || !Number.isFinite(trackHeight) || trackHeight <= 0) {
    return 0;
  }
  return clamp01((clientY - trackTop) / trackHeight);
}

export function minimapRatioToLineNumber(ratio: number, totalLines: number): number {
  const total = Math.max(1, Math.floor(totalLines) || 1);
  const clamped = clamp01(ratio);
  return Math.min(total, Math.max(1, Math.round(clamped * (total - 1)) + 1));
}

export function buildDocumentMinimapModel(
  content: string | null | undefined,
  mode: 'code' | 'markdown' | string,
  estimatedPages: number
): DocumentMinimapModel {
  const safe = typeof content === 'string' ? content : '';
  const lines = safe.split('\n');
  const totalLines = Math.max(1, lines.length);
  const pages = Math.max(1, Math.floor(estimatedPages) || 1);
  const isMarkdown = mode === 'markdown';

  const blocks: MinimapBlockItem[] = [];
  const explicitBreakRatios: number[] = [];
  const proseCandidates: MinimapBlockItem[] = [];

  const offsetFor = (idx: number): number => (totalLines <= 1 ? 0 : idx / (totalLines - 1));
  const heightFor = (spanLines: number): number =>
    clamp01(Math.max(spanLines / totalLines, 1 / Math.max(1, totalLines)));

  lines.forEach((lineText, idx) => {
    const lineNumber = idx + 1;
    const offsetRatio = offsetFor(idx);
    const trimmed = lineText.trim();

    const isPageBreak = isMarkdown
      ? /^---+$/.test(trimmed) ||
        /page-break|break-before\s*:\s*page|break-after\s*:\s*page/i.test(lineText)
      : /page-break|break-before\s*:\s*page|break-after\s*:\s*page/i.test(lineText);
    if (isPageBreak) {
      explicitBreakRatios.push(offsetRatio);
      blocks.push({
        id: `minimap-pb-${lineNumber}-${idx}`,
        type: 'page-break',
        label: 'Page Break',
        lineNumber,
        offsetRatio,
        heightRatio: heightFor(1),
      });
      return;
    }

    if (isMarkdown) {
      const headingMatch = lineText.match(/^(#{1,3})\s+(.+)$/);
      if (headingMatch) {
        blocks.push({
          id: `minimap-h-${lineNumber}-${idx}`,
          type: 'heading',
          label: headingMatch[2].replace(/[*_`#]+/g, '').trim().slice(0, 60) || `Heading ${lineNumber}`,
          lineNumber,
          offsetRatio,
          heightRatio: heightFor(1),
        });
        return;
      }
      if (/^\|.+\|.+\|/.test(trimmed)) {
        blocks.push({
          id: `minimap-tbl-${lineNumber}-${idx}`,
          type: 'table',
          label: 'Markdown Table',
          lineNumber,
          offsetRatio,
          heightRatio: heightFor(1),
        });
        return;
      }
      if (/!\[/.test(lineText) || /<(svg|img|figure|canvas)\b/i.test(lineText)) {
        blocks.push({
          id: `minimap-fig-${lineNumber}-${idx}`,
          type: 'figure',
          label: 'Figure',
          lineNumber,
          offsetRatio,
          heightRatio: heightFor(1),
        });
        return;
      }
      if (trimmed.length > 0 && !/^#{1,6}\s/.test(trimmed)) {
        proseCandidates.push({
          id: `minimap-p-${lineNumber}-${idx}`,
          type: 'paragraph',
          label: trimmed.slice(0, 60),
          lineNumber,
          offsetRatio,
          heightRatio: heightFor(1),
        });
      }
      return;
    }

    const headingMatch = lineText.match(/<h([1-3])\b[^>]*>([\s\S]*?)<\/h\1>/i);
    if (headingMatch) {
      const clean = stripTags(headingMatch[2]).slice(0, 60);
      blocks.push({
        id: `minimap-h-${lineNumber}-${idx}`,
        type: 'heading',
        label: clean || `Heading ${lineNumber}`,
        lineNumber,
        offsetRatio,
        heightRatio: heightFor(1),
      });
      return;
    }
    if (/<table\b/i.test(lineText)) {
      blocks.push({
        id: `minimap-tbl-${lineNumber}-${idx}`,
        type: 'table',
        label: 'HTML Table',
        lineNumber,
        offsetRatio,
        heightRatio: heightFor(1),
      });
      return;
    }
    if (/<(svg|img|figure|canvas)\b/i.test(lineText)) {
      blocks.push({
        id: `minimap-fig-${lineNumber}-${idx}`,
        type: 'figure',
        label: 'Figure',
        lineNumber,
        offsetRatio,
        heightRatio: heightFor(1),
      });
      return;
    }
    const text = stripTags(lineText);
    if (text.length > 0) {
      proseCandidates.push({
        id: `minimap-p-${lineNumber}-${idx}`,
        type: 'paragraph',
        label: text.slice(0, 60),
        lineNumber,
        offsetRatio,
        heightRatio: heightFor(1),
      });
    }
  });

  const stride = Math.max(1, Math.ceil(proseCandidates.length / MAX_PROSE_BARS));
  const sampledProse = proseCandidates.filter((_, i) => i % stride === 0);
  const merged = [...blocks, ...sampledProse].sort((a, b) =>
    a.offsetRatio === b.offsetRatio ? a.lineNumber - b.lineNumber : a.offsetRatio - b.offsetRatio
  );

  const pageMarkers: MinimapPageMarker[] = [];
  for (let i = 0; i < pages; i += 1) {
    pageMarkers.push({
      pageNumber: i + 1,
      offsetRatio: pages === 1 ? 0 : i / pages,
      explicit: false,
    });
  }
  explicitBreakRatios.forEach((ratio, i) => {
    const nearExisting = pageMarkers.some((m) => Math.abs(m.offsetRatio - ratio) < 0.01);
    if (!nearExisting) {
      pageMarkers.push({
        pageNumber: pages + i + 1,
        offsetRatio: ratio,
        explicit: true,
      });
    }
  });
  pageMarkers.sort((a, b) => a.offsetRatio - b.offsetRatio);

  return {
    blocks: merged,
    pageMarkers,
    totalLines,
    estimatedPages: pages,
  };
}

// Phase 10 Task E4: Dedicated Studio Settings Tab (3 Persistent Setting Options)
export type RenderEngineDpi = 150 | 300 | 600;
export type RenderWaitStrategy = 'networkidle0' | 'networkidle2' | 'domcontentloaded';
export type RenderFontHinting = 'full-prepress' | 'slight' | 'none';
export type RenderPdfStandard = 'PDF/X-4' | 'PDF/A-3u' | 'PDF/UA-2' | 'Standard';

export type AgentAutoCoercionLevel = 'strict-reject' | 'safe-coerce' | 'aggressive-repair';
export type AgentTokenBudgetCap = 2000 | 4000 | 8000 | 16000;

export type FedoraRetentionQuotaMb = 250 | 500 | 1000 | 2500;
export type FedoraDefaultTunedProfile = 'throughput-performance' | 'latency-performance' | 'balanced';

export interface RenderEngineProfileSettings {
  defaultDpi: RenderEngineDpi;
  waitStrategy: RenderWaitStrategy;
  fontHinting: RenderFontHinting;
  pdfStandardDefault: RenderPdfStandard;
}

export interface AgentGovernancePolicySettings {
  autoCoercionLevel: AgentAutoCoercionLevel;
  defaultTokenBudgetCap: AgentTokenBudgetCap;
  autoSignReceipts: boolean;
  semanticCacheDefault: boolean;
}

export interface FedoraSandboxPolicySettings {
  autoBtrfsReflinkSnapshots: boolean;
  ssrfLoopbackStrictMode: boolean;
  outputRetentionQuotaMb: FedoraRetentionQuotaMb;
  defaultTunedProfile: FedoraDefaultTunedProfile;
}

export interface StudioPhase10Settings {
  renderEngineProfile: RenderEngineProfileSettings;
  agentGovernancePolicy: AgentGovernancePolicySettings;
  fedoraSandboxPolicy: FedoraSandboxPolicySettings;
  updatedAt?: string;
}

export const STUDIO_PHASE10_SETTINGS_STORAGE_KEY = 'html2pdf_studio_settings_v10';

export const DEFAULT_STUDIO_PHASE10_SETTINGS: StudioPhase10Settings = {
  renderEngineProfile: {
    defaultDpi: 300,
    waitStrategy: 'networkidle0',
    fontHinting: 'full-prepress',
    pdfStandardDefault: 'Standard',
  },
  agentGovernancePolicy: {
    autoCoercionLevel: 'safe-coerce',
    defaultTokenBudgetCap: 8000,
    autoSignReceipts: true,
    semanticCacheDefault: true,
  },
  fedoraSandboxPolicy: {
    autoBtrfsReflinkSnapshots: false,
    ssrfLoopbackStrictMode: true,
    outputRetentionQuotaMb: 500,
    defaultTunedProfile: 'throughput-performance',
  },
};

function pickAllowed<T>(val: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(val as T) ? (val as T) : fallback;
}

export function sanitizeStudioPhase10Settings(
  raw: unknown,
  base: StudioPhase10Settings = DEFAULT_STUDIO_PHASE10_SETTINGS
): StudioPhase10Settings {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, any>) : {};
  const r = src.renderEngineProfile && typeof src.renderEngineProfile === 'object' ? src.renderEngineProfile : {};
  const a = src.agentGovernancePolicy && typeof src.agentGovernancePolicy === 'object' ? src.agentGovernancePolicy : {};
  const f = src.fedoraSandboxPolicy && typeof src.fedoraSandboxPolicy === 'object' ? src.fedoraSandboxPolicy : {};

  return {
    renderEngineProfile: {
      defaultDpi: pickAllowed(Number(r.defaultDpi), [150, 300, 600] as const, base.renderEngineProfile.defaultDpi),
      waitStrategy: pickAllowed(
        r.waitStrategy,
        ['networkidle0', 'networkidle2', 'domcontentloaded'] as const,
        base.renderEngineProfile.waitStrategy
      ),
      fontHinting: pickAllowed(
        r.fontHinting,
        ['full-prepress', 'slight', 'none'] as const,
        base.renderEngineProfile.fontHinting
      ),
      pdfStandardDefault: pickAllowed(
        r.pdfStandardDefault,
        ['PDF/X-4', 'PDF/A-3u', 'PDF/UA-2', 'Standard'] as const,
        base.renderEngineProfile.pdfStandardDefault
      ),
    },
    agentGovernancePolicy: {
      autoCoercionLevel: pickAllowed(
        a.autoCoercionLevel,
        ['strict-reject', 'safe-coerce', 'aggressive-repair'] as const,
        base.agentGovernancePolicy.autoCoercionLevel
      ),
      defaultTokenBudgetCap: pickAllowed(
        Number(a.defaultTokenBudgetCap),
        [2000, 4000, 8000, 16000] as const,
        base.agentGovernancePolicy.defaultTokenBudgetCap
      ),
      autoSignReceipts:
        typeof a.autoSignReceipts === 'boolean' ? a.autoSignReceipts : base.agentGovernancePolicy.autoSignReceipts,
      semanticCacheDefault:
        typeof a.semanticCacheDefault === 'boolean'
          ? a.semanticCacheDefault
          : base.agentGovernancePolicy.semanticCacheDefault,
    },
    fedoraSandboxPolicy: {
      autoBtrfsReflinkSnapshots:
        typeof f.autoBtrfsReflinkSnapshots === 'boolean'
          ? f.autoBtrfsReflinkSnapshots
          : base.fedoraSandboxPolicy.autoBtrfsReflinkSnapshots,
      ssrfLoopbackStrictMode:
        typeof f.ssrfLoopbackStrictMode === 'boolean'
          ? f.ssrfLoopbackStrictMode
          : base.fedoraSandboxPolicy.ssrfLoopbackStrictMode,
      outputRetentionQuotaMb: pickAllowed(
        Number(f.outputRetentionQuotaMb),
        [250, 500, 1000, 2500] as const,
        base.fedoraSandboxPolicy.outputRetentionQuotaMb
      ),
      defaultTunedProfile: pickAllowed(
        f.defaultTunedProfile,
        ['throughput-performance', 'latency-performance', 'balanced'] as const,
        base.fedoraSandboxPolicy.defaultTunedProfile
      ),
    },
    updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : undefined,
  };
}

export function loadStudioPhase10Settings(): StudioPhase10Settings {
  try {
    const raw = localStorage.getItem(STUDIO_PHASE10_SETTINGS_STORAGE_KEY);
    if (!raw) return sanitizeStudioPhase10Settings(DEFAULT_STUDIO_PHASE10_SETTINGS);
    return sanitizeStudioPhase10Settings(JSON.parse(raw), DEFAULT_STUDIO_PHASE10_SETTINGS);
  } catch {
    return sanitizeStudioPhase10Settings(DEFAULT_STUDIO_PHASE10_SETTINGS);
  }
}

export function saveStudioPhase10Settings(settings: StudioPhase10Settings): StudioPhase10Settings {
  const sanitized = sanitizeStudioPhase10Settings(
    { ...settings, updatedAt: new Date().toISOString() },
    DEFAULT_STUDIO_PHASE10_SETTINGS
  );
  try {
    localStorage.setItem(STUDIO_PHASE10_SETTINGS_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // ignore storage quota errors
  }
  return sanitized;
}

export function resetStudioPhase10Settings(): StudioPhase10Settings {
  return saveStudioPhase10Settings(DEFAULT_STUDIO_PHASE10_SETTINGS);
}
