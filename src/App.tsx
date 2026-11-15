/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FileText,
  Printer,
  Upload,
  Globe,
  Code,
  Sparkles,
  Settings,
  Download,
  ExternalLink,
  RefreshCw,
  Copy,
  Check,
  Layers,
  Monitor,
  Tablet,
  Smartphone,
  ZoomIn,
  ZoomOut,
  Sliders,
  AlertCircle,
  FileCheck,
  Cpu,
  Clock,
  ChevronDown,
  ChevronRight,
  FolderArchive,
  History,
  X,
  Terminal,
  Stamp,
  Image as ImageIcon,
  Type,
  Tag,
  Search,
  Bookmark,
  Minimize2,
  Gauge,
  Play,
  Trash2,
  ListChecks,
  Loader2,
  ListTree,
  BookOpen,
  RotateCw,
  Ruler,
  Info,
  ChevronUp,
  PanelLeft,
  Bot,
  Server,
  QrCode,
  FileEdit,
  Accessibility,
  ShieldCheck,
  Wand2,
  Zap,
  GitCompare,
  Scissors,
  ArrowUpDown,
  FileJson,
  FileOutput,
  Sun,
  Moon,
  ShieldAlert,
  LayoutGrid,
  Wrench,
  PenTool,
  FormInput,
  FileDiff,
  Workflow,
  Maximize2,
  Command,
  Star,
  RotateCcw,
  AlertTriangle,
  Database,
  Table2,
  Lock,
  PrinterCheck,
  Paperclip,
  BookCopy,
  GripVertical,
  Columns2,
  FileCode2,
  Receipt,
  Unlock,
  Palette,
  ScanText,
  FileX2,
  Keyboard,
  Braces,
  GitBranch,
  HardDrive,
  Link2,
  Presentation,
  FileSpreadsheet,
  Archive,
  Scale,
  BookMarked,
  Maximize,
  Camera,
  Columns3,
  Film,
  Replace,
  Blocks,
  SlidersHorizontal,
  Columns,
  FolderLock,
  Calculator,
  Languages,
} from 'lucide-react';
import QRCode from 'qrcode';
import mermaid from 'mermaid';
import katexCssText from 'katex/dist/katex.min.css?inline';
import { PdfThumbnailSidebar } from './components/PdfThumbnailSidebar';
import { PdfAnnotatorViewer, PdfAnnotationItem, DocumentHeadingSummary } from './components/PdfAnnotatorViewer';
import { OverlayLayerItem } from './components/OverlayEditorPanel';
import { BatchProgressChart } from './components/BatchProgressChart';
import { BatchRenameUtility } from './components/BatchRenameUtility';
import { MergePdfModal } from './components/MergePdfModal';
import { PdfCompareModal } from './components/PdfCompareModal';
import { SplitPdfModal } from './components/SplitPdfModal';
import { ReorderPagesModal } from './components/ReorderPagesModal';
import { ExtractPagesModal } from './components/ExtractPagesModal';
import { ComplianceAuditModal } from './components/ComplianceAuditModal';
import { PdfToImagesModal } from './components/PdfToImagesModal';
import { SidecarExportModal, SidecarExportPayload } from './components/SidecarExportModal';
import { HeaderFooterPageLayoutPreview } from './components/HeaderFooterPageLayoutPreview';
import { SmartRedactionModal } from './components/SmartRedactionModal';
import { OutlineTocModal } from './components/OutlineTocModal';
import { RotateOptimizeModal } from './components/RotateOptimizeModal';
import { WatermarkScrubModal } from './components/WatermarkScrubModal';
import { NupImpositionModal } from './components/NupImpositionModal';
import { SignaturePadModal } from './components/SignaturePadModal';
import { AcroFormBuilderModal } from './components/AcroFormBuilderModal';
import { QrSealVerifyModal } from './components/QrSealVerifyModal';
import { TextRedlineModal } from './components/TextRedlineModal';
import { NormalizeBleedModal } from './components/NormalizeBleedModal';
import { BatchPipelineModal } from './components/BatchPipelineModal';
import { BackgroundJobQueueTray } from './components/BackgroundJobQueueTray';
import { CommandPaletteModal, CommandPaletteAction } from './components/CommandPaletteModal';
import { ActionToastStack, ActionToastItem } from './components/ActionToastStack';
import { MailMergeModal } from './components/MailMergeModal';
import { TableExtractorModal } from './components/TableExtractorModal';
import { EncryptPdfModal } from './components/EncryptPdfModal';
import { PreflightInspectorModal } from './components/PreflightInspectorModal';
import { PdfAttachmentsModal } from './components/PdfAttachmentsModal';
import { BookletCoverModal } from './components/BookletCoverModal';
import { AgentGovernanceModal } from './components/AgentGovernanceModal';
import { SplitPdfSecondaryPane } from './components/SplitPdfSecondaryPane';
import { UnlockPdfModal } from './components/UnlockPdfModal';
import { ColorConvertModal } from './components/ColorConvertModal';
import { OcrPdfModal } from './components/OcrPdfModal';
import { FacturXModal } from './components/FacturXModal';
import { BlankDuplicateModal } from './components/BlankDuplicateModal';
import { InvoiceBuilderView } from './components/InvoiceBuilderView';
import { ThumbnailOrganizerModal } from './components/ThumbnailOrganizerModal';
import {
  KeyboardShortcutsModal,
  StudioShortcutBinding,
  loadStudioShortcuts,
  matchesBinding,
} from './components/KeyboardShortcutsModal';
import { SnippetLibraryDrawer } from './components/SnippetLibraryDrawer';
import {
  PosterTilerModal,
  CertificateSignModal,
  AccessibilityRemediatorModal,
  VectorStampStudioModal,
  PdfLinksModal,
  PdfReflowModal,
  BilingualBuilderView,
} from './components/Phase5StudioModals';
import {
  BookletNupStudioModal,
  PiiRedactionCertModal,
  MailMergeStudioModal,
  PortfolioPackagerModal,
  ExhibitTabsModal,
  AcroFormDesignerModal,
  ClickableTocModal,
} from './components/Phase6StudioModals';
import { SlideDeckBuilderView } from './components/SlideDeckBuilderView';
import { LinuxTelemetryDrawer } from './components/LinuxTelemetryDrawer';
import {
  BatesNumberingModal,
  ExecutiveCoverSlipSheetModal,
  PageGeometryNormalizerModal,
  RedlineReportModal,
  PdfContractAssertModal,
  GraphicsEnhancementStudioModal,
  PrintImageShaderMode,
} from './components/Phase7StudioModals';
import {
  StudioUiTheme,
  STUDIO_UI_THEMES,
  WorkspaceLayoutMode,
  WORKSPACE_LAYOUT_MODES,
  WorkspaceSnapshot,
  SEED_WORKSPACE_SNAPSHOTS,
  extractDomOutlineNodes,
  PRINT_BLOCKS_GALLERY,
  optimizeImageFileForPrint,
  generateSamplePrintFigureFile,
  resolvePhase7FilenameTemplate,
  buildPrintImageShaderHeadMarkup,
  SCROLL_SYNC_BRIDGE_SCRIPT,
} from './lib/phase7WorkspaceHelpers';
import {
  ProvenanceWatermarkModal,
  ExecutiveBriefingModal,
  AcademicCitationsModal,
  PdfBookmarksBuilderModal,
  MultiBreakpointSheetMatrix,
  PageMarginBoxDesignerPopover,
  VersionHistoryDiffModal,
  SmartTableBuilderModal,
} from './components/Phase8StudioModals';
import {
  Phase9StudioModals,
  Phase9ModalType,
} from './components/Phase9StudioModals';
import {
  Phase10StudioModals,
  Phase10ModalType,
} from './components/Phase10StudioModals';
import {
  StudioDocumentTab,
  SEED_DOCUMENT_TABS,
  createNewDocumentTab,
  FacingSpreadConfig,
  DEFAULT_FACING_SPREAD_CONFIG,
  buildFacingSpreadPageHtml,
  auditDocumentPrintCss,
  compilePrintCssRemediationBlock,
} from './lib/phase9WorkspaceHelpers';
import {
  DEFAULT_MARGIN_BOX_CONFIG,
  PageMarginBoxesConfig,
  compileMarginBoxesHeaderFooterTemplates,
  DocumentRevisionEntry,
  loadVersionTimeline,
  saveVersionTimeline,
  createRevisionEntry,
  extractDocumentColorsForCmyk,
  applySelectionTransform,
  PrintSheetProfile,
} from './lib/phase8WorkspaceHelpers';
import {
  buildDocumentMinimapModel,
  clampMinimapRatio,
  minimapClientYToRatio,
  minimapRatioToLineNumber,
  MinimapBlockItem,
  DocumentMinimapModel,
  QUICK_INSERT_CATALOG,
  filterQuickInsertCatalog,
  resolveQuickInsertText,
  QuickInsertSnippetItem,
  QuickInsertTriggerFilter,
  StudioPhase10Settings,
  DEFAULT_STUDIO_PHASE10_SETTINGS,
  loadStudioPhase10Settings,
  saveStudioPhase10Settings,
  resetStudioPhase10Settings,
  RenderEngineDpi,
  RenderWaitStrategy,
  RenderFontHinting,
  RenderPdfStandard,
  AgentAutoCoercionLevel,
  AgentTokenBudgetCap,
  FedoraRetentionQuotaMb,
  FedoraDefaultTunedProfile,
} from './lib/phase10WorkspaceHelpers';
import { hydrateChartsAndBarcodesInHtml } from '../lib/chartBarcodeEngine';
import type { StudioToolResult } from './components/studioToolsShared';
import type {
  FontEmbedItem,
  FontEmbedOptions,
  ComplianceAuditResult,
  ComplianceAuditItem,
  HeaderFooterConditionalRules,
} from '../lib/converter';
import {
  LayoutOptimizationsPanel,
  LayoutAnalysisResult,
  LayoutOptimizationSuggestion,
} from './components/LayoutOptimizationsPanel';

interface PrintCssThemePreset {
  id: string;
  name: string;
  css: string;
  builtIn?: boolean;
}

const BUILTIN_PRINT_CSS_THEMES: PrintCssThemePreset[] = [
  {
    id: 'swiss-grid',
    name: 'Swiss Grid',
    builtIn: true,
    css: `body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #0f172a; line-height: 1.45; letter-spacing: -0.01em; }
h1, h2, h3 { font-weight: 800; letter-spacing: -0.025em; border-bottom: 2px solid #0f172a; padding-bottom: 4px; }
table { width: 100%; border-collapse: collapse; margin: 14px 0; }
th, td { border-bottom: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }`,
  },
  {
    id: 'sec-financial',
    name: 'SEC Financial',
    builtIn: true,
    css: `body { font-family: 'Times New Roman', Georgia, serif; font-size: 10.5pt; color: #111827; line-height: 1.4; }
h1, h2 { text-transform: uppercase; letter-spacing: 0.04em; border-bottom: 1px solid #1f2937; padding-bottom: 3px; }
table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
th { background: #f3f4f6; border-top: 1.5px solid #111827; border-bottom: 1.5px solid #111827; padding: 5px 8px; }
td { border-bottom: 0.5px solid #d1d5db; padding: 4px 8px; }`,
  },
  {
    id: 'academic-two-col',
    name: 'Academic Two-Column',
    builtIn: true,
    css: `body { font-family: Georgia, Cambria, serif; font-size: 9.5pt; line-height: 1.48; column-count: 2; column-gap: 7mm; text-align: justify; }
h1 { column-span: all; text-align: center; font-size: 16pt; margin-bottom: 10pt; }
h2, h3 { break-after: avoid; margin-top: 10pt; }
figure, table { column-span: all; break-inside: avoid; }`,
  },
  {
    id: 'executive-minimal',
    name: 'Executive Minimal',
    builtIn: true,
    css: `body { font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #1e293b; line-height: 1.6; }
h1 { font-size: 22pt; color: #0f172a; font-weight: 700; margin-bottom: 6px; }
h2 { font-size: 13pt; color: #1d4ed8; font-weight: 600; margin-top: 16px; }
blockquote { border-left: 3px solid #2563eb; background: #f8fafc; padding: 8px 12px; margin: 12px 0; }`,
  },
];

function parseTabularLines(text: string): string[][] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];
  const hasTabs = lines.some((l) => l.includes('\t'));
  const delimiter = hasTabs ? '\t' : ',';
  return lines.map((line) => {
    if (delimiter === '\t') return line.split('\t').map((c) => c.trim());
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  });
}

function escapeHtmlCell(val: string): string {
  return val.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function tabularTextToHtmlTable(text: string): string | null {
  const rows = parseTabularLines(text);
  if (rows.length < 1 || rows[0].length < 2) return null;
  const colCount = Math.max(...rows.map((r) => r.length));
  const [header, ...body] = rows;
  const pad = (r: string[]) => Array.from({ length: colCount }, (_, i) => r[i] ?? '');
  const thead = `  <thead>\n    <tr>${pad(header).map((c) => `<th style="text-align:left;padding:6px 8px;border-bottom:2px solid #cbd5e1;background:#f8fafc;">${escapeHtmlCell(c)}</th>`).join('')}</tr>\n  </thead>`;
  const tbodyRows = (body.length > 0 ? body : [pad([])])
    .map((r) => `    <tr>${pad(r).map((c) => `<td style="padding:6px 8px;border-bottom:1px solid #e2e8f0;">${escapeHtmlCell(c)}</td>`).join('')}</tr>`)
    .join('\n');
  return `\n<table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:12px;break-inside:avoid;">\n${thead}\n  <tbody>\n${tbodyRows}\n  </tbody>\n</table>\n`;
}

function tabularTextToMarkdownTable(text: string): string | null {
  const rows = parseTabularLines(text);
  if (rows.length < 1 || rows[0].length < 2) return null;
  const colCount = Math.max(...rows.map((r) => r.length));
  const pad = (r: string[]) => Array.from({ length: colCount }, (_, i) => (r[i] ?? '').replace(/\|/g, '\\|'));
  const header = `| ${pad(rows[0]).join(' | ')} |`;
  const sep = `| ${Array.from({ length: colCount }, () => ':---').join(' | ')} |`;
  const body = rows.slice(1).map((r) => `| ${pad(r).join(' | ')} |`).join('\n');
  return `\n${header}\n${sep}\n${body}\n`;
}

const RESERVED_TEMPLATE_TOKENS = new Set(['date', 'title', 'url', 'pageNumber', 'totalPages', 'doc_hash', 'index']);

function applyInlineVariables(content: string, vars: Record<string, string>): string {
  if (!content || !vars) return content;
  return content.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (full, key) => {
    const val = vars[key];
    return typeof val === 'string' && val.length > 0 ? val : full;
  });
}

function generateFontEmbedCss(fontEmbed?: FontEmbedOptions): string {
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
      css += `@font-face {\n  font-family: '${font.fontFamily}';\n  src: url('${font.localBase64.slice(0, 64)}...') format('${font.localFormat || 'woff2'}');\n  font-weight: ${font.weight || 'normal'};\n  font-style: ${font.style || 'normal'};\n  font-display: swap;\n}\n`;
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
import {
  ExportPresetsPanel,
  PdfExportPreset,
  loadStoredExportPresets,
  EXPORT_PRESETS_STORAGE_KEY,
} from './components/ExportPresetsPanel';

const STAMP_PRESETS = {
  confidential: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="120" viewBox="0 0 300 120"><rect x="8" y="8" width="284" height="104" rx="12" fill="none" stroke="%23dc2626" stroke-width="8" stroke-dasharray="14,6"/><text x="150" y="68" font-family="sans-serif" font-weight="900" font-size="30" fill="%23dc2626" text-anchor="middle" letter-spacing="4">CONFIDENTIAL</text><text x="150" y="94" font-family="sans-serif" font-weight="700" font-size="11" fill="%23dc2626" text-anchor="middle" letter-spacing="2">DO NOT DISTRIBUTE</text></svg>`,
  approved: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="120" viewBox="0 0 300 120"><rect x="8" y="8" width="284" height="104" rx="12" fill="none" stroke="%2316a34a" stroke-width="8"/><circle cx="150" cy="30" r="10" fill="%2316a34a"/><text x="150" y="74" font-family="sans-serif" font-weight="900" font-size="34" fill="%2316a34a" text-anchor="middle" letter-spacing="4">APPROVED</text><text x="150" y="96" font-family="sans-serif" font-weight="700" font-size="11" fill="%2316a34a" text-anchor="middle" letter-spacing="2">OFFICIAL COPY</text></svg>`,
  draft: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="120" viewBox="0 0 300 120"><rect x="8" y="8" width="284" height="104" rx="12" fill="none" stroke="%234f46e5" stroke-width="8" stroke-dasharray="8,6"/><text x="150" y="74" font-family="sans-serif" font-weight="900" font-size="38" fill="%234f46e5" text-anchor="middle" letter-spacing="6">DRAFT</text></svg>`,
};

const THEME_STORAGE_KEY = 'html2pdf_theme';
const LEFT_PANE_WIDTH_KEY = 'html2pdf_left_pane_width_v1';

const DEFAULT_STARTER_MARKDOWN = `---
title: Architecture & Quarterly Telemetry
author: Studio Authoring Team
theme: technical
pageSize: A4
---

# Architecture & Telemetry Report

<Callout type="info" title="Markdown + MDX Engine">
Edit Markdown with YAML frontmatter, GitHub-flavored tables, **KaTeX** equations, and **Mermaid** flow diagrams — rendered 100% locally.
</Callout>

## 1. System Pipeline Flow

\`\`\`mermaid
flowchart LR
  A[Markdown / MDX] --> B[KaTeX & Marked]
  B --> C[Mermaid SVG]
  C --> D[Chromium Vector PDF]
\`\`\`

## 2. Throughput & Latency Model

Inline energy relation $E = mc^2$ and queuing latency bound:

$$
L_q = \\frac{\\rho^2}{1 - \\rho} \\cdot \\frac{c_a^2 + c_s^2}{2}
$$

| Stage | Target p95 | Output |
| --- | --- | --- |
| Markdown Parse | 12 ms | Clean Semantic HTML |
| KaTeX + Mermaid | 48 ms | Vector SVG + Math |
| Chromium PDF | 390 ms | Print-Ready A4 PDF |
`;

const GALLERY_HTML_TEMPLATES: Record<'contract' | 'academic' | 'resume' | 'shipping', string> = {
  contract: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>Master Services Agreement</title>
<style>
  body { font-family: 'Georgia', serif; color: #0f172a; line-height: 1.65; max-width: 760px; margin: 0 auto; padding: 28px; font-size: 10.5pt; }
  h1 { font-size: 20pt; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 14px; }
  h2 { font-size: 12.5pt; color: #1e293b; margin-top: 20px; text-transform: uppercase; letter-spacing: 0.04em; break-after: avoid; }
  .meta-box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px 16px; margin-bottom: 18px; font-family: sans-serif; font-size: 9.5pt; }
  .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 36px; margin-top: 36px; break-inside: avoid; }
  .sig-line { border-bottom: 1.5px solid #0f172a; height: 42px; margin-bottom: 6px; }
</style></head>
<body>
  <h1>MASTER SERVICES AGREEMENT</h1>
  <div class="meta-box">
    <strong>Contract Ref:</strong> MSA-2026-041 &nbsp;|&nbsp; <strong>Effective Date:</strong> 2026-11-01<br />
    <strong>Provider:</strong> Horizon Systems GmbH &nbsp;|&nbsp; <strong>Client:</strong> Northstar Analytics Corp.
  </div>
  <h2>1. Scope of Services</h2>
  <p>Provider shall deliver engineering, document automation, and compliance audit services strictly in accordance with executed Statements of Work ("SOW"). All deliverables shall conform to mutually agreed specifications.</p>
  <h2>2. Confidentiality &amp; Intellectual Property</h2>
  <p>Each party retains sole ownership of pre-existing intellectual property. Work product created specifically under an SOW vests in Client upon full payment of undisputed fees.</p>
  <h2>3. Term &amp; Termination</h2>
  <p>This Agreement remains effective for twelve (12) months unless terminated for convenience upon thirty (30) days prior written notice.</p>
  <div class="sig-grid">
    <div><div class="sig-line"></div><strong>Authorized Signatory — Provider</strong><br /><span style="font-size:9pt;color:#475569;">Name / Title / Date</span></div>
    <div><div class="sig-line"></div><strong>Authorized Signatory — Client</strong><br /><span style="font-size:9pt;color:#475569;">Name / Title / Date</span></div>
  </div>
</body></html>`,
  academic: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>Deterministic Vector Typography in Browser Engines</title>
<style>
  body { font-family: 'Georgia', serif; color: #111827; padding: 24px 32px; font-size: 10pt; line-height: 1.55; }
  header { text-align: center; border-bottom: 1px solid #d1d5db; padding-bottom: 14px; margin-bottom: 16px; }
  h1 { font-size: 17pt; margin: 0 0 6px; }
  .authors { font-size: 9.5pt; color: #4b5563; font-family: sans-serif; }
  .abstract { background: #f9fafb; border-left: 3px solid #1d4ed8; padding: 10px 14px; margin-bottom: 16px; font-size: 9.5pt; }
  .two-col { column-count: 2; column-gap: 24px; text-align: justify; }
  h2 { font-size: 11pt; font-family: sans-serif; color: #1e3a8a; margin-top: 12px; break-after: avoid; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0; font-size: 8.5pt; font-family: sans-serif; break-inside: avoid; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 7px; text-align: left; }
  th { background: #eff6ff; }
</style></head>
<body>
  <header>
    <h1>Deterministic Vector Pagination for Web-to-Print Publishing</h1>
    <div class="authors">Dr. A. Patel<sup>1</sup>, M. Lindqvist<sup>2</sup> &middot; Proceedings of Digital Print Systems 2026</div>
  </header>
  <div class="abstract"><strong>Abstract —</strong> We evaluate CSS Paged Media layout fidelity across headless Chromium rendering pipelines, demonstrating sub-millimeter baseline stability and zero-loss vector font subsetting across A4 and Letter print boxes.</div>
  <div class="two-col">
    <h2>1. Introduction</h2>
    <p>Modern enterprise documents demand both responsive web semantics and strict ISO print pagination. Traditional server-side FO engines fail on flexbox, CSS Grid, and SVG mathematics.</p>
    <h2>2. Empirical Benchmarks</h2>
    <table><thead><tr><th>Engine</th><th>p95 (ms)</th><th>Vector Fidelity</th></tr></thead>
    <tbody><tr><td>Chromium Paged</td><td>310</td><td>100% TrueType</td></tr><tr><td>Legacy FO</td><td>1,420</td><td>Subset Gaps</td></tr></tbody></table>
    <h2>3. Conclusion</h2>
    <p>Combined margin boxes and widow/orphan constraints eliminate manual post-press reflow across multi-hundred-page technical manuscripts.</p>
  </div>
</body></html>`,
  resume: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>Senior Systems Architect — Resume</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; font-size: 9.8pt; line-height: 1.5; }
  .cv { display: grid; grid-template-columns: 220px 1fr; min-height: 980px; }
  aside { background: #0f172a; color: #e2e8f0; padding: 28px 20px; }
  aside h1 { font-size: 16pt; color: #ffffff; margin: 0 0 4px; }
  aside .role { font-size: 9.5pt; color: #60a5fa; font-weight: 600; margin-bottom: 18px; }
  aside h3 { font-size: 8.5pt; text-transform: uppercase; letter-spacing: 0.08em; color: #94a3b8; border-bottom: 1px solid #334155; padding-bottom: 4px; margin: 18px 0 8px; }
  main { padding: 28px 28px; background: #ffffff; }
  main h2 { font-size: 11.5pt; text-transform: uppercase; letter-spacing: 0.05em; color: #1d4ed8; border-bottom: 1.5px solid #e2e8f0; padding-bottom: 4px; margin: 18px 0 10px; }
  main h2:first-child { margin-top: 0; }
  .job { margin-bottom: 14px; break-inside: avoid; }
  .job-head { display: flex; justify-content: space-between; font-weight: 700; }
</style></head>
<body>
  <div class="cv">
    <aside>
      <h1>Elena Vance</h1>
      <div class="role">Principal Platform Engineer</div>
      <h3>Contact</h3>
      <div>elena@vance.dev<br />Berlin, Germany<br />github.com/evance</div>
      <h3>Core Stack</h3>
      <div>TypeScript &middot; Rust<br />Playwright &middot; PDF/A<br />PostgreSQL &middot; Kubernetes</div>
    </aside>
    <main>
      <h2>Executive Profile</h2>
      <p>10+ years designing high-throughput document rendering engines, zero-trust developer tooling, and compliant fintech invoicing pipelines.</p>
      <h2>Experience</h2>
      <div class="job"><div class="job-head"><span>Lead Architect &mdash; DocuForge Labs</span><span>2022 &ndash; Present</span></div><ul><li>Reduced p99 PDF generation latency by 62% across 40M monthly invoices.</li><li>Shipped Factur-X EN16931 compliance validator and OCR pipeline.</li></ul></div>
      <div class="job"><div class="job-head"><span>Staff Engineer &mdash; CloudPrint IO</span><span>2019 &ndash; 2022</span></div><ul><li>Built automated CMYK preflight checks and booklet imposition tools.</li></ul></div>
    </main>
  </div>
</body></html>`,
  shipping: `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /><title>4x6 Thermal Shipping Label</title>
<style>
  body { margin: 0; padding: 14px; font-family: 'Arial', sans-serif; color: #000000; background: #ffffff; }
  .label { width: 384px; border: 3px solid #000; padding: 12px; }
  .row { display: flex; justify-content: space-between; border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 8px; }
  .carrier { font-size: 28px; font-weight: 900; letter-spacing: 1px; }
  .service { font-size: 11px; font-weight: 700; border: 2px solid #000; padding: 4px 8px; align-self: center; }
  .addr-title { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
  .addr { font-size: 13px; font-weight: 700; line-height: 1.35; margin: 4px 0 10px; }
  .bars { height: 54px; background: repeating-linear-gradient(90deg, #000 0 3px, #fff 3px 5px, #000 5px 6px, #fff 6px 9px, #000 9px 13px, #fff 13px 15px); margin: 10px 0 4px; }
  .track { text-align: center; font-family: monospace; font-size: 12px; font-weight: 700; letter-spacing: 2px; }
</style></head>
<body>
  <div class="label">
    <div class="row"><div class="carrier">PRIORITY</div><div class="service">EXPRESS 1-DAY</div></div>
    <div class="addr-title">From:</div>
    <div style="font-size:10.5px;margin-bottom:8px;">Horizon Fulfillment Center &middot; Dock 14 &middot; Austin, TX 78701</div>
    <div class="addr-title">Ship To:</div>
    <div class="addr">NORTHSTAR LOGISTICS GMBH<br />ATTN: RECEIVING BAY B<br />742 MARKET ST STE 400<br />SAN FRANCISCO, CA 94102</div>
    <div class="row" style="border-top:2px solid #000;padding-top:6px;font-size:11px;font-weight:700;"><span>WT: 4.2 LB</span><span>SKU: INV-8842</span><span>ZONE: 08</span></div>
    <div class="bars"></div>
    <div class="track">1Z 999 AA1 01 2345 6784</div>
  </div>
</body></html>`,
};

export interface WatermarkGalleryTemplate {
  id: string;
  name: string;
  badge: string;
  badgeColor: string;
  description: string;
  text: string;
  color: string;
  fontSize: number;
  opacity: number;
  rotation: number;
  layout: 'center' | 'tiled' | 'absolute';
  unit?: 'px' | 'mm' | '%';
  x?: number;
  y?: number;
}

export const WATERMARK_TEMPLATES: WatermarkGalleryTemplate[] = [
  {
    id: 'confidential',
    name: 'Confidential',
    badge: 'Security',
    badgeColor: 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-500/30',
    description: 'Prominent diagonal crimson stamp for restricted enterprise files',
    text: 'CONFIDENTIAL',
    color: '#dc2626',
    fontSize: 68,
    opacity: 0.18,
    rotation: -45,
    layout: 'center',
  },
  {
    id: 'draft',
    name: 'Draft',
    badge: 'Review',
    badgeColor: 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-500/30',
    description: 'Angled deep indigo banner indicating preliminary work',
    text: 'DRAFT',
    color: '#4f46e5',
    fontSize: 64,
    opacity: 0.15,
    rotation: -45,
    layout: 'center',
  },
  {
    id: 'internal',
    name: 'Internal Only',
    badge: 'Corporate',
    badgeColor: 'bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/30',
    description: 'Restricted corporate distribution watermark in warm amber',
    text: 'INTERNAL ONLY',
    color: '#d97706',
    fontSize: 54,
    opacity: 0.16,
    rotation: -45,
    layout: 'center',
  },
  {
    id: 'approved',
    name: 'Approved',
    badge: 'Official',
    badgeColor: 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/30',
    description: 'Horizontal crisp emerald seal positioned in the upper right header',
    text: 'APPROVED',
    color: '#059669',
    fontSize: 40,
    opacity: 0.22,
    rotation: 0,
    layout: 'absolute',
    unit: '%',
    x: 65,
    y: 8,
  },
  {
    id: 'urgent',
    name: 'Urgent Review',
    badge: 'Priority',
    badgeColor: 'bg-red-50 dark:bg-red-500/20 text-red-700 dark:text-red-300 border-red-300 dark:border-red-500/30',
    description: 'High-visibility angled crimson banner for time-sensitive audits',
    text: 'URGENT REVIEW',
    color: '#b91c1c',
    fontSize: 58,
    opacity: 0.20,
    rotation: -30,
    layout: 'center',
  },
  {
    id: 'sample',
    name: 'Sample Copy',
    badge: 'Grid',
    badgeColor: 'bg-slate-100 dark:bg-slate-500/20 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-500/30',
    description: 'Multi-row repeating grid watermark preventing unauthorized usage',
    text: 'SAMPLE COPY',
    color: '#64748b',
    fontSize: 44,
    opacity: 0.13,
    rotation: -45,
    layout: 'tiled',
  },
  {
    id: 'do-not-copy',
    name: 'Do Not Copy',
    badge: 'Copyright',
    badgeColor: 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-500/30',
    description: 'Strict diagonal copyright mark across the center of all pages',
    text: 'DO NOT COPY',
    color: '#991b1b',
    fontSize: 56,
    opacity: 0.19,
    rotation: -45,
    layout: 'center',
  },
  {
    id: 'final',
    name: 'Final Release',
    badge: 'Release',
    badgeColor: 'bg-sky-50 dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border-sky-300 dark:border-sky-500/30',
    description: 'Formal horizontal sign-off tag placed in the bottom right margin',
    text: 'FINAL RELEASE',
    color: '#0284c7',
    fontSize: 34,
    opacity: 0.22,
    rotation: 0,
    layout: 'absolute',
    unit: '%',
    x: 62,
    y: 92,
  },
];

export interface CuratedGoogleFont {
  name: string;
  category: 'Sans-Serif' | 'Serif' | 'Monospace' | 'Display';
  recommendedFor: 'body' | 'headings' | 'monospace';
  description: string;
  weights: string[];
}

export const CURATED_GOOGLE_FONTS: CuratedGoogleFont[] = [
  { name: 'Inter', category: 'Sans-Serif', recommendedFor: 'body', description: 'Clean modern neo-grotesque, ideal for body text & UI', weights: ['400', '600', '700'] },
  { name: 'Roboto', category: 'Sans-Serif', recommendedFor: 'body', description: 'Neutral sans with friendly curves, high legibility in print', weights: ['400', '500', '700'] },
  { name: 'Playfair Display', category: 'Serif', recommendedFor: 'headings', description: 'High-contrast luxury serif for editorial titles & certificates', weights: ['400', '700', '900'] },
  { name: 'Montserrat', category: 'Sans-Serif', recommendedFor: 'headings', description: 'Geometric architectural sans, modern headers & invoices', weights: ['400', '600', '700'] },
  { name: 'Merriweather', category: 'Serif', recommendedFor: 'body', description: 'Pleasant editorial serif designed for long-form reports', weights: ['300', '400', '700'] },
  { name: 'JetBrains Mono', category: 'Monospace', recommendedFor: 'monospace', description: 'Crisp technical font with clear character distinction', weights: ['400', '600', '700'] },
  { name: 'Poppins', category: 'Sans-Serif', recommendedFor: 'headings', description: 'Geometric curves for modern reports & business proposals', weights: ['400', '600', '700'] },
  { name: 'Lora', category: 'Serif', recommendedFor: 'body', description: 'Contemporary literary serif with calligraphic roots', weights: ['400', '500', '600'] },
  { name: 'Oswald', category: 'Sans-Serif', recommendedFor: 'headings', description: 'Impactful condensed sans for bold document headers', weights: ['400', '600', '700'] },
  { name: 'Open Sans', category: 'Sans-Serif', recommendedFor: 'body', description: 'Neutral, open forms optimized for print & screen', weights: ['400', '600', '700'] },
  { name: 'Fira Code', category: 'Monospace', recommendedFor: 'monospace', description: 'Specialized monospace font with clear programming glyphs', weights: ['400', '500', '700'] },
  { name: 'Cinzel', category: 'Serif', recommendedFor: 'headings', description: 'Classical roman serif for formal certificates & diplomas', weights: ['400', '700', '900'] },
];

/**
 * Builds clean, Chromium-compatible HTML for headerTemplate and footerTemplate.
 * Formats tokens like {{pageNumber}}, {{totalPages}}, {{date}}, {{title}}, {{url}}
 * and ensures explicit font styling so headers and footers render at crisp high fidelity.
 */
function buildHeaderFooterHtml({
  left,
  center,
  right,
  border,
  fontSize,
  color,
  isHeader,
}: {
  left: string;
  center: string;
  right: string;
  border: boolean;
  fontSize: string;
  color: string;
  isHeader: boolean;
}): string {
  const formatText = (t: string) =>
    t
      .replace(/\{\{pageNumber\}\}/g, '<span class="pageNumber"></span>')
      .replace(/\{\{totalPages\}\}/g, '<span class="totalPages"></span>')
      .replace(/\{\{date\}\}/g, '<span class="date"></span>')
      .replace(/\{\{title\}\}/g, '<span class="title"></span>')
      .replace(/\{\{url\}\}/g, '<span class="url"></span>');

  const borderStyle = border
    ? isHeader
      ? 'border-bottom: 1px solid rgba(148, 163, 184, 0.4); padding-bottom: 5px;'
      : 'border-top: 1px solid rgba(148, 163, 184, 0.4); padding-top: 5px;'
    : '';

  return `<div style="font-size: ${fontSize}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; width: 100%; display: flex; justify-content: space-between; align-items: center; padding: 0 15mm; color: ${color}; box-sizing: border-box; -webkit-print-color-adjust: exact; ${borderStyle}">
  <div style="flex: 1; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${formatText(left)}</div>
  <div style="flex: 1; text-align: center; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${formatText(center)}</div>
  <div style="flex: 1; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${formatText(right)}</div>
</div>`;
}

const DEFAULT_HF_BUILDER_STATE = {
  headerEnabled: false,
  headerLeft: '{{title}}',
  headerCenter: '',
  headerRight: '{{date}}',
  headerBorder: true,
  footerEnabled: true,
  footerLeft: '',
  footerCenter: 'Page <span class="pageNumber"></span> of <span class="totalPages"></span>',
  footerRight: '',
  footerBorder: false,
  hfFontSize: '9px',
  hfColor: '#64748b',
};

const INITIAL_HEADER_TEMPLATE = '<div></div>';
const INITIAL_FOOTER_TEMPLATE = buildHeaderFooterHtml({
  left: DEFAULT_HF_BUILDER_STATE.footerLeft,
  center: DEFAULT_HF_BUILDER_STATE.footerCenter,
  right: DEFAULT_HF_BUILDER_STATE.footerRight,
  border: DEFAULT_HF_BUILDER_STATE.footerBorder,
  fontSize: DEFAULT_HF_BUILDER_STATE.hfFontSize,
  color: DEFAULT_HF_BUILDER_STATE.hfColor,
  isHeader: false,
});

function extractDocumentTitleFromHtml(html: string, fallbackTitle?: string): string {
  if (fallbackTitle && fallbackTitle.trim()) return fallbackTitle.trim();
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html || '');
  if (titleMatch && titleMatch[1].trim()) {
    return titleMatch[1].replace(/\s+/g, ' ').trim();
  }
  const h1Match = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html || '');
  if (h1Match && h1Match[1]) {
    const clean = h1Match[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    if (clean) return clean;
  }
  return 'Document Title';
}

function hasTotalPagesToken(value: string): boolean {
  return /<span\s+class=["']totalPages["']\s*><\/span>|\{\{totalPages\}\}/i.test(value);
}

function hasPageNumberToken(value: string): boolean {
  return /<span\s+class=["']pageNumber["']\s*><\/span>|\{\{pageNumber\}\}/i.test(value);
}

function convertPageNumberFormat(value: string, target: 'page-x' | 'page-x-of-y'): string {
  if (!value) return value;
  if (target === 'page-x') {
    return value
      .replace(/\s*(?:of|\/)\s*<span\s+class=["']totalPages["']\s*><\/span>/gi, '')
      .replace(/\s*(?:of|\/)\s*\{\{totalPages\}\}/gi, '')
      .replace(/<span\s+class=["']totalPages["']\s*><\/span>/gi, '')
      .replace(/\{\{totalPages\}\}/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }
  if (hasTotalPagesToken(value)) return value;
  if (/<span\s+class=["']pageNumber["']\s*><\/span>/i.test(value)) {
    return value.replace(
      /(<span\s+class=["']pageNumber["']\s*><\/span>)/i,
      '$1 of <span class="totalPages"></span>'
    );
  }
  if (/\{\{pageNumber\}\}/i.test(value)) {
    return value.replace(/(\{\{pageNumber\}\})/i, '$1 of {{totalPages}}');
  }
  return value;
}

export type PageRangeRuleAction =
  | 'watermark_only'
  | 'watermark_exclude'
  | 'landscape'
  | 'portrait'
  | 'remove_header'
  | 'remove_footer'
  | 'remove_header_footer';

export interface PageRangeRuleItem {
  id: string;
  enabled: boolean;
  pages: string;
  action: PageRangeRuleAction;
  watermarkText?: string;
}

function parsePageIndicesPreview(expr: string): number[] {
  const nums = new Set<number>();
  for (const raw of expr.split(',')) {
    const part = raw.trim();
    if (!part) continue;
    const m = /^(\d+)\s*-\s*(\d+)$/.exec(part);
    if (m) {
      const s = parseInt(m[1], 10);
      const e = parseInt(m[2], 10);
      if (!Number.isNaN(s) && !Number.isNaN(e) && s >= 1 && e >= s) {
        for (let p = s; p <= Math.min(e, s + 100); p++) nums.add(p);
      }
      continue;
    }
    const n = parseInt(part, 10);
    if (!Number.isNaN(n) && n >= 1) nums.add(n);
  }
  return Array.from(nums).sort((a, b) => a - b);
}

interface ConversionOptions {
  pageSize: string;
  customWidth: string;
  customHeight: string;
  orientation: 'portrait' | 'landscape';
  pageRotation: 0 | 90 | 180 | 270;
  marginPreset: 'none' | 'normal' | 'minimal' | 'custom';
  marginTop: string;
  marginBottom: string;
  marginLeft: string;
  marginRight: string;
  scale: number;
  background: boolean;
  rasterMode: boolean;
  enableHeaderFooter: boolean;
  headerTemplate: string;
  footerTemplate: string;
  headerFooterRules: HeaderFooterConditionalRules;
  pageRanges: string;
  pageRangeRules: PageRangeRuleItem[];
  customCss: string;
  watermarkEnabled: boolean;
  watermarkType: 'text' | 'image';
  watermarkText: string;
  watermarkFontSize: number;
  watermarkColor: string;
  watermarkImageUrl: string;
  watermarkImageWidth: number;
  watermarkOpacity: number;
  watermarkRotation: number;
  watermarkLayout: 'center' | 'tiled' | 'absolute';
  watermarkX: number;
  watermarkY: number;
  watermarkUnit: 'px' | 'mm' | '%';
  watermarkZIndex: 'front' | 'back';
  enableMetadata: boolean;
  metaTitle: string;
  metaAuthor: string;
  metaSubject: string;
  metaKeywords: string;
  compression: 'high' | 'balanced' | 'small';
  enableToc: boolean;
  tocTitle: string;
  tocMaxLevel: 1 | 2 | 3;
  qrEnabled: boolean;
  qrContent: string;
  qrSizeMm: number;
  qrPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'custom';
  qrX: number;
  qrY: number;
  qrUnit: 'mm' | '%' | 'px';
  qrMarginMm: number;
  qrPages: 'all' | 'first' | 'last';
  qrLabel: string;
  qrClickableLink: boolean;
  accessibilityEnabled: boolean;
  accessibilityHighContrast: boolean;
  accessibilityScreenReaderTags: boolean;
  accessibilityLanguage: string;
  accessibilityDisplayDocTitle: boolean;
  fontEmbedEnabled: boolean;
  fontEmbedList: FontEmbedItem[];
  prepressMarks?: boolean;
  widowOrphanPolish?: boolean;
  svgAutoScale?: boolean;
  printCssTheme?: string;
  printImageShader?: PrintImageShaderMode;
  renderDpi?: RenderEngineDpi;
  waitStrategy?: RenderWaitStrategy;
  fontHinting?: RenderFontHinting;
  pdfStandard?: RenderPdfStandard;
}

interface PdfPageMetric {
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

interface PdfPageText {
  pageNumber: number;
  text: string;
}

interface ConvertResult {
  pdfPath: string;
  fileName: string;
  pages: number;
  fileSize: number;
  durationMs: number;
  downloadUrl: string;
  metadata?: {
    title?: string;
    author?: string;
    subject?: string;
    keywords?: string;
  };
  pageMetrics?: PdfPageMetric[];
  pageTexts?: PdfPageText[];
}

interface PdfHistoryItem {
  fileName: string;
  pdfPath: string;
  fileSizeBytes: number;
  fileSizeFormatted: string;
  createdAt: string;
  downloadUrl: string;
  collection?: string;
  agentNamespace?: string;
}

interface BatchItem {
  id: string;
  file: File;
  name: string;
  size: number;
  outputName?: string;
  status: 'pending' | 'uploading' | 'converting' | 'done' | 'error';
  error?: string;
  result?: ConvertResult;
}

export default function App() {
  // UI Theme: 5 Curated Studio Themes + backward-compatible dark/light sync
  const STUDIO_THEME_KEY = 'html2pdf_studio_theme_v1';
  const [studioTheme, setStudioTheme] = useState<StudioUiTheme>(() => {
    try {
      const saved = localStorage.getItem(STUDIO_THEME_KEY) as StudioUiTheme | null;
      if (saved && STUDIO_UI_THEMES.some((t) => t.id === saved)) return saved;
      return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'nordic-frost' : 'obsidian-carbon';
    } catch {
      return 'obsidian-carbon';
    }
  });
  const theme: 'dark' | 'light' = useMemo(() => {
    const found = STUDIO_UI_THEMES.find((t) => t.id === studioTheme);
    return found?.isDark ? 'dark' : 'light';
  }, [studioTheme]);
  const setTheme = (updater: 'dark' | 'light' | ((prev: 'dark' | 'light') => 'dark' | 'light')) => {
    const nextDarkLight = typeof updater === 'function' ? updater(theme) : updater;
    setStudioTheme(nextDarkLight === 'dark' ? 'obsidian-carbon' : 'nordic-frost');
  };

  useEffect(() => {
    const isDark = STUDIO_UI_THEMES.find((t) => t.id === studioTheme)?.isDark ?? true;
    document.documentElement.setAttribute('data-studio-theme', studioTheme);
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
    try {
      localStorage.setItem(STUDIO_THEME_KEY, studioTheme);
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage quota / privacy errors
    }
  }, [studioTheme]);

  // Phase 7 Workspace Layout, Density, Font Scale, Snapshots, DOM Outline, Find/Replace, HUD & Filmstrip
  const [workspaceLayout, setWorkspaceLayout] = useState<WorkspaceLayoutMode>(() => {
    try {
      const saved = localStorage.getItem('html2pdf_workspace_layout_v1') as WorkspaceLayoutMode | null;
      if (saved && WORKSPACE_LAYOUT_MODES.some((l) => l.id === saved)) return saved;
    } catch {
      // ignore
    }
    return 'split-50-50';
  });
  useEffect(() => {
    try {
      localStorage.setItem('html2pdf_workspace_layout_v1', workspaceLayout);
    } catch {
      // ignore
    }
  }, [workspaceLayout]);

  const [uiDensity, setUiDensity] = useState<'compact' | 'comfortable'>(() => {
    try {
      return localStorage.getItem('html2pdf_ui_density_v1') === 'compact' ? 'compact' : 'comfortable';
    } catch {
      return 'comfortable';
    }
  });
  useEffect(() => {
    document.documentElement.setAttribute('data-ui-density', uiDensity);
    try {
      localStorage.setItem('html2pdf_ui_density_v1', uiDensity);
    } catch {
      // ignore
    }
  }, [uiDensity]);

  const [editorFontSizePx, setEditorFontSizePx] = useState<12 | 13 | 14 | 15>(() => {
    try {
      const val = Number(localStorage.getItem('html2pdf_editor_font_px_v1'));
      if (val === 12 || val === 13 || val === 14 || val === 15) return val;
    } catch {
      // ignore
    }
    return 12;
  });
  useEffect(() => {
    try {
      localStorage.setItem('html2pdf_editor_font_px_v1', String(editorFontSizePx));
    } catch {
      // ignore
    }
  }, [editorFontSizePx]);

  const SNAPSHOTS_STORAGE_KEY = 'html2pdf_workspace_snapshots_v1';
  const [workspaceSnapshots, setWorkspaceSnapshots] = useState<WorkspaceSnapshot[]>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(SNAPSHOTS_STORAGE_KEY) || 'null');
      if (Array.isArray(raw) && raw.length > 0) return raw;
    } catch {
      // ignore
    }
    return SEED_WORKSPACE_SNAPSHOTS;
  });
  useEffect(() => {
    try {
      localStorage.setItem(SNAPSHOTS_STORAGE_KEY, JSON.stringify(workspaceSnapshots.slice(0, 25)));
    } catch {
      // ignore
    }
  }, [workspaceSnapshots]);
  const [showSnapshotsModal, setShowSnapshotsModal] = useState<boolean>(false);
  const [snapshotNameInput, setSnapshotNameInput] = useState<string>('');

  const [showDomOutline, setShowDomOutline] = useState<boolean>(false);
  const [domOutlineFilter, setDomOutlineFilter] = useState<string>('');
  const [editorCursorPos, setEditorCursorPos] = useState<{ line: number; column: number }>({ line: 1, column: 1 });

  const [showFindReplace, setShowFindReplace] = useState<boolean>(false);
  const [findQuery, setFindQuery] = useState<string>('');
  const [replaceQuery, setReplaceQuery] = useState<string>('');
  const [findRegex, setFindRegex] = useState<boolean>(false);
  const [findCaseSensitive, setFindCaseSensitive] = useState<boolean>(false);
  const [activeFindMatchIdx, setActiveFindMatchIdx] = useState<number>(0);

  const [showPrintBlocksGallery, setShowPrintBlocksGallery] = useState<boolean>(false);
  const [showImageOptimizerPopover, setShowImageOptimizerPopover] = useState<boolean>(false);
  const [imageOptimizeMaxWidth, setImageOptimizeMaxWidth] = useState<number>(1600);
  const [isOptimizingImage, setIsOptimizingImage] = useState<boolean>(false);
  const optimizedImageInputRef = useRef<HTMLInputElement | null>(null);

  const [showFilmstripDock, setShowFilmstripDock] = useState<boolean>(false);
  const [hudMinimized, setHudMinimized] = useState<boolean>(false);
  const [showStatusBarCustomizer, setShowStatusBarCustomizer] = useState<boolean>(false);
  const [statusBarWidgets, setStatusBarWidgets] = useState<{
    metrics: boolean;
    toggles: boolean;
    themeLayout: boolean;
  }>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('html2pdf_status_bar_widgets_v1') || 'null');
      if (parsed && typeof parsed === 'object') {
        return {
          metrics: parsed.metrics !== false,
          toggles: parsed.toggles !== false,
          themeLayout: parsed.themeLayout !== false,
        };
      }
    } catch {
      // ignore
    }
    return { metrics: true, toggles: true, themeLayout: true };
  });
  useEffect(() => {
    try {
      localStorage.setItem('html2pdf_status_bar_widgets_v1', JSON.stringify(statusBarWidgets));
    } catch {
      // ignore
    }
  }, [statusBarWidgets]);

  // Input mode: 'upload' | 'code' | 'markdown' | 'slides' | 'invoice' | 'bilingual' | 'url'
  const [inputMode, setInputMode] = useState<'upload' | 'code' | 'markdown' | 'slides' | 'invoice' | 'bilingual' | 'url'>('upload');
  const [compiledSlidesHtml, setCompiledSlidesHtml] = useState<string>('');
  const [markdownCode, setMarkdownCode] = useState<string>(DEFAULT_STARTER_MARKDOWN);
  const [markdownTheme, setMarkdownTheme] = useState<'editorial' | 'technical' | 'executive'>('technical');
  const [renderedMarkdownHtml, setRenderedMarkdownHtml] = useState<string>('');
  const [markdownStats, setMarkdownStats] = useState<{ mermaidCount: number; mathCount: number }>({
    mermaidCount: 0,
    mathCount: 0,
  });
  const [hydratedPreviewHtml, setHydratedPreviewHtml] = useState<string>('');

  // Phase 6 Studio & QoL states
  const [inlineVariables, setInlineVariables] = useState<Record<string, string>>({});
  const [showCsvPasteBox, setShowCsvPasteBox] = useState<boolean>(false);
  const [csvPasteInput, setCsvPasteInput] = useState<string>('');
  const [showMarginGuides, setShowMarginGuides] = useState<boolean>(false);
  const [paperStock, setPaperStock] = useState<'pure-white' | 'warm-ivory' | 'recycled-matte' | 'blueprint'>('pure-white');
  const CUSTOM_PRINT_THEMES_KEY = 'html2pdf_custom_print_themes_v1';
  const [customPrintThemes, setCustomPrintThemes] = useState<PrintCssThemePreset[]>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(CUSTOM_PRINT_THEMES_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [showSaveThemePrompt, setShowSaveThemePrompt] = useState<boolean>(false);
  const [newPrintThemeName, setNewPrintThemeName] = useState<string>('');
  const [isDownloadingZip, setIsDownloadingZip] = useState<boolean>(false);
  const marginDragRef = useRef<{
    side: 'top' | 'right' | 'bottom' | 'left';
    startCoord: number;
    startMm: number;
  } | null>(null);
  const previewCardContainerRef = useRef<HTMLDivElement | null>(null);

  // Phase 5 Workspace Multi-Tabs, Pinned Favorite Tools, CSS Visual Inspector & Legibility Auditor
  interface WorkspaceDocTab {
    id: string;
    title: string;
    mode: 'code' | 'markdown';
    htmlContent: string;
    markdownContent: string;
    dirty: boolean;
  }
  const WORKSPACE_TABS_KEY = 'html2pdf_workspace_tabs_v1';
  const [workspaceTabs, setWorkspaceTabs] = useState<WorkspaceDocTab[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(WORKSPACE_TABS_KEY) || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      // ignore
    }
    return [
      {
        id: 'tab-1',
        title: 'Main Document',
        mode: 'code',
        htmlContent: '',
        markdownContent: DEFAULT_STARTER_MARKDOWN,
        dirty: false,
      },
      {
        id: 'tab-2',
        title: 'Architecture Spec.md',
        mode: 'markdown',
        htmlContent: GALLERY_HTML_TEMPLATES.contract,
        markdownContent: DEFAULT_STARTER_MARKDOWN,
        dirty: false,
      },
    ];
  });
  const [activeWorkspaceTabId, setActiveWorkspaceTabId] = useState<string>('tab-1');
  const PINNED_TOOLS_STORAGE_KEY = 'html2pdf_pinned_tools_v1';
  const [pinnedToolIds, setPinnedToolIds] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(PINNED_TOOLS_STORAGE_KEY) || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch {
      // ignore
    }
    return [
      'poster',
      'certsign',
      'vectorstamp',
      'pdfreflow',
      'bates-numbering',
      'graphics-studio',
      'accessibility',
      'pdflinks',
      'ocr',
      'facturx',
    ];
  });
  const togglePinnedTool = (toolId: string) => {
    setPinnedToolIds((prev) => {
      const next = prev.includes(toolId) ? prev.filter((id) => id !== toolId) : [...prev, toolId];
      try {
        localStorage.setItem(PINNED_TOOLS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };
  const [showCssInspector, setShowCssInspector] = useState<boolean>(false);
  const [showLegibilityAudit, setShowLegibilityAudit] = useState<boolean>(false);
  const [legibilityFixedNotice, setLegibilityFixedNotice] = useState<boolean>(false);
  const projectJsonInputRef = useRef<HTMLInputElement | null>(null);
  const inlineImageInputRef = useRef<HTMLInputElement | null>(null);

  // Workspace Divider, Zen Focus Mode, Scroll-Sync, Visual Rulers & QoL states
  const [leftPaneWidthPx, setLeftPaneWidthPx] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(LEFT_PANE_WIDTH_KEY));
      return Number.isFinite(saved) && saved >= 340 && saved <= 900 ? saved : 480;
    } catch {
      return 480;
    }
  });
  const isResizingDividerRef = useRef<boolean>(false);
  const [isZenMode, setIsZenMode] = useState<boolean>(false);
  const [scrollSyncEnabled, setScrollSyncEnabled] = useState<boolean>(true);
  // Phase 10 Task E1: Synchronized Split-Screen Minimap Navigator
  const [showMinimapNavigator, setShowMinimapNavigator] = useState<boolean>(true);
  const [minimapScrollRatio, setMinimapScrollRatio] = useState<number>(0);
  // Phase 10 Task E2: Floating Quick-Insert Command Bar & Variable Pill Autocomplete
  const [showQuickInsertBar, setShowQuickInsertBar] = useState<boolean>(false);
  const [quickInsertQuery, setQuickInsertQuery] = useState<string>('');
  const [quickInsertCategory, setQuickInsertCategory] = useState<QuickInsertTriggerFilter>('all');
  const [quickInsertActiveIdx, setQuickInsertActiveIdx] = useState<number>(0);
  const scrollSyncLockRef = useRef<'editor' | 'preview' | null>(null);
  const codeTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [showPageRuler, setShowPageRuler] = useState<boolean>(false);
  const [rulerUnit, setRulerUnit] = useState<'mm' | 'in' | 'px'>('mm');
  const [showSnippetDrawer, setShowSnippetDrawer] = useState<boolean>(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState<boolean>(false);
  const [shortcutBindings, setShortcutBindings] = useState<StudioShortcutBinding[]>(() => loadStudioShortcuts());
  const [editorSelection, setEditorSelection] = useState<{ start: number; end: number; text: string } | null>(null);

  // Phase 8 Workspace Extensions (B1-B4, E4, F4, F5)
  const SPLIT_RATIO_STORAGE_KEY = 'html2pdf_split_ratio_v1';
  const [editorSplitPercent, setEditorSplitPercent] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(SPLIT_RATIO_STORAGE_KEY));
      return Number.isFinite(saved) && saved >= 25 && saved <= 75 ? saved : 42;
    } catch {
      return 42;
    }
  });
  const [isDraggingDivider, setIsDraggingDivider] = useState<boolean>(false);
  const applySplitRatioPreset = (pct: number) => {
    const clamped = Math.max(25, Math.min(75, Math.round(pct)));
    setEditorSplitPercent(clamped);
    const widthBase = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const nextPx = Math.max(320, Math.min(Math.round(widthBase * 0.72), Math.round((widthBase * clamped) / 100)));
    setLeftPaneWidthPx(nextPx);
    try {
      localStorage.setItem(SPLIT_RATIO_STORAGE_KEY, String(clamped));
      localStorage.setItem(LEFT_PANE_WIDTH_KEY, String(nextPx));
    } catch {
      // ignore storage quota errors
    }
  };
  const [showSheetMatrix, setShowSheetMatrix] = useState<boolean>(false);
  const [showMarginBoxDesigner, setShowMarginBoxDesigner] = useState<boolean>(false);
  const [marginBoxConfig, setMarginBoxConfig] = useState<PageMarginBoxesConfig>(DEFAULT_MARGIN_BOX_CONFIG);
  const [showVersionHistoryModal, setShowVersionHistoryModal] = useState<boolean>(false);
  const [documentVersions, setDocumentVersions] = useState<DocumentRevisionEntry[]>(() => loadVersionTimeline());
  const [showSmartTableModal, setShowSmartTableModal] = useState<boolean>(false);
  const [showCmykHeatmap, setShowCmykHeatmap] = useState<boolean>(false);
  const [selectionToolbarEnabled, setSelectionToolbarEnabled] = useState<boolean>(true);

  // Phase 9 States
  const [phase9Modal, setPhase9Modal] = useState<Phase9ModalType>(null);
  // Phase 10 States
  const [phase10Modal, setPhase10Modal] = useState<Phase10ModalType>(null);
  const [facingSpreadConfig, setFacingSpreadConfig] = useState<FacingSpreadConfig>(DEFAULT_FACING_SPREAD_CONFIG);
  const [showFacingSpread, setShowFacingSpread] = useState<boolean>(false);
  const [pinnedScratchpadNotes, setPinnedScratchpadNotes] = useState<string>(
    '// Pinned Scratchpad Notes & References\n- Document ref: AUDIT-2026-F41-09\n- RFC-3161 Timestamp verified\n- Spot color Pantone Reflex Blue'
  );
  const [showPinnedScratchpad, setShowPinnedScratchpad] = useState<boolean>(false);
  const [showPrintCssAuditor, setShowPrintCssAuditor] = useState<boolean>(false);

  // Phase 10 Task E4: Studio Settings Tab (3 Persistent Option Profiles)
  const [studioSettings, setStudioSettings] = useState<StudioPhase10Settings>(() => loadStudioPhase10Settings());
  const [showStudioSettingsTab, setShowStudioSettingsTab] = useState<boolean>(false);
  const [isSavingStudioSettings, setIsSavingStudioSettings] = useState<boolean>(false);
  const [studioSettingsSyncMeta, setStudioSettingsSyncMeta] = useState<{
    nftProfile?: string;
    tunedProfile?: string;
    lastSyncedAt?: string;
  }>({});

  // History Lineage & Disk Storage Quota states
  const [historyViewMode, setHistoryViewMode] = useState<'list' | 'lineage'>('list');
  const [lineageTree, setLineageTree] = useState<{ roots: any[] } | null>(null);
  const [isLoadingLineage, setIsLoadingLineage] = useState<boolean>(false);
  const [storageQuota, setStorageQuota] = useState<{
    totalFiles: number;
    pinnedFiles: number;
    unpinnedFiles: number;
    totalBytes: number;
    quotaMb: number;
    usedPercent: number;
  } | null>(null);
  const [cleanupNotice, setCleanupNotice] = useState<string | null>(null);
  const [isRunningCleanup, setIsRunningCleanup] = useState<boolean>(false);
  const [isBatchMode, setIsBatchMode] = useState<boolean>(false);
  const [showBatchRename, setShowBatchRename] = useState<boolean>(false);
  const [batchQueue, setBatchQueue] = useState<BatchItem[]>([]);
  const [isBatchRunning, setIsBatchRunning] = useState<boolean>(false);
  const [batchProgress, setBatchProgress] = useState<{ current: number; total: number }>({ current: 0, total: 0 });
  const batchCancelRef = useRef<boolean>(false);
  const [uploadedFile, setUploadedFile] = useState<{
    id: string;
    fileName: string;
    previewUrl: string;
    fullDiskPath: string;
    assetCount: number;
  } | null>(null);

  const [rawHtml, setRawHtml] = useState<string>('');
  const [urlInput, setUrlInput] = useState<string>('https://example.com');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Preview state
  const [previewTab, setPreviewTab] = useState<'screen' | 'print' | 'pdf'>('screen');
  const [previewWidth, setPreviewWidth] = useState<'100%' | '1440px' | '768px' | '375px'>('100%');
  const [previewZoom, setPreviewZoom] = useState<number>(100);
  const [previewKey, setPreviewKey] = useState<number>(1);

  // Conversion options
  const [options, setOptions] = useState<ConversionOptions>({
    pageSize: 'A4',
    customWidth: '210',
    customHeight: '297',
    orientation: 'portrait',
    pageRotation: 0,
    marginPreset: 'normal',
    marginTop: '10',
    marginBottom: '10',
    marginLeft: '10',
    marginRight: '10',
    scale: 1.0,
    background: true,
    rasterMode: false,
    enableHeaderFooter: false,
    headerTemplate: INITIAL_HEADER_TEMPLATE,
    footerTemplate: INITIAL_FOOTER_TEMPLATE,
    headerFooterRules: {
      enabled: false,
      suppressFirstPage: false,
      suppressLastPage: false,
      skipPages: '',
      oddEvenMirror: false,
      evenHeaderTemplate: '',
      evenFooterTemplate: '',
    },
    pageRanges: '',
    pageRangeRules: [],
    customCss: '',
    watermarkEnabled: false,
    watermarkType: 'text',
    watermarkText: 'CONFIDENTIAL',
    watermarkFontSize: 60,
    watermarkColor: '#dc2626',
    watermarkImageUrl: '',
    watermarkImageWidth: 260,
    watermarkOpacity: 0.15,
    watermarkRotation: -45,
    watermarkLayout: 'center',
    watermarkX: 20,
    watermarkY: 20,
    watermarkUnit: 'px',
    watermarkZIndex: 'front',
    enableMetadata: false,
    metaTitle: '',
    metaAuthor: '',
    metaSubject: '',
    metaKeywords: '',
    compression: 'high',
    enableToc: false,
    tocTitle: 'Table of Contents',
    tocMaxLevel: 3,
    qrEnabled: false,
    qrContent: 'https://example.com/verify-document',
    qrSizeMm: 24,
    qrPosition: 'bottom-right',
    qrX: 15,
    qrY: 15,
    qrUnit: 'mm',
    qrMarginMm: 10,
    qrPages: 'all',
    qrLabel: '',
    qrClickableLink: true,
    accessibilityEnabled: false,
    accessibilityHighContrast: true,
    accessibilityScreenReaderTags: true,
    accessibilityLanguage: 'en-US',
    accessibilityDisplayDocTitle: true,
    fontEmbedEnabled: false,
    fontEmbedList: [],
    prepressMarks: false,
    widowOrphanPolish: false,
    svgAutoScale: false,
    printCssTheme: '',
    printImageShader: 'none',
    renderDpi: loadStudioPhase10Settings().renderEngineProfile.defaultDpi,
    waitStrategy: loadStudioPhase10Settings().renderEngineProfile.waitStrategy,
    fontHinting: loadStudioPhase10Settings().renderEngineProfile.fontHinting,
    pdfStandard: loadStudioPhase10Settings().renderEngineProfile.pdfStandardDefault,
  });

  const [qrPreviewDataUrl, setQrPreviewDataUrl] = useState<string>('');

  // UI accordion sections
  const [openSection, setOpenSection] = useState<'presets' | 'page' | 'margins' | 'header' | 'watermark' | 'metadata' | 'accessibility' | 'toc' | 'fonts' | 'css' | null>('page');

  // Font Embed Builder state
  const [customGoogleFontName, setCustomGoogleFontName] = useState<string>('');
  const [customGoogleFontWeight, setCustomGoogleFontWeight] = useState<string>('400;600;700');
  const [customFontApplyTo, setCustomFontApplyTo] = useState<FontEmbedItem['applyTo']>('body');
  const [customFontSelector, setCustomFontSelector] = useState<string>('.accent-text');
  const localFontInputRef = useRef<HTMLInputElement | null>(null);

  // Compliance Audit state
  const [showComplianceAuditModal, setShowComplianceAuditModal] = useState<boolean>(false);
  const [complianceAuditResult, setComplianceAuditResult] = useState<ComplianceAuditResult | null>(null);
  const [isAuditingCompliance, setIsAuditingCompliance] = useState<boolean>(false);
  const [isFixingAllCompliance, setIsFixingAllCompliance] = useState<boolean>(false);
  const [fixAllComplianceSummary, setFixAllComplianceSummary] = useState<string | null>(null);

  // Smart Heading Fix (PDF viewer single-heading re-leveling without opening modal)
  const [selectedHeadingIndex, setSelectedHeadingIndex] = useState<number>(0);
  const [smartHeadingTargetLevel, setSmartHeadingTargetLevel] = useState<number>(2);
  const [isFixingSingleHeading, setIsFixingSingleHeading] = useState<boolean>(false);
  const [smartHeadingFixNotice, setSmartHeadingFixNotice] = useState<{
    text: string;
    fromLevel: number;
    toLevel: number;
    refreshedPdf: boolean;
  } | null>(null);

  // Convert PDF to Images state
  const [showPdfToImagesModal, setShowPdfToImagesModal] = useState<boolean>(false);
  const [pdfToImagesTargetFile, setPdfToImagesTargetFile] = useState<string | null>(null);

  // Sidecar Metadata Structure Export state (JSON / XML)
  const [showSidecarModal, setShowSidecarModal] = useState<boolean>(false);
  const [sidecarData, setSidecarData] = useState<SidecarExportPayload | null>(null);
  const [isExportingSidecar, setIsExportingSidecar] = useState<boolean>(false);

  // Saved PDF Export Presets (persisted in localStorage)
  const [exportPresets, setExportPresets] = useState<PdfExportPreset[]>(() => loadStoredExportPresets());
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  // Conversion & Progress state
  const [isConverting, setIsConverting] = useState<boolean>(false);
  const [convertStep, setConvertStep] = useState<string>('');
  const [lastResult, setLastResult] = useState<ConvertResult | null>(null);
  const [selectedPageNumber, setSelectedPageNumber] = useState<number>(1);
  const [showPageInspector, setShowPageInspector] = useState<boolean>(true);
  const [showThumbnails, setShowThumbnails] = useState<boolean>(true);
  const [searchKeyword, setSearchKeyword] = useState<string>('');
  const [activeSearchMatchIndex, setActiveSearchMatchIndex] = useState<number>(0);
  const [pdfAnnotations, setPdfAnnotations] = useState<PdfAnnotationItem[]>([]);
  const [pdfOverlays, setPdfOverlays] = useState<OverlayLayerItem[]>([]);
  const [isBakingAnnotations, setIsBakingAnnotations] = useState<boolean>(false);
  const [bakedPdfNotice, setBakedPdfNotice] = useState<{
    fileName: string;
    annotationCount: number;
    stickyNoteCount: number;
    highlightCount: number;
    overlayCount?: number;
  } | null>(null);
  const [isCroppingPdf, setIsCroppingPdf] = useState<boolean>(false);
  const [croppedPdfNotice, setCroppedPdfNotice] = useState<{
    fileName: string;
    scopeLabel: string;
    croppedPagesCount: number;
  } | null>(null);
  const [isReorderingPages, setIsReorderingPages] = useState<boolean>(false);
  const [showReorderModal, setShowReorderModal] = useState<boolean>(false);
  const [showExtractModal, setShowExtractModal] = useState<boolean>(false);
  const [reorderedPdfNotice, setReorderedPdfNotice] = useState<{
    fileName: string;
    originalOrder: number[];
    newOrder: number[];
  } | null>(null);
  const [pdfViewMode, setPdfViewMode] = useState<'interactive' | 'native'>('interactive');
  const [showLayoutOptimizations, setShowLayoutOptimizations] = useState<boolean>(false);
  const [layoutAnalysis, setLayoutAnalysis] = useState<LayoutAnalysisResult | null>(null);
  const [isAnalyzingLayout, setIsAnalyzingLayout] = useState<boolean>(false);
  const [isApplyingOptimization, setIsApplyingOptimization] = useState<boolean>(false);
  const [applyingOptimizationId, setApplyingOptimizationId] = useState<string | null>(null);
  const [layoutOptimizationNotice, setLayoutOptimizationNotice] = useState<string | null>(null);
  const [layoutAnalysisError, setLayoutAnalysisError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Modals & Drawers
  const [showMcpModal, setShowMcpModal] = useState<boolean>(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState<boolean>(false);
  const [showMergeModal, setShowMergeModal] = useState<boolean>(false);
  const [showCompareModal, setShowCompareModal] = useState<boolean>(false);
  const [showSplitModal, setShowSplitModal] = useState<boolean>(false);
  const [splitTargetFile, setSplitTargetFile] = useState<{ fileName: string; pages: number } | null>(null);
  const [showToolsMenu, setShowToolsMenu] = useState<boolean>(false);
  const [activeStudioTool, setActiveStudioTool] = useState<
    | 'redaction'
    | 'outline'
    | 'optimize'
    | 'watermark'
    | 'nup'
    | 'signature'
    | 'acroform'
    | 'qrseal'
    | 'redline'
    | 'normalize'
    | 'pipeline'
    | 'mailmerge'
    | 'extract-tables'
    | 'encrypt'
    | 'preflight'
    | 'attachments'
    | 'booklet'
    | 'unlock'
    | 'colorconvert'
    | 'ocr'
    | 'facturx'
    | 'blankclean'
    | 'organize'
    | 'poster'
    | 'certsign'
    | 'accessibility'
    | 'vectorstamp'
    | 'pdflinks'
    | 'pdfreflow'
    | 'booklet-nup'
    | 'pii-cert'
    | 'mail-merge-p6'
    | 'portfolio'
    | 'exhibit-tabs'
    | 'acroform-design'
    | 'clickable-toc'
    | 'bates-numbering'
    | 'cover-slipsheet'
    | 'geometry-normalizer'
    | 'redline-report'
    | 'pdf-contract-assert'
    | 'graphics-studio'
    | 'provenance-watermark'
    | 'executive-briefing'
    | 'academic-citations'
    | 'pdf-bookmarks'
    | null
  >(null);
  const toolsDropdownRef = useRef<HTMLDivElement | null>(null);

  // Command Palette & Background Job Queue
  const [showCommandPalette, setShowCommandPalette] = useState<boolean>(false);
  const [trackedJobId, setTrackedJobId] = useState<string | null>(null);

  // Non-blocking Action Toasts (QoL)
  const [actionToasts, setActionToasts] = useState<ActionToastItem[]>([]);
  const pushActionToast = (toast: Omit<ActionToastItem, 'id'>) => {
    const id = `toast-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    setActionToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 4));
    window.setTimeout(() => {
      setActionToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5500);
  };
  const dismissActionToast = (id: string) => {
    setActionToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Smart Filename Pattern Templates (QoL)
  const FILENAME_PATTERN_STORAGE_KEY = 'html2pdf_filename_pattern_v1';
  const [filenamePattern, setFilenamePattern] = useState<string>(() => {
    try {
      return localStorage.getItem(FILENAME_PATTERN_STORAGE_KEY) || '{title}_{date}';
    } catch {
      return '{title}_{date}';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(FILENAME_PATTERN_STORAGE_KEY, filenamePattern);
    } catch {
      // ignore quota errors
    }
  }, [filenamePattern]);

  const resolveFilenamePatternClient = (pattern: string, ctx: { title?: string; preset?: string; index?: number }) => {
    const activeTab = workspaceTabs.find((t) => t.id === activeWorkspaceTabId);
    return resolvePhase7FilenameTemplate(pattern, {
      title: ctx.title,
      preset: ctx.preset,
      index: ctx.index,
      theme: options.printCssTheme || studioTheme,
      pageSize: options.pageSize,
      mode: inputMode,
      tab: activeTab?.title || 'Main',
      contentSeed: inputMode === 'markdown' ? markdownCode.slice(0, 512) : rawHtml.slice(0, 512),
    });
  };

  // Live Compression & Size Estimator (Workspace Improvement)
  const [compressionEstimates, setCompressionEstimates] = useState<{
    currentBytes: number;
    estimates: {
      high: { bytes: number; savingsPct: number };
      balanced: { bytes: number; savingsPct: number };
      small: { bytes: number; savingsPct: number };
    };
  } | null>(null);

  // Side-by-Side Split PDF Viewer (Workspace Improvement)
  const [isSplitViewerOpen, setIsSplitViewerOpen] = useState<boolean>(false);
  const [splitSecondaryFileName, setSplitSecondaryFileName] = useState<string>('');

  // Batch Queue Drag-and-Drop state
  const [draggedBatchIdx, setDraggedBatchIdx] = useState<number | null>(null);

  // Per-File Persistent Annotation Auto-Save (Workspace Improvement)
  const FILE_ANNOT_DRAFT_PREFIX = 'html2pdf_file_annots_v1:';
  const loadFileAnnotationDraft = (fileName: string): { annotations: PdfAnnotationItem[]; overlays: OverlayLayerItem[] } | null => {
    if (!fileName || typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(`${FILE_ANNOT_DRAFT_PREFIX}${fileName}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return {
        annotations: Array.isArray(parsed?.annotations) ? parsed.annotations : [],
        overlays: Array.isArray(parsed?.overlays) ? parsed.overlays : [],
      };
    } catch {
      return null;
    }
  };
  const clearFileAnnotationDraft = (fileName: string) => {
    if (!fileName || typeof window === 'undefined') return;
    try {
      localStorage.removeItem(`${FILE_ANNOT_DRAFT_PREFIX}${fileName}`);
    } catch {
      // ignore
    }
  };

  // Two-Page Spread & Zoom Presets for PdfAnnotatorViewer
  const [viewerSpreadMode, setViewerSpreadMode] = useState<'single' | 'spread'>('single');
  const [viewerZoomPreset, setViewerZoomPreset] = useState<'custom' | 'fit-width' | 'fit-page'>('custom');

  // Multi-step Undo/Redo stack for Viewer Annotations & Overlays
  interface ViewerSnapshot {
    annotations: PdfAnnotationItem[];
    overlays: OverlayLayerItem[];
  }
  const [viewerUndoStack, setViewerUndoStack] = useState<ViewerSnapshot[]>([]);
  const [viewerRedoStack, setViewerRedoStack] = useState<ViewerSnapshot[]>([]);
  const viewerUndoStackRef = useRef<ViewerSnapshot[]>([]);
  const viewerRedoStackRef = useRef<ViewerSnapshot[]>([]);
  const pdfAnnotationsRef = useRef<PdfAnnotationItem[]>(pdfAnnotations);
  const pdfOverlaysRef = useRef<OverlayLayerItem[]>(pdfOverlays);
  const lastUndoPushAtRef = useRef<number>(0);

  useEffect(() => {
    pdfAnnotationsRef.current = pdfAnnotations;
  }, [pdfAnnotations]);

  useEffect(() => {
    pdfOverlaysRef.current = pdfOverlays;
  }, [pdfOverlays]);

  useEffect(() => {
    viewerUndoStackRef.current = viewerUndoStack;
  }, [viewerUndoStack]);

  useEffect(() => {
    viewerRedoStackRef.current = viewerRedoStack;
  }, [viewerRedoStack]);

  useEffect(() => {
    viewerUndoStackRef.current = [];
    viewerRedoStackRef.current = [];
    setViewerUndoStack([]);
    setViewerRedoStack([]);
  }, [lastResult?.fileName]);

  // Auto-save per-file annotations & overlays into localStorage whenever modified
  useEffect(() => {
    const fileName = lastResult?.fileName;
    if (!fileName) return;
    const t = window.setTimeout(() => {
      try {
        if (pdfAnnotations.length === 0 && pdfOverlays.length === 0) {
          localStorage.removeItem(`${FILE_ANNOT_DRAFT_PREFIX}${fileName}`);
        } else {
          localStorage.setItem(
            `${FILE_ANNOT_DRAFT_PREFIX}${fileName}`,
            JSON.stringify({ annotations: pdfAnnotations, overlays: pdfOverlays, savedAt: new Date().toISOString() })
          );
        }
      } catch {
        // ignore storage quota errors
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [lastResult?.fileName, pdfAnnotations, pdfOverlays]);

  const pushViewerSnapshot = (prevAnnots: PdfAnnotationItem[], prevOverlays: OverlayLayerItem[], coalesce = false) => {
    const now = Date.now();
    const curStack = viewerUndoStackRef.current;
    if (coalesce && curStack.length > 0 && now - lastUndoPushAtRef.current < 220) {
      return;
    }
    lastUndoPushAtRef.current = now;
    const snap: ViewerSnapshot = {
      annotations: prevAnnots.map((a) => ({ ...a })),
      overlays: prevOverlays.map((o) => ({ ...o })),
    };
    const nextUndo = [...curStack.slice(-29), snap];
    viewerUndoStackRef.current = nextUndo;
    viewerRedoStackRef.current = [];
    setViewerUndoStack(nextUndo);
    setViewerRedoStack([]);
  };

  const handleSetAnnotationsWithUndo: React.Dispatch<React.SetStateAction<PdfAnnotationItem[]>> = (updater) => {
    const prev = pdfAnnotationsRef.current;
    const next = typeof updater === 'function' ? updater(prev) : updater;
    if (next !== prev) {
      const sameCount = next.length === prev.length;
      pushViewerSnapshot(prev, pdfOverlaysRef.current, sameCount);
      pdfAnnotationsRef.current = next;
      setPdfAnnotations(next);
    }
  };

  const handleSetOverlaysWithUndo: React.Dispatch<React.SetStateAction<OverlayLayerItem[]>> = (updater) => {
    const prev = pdfOverlaysRef.current;
    const next = typeof updater === 'function' ? updater(prev) : updater;
    if (next !== prev) {
      const sameCount = next.length === prev.length;
      pushViewerSnapshot(pdfAnnotationsRef.current, prev, sameCount);
      pdfOverlaysRef.current = next;
      setPdfOverlays(next);
    }
  };

  const handleViewerUndo = () => {
    const curUndo = viewerUndoStackRef.current;
    if (curUndo.length === 0) return;
    const previous = curUndo[curUndo.length - 1];
    const nextUndo = curUndo.slice(0, -1);
    const nextRedo = [
      ...viewerRedoStackRef.current.slice(-29),
      {
        annotations: pdfAnnotationsRef.current.map((a) => ({ ...a })),
        overlays: pdfOverlaysRef.current.map((o) => ({ ...o })),
      },
    ];
    viewerUndoStackRef.current = nextUndo;
    viewerRedoStackRef.current = nextRedo;
    pdfAnnotationsRef.current = previous.annotations;
    pdfOverlaysRef.current = previous.overlays;
    setViewerUndoStack(nextUndo);
    setViewerRedoStack(nextRedo);
    setPdfAnnotations(previous.annotations);
    setPdfOverlays(previous.overlays);
  };

  const handleViewerRedo = () => {
    const curRedo = viewerRedoStackRef.current;
    if (curRedo.length === 0) return;
    const nextSnap = curRedo[curRedo.length - 1];
    const nextRedo = curRedo.slice(0, -1);
    const nextUndo = [
      ...viewerUndoStackRef.current.slice(-29),
      {
        annotations: pdfAnnotationsRef.current.map((a) => ({ ...a })),
        overlays: pdfOverlaysRef.current.map((o) => ({ ...o })),
      },
    ];
    viewerRedoStackRef.current = nextRedo;
    viewerUndoStackRef.current = nextUndo;
    pdfAnnotationsRef.current = nextSnap.annotations;
    pdfOverlaysRef.current = nextSnap.overlays;
    setViewerRedoStack(nextRedo);
    setViewerUndoStack(nextUndo);
    setPdfAnnotations(nextSnap.annotations);
    setPdfOverlays(nextSnap.overlays);
  };

  // History Search, Filter, Pinning & Smart Collections
  const [historyMeta, setHistoryMeta] = useState<{
    pinnedFiles: string[];
    tagsByFile: Record<string, string[]>;
    collectionsByFile: Record<string, string>;
    agentNamespacesByFile: Record<string, string>;
  }>({
    pinnedFiles: [],
    tagsByFile: {},
    collectionsByFile: {},
    agentNamespacesByFile: {},
  });
  const [historySearch, setHistorySearch] = useState<string>('');
  const [historyFilter, setHistoryFilter] = useState<
    'all' | 'pinned' | 'signed' | 'forms' | 'redlined' | 'sealed' | 'batch'
  >('all');
  const [selectedCollectionFilter, setSelectedCollectionFilter] = useState<string>('all');
  const [selectedTagFilters, setSelectedTagFilters] = useState<string[]>([]);

  // Live Page-Break & Widow Inspector state
  const [showPageBreaks, setShowPageBreaks] = useState<boolean>(false);
  const [pageBreakStats, setPageBreakStats] = useState<{
    estimatedPages: number;
    crossingElements: number;
    orphanHeadings: number;
    pageHeightPx: number;
  } | null>(null);
  const [pageBreakFixedNotice, setPageBreakFixedNotice] = useState<boolean>(false);
  const screenPreviewIframeRef = useRef<HTMLIFrameElement | null>(null);
  const printPreviewIframeRef = useRef<HTMLIFrameElement | null>(null);

  // Workspace Draft Auto-Save Recovery
  const WORKSPACE_DRAFT_KEY = 'html2pdf_workspace_draft_v1';
  const [recoverableDraft, setRecoverableDraft] = useState<{
    rawHtml: string;
    customCss: string;
    savedAt: string;
  } | null>(null);
  const userEditedDraftRef = useRef<boolean>(false);

  useEffect(() => {
    if (!showToolsMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (toolsDropdownRef.current && !toolsDropdownRef.current.contains(e.target as Node)) {
        setShowToolsMenu(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowToolsMenu(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [showToolsMenu]);

  const handleOpenStudioResultInViewer = (
    toolResult: StudioToolResult,
    toastTitle?: string,
    preservePageNumber?: number
  ) => {
    setLastResult(toolResult);
    const maxPages = Math.max(1, toolResult.pages || 1);
    setSelectedPageNumber(
      preservePageNumber && preservePageNumber >= 1 && preservePageNumber <= maxPages
        ? preservePageNumber
        : 1
    );
    const savedDraft = loadFileAnnotationDraft(toolResult.fileName);
    setPdfAnnotations(savedDraft?.annotations || []);
    setPdfOverlays(savedDraft?.overlays || []);
    setViewerUndoStack([]);
    setViewerRedoStack([]);
    setBakedPdfNotice(null);
    setCroppedPdfNotice(null);
    setReorderedPdfNotice(null);
    setPreviewTab('pdf');
    setActiveStudioTool(null);
    fetchHistory();
    if (toastTitle) {
      pushActionToast({
        variant: 'success',
        title: toastTitle,
        message: `${toolResult.fileName} (${toolResult.pages}p)`,
      });
    } else if (savedDraft && (savedDraft.annotations.length > 0 || savedDraft.overlays.length > 0)) {
      pushActionToast({
        variant: 'info',
        title: 'Restored Saved Annotations',
        message: `${savedDraft.annotations.length + savedDraft.overlays.length} draft markup item(s) restored for ${toolResult.fileName}.`,
      });
    }
  };

  const [historyList, setHistoryList] = useState<PdfHistoryItem[]>([]);
  const [selectedHistoryForMerge, setSelectedHistoryForMerge] = useState<string[]>([]);
  const [isMergingHistoryItems, setIsMergingHistoryItems] = useState<boolean>(false);
  const [historyMergeOutputName, setHistoryMergeOutputName] = useState<string>('merged_history');
  const [historyMergeIncludeTitlePage, setHistoryMergeIncludeTitlePage] = useState<boolean>(false);
  const [historyMergeResult, setHistoryMergeResult] = useState<ConvertResult | null>(null);
  const [historyMergeError, setHistoryMergeError] = useState<string | null>(null);
  const [isUploadingHistoryPdfs, setIsUploadingHistoryPdfs] = useState<boolean>(false);
  const historyPdfInputRef = useRef<HTMLInputElement | null>(null);
  const [loadingHistoryFile, setLoadingHistoryFile] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // AI CSS Optimizer state
  const [isOptimizingAi, setIsOptimizingAi] = useState<boolean>(false);
  const [aiSuggestions, setAiSuggestions] = useState<{
    summary: string;
    explanations: string[];
  } | null>(null);

  // Header / Footer Dynamic Auto-Injection State (Staged Draft vs Applied Document Template)
  const [hfPreset, setHfPreset] = useState<string>('page-x-of-y');
  const [hfViewMode, setHfViewMode] = useState<'builder' | 'raw'>('builder');
  const [headerEnabled, setHeaderEnabled] = useState<boolean>(DEFAULT_HF_BUILDER_STATE.headerEnabled);
  const [headerLeft, setHeaderLeft] = useState<string>(DEFAULT_HF_BUILDER_STATE.headerLeft);
  const [headerCenter, setHeaderCenter] = useState<string>(DEFAULT_HF_BUILDER_STATE.headerCenter);
  const [headerRight, setHeaderRight] = useState<string>(DEFAULT_HF_BUILDER_STATE.headerRight);
  const [headerBorder, setHeaderBorder] = useState<boolean>(DEFAULT_HF_BUILDER_STATE.headerBorder);

  const [footerEnabled, setFooterEnabled] = useState<boolean>(DEFAULT_HF_BUILDER_STATE.footerEnabled);
  const [footerLeft, setFooterLeft] = useState<string>(DEFAULT_HF_BUILDER_STATE.footerLeft);
  const [footerCenter, setFooterCenter] = useState<string>(DEFAULT_HF_BUILDER_STATE.footerCenter);
  const [footerRight, setFooterRight] = useState<string>(DEFAULT_HF_BUILDER_STATE.footerRight);
  const [footerBorder, setFooterBorder] = useState<boolean>(DEFAULT_HF_BUILDER_STATE.footerBorder);

  const [hfFontSize, setHfFontSize] = useState<string>(DEFAULT_HF_BUILDER_STATE.hfFontSize);
  const [hfColor, setHfColor] = useState<string>(DEFAULT_HF_BUILDER_STATE.hfColor);

  const [rawHeaderDraft, setRawHeaderDraft] = useState<string>(INITIAL_HEADER_TEMPLATE);
  const [rawFooterDraft, setRawFooterDraft] = useState<string>(INITIAL_FOOTER_TEMPLATE);
  const [hfAppliedNotice, setHfAppliedNotice] = useState<string | null>(null);
  const [appliedHfSnapshot, setAppliedHfSnapshot] = useState({
    hfPreset: 'page-x-of-y',
    hfViewMode: 'builder' as 'builder' | 'raw',
    ...DEFAULT_HF_BUILDER_STATE,
    rawHeaderDraft: INITIAL_HEADER_TEMPLATE,
    rawFooterDraft: INITIAL_FOOTER_TEMPLATE,
  });

  const headerLeftInputRef = useRef<HTMLInputElement | null>(null);
  const headerCenterInputRef = useRef<HTMLInputElement | null>(null);
  const headerRightInputRef = useRef<HTMLInputElement | null>(null);
  const footerLeftInputRef = useRef<HTMLInputElement | null>(null);
  const footerCenterInputRef = useRef<HTMLInputElement | null>(null);
  const footerRightInputRef = useRef<HTMLInputElement | null>(null);

  const draftHeaderHtml =
    hfViewMode === 'builder'
      ? headerEnabled
        ? buildHeaderFooterHtml({
            left: headerLeft,
            center: headerCenter,
            right: headerRight,
            border: headerBorder,
            fontSize: hfFontSize,
            color: hfColor,
            isHeader: true,
          })
        : '<div></div>'
      : rawHeaderDraft;

  const draftFooterHtml =
    hfViewMode === 'builder'
      ? footerEnabled
        ? buildHeaderFooterHtml({
            left: footerLeft,
            center: footerCenter,
            right: footerRight,
            border: footerBorder,
            fontSize: hfFontSize,
            color: hfColor,
            isHeader: false,
          })
        : '<div></div>'
      : rawFooterDraft;

  const hasUnappliedHfChanges =
    draftHeaderHtml !== options.headerTemplate || draftFooterHtml !== options.footerTemplate;

  const handleApplyHfTemplate = () => {
    const nextHeader = draftHeaderHtml;
    const nextFooter = draftFooterHtml;
    setOptions((prev) => ({
      ...prev,
      enableHeaderFooter: true,
      headerTemplate: nextHeader,
      footerTemplate: nextFooter,
    }));
    setAppliedHfSnapshot({
      hfPreset,
      hfViewMode,
      headerEnabled,
      headerLeft,
      headerCenter,
      headerRight,
      headerBorder,
      footerEnabled,
      footerLeft,
      footerCenter,
      footerRight,
      footerBorder,
      hfFontSize,
      hfColor,
      rawHeaderDraft: nextHeader,
      rawFooterDraft: nextFooter,
    });
    setPreviewKey((k) => k + 1);
    setHfAppliedNotice('Applied to document template');
    setTimeout(() => setHfAppliedNotice(null), 3000);
  };

  const handleRevertHfDraft = () => {
    setHfPreset(appliedHfSnapshot.hfPreset);
    setHfViewMode(appliedHfSnapshot.hfViewMode);
    setHeaderEnabled(appliedHfSnapshot.headerEnabled);
    setHeaderLeft(appliedHfSnapshot.headerLeft);
    setHeaderCenter(appliedHfSnapshot.headerCenter);
    setHeaderRight(appliedHfSnapshot.headerRight);
    setHeaderBorder(appliedHfSnapshot.headerBorder);
    setFooterEnabled(appliedHfSnapshot.footerEnabled);
    setFooterLeft(appliedHfSnapshot.footerLeft);
    setFooterCenter(appliedHfSnapshot.footerCenter);
    setFooterRight(appliedHfSnapshot.footerRight);
    setFooterBorder(appliedHfSnapshot.footerBorder);
    setHfFontSize(appliedHfSnapshot.hfFontSize);
    setHfColor(appliedHfSnapshot.hfColor);
    setRawHeaderDraft(options.headerTemplate);
    setRawFooterDraft(options.footerTemplate);
  };

  const handleFocusHfSlot = (section: 'header' | 'footer', slot: 'left' | 'center' | 'right') => {
    if (section === 'header' && !headerEnabled) setHeaderEnabled(true);
    if (section === 'footer' && !footerEnabled) setFooterEnabled(true);
    setTimeout(() => {
      const refMap = {
        header: { left: headerLeftInputRef, center: headerCenterInputRef, right: headerRightInputRef },
        footer: { left: footerLeftInputRef, center: footerCenterInputRef, right: footerRightInputRef },
      };
      refMap[section][slot].current?.focus();
    }, 30);
  };

  const applyHfPreset = (preset: string) => {
    setHfPreset(preset);
    setHfViewMode('builder');
    if (preset === 'page-x-of-y') {
      setHeaderEnabled(false);
      setFooterEnabled(true);
      setFooterLeft('');
      setFooterCenter('Page <span class="pageNumber"></span> of <span class="totalPages"></span>');
      setFooterRight('');
      setFooterBorder(false);
    } else if (preset === 'formal') {
      setHeaderEnabled(true);
      setHeaderLeft('{{title}}');
      setHeaderCenter('');
      setHeaderRight('{{date}}');
      setHeaderBorder(true);

      setFooterEnabled(true);
      setFooterLeft('');
      setFooterCenter('');
      setFooterRight('Page <span class="pageNumber"></span> of <span class="totalPages"></span>');
      setFooterBorder(true);
    } else if (preset === 'executive') {
      setHeaderEnabled(true);
      setHeaderLeft('{{title}}');
      setHeaderCenter('CONFIDENTIAL');
      setHeaderRight('{{date}}');
      setHeaderBorder(true);

      setFooterEnabled(true);
      setFooterLeft('Internal Distribution Only');
      setFooterCenter('');
      setFooterRight('Page <span class="pageNumber"></span> of <span class="totalPages"></span>');
      setFooterBorder(true);
    } else if (preset === 'metadata') {
      setHeaderEnabled(true);
      setHeaderLeft('{{title}}');
      setHeaderCenter('');
      setHeaderRight('{{url}}');
      setHeaderBorder(true);

      setFooterEnabled(true);
      setFooterLeft('Generated on: {{date}}');
      setFooterCenter('');
      setFooterRight('Page <span class="pageNumber"></span> of <span class="totalPages"></span>');
      setFooterBorder(true);
    } else if (preset === 'minimal') {
      setHeaderEnabled(false);
      setFooterEnabled(true);
      setFooterLeft('{{date}}');
      setFooterCenter('');
      setFooterRight('<span class="pageNumber"></span> / <span class="totalPages"></span>');
      setFooterBorder(true);
    }
  };

  const currentPageNumberFormat: 'page-x' | 'page-x-of-y' | 'none' = (() => {
    const activeSlots =
      hfViewMode === 'raw'
        ? [rawHeaderDraft, rawFooterDraft]
        : [
            ...(headerEnabled ? [headerLeft, headerCenter, headerRight] : []),
            ...(footerEnabled ? [footerLeft, footerCenter, footerRight] : []),
          ];
    if (activeSlots.some(hasTotalPagesToken)) return 'page-x-of-y';
    if (activeSlots.some(hasPageNumberToken)) return 'page-x';
    return 'none';
  })();

  const handleTogglePageNumberFormat = () => {
    const targetFormat: 'page-x' | 'page-x-of-y' =
      currentPageNumberFormat === 'page-x-of-y' ? 'page-x' : 'page-x-of-y';

    if (hfViewMode === 'raw') {
      const hasAny =
        hasPageNumberToken(rawHeaderDraft) ||
        hasTotalPagesToken(rawHeaderDraft) ||
        hasPageNumberToken(rawFooterDraft) ||
        hasTotalPagesToken(rawFooterDraft);

      if (!hasAny) {
        const snippet =
          targetFormat === 'page-x'
            ? 'Page <span class="pageNumber"></span>'
            : 'Page <span class="pageNumber"></span> of <span class="totalPages"></span>';
        setRawFooterDraft(
          `<div style="font-size: 9px; width: 100%; text-align: center; color: #64748b;">${snippet}</div>`
        );
        return;
      }

      setRawHeaderDraft((prev) => convertPageNumberFormat(prev, targetFormat));
      setRawFooterDraft((prev) => convertPageNumberFormat(prev, targetFormat));
      return;
    }

    const allSlots = [
      ...(headerEnabled ? [headerLeft, headerCenter, headerRight] : []),
      ...(footerEnabled ? [footerLeft, footerCenter, footerRight] : []),
    ];
    const hasAnyToken = allSlots.some((s) => hasPageNumberToken(s) || hasTotalPagesToken(s));

    if (!hasAnyToken) {
      setFooterEnabled(true);
      setFooterCenter(
        targetFormat === 'page-x'
          ? 'Page <span class="pageNumber"></span>'
          : 'Page <span class="pageNumber"></span> of <span class="totalPages"></span>'
      );
      return;
    }

    if (headerEnabled) {
      setHeaderLeft((prev) => convertPageNumberFormat(prev, targetFormat));
      setHeaderCenter((prev) => convertPageNumberFormat(prev, targetFormat));
      setHeaderRight((prev) => convertPageNumberFormat(prev, targetFormat));
    }
    if (footerEnabled) {
      setFooterLeft((prev) => convertPageNumberFormat(prev, targetFormat));
      setFooterCenter((prev) => convertPageNumberFormat(prev, targetFormat));
      setFooterRight((prev) => convertPageNumberFormat(prev, targetFormat));
    }
  };

  // Server health
  const [serverHealth, setServerHealth] = useState<{ browserConnected: boolean; hasGeminiApiKey: boolean } | null>(null);

  // Load sample & draft recovery check on mount
  useEffect(() => {
    checkHealth();
    try {
      const rawDraft = localStorage.getItem(WORKSPACE_DRAFT_KEY);
      if (rawDraft) {
        const parsed = JSON.parse(rawDraft);
        if (parsed && typeof parsed.rawHtml === 'string' && parsed.rawHtml.trim().length > 0) {
          setRecoverableDraft({
            rawHtml: parsed.rawHtml,
            customCss: typeof parsed.customCss === 'string' ? parsed.customCss : '',
            savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
          });
        }
      }
    } catch {
      // ignore draft parse errors
    }
    loadSample('invoice');
    fetchHistory();
    fetchHistoryMeta();
    void (async () => {
      try {
        const res = await fetch('/api/studio-settings');
        if (res.ok) {
          const data = await res.json();
          if (data?.settings) {
            const hydrated = saveStudioPhase10Settings(data.settings);
            setStudioSettings(hydrated);
            setOptions((prev) => ({
              ...prev,
              renderDpi: hydrated.renderEngineProfile.defaultDpi,
              waitStrategy: hydrated.renderEngineProfile.waitStrategy,
              fontHinting: hydrated.renderEngineProfile.fontHinting,
              pdfStandard: hydrated.renderEngineProfile.pdfStandardDefault,
            }));
            setStudioSettingsSyncMeta({
              nftProfile: data.nftables?.activeProfile,
              tunedProfile: data.tuned?.activeProfile,
              lastSyncedAt: hydrated.updatedAt,
            });
          }
        }
      } catch {
        // offline/fallback uses localStorage settings
      }
    })();
  }, []);

  // Debounced auto-save for user HTML/CSS edits
  useEffect(() => {
    if (!userEditedDraftRef.current) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          WORKSPACE_DRAFT_KEY,
          JSON.stringify({
            rawHtml,
            customCss: options.customCss || '',
            savedAt: new Date().toISOString(),
          })
        );
      } catch {
        // ignore storage quota errors
      }
    }, 750);
    return () => window.clearTimeout(timer);
  }, [rawHtml, options.customCss]);

  // Resizable Workspace Divider listener
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isResizingDividerRef.current) return;
      const next = Math.max(320, Math.min(Math.round(window.innerWidth * 0.72), e.clientX));
      setLeftPaneWidthPx(next);
      const pct = Math.max(25, Math.min(75, Math.round((next / Math.max(800, window.innerWidth)) * 100)));
      setEditorSplitPercent(pct);
    };
    const onUp = () => {
      if (!isResizingDividerRef.current) return;
      isResizingDividerRef.current = false;
      setIsDraggingDivider(false);
      document.body.style.cursor = '';
      try {
        localStorage.setItem(LEFT_PANE_WIDTH_KEY, String(leftPaneWidthPx));
        localStorage.setItem(SPLIT_RATIO_STORAGE_KEY, String(editorSplitPercent));
      } catch {
        // ignore quota errors
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [leftPaneWidthPx, editorSplitPercent]);

  // Debounced Markdown + MDX preview renderer
  useEffect(() => {
    if (inputMode !== 'markdown') return;
    let active = true;
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch('/api/render-markdown', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ markdown: markdownCode, theme: markdownTheme }),
        });
        if (!res.ok || !active) return;
        const data = await res.json();
        if (!active) return;
        setRenderedMarkdownHtml(data.html || '');
        setMarkdownStats({
          mermaidCount: Number(data.mermaidCount) || 0,
          mathCount: Number(data.mathCount) || 0,
        });
      } catch {
        // ignore transient preview failures
      }
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [inputMode, markdownCode, markdownTheme]);

  const allPrintCssThemes = useMemo(
    () => [...BUILTIN_PRINT_CSS_THEMES, ...customPrintThemes],
    [customPrintThemes]
  );

  const activePrintThemeCss = useMemo(() => {
    if (!options.printCssTheme) return '';
    return allPrintCssThemes.find((t) => t.id === options.printCssTheme)?.css || '';
  }, [options.printCssTheme, allPrintCssThemes]);

  const detectedVariables = useMemo(() => {
    const src = inputMode === 'markdown' ? markdownCode : rawHtml;
    const found = new Set<string>();
    const rx = /\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g;
    let m: RegExpExecArray | null;
    while ((m = rx.exec(src)) !== null) {
      if (m[1] && !RESERVED_TEMPLATE_TOKENS.has(m[1])) {
        found.add(m[1]);
      }
    }
    return Array.from(found);
  }, [inputMode, rawHtml, markdownCode]);

  const startMarginDrag = (side: 'top' | 'right' | 'bottom' | 'left', e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const currentMm =
      side === 'top'
        ? Number(options.marginTop) || 10
        : side === 'right'
        ? Number(options.marginRight) || 10
        : side === 'bottom'
        ? Number(options.marginBottom) || 10
        : Number(options.marginLeft) || 10;
    marginDragRef.current = {
      side,
      startCoord: side === 'top' || side === 'bottom' ? e.clientY : e.clientX,
      startMm: currentMm,
    };

    const onMove = (ev: MouseEvent) => {
      const d = marginDragRef.current;
      if (!d) return;
      const coord = d.side === 'top' || d.side === 'bottom' ? ev.clientY : ev.clientX;
      const rawDeltaPx = coord - d.startCoord;
      const signedDeltaPx = d.side === 'right' || d.side === 'bottom' ? -rawDeltaPx : rawDeltaPx;
      const nextMm = Math.max(0, Math.min(50, Math.round(d.startMm + signedDeltaPx / 3)));
      setOptions((prev) => ({
        ...prev,
        marginPreset: 'custom',
        ...(d.side === 'top'
          ? { marginTop: String(nextMm) }
          : d.side === 'right'
          ? { marginRight: String(nextMm) }
          : d.side === 'bottom'
          ? { marginBottom: String(nextMm) }
          : { marginLeft: String(nextMm) }),
      }));
    };

    const onUp = () => {
      marginDragRef.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Offline local hydration for KaTeX CSS, Mermaid SVG diagrams, Print CSS Themes, Polish & Variables in preview iframe
  useEffect(() => {
    const baseRaw =
      inputMode === 'slides'
        ? compiledSlidesHtml
        : inputMode === 'markdown'
        ? renderedMarkdownHtml
        : rawHtml;
    if (!baseRaw) {
      setHydratedPreviewHtml('');
      return;
    }
    let cancelled = false;
    const hydrate = async () => {
      let nextHtml =
        inputMode === 'slides' ? baseRaw : applyInlineVariables(baseRaw, inlineVariables);
      if ((nextHtml.includes('katex') || inputMode === 'markdown') && !nextHtml.includes('data-studio-katex')) {
        const styleTag = `<style data-studio-katex="1">${katexCssText}</style>`;
        nextHtml = nextHtml.includes('</head>')
          ? nextHtml.replace('</head>', `${styleTag}</head>`)
          : `${styleTag}${nextHtml}`;
      }
      const extraCssParts: string[] = [];
      if (activePrintThemeCss) extraCssParts.push(activePrintThemeCss);
      if (options.widowOrphanPolish) {
        extraCssParts.push(
          `p, li, blockquote, dd { orphans: 3; widows: 3; hyphens: auto; text-wrap: pretty; }\nh1, h2, h3, h4, h5, h6 { break-after: avoid; text-wrap: balance; }\ntr, figure, table, pre { break-inside: avoid; }`
        );
      }
      if (options.svgAutoScale) {
        extraCssParts.push(`svg { max-width: 100% !important; height: auto !important; break-inside: avoid; }`);
      }
      if (extraCssParts.length > 0 && inputMode !== 'slides') {
        const themeStyleTag = `<style data-studio-phase6="1">\n${extraCssParts.join('\n')}\n</style>`;
        nextHtml = nextHtml.includes('</head>')
          ? nextHtml.replace('</head>', `${themeStyleTag}</head>`)
          : `${themeStyleTag}${nextHtml}`;
      }
      if (nextHtml.includes('class="mermaid"') || nextHtml.includes("class='mermaid'")) {
        try {
          mermaid.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'loose' });
          const parser = new DOMParser();
          const doc = parser.parseFromString(nextHtml, 'text/html');
          const nodes = Array.from(doc.querySelectorAll('.mermaid'));
          for (let i = 0; i < nodes.length; i++) {
            const el = nodes[i];
            const src = (el.textContent || '').trim();
            if (!src) continue;
            try {
              const svgRes = await mermaid.render(`studio-mmd-${Date.now()}-${i}`, src);
              el.innerHTML = svgRes.svg;
            } catch {
              // keep raw mermaid source if invalid syntax mid-typing
            }
          }
          nextHtml = '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
        } catch {
          // ignore DOMParser fallback errors
        }
      }
      if (
        nextHtml.includes('data-chart') ||
        nextHtml.includes('data-barcode') ||
        /<chart\b/i.test(nextHtml) ||
        /<barcode\b/i.test(nextHtml)
      ) {
        try {
          nextHtml = hydrateChartsAndBarcodesInHtml(nextHtml);
        } catch {
          // ignore chart/barcode hydration errors
        }
      }
      const shaderHeadMarkup = buildPrintImageShaderHeadMarkup(options.printImageShader);
      if (shaderHeadMarkup) {
        nextHtml = nextHtml.includes('</head>')
          ? nextHtml.replace('</head>', `${shaderHeadMarkup}</head>`)
          : `${shaderHeadMarkup}${nextHtml}`;
      }
      if (!nextHtml.includes('data-studio-scroll-sync="1"')) {
        nextHtml = nextHtml.includes('</body>')
          ? nextHtml.replace('</body>', `${SCROLL_SYNC_BRIDGE_SCRIPT}</body>`)
          : `${nextHtml}${SCROLL_SYNC_BRIDGE_SCRIPT}`;
      }
      if (!cancelled) {
        setHydratedPreviewHtml(nextHtml);
      }
    };
    hydrate();
    return () => {
      cancelled = true;
    };
  }, [
    inputMode,
    rawHtml,
    renderedMarkdownHtml,
    compiledSlidesHtml,
    inlineVariables,
    activePrintThemeCss,
    options.widowOrphanPolish,
    options.svgAutoScale,
    options.printImageShader,
  ]);

  const domOutlineNodes = useMemo(
    () => extractDomOutlineNodes(inputMode, inputMode === 'markdown' ? markdownCode : rawHtml),
    [inputMode, markdownCode, rawHtml]
  );

  const filteredDomOutlineNodes = useMemo(() => {
    const q = domOutlineFilter.trim().toLowerCase();
    if (!q) return domOutlineNodes;
    return domOutlineNodes.filter(
      (n) => n.label.toLowerCase().includes(q) || n.kind.toLowerCase().includes(q)
    );
  }, [domOutlineNodes, domOutlineFilter]);

  const handleSaveWorkspaceSnapshot = (customName?: string) => {
    const words = (inputMode === 'markdown' ? markdownCode : rawHtml.replace(/<[^>]+>/g, ' '))
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    const snap: WorkspaceSnapshot = {
      id: `snap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name:
        (customName || snapshotNameInput).trim() ||
        `Checkpoint ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      createdAt: new Date().toISOString(),
      inputMode,
      rawHtml,
      markdownCode,
      markdownTheme,
      options,
      studioTheme,
      workspaceLayout,
      filenameTemplate: filenamePattern,
      previewTab,
      wordCount: words,
    };
    setWorkspaceSnapshots((prev) => [snap, ...prev].slice(0, 25));
    setSnapshotNameInput('');
    pushActionToast({
      variant: 'success',
      title: 'Workspace Snapshot Saved',
      message: `Saved "${snap.name}" (${words} words).`,
    });
  };

  const handleRestoreWorkspaceSnapshot = (snap: WorkspaceSnapshot) => {
    userEditedDraftRef.current = true;
    setRawHtml(snap.rawHtml);
    setMarkdownCode(snap.markdownCode);
    setMarkdownTheme(snap.markdownTheme);
    if (snap.options && typeof snap.options === 'object') {
      setOptions((prev) => ({ ...prev, ...snap.options }));
    }
    setStudioTheme(snap.studioTheme);
    setWorkspaceLayout(snap.workspaceLayout);
    if (snap.filenameTemplate) setFilenamePattern(snap.filenameTemplate);
    setInputMode(snap.inputMode);
    setPreviewTab(snap.previewTab === 'pdf' && !lastResult ? 'screen' : snap.previewTab);
    setPreviewKey((k) => k + 1);
    setShowSnapshotsModal(false);
    pushActionToast({
      variant: 'success',
      title: 'Restored Snapshot',
      message: `Loaded "${snap.name}".`,
    });
  };

  // Keep active workspace tab synchronized with editor state
  useEffect(() => {
    setWorkspaceTabs((prev) => {
      const next = prev.map((t) =>
        t.id === activeWorkspaceTabId
          ? {
              ...t,
              htmlContent: rawHtml || t.htmlContent,
              markdownContent: markdownCode || t.markdownContent,
              dirty: Boolean(userEditedDraftRef.current),
            }
          : t
      );
      try {
        localStorage.setItem(WORKSPACE_TABS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, [rawHtml, markdownCode, activeWorkspaceTabId]);

  const handleSelectWorkspaceTab = (tabId: string) => {
    const target = workspaceTabs.find((t) => t.id === tabId);
    if (!target) return;
    setActiveWorkspaceTabId(target.id);
    if (target.htmlContent) setRawHtml(target.htmlContent);
    if (target.markdownContent) setMarkdownCode(target.markdownContent);
    if (inputMode === 'code' || inputMode === 'markdown') {
      setInputMode(target.mode);
    }
    setPreviewKey((k) => k + 1);
  };

  const handleAddWorkspaceTab = () => {
    const idx = workspaceTabs.length + 1;
    const newTab: WorkspaceDocTab = {
      id: `tab-${Date.now().toString(36)}`,
      title: inputMode === 'markdown' ? `Notes ${idx}.md` : `Draft ${idx}.html`,
      mode: inputMode === 'markdown' ? 'markdown' : 'code',
      htmlContent: rawHtml || GALLERY_HTML_TEMPLATES.contract,
      markdownContent: markdownCode || DEFAULT_STARTER_MARKDOWN,
      dirty: false,
    };
    setWorkspaceTabs((prev) => [...prev, newTab]);
    setActiveWorkspaceTabId(newTab.id);
  };

  const handleCloseWorkspaceTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (workspaceTabs.length <= 1) return;
    const remaining = workspaceTabs.filter((t) => t.id !== tabId);
    setWorkspaceTabs(remaining);
    if (activeWorkspaceTabId === tabId && remaining[0]) {
      handleSelectWorkspaceTab(remaining[0].id);
    }
  };

  // Drag-and-drop or file-select inline image/SVG embedder into HTML or Markdown editor
  const handleEmbedImageFilesInEditor = (files: FileList | File[]) => {
    const fileArr = Array.from(files).filter((f) =>
      /\.(png|jpe?g|webp|gif|svg)$/i.test(f.name) || f.type.startsWith('image/')
    );
    if (fileArr.length === 0) return;
    fileArr.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!dataUrl) return;
        const altName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        if (inputMode === 'markdown') {
          const snippet = `\n![${altName}](${dataUrl})\n`;
          setMarkdownCode((prev) => `${prev}${snippet}`);
        } else {
          const snippet = `\n<figure style="margin:12px 0;break-inside:avoid;"><img src="${dataUrl}" alt="${altName}" style="max-width:100%;height:auto;border-radius:6px;" /><figcaption style="font-size:10px;color:#64748b;margin-top:4px;">${altName}</figcaption></figure>\n`;
          userEditedDraftRef.current = true;
          setRawHtml((prev) => `${prev}${snippet}`);
        }
        setPreviewKey((k) => k + 1);
        pushActionToast({
          variant: 'success',
          title: 'Embedded Inline Image',
          message: `Inserted ${file.name} (${(file.size / 1024).toFixed(1)} KB) as base64 data URI.`,
        });
      };
      reader.readAsDataURL(file);
    });
  };

  // Portable Project JSON Bundle (.pdfstudio.json) Export & Import
  const handleExportProjectBundle = () => {
    const bundle = {
      format: 'html2pdf-studio-project-v2',
      exportedAt: new Date().toISOString(),
      inputMode,
      rawHtml,
      markdownCode,
      markdownTheme,
      options,
      workspaceTabs,
      pinnedToolIds,
      workspaceSnapshots,
      filenameTemplate: filenamePattern,
      studioTheme,
      workspaceLayout,
      printImageShader: options.printImageShader || 'none',
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workspace_${new Date().toISOString().slice(0, 10)}.pdfstudio.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    pushActionToast({
      variant: 'success',
      title: 'Exported Project Bundle',
      message: 'Downloaded portable .pdfstudio.json workspace state (including snapshots).',
    });
  };

  const handleImportProjectBundle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (typeof parsed.rawHtml === 'string') setRawHtml(parsed.rawHtml);
        if (typeof parsed.markdownCode === 'string') setMarkdownCode(parsed.markdownCode);
        if (parsed.markdownTheme) setMarkdownTheme(parsed.markdownTheme);
        if (parsed.options && typeof parsed.options === 'object') {
          setOptions((prev) => ({
            ...prev,
            ...parsed.options,
            ...(parsed.printImageShader ? { printImageShader: parsed.printImageShader } : {}),
          }));
        }
        if (Array.isArray(parsed.workspaceTabs) && parsed.workspaceTabs.length > 0) {
          setWorkspaceTabs(parsed.workspaceTabs);
        }
        if (Array.isArray(parsed.workspaceSnapshots) && parsed.workspaceSnapshots.length > 0) {
          setWorkspaceSnapshots(parsed.workspaceSnapshots.slice(0, 25));
        }
        if (typeof parsed.filenameTemplate === 'string') {
          setFilenamePattern(parsed.filenameTemplate);
        }
        if (parsed.studioTheme && STUDIO_UI_THEMES.some((t) => t.id === parsed.studioTheme)) {
          setStudioTheme(parsed.studioTheme);
        }
        if (parsed.workspaceLayout && WORKSPACE_LAYOUT_MODES.some((l) => l.id === parsed.workspaceLayout)) {
          setWorkspaceLayout(parsed.workspaceLayout);
        }
        setPreviewKey((k) => k + 1);
        pushActionToast({
          variant: 'success',
          title: 'Imported Project Bundle',
          message: `Restored workspace from ${file.name}.`,
        });
      } catch {
        pushActionToast({
          variant: 'error',
          title: 'Invalid Project Bundle',
          message: 'Could not parse .pdfstudio.json file.',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Live Document Stats & Ink Coverage Estimator
  const liveDocumentStats = useMemo(() => {
    const sourceText =
      inputMode === 'markdown'
        ? markdownCode
        : rawHtml.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ');
    const cleanText = sourceText.replace(/\s+/g, ' ').trim();
    const words = cleanText ? cleanText.split(' ').length : 0;
    const chars = cleanText.length;
    const readingTimeMin = Math.max(1, Math.ceil(words / 220));
    const estPages = Math.max(1, pageBreakStats?.estimatedPages || Math.ceil(words / 380));
    const darkBgCount = (rawHtml.match(/background(?:-color)?\s*:\s*(#[0-3][0-9a-f]{2,5}|rgb\(\s*[0-5]\d|#0f172a|#1e293b|black)/gi) || []).length;
    const imgCount = (rawHtml.match(/<img\b/gi) || []).length + (markdownCode.match(/!\[/g) || []).length;
    const baseInk = Math.min(85, Math.max(4, Math.round((words / Math.max(1, estPages * 400)) * 12 + darkBgCount * 9 + imgCount * 6)));
    const inkLevel: 'low' | 'medium' | 'heavy' = baseInk > 35 ? 'heavy' : baseInk > 16 ? 'medium' : 'low';
    return { words, chars, readingTimeMin, estPages, inkPercent: baseInk, inkLevel };
  }, [inputMode, rawHtml, markdownCode, pageBreakStats?.estimatedPages]);

  // Phase 10 Task E1: memoized document minimap model (headings/tables/figures/page breaks)
  const documentMinimapModel: DocumentMinimapModel = useMemo(() => {
    const source = inputMode === 'markdown' ? markdownCode : rawHtml;
    const estimatedPages = Math.max(1, pageBreakStats?.estimatedPages ?? liveDocumentStats.estPages ?? 1);
    return buildDocumentMinimapModel(source, inputMode, estimatedPages);
  }, [inputMode, rawHtml, markdownCode, pageBreakStats?.estimatedPages, liveDocumentStats.estPages]);

  // Live Print Legibility & Color Contrast Audit
  const legibilityAudit = useMemo(() => {
    const src = `${rawHtml}\n${options.customCss || ''}`;
    const tinyFontMatches = src.match(/font-size\s*:\s*([0-6](?:\.\d+)?)\s*(?:pt|px)/gi) || [];
    const lowContrastMatches = src.match(/color\s*:\s*(#(?:cbd5e1|e2e8f0|f1f5f9|d1d5db|e5e7eb)|rgba?\([^)]*0\.[1-3]\))/gi) || [];
    return {
      tinyFontCount: tinyFontMatches.length,
      lowContrastCount: lowContrastMatches.length,
      totalIssues: tinyFontMatches.length + lowContrastMatches.length,
    };
  }, [rawHtml, options.customCss]);

  const handleFixLegibilityCss = () => {
    const marker = '/* Print Legibility & Contrast Guard */';
    const rule = `\n${marker}\n@media print, screen {\n  body, p, li, td, span { min-height: 1px; }\n  small, .fine-print, figcaption { font-size: max(8pt, 0.78rem) !important; color: #334155 !important; }\n}\n`;
    setOptions((prev) => ({
      ...prev,
      accessibilityEnabled: true,
      accessibilityHighContrast: true,
      customCss: prev.customCss.includes(marker) ? prev.customCss : `${prev.customCss || ''}${rule}`.trim(),
    }));
    setLegibilityFixedNotice(true);
    setPreviewKey((k) => k + 1);
    window.setTimeout(() => setLegibilityFixedNotice(false), 3500);
  };

  // Fetch Lineage Tree & Storage Quota whenever History Drawer opens
  const fetchLineageTree = async () => {
    setIsLoadingLineage(true);
    try {
      const res = await fetch('/api/lineage');
      if (res.ok) {
        const data = await res.json();
        setLineageTree(data);
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingLineage(false);
    }
  };

  const selectWorkspaceLayout = (chosen: WorkspaceLayoutMode) => {
    setWorkspaceLayout(chosen);
    setShowStudioSettingsTab(false);
    if (chosen === 'three-column' || chosen === 'quad-grid-command') setShowDomOutline(true);
    if (chosen === 'focus-authoring') setShowDomOutline(false);
    if (chosen === 'contract-redline-bench' || chosen === 'scientific-stem-workbench') {
      applySplitRatioPreset(48);
    }
    setIsZenMode(chosen === 'presentation-theater' || chosen === 'zen-print-proof');
  };

  const applyStudioRenderProfileToOptions = (nextSettings: StudioPhase10Settings) => {
    setOptions((prev) => ({
      ...prev,
      renderDpi: nextSettings.renderEngineProfile.defaultDpi,
      waitStrategy: nextSettings.renderEngineProfile.waitStrategy,
      fontHinting: nextSettings.renderEngineProfile.fontHinting,
      pdfStandard: nextSettings.renderEngineProfile.pdfStandardDefault,
      accessibilityEnabled:
        nextSettings.renderEngineProfile.pdfStandardDefault === 'PDF/UA-2'
          ? true
          : prev.accessibilityEnabled,
    }));
    setPreviewKey((k) => k + 1);
  };

  const syncStudioSettingsToBackend = async (nextSettings: StudioPhase10Settings, opts?: { reset?: boolean }) => {
    setIsSavingStudioSettings(true);
    const persistedLocal = opts?.reset
      ? resetStudioPhase10Settings()
      : saveStudioPhase10Settings(nextSettings);
    setStudioSettings(persistedLocal);
    applyStudioRenderProfileToOptions(persistedLocal);
    try {
      const res = await fetch(opts?.reset ? '/api/studio-settings/reset' : '/api/studio-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: opts?.reset ? '{}' : JSON.stringify({ settings: persistedLocal }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.settings) {
          const synced = saveStudioPhase10Settings(data.settings);
          setStudioSettings(synced);
        }
        if (data?.storageQuota) {
          setStorageQuota(data.storageQuota);
        }
        setStudioSettingsSyncMeta({
          nftProfile: data?.nftables?.activeProfile,
          tunedProfile: data?.tuned?.activeProfile,
          lastSyncedAt: new Date().toISOString(),
        });
        window.dispatchEvent(new CustomEvent('studio-settings-synced', { detail: data }));
      }
      pushActionToast({
        variant: 'success',
        title: opts?.reset ? 'Studio Settings Reset' : 'Studio Settings Synced',
        message: 'Synced Render Engine, Agent Governance & Fedora Sandbox policies',
      });
    } catch {
      pushActionToast({
        variant: 'info',
        title: 'Studio Settings Saved Locally',
        message: 'Saved locally; backend sync will retry when server is reachable.',
      });
    } finally {
      setIsSavingStudioSettings(false);
    }
  };

  const fetchStorageQuota = async (overrideQuotaMb?: number) => {
    try {
      const quotaMb = overrideQuotaMb ?? studioSettings.fedoraSandboxPolicy.outputRetentionQuotaMb;
      const res = await fetch(`/api/storage-quota?quotaMb=${encodeURIComponent(String(quotaMb))}`);
      if (res.ok) {
        const data = await res.json();
        setStorageQuota(data);
      }
    } catch {
      // ignore
    }
  };

  const handleRunStorageCleanup = async (dryRun: boolean) => {
    setIsRunningCleanup(true);
    setCleanupNotice(null);
    try {
      const res = await fetch('/api/storage-cleanup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keepNewestUnpinned: 15, dryRun }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const mb = ((Number(data.freedBytes) || 0) / (1024 * 1024)).toFixed(2);
        const actionWord = data.dryRun ? 'Dry-run would remove' : 'Removed';
        setCleanupNotice(
          `${actionWord} ${data.deletedFiles?.length || 0} old unpinned file(s) (${mb} MB). Preserved ${data.skippedPinnedCount || 0} pinned PDF(s).`
        );
        if (!dryRun) {
          fetchHistory();
          fetchStorageQuota();
          fetchLineageTree();
        }
      }
    } catch {
      setCleanupNotice('Cleanup request failed.');
    } finally {
      setIsRunningCleanup(false);
    }
  };

  useEffect(() => {
    if (showHistoryDrawer) {
      fetchStorageQuota();
      if (historyViewMode === 'lineage') {
        fetchLineageTree();
      }
    }
  }, [showHistoryDrawer, historyViewMode]);

  // Global keyboard shortcuts (custom remappable combos + Undo/Redo + Arrow page nav)
  useEffect(() => {
    const findCombo = (id: string) => shortcutBindings.find((b) => b.id === id)?.combo || '';
    const handleKeyDown = (e: KeyboardEvent) => {
      const cmdCombo = findCombo('command_palette') || 'Mod+K';
      if (matchesBinding(e, cmdCombo)) {
        e.preventDefault();
        setShowToolsMenu(false);
        setShowCommandPalette((v) => !v);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveWorkspaceSnapshot();
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setShowStudioSettingsTab((v) => !v);
        return;
      }

      if (e.altKey && ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '[', ']'].includes(e.key)) {
        e.preventDefault();
        const layoutMap: Record<string, WorkspaceLayoutMode> = {
          '1': 'split-50-50',
          '2': 'three-column',
          '3': 'focus-authoring',
          '4': 'presentation-theater',
          '5': 'quad-grid-command',
          '6': 'vertical-ultrawide',
          '7': 'zen-print-proof',
          '8': 'agent-ops-cockpit',
          '9': 'fedora-kernel-noc',
          '0': 'magazine-spread-facing',
          '-': 'dataroom-binder-desk',
          '=': 'prepress-separation-bench',
          '[': 'contract-redline-bench',
          ']': 'scientific-stem-workbench',
        };
        const chosen = layoutMap[e.key];
        if (chosen) {
          selectWorkspaceLayout(chosen);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        (e.metaKey || e.ctrlKey) &&
        !e.shiftKey &&
        e.key.toLowerCase() === 'f' &&
        (inputMode === 'code' || inputMode === 'markdown') &&
        target === codeTextareaRef.current
      ) {
        e.preventDefault();
        setShowFindReplace(true);
        return;
      }

      const isEditingInput = tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable;
      if (isEditingInput) return;

      const modalOpen =
        Boolean(activeStudioTool) ||
        showCommandPalette ||
        showMergeModal ||
        showCompareModal ||
        showSplitModal ||
        showReorderModal ||
        showExtractModal ||
        showShortcutsModal;
      if (modalOpen) return;

      if (matchesBinding(e, findCombo('open_shortcuts') || '?')) {
        e.preventDefault();
        setShowShortcutsModal((v) => !v);
        return;
      }
      if (matchesBinding(e, findCombo('convert_pdf') || 'Mod+Enter')) {
        e.preventDefault();
        executeConversion('convert');
        return;
      }
      if (matchesBinding(e, findCombo('toggle_zen') || 'Mod+Shift+Z')) {
        e.preventDefault();
        setIsZenMode((v) => !v);
        return;
      }
      if (matchesBinding(e, findCombo('toggle_rulers') || 'Mod+Shift+R')) {
        e.preventDefault();
        setShowPageRuler((v) => !v);
        return;
      }
      if (matchesBinding(e, findCombo('open_snippets') || 'Mod+Shift+L')) {
        e.preventDefault();
        setShowSnippetDrawer((v) => !v);
        return;
      }
      if (matchesBinding(e, findCombo('open_history') || 'Mod+H')) {
        e.preventDefault();
        setShowHistoryDrawer((v) => !v);
        return;
      }
      if (matchesBinding(e, findCombo('open_compare') || 'Mod+Shift+D')) {
        e.preventDefault();
        setShowCompareModal(true);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleViewerRedo();
        else handleViewerUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleViewerRedo();
      } else if (previewTab === 'pdf' && lastResult) {
        if (e.key === 'ArrowLeft') {
          setSelectedPageNumber((p) => Math.max(1, p - 1));
        } else if (e.key === 'ArrowRight') {
          setSelectedPageNumber((p) => Math.min(lastResult.pages, p + 1));
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const checkHealth = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        setServerHealth(data);
      }
    } catch {
      // server starting
    }
  };

  const fetchHistoryMeta = async () => {
    try {
      const res = await fetch('/api/history-meta');
      if (res.ok) {
        const meta = await res.json();
        setHistoryMeta({
          pinnedFiles: Array.isArray(meta?.pinnedFiles) ? meta.pinnedFiles : [],
          tagsByFile: meta?.tagsByFile && typeof meta.tagsByFile === 'object' ? meta.tagsByFile : {},
          collectionsByFile:
            meta?.collectionsByFile && typeof meta.collectionsByFile === 'object' ? meta.collectionsByFile : {},
          agentNamespacesByFile:
            meta?.agentNamespacesByFile && typeof meta.agentNamespacesByFile === 'object'
              ? meta.agentNamespacesByFile
              : {},
        });
      }
    } catch {
      // ignore meta fetch errors
    }
  };

  const handleAssignHistoryCollection = async (fileName: string, collection: string) => {
    setHistoryMeta((prev) => ({
      ...prev,
      collectionsByFile: {
        ...prev.collectionsByFile,
        [fileName]: collection,
      },
    }));
    try {
      const res = await fetch('/api/history-meta/collection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName, collection }),
      });
      if (res.ok) {
        const updated = await res.json();
        setHistoryMeta({
          pinnedFiles: Array.isArray(updated?.pinnedFiles) ? updated.pinnedFiles : [],
          tagsByFile: updated?.tagsByFile && typeof updated.tagsByFile === 'object' ? updated.tagsByFile : {},
          collectionsByFile:
            updated?.collectionsByFile && typeof updated.collectionsByFile === 'object'
              ? updated.collectionsByFile
              : {},
          agentNamespacesByFile:
            updated?.agentNamespacesByFile && typeof updated.agentNamespacesByFile === 'object'
              ? updated.agentNamespacesByFile
              : {},
        });
      }
    } catch {
      // ignore
    }
  };

  const handleBatchDownloadZip = async () => {
    const targetFiles =
      selectedHistoryForMerge.length > 0
        ? selectedHistoryForMerge
        : filteredHistoryList.map((h) => h.fileName);
    if (targetFiles.length === 0) return;
    setIsDownloadingZip(true);
    try {
      const res = await fetch('/api/batch-download-zip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileNames: targetFiles,
          archiveName: `pdf_archive_${new Date().toISOString().slice(0, 10)}.zip`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ZIP archive failed');
      const a = document.createElement('a');
      a.href = data.downloadUrl;
      a.download = data.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      pushActionToast({
        variant: 'success',
        title: 'ZIP Archive Ready',
        message: `Bundled ${targetFiles.length} PDF(s) into ${data.fileName}`,
      });
    } catch (err: any) {
      pushActionToast({
        variant: 'error',
        title: 'ZIP Export Failed',
        message: err?.message || 'Could not package ZIP',
      });
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const handleToggleHistoryPin = async (fileName: string) => {
    setHistoryMeta((prev) => {
      const isPinned = prev.pinnedFiles.includes(fileName);
      return {
        ...prev,
        pinnedFiles: isPinned ? prev.pinnedFiles.filter((f) => f !== fileName) : [fileName, ...prev.pinnedFiles],
      };
    });
    try {
      const res = await fetch('/api/history-meta/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName }),
      });
      if (res.ok) {
        const updated = await res.json();
        setHistoryMeta({
          pinnedFiles: Array.isArray(updated?.pinnedFiles) ? updated.pinnedFiles : [],
          tagsByFile: updated?.tagsByFile && typeof updated.tagsByFile === 'object' ? updated.tagsByFile : {},
          collectionsByFile:
            updated?.collectionsByFile && typeof updated.collectionsByFile === 'object'
              ? updated.collectionsByFile
              : {},
          agentNamespacesByFile:
            updated?.agentNamespacesByFile && typeof updated.agentNamespacesByFile === 'object'
              ? updated.agentNamespacesByFile
              : {},
        });
      }
    } catch {
      // ignore
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('/api/list');
      if (res.ok) {
        const data = await res.json();
        setHistoryList(data);
      }
    } catch (e) {
      console.warn('Failed to fetch history', e);
    }
    fetchHistoryMeta();
  };

  const availableHistoryCollections = useMemo(() => {
    const set = new Set<string>(['Invoices', 'Contracts', 'Reports', 'Legal Exhibits', 'Agent Sandbox']);
    for (const item of historyList) {
      const c = item.collection || historyMeta.collectionsByFile[item.fileName];
      if (c) set.add(c);
    }
    return Array.from(set);
  }, [historyList, historyMeta.collectionsByFile]);

  const availableHistoryTags = useMemo(() => {
    const set = new Set<string>();
    Object.values(historyMeta.tagsByFile || {}).forEach((arr) => {
      if (Array.isArray(arr)) arr.forEach((t) => set.add(t));
    });
    return Array.from(set).slice(0, 12);
  }, [historyMeta.tagsByFile]);

  const filteredHistoryList = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    const pinnedSet = new Set(historyMeta.pinnedFiles);
    const items = historyList.filter((item) => {
      const itemTags = historyMeta.tagsByFile[item.fileName] || [];
      const itemCollection = item.collection || historyMeta.collectionsByFile[item.fileName] || '';
      const itemNs = item.agentNamespace || historyMeta.agentNamespacesByFile[item.fileName] || '';
      if (q) {
        const matchName = item.fileName.toLowerCase().includes(q);
        const matchTag = itemTags.some((t) => t.toLowerCase().includes(q));
        const matchCol = itemCollection.toLowerCase().includes(q) || itemNs.toLowerCase().includes(q);
        if (!matchName && !matchTag && !matchCol) return false;
      }
      if (selectedCollectionFilter !== 'all') {
        if (selectedCollectionFilter === 'agent-sandbox') {
          if (!itemNs) return false;
        } else if (itemCollection !== selectedCollectionFilter) {
          return false;
        }
      }
      if (selectedTagFilters.length > 0) {
        if (!selectedTagFilters.every((t) => itemTags.includes(t))) return false;
      }
      if (historyFilter === 'pinned') return pinnedSet.has(item.fileName);
      if (historyFilter === 'signed') return /_signed/i.test(item.fileName);
      if (historyFilter === 'forms') return /_form/i.test(item.fileName);
      if (historyFilter === 'redlined') return /_redline/i.test(item.fileName);
      if (historyFilter === 'sealed') return /_sealed/i.test(item.fileName);
      if (historyFilter === 'batch') return /_batch|batch_/i.test(item.fileName);
      return true;
    });
    return [...items].sort((a, b) => {
      const aPinned = pinnedSet.has(a.fileName) ? 1 : 0;
      const bPinned = pinnedSet.has(b.fileName) ? 1 : 0;
      return bPinned - aPinned;
    });
  }, [
    historyList,
    historyMeta,
    historySearch,
    historyFilter,
    selectedCollectionFilter,
    selectedTagFilters,
  ]);

  const computePageHeightPx = () => {
    const isLandscape = options.orientation === 'landscape';
    const rawH = options.pageSize === 'Letter' ? (isLandscape ? 816 : 1056) : options.pageSize === 'Legal' ? (isLandscape ? 816 : 1344) : isLandscape ? 794 : 1122;
    const marginTopMm = Number(options.marginTop) || 10;
    const marginBottomMm = Number(options.marginBottom) || 10;
    const marginPx = ((marginTopMm + marginBottomMm) / 25.4) * 96;
    return Math.max(420, Math.round(rawH - marginPx));
  };

  const inspectPageBreaksFromIframe = (iframeEl: HTMLIFrameElement | null) => {
    if (!showPageBreaks) return;
    const pageHeightPx = computePageHeightPx();
    try {
      const doc = iframeEl?.contentDocument;
      if (!doc || !doc.body) {
        setPageBreakStats({ estimatedPages: 1, crossingElements: 0, orphanHeadings: 0, pageHeightPx });
        return;
      }
      const docHeight = Math.max(doc.body.scrollHeight, doc.documentElement?.scrollHeight || 0, pageHeightPx);
      const estimatedPages = Math.max(1, Math.ceil(docHeight / pageHeightPx));
      let crossingElements = 0;
      let orphanHeadings = 0;
      const blocks = doc.body.querySelectorAll('p, table, tr, section, article, .card, pre, blockquote, h1, h2, h3, h4');
      blocks.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.height <= 0 || rect.height > pageHeightPx * 0.72) return;
        const startPage = Math.floor(rect.top / pageHeightPx);
        const endPage = Math.floor((rect.bottom - 2) / pageHeightPx);
        if (endPage > startPage) {
          crossingElements += 1;
        }
        if (/^H[1-4]$/.test(el.tagName)) {
          const posInPage = rect.bottom % pageHeightPx;
          if (posInPage > pageHeightPx * 0.88) {
            orphanHeadings += 1;
          }
        }
      });
      setPageBreakStats({ estimatedPages, crossingElements, orphanHeadings, pageHeightPx });
    } catch {
      setPageBreakStats({ estimatedPages: 1, crossingElements: 0, orphanHeadings: 0, pageHeightPx });
    }
  };

  useEffect(() => {
    if (!showPageBreaks || previewTab === 'pdf') return;
    const t = window.setTimeout(() => {
      inspectPageBreaksFromIframe(previewTab === 'print' ? printPreviewIframeRef.current : screenPreviewIframeRef.current);
    }, 180);
    return () => window.clearTimeout(t);
  }, [showPageBreaks, previewTab, rawHtml, previewKey, options.pageSize, options.orientation, options.customCss]);

  const handleFixPageBreaksCss = () => {
    const marker = '/* Page-Break & Widow Guard */';
    const snippet = `\n${marker}\n@media print, screen {\n  h1, h2, h3, h4 { break-after: avoid; page-break-after: avoid; }\n  p, li, tr, table, blockquote, pre, section, article, .card { break-inside: avoid; page-break-inside: avoid; }\n  p { orphans: 3; widows: 3; }\n}\n`;
    if (!options.customCss.includes(marker)) {
      userEditedDraftRef.current = true;
      setOptions((prev) => ({
        ...prev,
        customCss: `${prev.customCss || ''}${snippet}`.trim(),
      }));
    }
    setPreviewKey((k) => k + 1);
    setPageBreakFixedNotice(true);
    window.setTimeout(() => setPageBreakFixedNotice(false), 3500);
  };

  const commandPaletteActions: CommandPaletteAction[] = useMemo(
    () => [
      {
        id: 'tool-signature',
        group: 'Author & Forms',
        title: 'Drawn Signature & Stamp Pad',
        subtitle: 'Draw, type, or upload handwritten signatures & approval stamps',
        onExecute: () => setActiveStudioTool('signature'),
      },
      {
        id: 'tool-acroform',
        group: 'Author & Forms',
        title: 'Interactive AcroForm Field Builder',
        subtitle: 'Place fillable text inputs, checkboxes, dropdowns, and radio buttons',
        onExecute: () => setActiveStudioTool('acroform'),
      },
      {
        id: 'tool-outline',
        group: 'Author & Forms',
        title: 'Bookmark Outline & TOC Builder',
        subtitle: 'Build sidebar PDF bookmarks + clickable TOC cover page',
        onExecute: () => setActiveStudioTool('outline'),
      },
      {
        id: 'tool-qrseal',
        group: 'Protect & Verify',
        title: 'QR Verification Seal & Checksum',
        subtitle: 'Embed SHA-256 tamper seal QR or verify PDF integrity',
        onExecute: () => setActiveStudioTool('qrseal'),
      },
      {
        id: 'tool-redaction',
        group: 'Protect & Verify',
        title: 'Smart Redaction & PII Scrubber',
        subtitle: 'Auto-scan PII patterns or draw permanent burn-in masks',
        onExecute: () => setActiveStudioTool('redaction'),
      },
      {
        id: 'tool-watermark',
        group: 'Protect & Verify',
        title: 'Watermark & Metadata Scrubber',
        subtitle: 'Stamp diagonal/tiled watermarks and strip info keys',
        onExecute: () => setActiveStudioTool('watermark'),
      },
      {
        id: 'tool-redline',
        group: 'Layout & Batch',
        title: 'Text Redline & Version Diff',
        subtitle: 'Word-level text diff report comparing two PDF versions',
        onExecute: () => setActiveStudioTool('redline'),
      },
      {
        id: 'tool-normalize',
        group: 'Layout & Batch',
        title: 'Page Margin & Bleed Normalizer',
        subtitle: 'Normalize mixed page sizes, margins, and print bleed trim marks',
        onExecute: () => setActiveStudioTool('normalize'),
      },
      {
        id: 'tool-optimize',
        group: 'Layout & Batch',
        title: 'Page Rotation & Size Optimizer',
        subtitle: 'Rotate pages 90°/180° and downsample heavy media',
        onExecute: () => setActiveStudioTool('optimize'),
      },
      {
        id: 'tool-nup',
        group: 'Layout & Batch',
        title: 'Multi-Page N-Up Print Imposition',
        subtitle: 'Arrange 2-up, 4-up, 6-up grids or saddle-stitch booklets',
        onExecute: () => setActiveStudioTool('nup'),
      },
      {
        id: 'tool-pipeline',
        group: 'Layout & Batch',
        title: 'Batch Workflow Pipeline Recipes',
        subtitle: 'Chain multi-step PDF recipes across multiple files asynchronously',
        onExecute: () => setActiveStudioTool('pipeline'),
      },
      {
        id: 'tool-mailmerge',
        group: 'Data & Print Studio',
        title: 'Mail-Merge & CSV/JSON Data Binder',
        subtitle: 'Bind structured CSV/JSON records into HTML templates',
        onExecute: () => setActiveStudioTool('mailmerge'),
      },
      {
        id: 'tool-extract-tables',
        group: 'Data & Print Studio',
        title: 'Structured Table & Invoice Extractor',
        subtitle: 'Extract coordinate-aligned CSV/Markdown tables & invoice fields',
        onExecute: () => setActiveStudioTool('extract-tables'),
      },
      {
        id: 'tool-encrypt',
        group: 'Protect & Verify',
        title: 'Password Encryption & Permissions Locker',
        subtitle: 'Protect PDFs with 128-bit user/owner passwords & permissions',
        onExecute: () => setActiveStudioTool('encrypt'),
      },
      {
        id: 'tool-preflight',
        group: 'Data & Print Studio',
        title: 'Print Preflight & Font/DPI Inspector',
        subtitle: 'Inspect font embedding, effective image DPI, bleed boxes & compression',
        onExecute: () => setActiveStudioTool('preflight'),
      },
      {
        id: 'tool-attachments',
        group: 'Data & Print Studio',
        title: 'PDF Embedded File Attachments',
        subtitle: 'Bundle CSV/JSON/HTML source payloads inside a PDF container',
        onExecute: () => setActiveStudioTool('attachments'),
      },
      {
        id: 'tool-booklet',
        group: 'Data & Print Studio',
        title: 'Booklet Cover & Spine Calculator',
        subtitle: 'Compute exact spine width mm and generate wrap-around print cover',
        onExecute: () => setActiveStudioTool('booklet'),
      },
      {
        id: 'tool-unlock',
        group: 'Protect & Verify',
        title: 'PDF Password Unlock & Decryption',
        subtitle: 'Strip encryption restrictions with valid password via Ghostscript',
        onExecute: () => setActiveStudioTool('unlock'),
      },
      {
        id: 'tool-colorconvert',
        group: 'Data & Print Studio',
        title: 'CMYK & Grayscale Print Color Converter',
        subtitle: 'Convert RGB PDFs to CMYK prepress or monochrome Grayscale',
        onExecute: () => setActiveStudioTool('colorconvert'),
      },
      {
        id: 'tool-ocr',
        group: 'Author & Forms',
        title: 'Searchable OCR Text Layer Generator',
        subtitle: 'Run Tesseract OCR to inject invisible selectable text into scans',
        onExecute: () => setActiveStudioTool('ocr'),
      },
      {
        id: 'tool-facturx',
        group: 'Data & Print Studio',
        title: 'ZUGFeRD & Factur-X E-Invoice Packager',
        subtitle: 'Embed EN16931 UN/CEFACT factur-x.xml + XMP metadata into PDFs',
        onExecute: () => setActiveStudioTool('facturx'),
      },
      {
        id: 'tool-blankclean',
        group: 'Layout & Batch',
        title: 'Blank & Duplicate Page Auto-Detector',
        subtitle: 'Scan page ink % and perceptual hashes to clean blank/duplicate pages',
        onExecute: () => setActiveStudioTool('blankclean'),
      },
      {
        id: 'tool-organize',
        group: 'Layout & Batch',
        title: 'Full-Screen Multi-Page Thumbnail Organizer',
        subtitle: 'Reorder, rotate 90°, duplicate, or delete PDF pages in a grid',
        onExecute: () => setActiveStudioTool('organize'),
      },
      {
        id: 'tool-poster',
        group: 'Layout & Batch',
        title: 'PDF Poster & Banner Tiler (2x2, 3x3, 4x4)',
        subtitle: 'Split large pages across multi-sheet wall posters with overlap glue guides',
        onExecute: () => setActiveStudioTool('poster'),
      },
      {
        id: 'tool-certsign',
        group: 'Protect & Verify',
        title: 'Digital Certificate (X.509 / RSA-SHA256) Signer',
        subtitle: 'Sign PDFs with X.509 RSA-SHA256 cryptographic signature seals & verify',
        onExecute: () => setActiveStudioTool('certsign'),
      },
      {
        id: 'tool-x509-signature',
        group: 'Protect & Verify',
        title: 'X.509 Digital Signature & Inspect',
        subtitle: 'Sign PDFs with X.509 certificate seals & inspect tamper state',
        onExecute: () => setPhase10Modal('x509-signature'),
      },
      {
        id: 'tool-contract-clause-matrix',
        group: 'Author & Forms',
        title: 'Contract Clause Library & Risk Matrix',
        subtitle: 'Assemble 8-clause agreements with posture-aware risk scoring',
        onExecute: () => setPhase10Modal('contract-clause-matrix'),
      },
      {
        id: 'tool-scientific-formula-sheet',
        group: 'Author & Forms',
        title: 'Scientific Formula Sheet Compiler',
        subtitle: 'Compile multi-column STEM sheets with SVG plots & constants',
        onExecute: () => setPhase10Modal('scientific-formula-sheet'),
      },
      {
        id: 'tool-pdfa3-efiling',
        group: 'Author & Forms',
        title: 'PDF/A-3u E-Filing Packager',
        subtitle: 'Embed UBL XML + JSON payloads in a PDF/A-3u hybrid archive',
        onExecute: () => setPhase10Modal('pdfa3-efiling'),
      },
      {
        id: 'tool-multilingual-typesetter',
        group: 'Author & Forms',
        title: 'Multilingual Bi-Directional Typesetter',
        subtitle: 'Typeset mixed LTR/RTL and CJK with ruby, bidi isolation & vertical mode',
        onExecute: () => setPhase10Modal('multilingual-typesetter'),
      },
      {
        id: 'tool-presentation-handout',
        group: 'Author & Forms',
        title: 'Presentation Handout & Speaker Notes Studio',
        subtitle: 'Impose slide decks into 3-up ruled notes, 2-up scripts & 4-up grids',
        onExecute: () => setPhase10Modal('presentation-handout'),
      },
      {
        id: 'tool-geospatial-map-grid',
        group: 'Author & Forms',
        title: 'Geospatial Map Scale & Coordinate Grid Studio',
        subtitle: 'Stamp UTM/Lat-Lon graticules, north arrows & scale bars onto site plans',
        onExecute: () => setPhase10Modal('geospatial-map-grid'),
      },
      {
        id: 'tool-bulk-regex-replace',
        group: 'Author & Forms',
        title: 'Bulk Regex Find-and-Replace Studio',
        subtitle: 'Run ordered multi-rule regex transforms with presets, snippets & PDF compile',
        onExecute: () => setPhase10Modal('bulk-regex-replace'),
      },
      {
        id: 'tool-table-extractor',
        group: 'Author & Forms',
        title: 'PDF Table-to-CSV/JSON Extractor',
        subtitle: 'Extract structured tables into JSON records, CSV, Markdown & column stats',
        onExecute: () => setPhase10Modal('pdf-table-extractor'),
      },
      {
        id: 'tool-a11y-remediator',
        group: 'Author & Forms',
        title: 'Accessibility Tag Remediator',
        subtitle: 'Auto-fix alt text, SVG ARIA, th scope, heading order, lang & title',
        onExecute: () => setPhase10Modal('a11y-tag-remediator'),
      },
      {
        id: 'tool-icc-gamut',
        group: 'Author & Forms',
        title: 'ICC Gamut Warning Analyzer',
        subtitle: 'Flag out-of-gamut sRGB colors vs press ICC profiles with safe-hex fixes',
        onExecute: () => setPhase10Modal('icc-gamut-analyzer'),
      },
      {
        id: 'tool-merkle-verifier',
        group: 'Protect & Verify',
        title: 'Merkle-Tree Page Verifier',
        subtitle: 'Per-page SHA-256 Merkle tree with single-page inclusion proofs',
        onExecute: () => setPhase10Modal('merkle-page-verifier'),
      },
      {
        id: 'open-quick-insert',
        group: 'Author & Forms',
        title: 'Open Quick-Insert & Variable Bar',
        subtitle: 'Slash-command blocks and {{variable}} pill autocomplete for the editor',
        onExecute: () => {
          setQuickInsertQuery('');
          setQuickInsertCategory('all');
          setQuickInsertActiveIdx(0);
          setShowQuickInsertBar(true);
        },
      },
      {
        id: 'tool-accessibility',
        group: 'Author & Forms',
        title: 'Accessibility Reading-Order & Alt-Text Remediator',
        subtitle: 'Remediate PDF/UA structure tree, reading order, Lang & figure alt-text',
        onExecute: () => setActiveStudioTool('accessibility'),
      },
      {
        id: 'tool-vectorstamp',
        group: 'Author & Forms',
        title: 'Vector Rubber Stamp & Dynamic Variable Seal Studio',
        subtitle: 'Stamp circular/rectangular seals with {{date}}, {{doc_hash}} & Code128 barcode',
        onExecute: () => setActiveStudioTool('vectorstamp'),
      },
      {
        id: 'tool-pdflinks',
        group: 'Data & Print Studio',
        title: 'PDF Link Checker, URL Rewriter & Hotspot Builder',
        subtitle: 'Inspect annotations, batch-rewrite URLs, or add clickable hotspot links',
        onExecute: () => setActiveStudioTool('pdflinks'),
      },
      {
        id: 'tool-pdfreflow',
        group: 'Data & Print Studio',
        title: 'PDF to Reflowed HTML5 & Markdown Exporter',
        subtitle: 'Convert PDFs back into semantic HTML5 or clean Markdown',
        onExecute: () => setActiveStudioTool('pdfreflow'),
      },
      {
        id: 'tool-booklet-nup',
        group: 'Layout & Batch',
        title: 'Booklet & N-Up Print Imposition Studio',
        subtitle: 'Saddle-stitch booklets, 2-Up & 4-Up grid sheets with fold marks',
        onExecute: () => setActiveStudioTool('booklet-nup'),
      },
      {
        id: 'tool-pii-cert',
        group: 'Protect & Verify',
        title: 'PII & Secret Auto-Scanner + Redaction Certificate',
        subtitle: 'Scan emails, SSNs, cards & secrets; burn masks & issue audit certificate',
        onExecute: () => setActiveStudioTool('pii-cert'),
      },
      {
        id: 'tool-mail-merge-p6',
        group: 'Author & Forms',
        title: 'CSV & JSON Mail-Merge Variable PDF Generator',
        subtitle: 'Merge template rows into combined PDF, individual PDFs, or .zip archive',
        onExecute: () => setActiveStudioTool('mail-merge-p6'),
      },
      {
        id: 'tool-portfolio',
        group: 'Layout & Batch',
        title: 'PDF Portfolio & Multi-File Archive Packager',
        subtitle: 'Bundle PDFs + CSV/JSON/ZIP files into a navigable portfolio PDF',
        onExecute: () => setActiveStudioTool('portfolio'),
      },
      {
        id: 'tool-exhibit-tabs',
        group: 'Layout & Batch',
        title: 'Legal Exhibit & Court Appendix Tab-Divider Studio',
        subtitle: 'Insert Exhibit A/B/1 divider pages & right-margin tabs across briefs',
        onExecute: () => setActiveStudioTool('exhibit-tabs'),
      },
      {
        id: 'tool-acroform-design',
        group: 'Author & Forms',
        title: 'Visual AcroForm Fillable Field Designer',
        subtitle: 'Drag & place fillable text boxes, checkboxes & signatures visually',
        onExecute: () => setActiveStudioTool('acroform-design'),
      },
      {
        id: 'tool-clickable-toc',
        group: 'Author & Forms',
        title: 'Automated Clickable Table of Contents Injector',
        subtitle: 'Parse headings into a hyperlinked TOC page + interactive PDF sidebar',
        onExecute: () => setActiveStudioTool('clickable-toc'),
      },
      {
        id: 'tool-bates-numbering',
        group: 'Protect & Verify',
        title: 'Bates Numbering & Legal Discovery Paginator',
        subtitle: 'Sequential ACME-DISC-000101 litigation stamps & CSV index',
        onExecute: () => setActiveStudioTool('bates-numbering'),
      },
      {
        id: 'tool-cover-slipsheet',
        group: 'Author & Forms',
        title: 'Executive Cover Page & Document Slip-Sheet Studio',
        subtitle: 'Prepend cover sheets & section slip-sheets with live pagination',
        onExecute: () => setActiveStudioTool('cover-slipsheet'),
      },
      {
        id: 'tool-geometry-normalizer',
        group: 'Layout & Batch',
        title: 'PDF Page Geometry Normalizer & Bleed Trimmer',
        subtitle: 'Unify page boxes to A4/Letter/Legal/Tabloid & inject 3mm bleed',
        onExecute: () => setActiveStudioTool('geometry-normalizer'),
      },
      {
        id: 'tool-redline-report',
        group: 'Protect & Verify',
        title: 'Document Change-Summary & Visual Redline PDF',
        subtitle: 'Generate side-by-side redline diff audit PDF between two versions',
        onExecute: () => setActiveStudioTool('redline-report'),
      },
      {
        id: 'tool-pdf-contract-assert',
        group: 'Protect & Verify',
        title: 'Deterministic PDF Contract Assertion Tool',
        subtitle: 'Validate page count, text, regex, zero-PII & signature contracts',
        onExecute: () => setActiveStudioTool('pdf-contract-assert'),
      },
      {
        id: 'tool-graphics-studio',
        group: 'Data & Print Studio',
        title: 'Vector Guilloche, SVG Charts, Callouts & Borders Studio',
        subtitle: 'Security rosettes, data charts, leader-line callouts, shaders & frames',
        onExecute: () => setActiveStudioTool('graphics-studio'),
      },
      {
        id: 'ws-snapshots',
        group: 'Workspace',
        title: 'Workspace Snapshots & Checkpoints (Ctrl+Shift+S)',
        subtitle: 'Save or restore full HTML, Markdown, CSS & theme checkpoints',
        onExecute: () => setShowSnapshotsModal(true),
      },
      {
        id: 'ws-dom-outline',
        group: 'Workspace',
        title: showDomOutline ? 'Hide Live DOM Outline Navigator' : 'Show Live DOM Outline Navigator',
        subtitle: 'Jump to headings, tables, page breaks & {{variables}}',
        onExecute: () => setShowDomOutline((v) => !v),
      },
      {
        id: 'ws-find-replace',
        group: 'Workspace',
        title: 'Smart Find, Replace & {{Variable}} Refactoring Bar',
        subtitle: 'Search with regex or extract repeated literals into {{variables}}',
        onExecute: () => setShowFindReplace((v) => !v),
      },
      {
        id: 'ws-slides',
        group: 'Workspace',
        title: 'Open Widescreen Slide Deck Studio (16:9 / 4:3)',
        subtitle: 'Author Markdown slide decks separated by --- with print themes & speaker notes',
        onExecute: () => setInputMode('slides'),
      },
      {
        id: 'ws-bilingual',
        group: 'Workspace',
        title: 'Open Bilingual Side-by-Side Contract Builder',
        subtitle: 'Author synchronized dual-language legal agreements with clause alignment',
        onExecute: () => setInputMode('bilingual'),
      },
      {
        id: 'ws-markdown',
        group: 'Workspace',
        title: 'Switch to Markdown & MDX Studio',
        subtitle: 'Author Markdown with YAML frontmatter, KaTeX math & Mermaid diagrams',
        onExecute: () => setInputMode('markdown'),
      },
      {
        id: 'ws-invoice-builder',
        group: 'Workspace',
        title: 'Open Visual Invoice & Quote Form Builder',
        subtitle: 'Create itemized invoices & export HTML or Factur-X E-Invoice PDF',
        onExecute: () => setInputMode('invoice'),
      },
      {
        id: 'ws-rulers',
        group: 'Workspace',
        title: showPageRuler ? 'Hide Preview Page Rulers & Guides' : 'Show Preview Page Rulers & Margin Guides',
        subtitle: 'Overlay calibrated mm/in/px rulers and print bleed guides',
        onExecute: () => setShowPageRuler((v) => !v),
      },
      {
        id: 'ws-zen',
        group: 'Workspace',
        title: isZenMode ? 'Exit Zen Focus Mode' : 'Enter Zen Focus Mode',
        subtitle: 'Collapse secondary workspace chrome for focused editing/review',
        onExecute: () => setIsZenMode((v) => !v),
      },
      {
        id: 'ws-shortcuts',
        group: 'Workspace',
        title: 'Keyboard Shortcut Cheat-Sheet & Mapper',
        subtitle: 'View and customize studio keyboard shortcuts (?)',
        onExecute: () => setShowShortcutsModal(true),
      },
      {
        id: 'ws-split-viewer',
        group: 'Workspace',
        title: isSplitViewerOpen ? 'Close Side-by-Side Split Viewer' : 'Open Side-by-Side Split PDF Viewer',
        subtitle: 'Compare primary PDF with a second History PDF in dual panes',
        onExecute: () => {
          if (lastResult) setPreviewTab('pdf');
          setIsSplitViewerOpen((v) => !v);
        },
      },
      {
        id: 'ws-copy-markdown',
        group: 'Workspace',
        title: 'Copy Active PDF Page as Markdown',
        subtitle: 'Format current PDF page text cleanly into Markdown clipboard',
        onExecute: () => handleCopyPageContent('markdown'),
      },
      {
        id: 'ws-convert',
        group: 'Workspace',
        title: 'Convert Document to PDF',
        subtitle: 'Render current HTML, Markdown, upload, or URL with Chromium engine',
        onExecute: () => executeConversion('convert'),
      },
      {
        id: 'ws-theme',
        group: 'Workspace',
        title: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        subtitle: 'Toggle studio workspace color theme',
        onExecute: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
      },
      {
        id: 'ws-history',
        group: 'Workspace',
        title: 'Open Output History Drawer',
        subtitle: 'Search, pin, filter, inspect lineage, or clean generated PDFs',
        onExecute: () => setShowHistoryDrawer(true),
      },
      {
        id: 'ws-page-breaks',
        group: 'Workspace',
        title: 'Toggle Live Page-Break & Widow Inspector',
        subtitle: 'Overlay paper page boundaries and detect orphaned headings',
        onExecute: () => {
          if (previewTab === 'pdf') setPreviewTab('print');
          setShowPageBreaks((v) => !v);
        },
      },
      {
        id: 'ws-spread',
        group: 'Workspace',
        title: viewerSpreadMode === 'single' ? 'Switch PDF Viewer to 2-Page Spread' : 'Switch PDF Viewer to Single Page',
        subtitle: 'Toggle book spread layout in interactive PDF viewer',
        onExecute: () => {
          if (lastResult) setPreviewTab('pdf');
          setViewerSpreadMode((m) => (m === 'single' ? 'spread' : 'single'));
        },
      },
      {
        id: 'ws-compliance',
        group: 'Workspace',
        title: 'Run WCAG & PDF/UA Compliance Audit',
        subtitle: 'Inspect heading hierarchy, alt-tags, and accessibility score',
        onExecute: () => runComplianceAudit(),
      },
      {
        id: 'tool-provenance-watermark',
        group: 'Protect & Verify',
        title: 'Digital Watermark & Provenance Stamp',
        subtitle: 'Embed HMAC-SHA256 provenance watermark, zero-width canary & micro-dots',
        onExecute: () => setActiveStudioTool('provenance-watermark'),
      },
      {
        id: 'tool-executive-briefing',
        group: 'Author & Forms',
        title: 'Executive Briefing & Abstract Page Synthesizer',
        subtitle: 'Extract key takeaways & prepend board briefing page to PDF',
        onExecute: () => setActiveStudioTool('executive-briefing'),
      },
      {
        id: 'tool-academic-citations',
        group: 'Author & Forms',
        title: 'Academic Citation, Footnote & Bibliography Engine',
        subtitle: 'Compile BibTeX/CSL-JSON citations in IEEE, APA 7th, or Bluebook format',
        onExecute: () => setActiveStudioTool('academic-citations'),
      },
      {
        id: 'tool-pdf-bookmarks',
        group: 'Author & Forms',
        title: 'Interactive PDF Bookmarks & Named Destinations Builder',
        subtitle: 'Auto-detect headings and build /Outlines tree + /GoTo jump bar',
        onExecute: () => setActiveStudioTool('pdf-bookmarks'),
      },
      {
        id: 'ws-sheet-matrix',
        group: 'Workspace',
        title: showSheetMatrix ? 'Hide Multi-Breakpoint Print Sheet Matrix' : 'Open Multi-Breakpoint Print Sheet Matrix',
        subtitle: 'Inspect A4, Letter, Legal & 80mm Receipt concurrently & batch render',
        onExecute: () => {
          if (previewTab === 'pdf') setPreviewTab('screen');
          setShowSheetMatrix((v) => !v);
        },
      },
      {
        id: 'ws-margin-boxes',
        group: 'Workspace',
        title: 'Visual CSS @page Margin-Box Designer',
        subtitle: 'Configure running headers/footers & CSS Paged Media margin slots',
        onExecute: () => {
          if (previewTab === 'pdf') setPreviewTab('print');
          setShowMarginBoxDesigner((v) => !v);
        },
      },
      {
        id: 'ws-version-history',
        group: 'Workspace',
        title: 'Document Version History Diff & Time-Travel Inspector',
        subtitle: 'Commit revisions, inspect line diffs & restore previous document versions',
        onExecute: () => setShowVersionHistoryModal(true),
      },
      {
        id: 'ws-smart-table',
        group: 'Editor Action',
        title: 'Smart Table & Grid Visual Builder',
        subtitle: 'Build financial grids with auto-calculated SUM/AVG/DELTA footer rows',
        onExecute: () => setShowSmartTableModal(true),
      },
      {
        id: 'ws-cmyk-heatmap',
        group: 'Workspace',
        title: showCmykHeatmap ? 'Hide CMYK Ink-Density (TAC%) Heatmap' : 'Show CMYK Ink-Density (TAC%) Heatmap',
        subtitle: 'Inspect prepress cyan/magenta/yellow/black coverage & GCR warnings',
        onExecute: () => {
          if (previewTab === 'pdf') setPreviewTab('screen');
          setShowCmykHeatmap((v) => !v);
        },
      },
      ...STUDIO_UI_THEMES.map((t) => ({
        id: `theme-${t.id}`,
        group: 'Studio Theme' as const,
        title: `Theme: ${t.label}`,
        subtitle: `${t.isDark ? 'Dark' : 'Light'} studio color system (${t.id})`,
        onExecute: () => setStudioTheme(t.id),
      })),
      ...WORKSPACE_LAYOUT_MODES.map((m) => ({
        id: `layout-${m.id}`,
        group: 'Workspace Layout' as const,
        title: `Layout: ${m.label}`,
        subtitle: m.description,
        shortcut: m.shortcut,
        onExecute: () => selectWorkspaceLayout(m.id),
      })),
      {
        id: 'open-studio-settings-tab',
        group: 'Workspace',
        title: 'Open Studio Settings Tab',
        subtitle: 'Configure Render Engine Profile, Agent Governance Policy & Fedora Sandbox',
        shortcut: 'Alt+S',
        onExecute: () => setShowStudioSettingsTab(true),
      },
      {
        id: 'ops-agent-governance',
        group: 'Linux & Agent Ops',
        title: 'AI Agents, MCP (97 Tools), Locks & Flight Recorder',
        subtitle: 'Manage scoped keys, resource leases, traces, circuit breaker & playground',
        onExecute: () => setShowMcpModal(true),
      },
      {
        id: 'ops-linux-drawer',
        group: 'Linux & Agent Ops',
        title: 'Linux PSI Pressure, Affinity & Worker Console Drawer',
        subtitle: 'Inspect /proc/pressure, taskset cores, ionice priority & /dev/shm ring',
        onExecute: () => {
          document.querySelector<HTMLButtonElement>('[data-testid="linux-drawer-toggle"]')?.click();
        },
      },
      {
        id: 'ed-keep-together',
        group: 'Editor Action',
        title: 'Wrap Selection / Block with break-inside: avoid',
        subtitle: 'Prevent awkward page splits inside tables, cards or paragraphs',
        onExecute: () => handleFixPageBreaksCss(),
      },
    ],
    [theme, previewTab, viewerSpreadMode, lastResult, isSplitViewerOpen, selectedPageNumber, showPageRuler, isZenMode, showSheetMatrix, showCmykHeatmap]
  );

  // Live Compression & Size Estimator polling whenever active HTML or PDF changes
  useEffect(() => {
    let active = true;
    const t = window.setTimeout(async () => {
      try {
        const imgCount = (rawHtml.match(/<img\b/gi) || []).length;
        const res = await fetch('/api/estimate-compression', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: lastResult?.fileName,
            htmlBytes: rawHtml.length,
            imageCount: imgCount,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (active && data?.estimates) {
            const rawEst = data.estimates;
            const pick = (lvl: 'high' | 'balanced' | 'small') => {
              if (Array.isArray(rawEst)) {
                const match = rawEst.find((item: any) => item?.level === lvl);
                return {
                  bytes: Number(match?.estimatedBytes ?? data.currentBytes ?? 0),
                  savingsPct: Number(match?.savedPercent ?? 0),
                };
              }
              return {
                bytes: Number(rawEst?.[lvl]?.bytes ?? rawEst?.[lvl]?.estimatedBytes ?? data.currentBytes ?? 0),
                savingsPct: Number(rawEst?.[lvl]?.savingsPct ?? rawEst?.[lvl]?.savedPercent ?? 0),
              };
            };
            setCompressionEstimates({
              currentBytes: Number(data.currentBytes || 0),
              estimates: {
                high: pick('high'),
                balanced: pick('balanced'),
                small: pick('small'),
              },
            });
          }
        }
      } catch {
        // ignore estimator polling errors
      }
    }, 350);
    return () => {
      active = false;
      window.clearTimeout(t);
    };
  }, [lastResult?.fileName, rawHtml]);

  const handleCopyPageContent = async (format: 'text' | 'markdown') => {
    if (!lastResult) {
      pushActionToast({
        variant: 'warning',
        title: 'No Active PDF',
        message: 'Generate or open a PDF first to copy page text.',
      });
      return;
    }
    try {
      let pageText =
        lastResult.pageTexts?.find((p) => p.pageNumber === selectedPageNumber)?.text || '';
      if (!pageText) {
        const res = await fetch(`/api/pdf-text/${encodeURIComponent(lastResult.fileName)}`);
        if (res.ok) {
          const data = await res.json();
          const hit = Array.isArray(data?.pageTexts)
            ? data.pageTexts.find((p: PdfPageText) => p.pageNumber === selectedPageNumber)
            : null;
          pageText = hit?.text || '';
        }
      }
      if (!pageText.trim()) {
        pushActionToast({
          variant: 'warning',
          title: `Page ${selectedPageNumber} Has No Extractable Text`,
          message: 'This page appears empty or rasterized.',
        });
        return;
      }

      let payload = pageText;
      if (format === 'markdown') {
        const lines = pageText
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        payload = lines
          .map((line, idx) => {
            if (idx === 0 && line.length < 72 && !/[.;]$/.test(line)) return `# ${line}`;
            if (/^[A-Z0-9][A-Z0-9\s\-:&]{3,50}$/.test(line)) return `## ${line}`;
            if (/^[•\-*]\s+/.test(line)) return `- ${line.replace(/^[•\-*]\s+/, '')}`;
            return line;
          })
          .join('\n\n');
      }

      await copyToClipboard(payload, format === 'markdown' ? 'page-md' : 'page-text');
      pushActionToast({
        variant: 'success',
        title: `Copied Page ${selectedPageNumber} (${format === 'markdown' ? 'Markdown' : 'Plain Text'})`,
        message: `${payload.length} characters copied to clipboard.`,
      });
    } catch (err: any) {
      pushActionToast({
        variant: 'error',
        title: 'Copy Failed',
        message: err?.message || 'Unable to read page text.',
      });
    }
  };

  const handleSwitchExportProfile = (presetId: string) => {
    const prevOptions = { ...options };
    const prevPresetId = activePresetId;
    if (!presetId) {
      setActivePresetId(null);
      return;
    }
    const found = exportPresets.find((p) => p.id === presetId);
    if (!found) return;
    handleLoadPreset(found);
    pushActionToast({
      variant: 'info',
      title: `Switched Profile: ${found.name}`,
      message: `${found.pageSize} ${found.orientation} (${found.marginPreset} margins)`,
      actionLabel: 'Undo',
      actionIcon: 'undo',
      onAction: () => {
        setOptions(prevOptions);
        setActivePresetId(prevPresetId);
      },
    });
  };

  const openHistoryPdf = async (fileName: string) => {
    setLoadingHistoryFile(fileName);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/pdf-info/${encodeURIComponent(fileName)}?includeText=true`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: 'Failed to load PDF info' }));
        throw new Error(errData.error || 'Failed to load PDF info');
      }
      const info = await res.json();
      setLastResult({
        pdfPath: info.pdfPath,
        fileName: info.fileName,
        pages: info.pages,
        fileSize: info.fileSize,
        durationMs: 0,
        downloadUrl: info.downloadUrl,
        metadata: info.metadata,
        pageMetrics: info.pageMetrics,
        pageTexts: info.pageTexts,
      });
      setSelectedPageNumber(1);
      const savedDraft = loadFileAnnotationDraft(info.fileName);
      setPdfAnnotations(savedDraft?.annotations || []);
      setPdfOverlays(savedDraft?.overlays || []);
      setBakedPdfNotice(null);
      setLayoutAnalysis(null);
      setLayoutOptimizationNotice(null);
      setPreviewTab('pdf');
      setShowHistoryDrawer(false);
      if (savedDraft && (savedDraft.annotations.length > 0 || savedDraft.overlays.length > 0)) {
        pushActionToast({
          variant: 'info',
          title: 'Restored Saved Annotations',
          message: `${savedDraft.annotations.length + savedDraft.overlays.length} draft markup item(s) restored for ${info.fileName}.`,
        });
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to open generated PDF');
    } finally {
      setLoadingHistoryFile(null);
    }
  };

  const toggleHistorySelection = (fileName: string) => {
    setHistoryMergeError(null);
    setSelectedHistoryForMerge((prev) =>
      prev.includes(fileName) ? prev.filter((f) => f !== fileName) : [...prev, fileName]
    );
  };

  const moveHistoryMergeSelection = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= selectedHistoryForMerge.length) return;
    setSelectedHistoryForMerge((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleQuickMergeSelectedHistory = async () => {
    if (selectedHistoryForMerge.length < 2) {
      setHistoryMergeError('Please select at least 2 PDF files from History to merge.');
      return;
    }

    setHistoryMergeError(null);
    setHistoryMergeResult(null);
    setIsMergingHistoryItems(true);

    try {
      const res = await fetch('/api/merge-pdfs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileNames: selectedHistoryForMerge,
          outputFileName: historyMergeOutputName.trim() || 'merged_history',
          titlePage: {
            enabled: historyMergeIncludeTitlePage,
            title: 'Combined Document Package',
            subtitle: `Merged ${selectedHistoryForMerge.length} PDF documents from History`,
            includeDocumentList: true,
            theme: 'modern-blue',
          },
        }),
      });

      const data = await res.json().catch(() => ({ error: 'Failed to merge selected PDFs' }));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to merge selected PDFs');
      }

      const merged = data as ConvertResult;
      setHistoryMergeResult(merged);
      setLastResult(merged);
      setSelectedPageNumber(1);
      setPdfAnnotations([]);
      setPdfOverlays([]);
      setBakedPdfNotice(null);
      setPreviewTab('pdf');
      setSelectedHistoryForMerge([]);
      await fetchHistory();
    } catch (err: any) {
      setHistoryMergeError(err?.message || 'Failed to merge selected PDFs');
    } finally {
      setIsMergingHistoryItems(false);
    }
  };

  const uploadExistingPdfsToHistory = async (files: FileList | File[]): Promise<string[]> => {
    const fileArr = Array.from(files);
    if (fileArr.length === 0) return [];
    setIsUploadingHistoryPdfs(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      for (const f of fileArr) {
        formData.append('files', f);
      }

      const res = await fetch('/api/upload-pdfs', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json().catch(() => ({ error: 'PDF upload failed' }));
      if (!res.ok) {
        throw new Error(data.error || 'PDF upload failed');
      }

      const uploadedNames: string[] = Array.isArray(data.uploaded)
        ? data.uploaded.map((u: { fileName: string }) => u.fileName)
        : [];

      await fetchHistory();
      if (uploadedNames.length > 0) {
        setSelectedHistoryForMerge((prev) => {
          const next = [...prev];
          for (const n of uploadedNames) {
            if (!next.includes(n)) next.push(n);
          }
          return next;
        });
      }
      return uploadedNames;
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to upload PDF files');
      throw err;
    } finally {
      setIsUploadingHistoryPdfs(false);
    }
  };

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(EXPORT_PRESETS_STORAGE_KEY, JSON.stringify(exportPresets));
      }
    } catch {
      // ignore storage quota errors
    }
  }, [exportPresets]);

  useEffect(() => {
    let active = true;
    const text = options.qrContent.trim();
    if (!options.qrEnabled || !text) {
      setQrPreviewDataUrl('');
      return;
    }
    QRCode.toDataURL(text, { width: 140, margin: 1, errorCorrectionLevel: 'M' })
      .then((url) => {
        if (active) setQrPreviewDataUrl(url);
      })
      .catch(() => {
        if (active) setQrPreviewDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [options.qrEnabled, options.qrContent]);

  const handleSavePreset = (name: string) => {
    const existing = exportPresets.find(
      (p) => p.name.toLowerCase() === name.toLowerCase()
    );
    const id = existing ? existing.id : `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextPreset: PdfExportPreset = {
      id,
      name,
      updatedAt: new Date().toISOString(),
      pageSize: options.pageSize,
      customWidth: options.customWidth,
      customHeight: options.customHeight,
      orientation: options.orientation,
      pageRotation: options.pageRotation,
      scale: options.scale,
      marginPreset: options.marginPreset,
      marginTop: options.marginTop,
      marginBottom: options.marginBottom,
      marginLeft: options.marginLeft,
      marginRight: options.marginRight,
      enableMetadata: options.enableMetadata,
      metaTitle: options.metaTitle,
      metaAuthor: options.metaAuthor,
      metaSubject: options.metaSubject,
      metaKeywords: options.metaKeywords,
    };

    setExportPresets((prev) =>
      existing ? prev.map((p) => (p.id === existing.id ? nextPreset : p)) : [nextPreset, ...prev]
    );
    setActivePresetId(id);
  };

  const handleLoadPreset = (preset: PdfExportPreset) => {
    setOptions((prev) => ({
      ...prev,
      pageSize: preset.pageSize,
      customWidth: preset.customWidth,
      customHeight: preset.customHeight,
      orientation: preset.orientation,
      pageRotation: preset.pageRotation,
      scale: preset.scale,
      marginPreset: preset.marginPreset,
      marginTop: preset.marginTop,
      marginBottom: preset.marginBottom,
      marginLeft: preset.marginLeft,
      marginRight: preset.marginRight,
      enableMetadata: preset.enableMetadata,
      metaTitle: preset.metaTitle,
      metaAuthor: preset.metaAuthor,
      metaSubject: preset.metaSubject,
      metaKeywords: preset.metaKeywords,
    }));
    setActivePresetId(preset.id);
  };

  const handleDeletePreset = (id: string) => {
    setExportPresets((prev) => prev.filter((p) => p.id !== id));
    if (activePresetId === id) {
      setActivePresetId(null);
    }
  };

  const handleBakeAnnotations = async (triggerDownload: boolean) => {
    if (!lastResult) return;
    const validAnnotations = pdfAnnotations.filter((ann) =>
      ann.type === 'sticky-note' ? ann.text.trim().length > 0 : ann.rects.length > 0
    );
    if (validAnnotations.length === 0 && pdfOverlays.length === 0) {
      setErrorMsg('Please add a sticky note, highlight, or overlay layer before baking.');
      return;
    }

    setIsBakingAnnotations(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/annotate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: lastResult.fileName,
          annotations: validAnnotations.map((ann) =>
            ann.type === 'sticky-note'
              ? {
                  id: ann.id,
                  type: 'sticky-note',
                  pageNumber: ann.pageNumber,
                  xNorm: ann.xNorm,
                  yNorm: ann.yNorm,
                  text: ann.text.trim(),
                  author: ann.author,
                  color: ann.color,
                }
              : {
                  id: ann.id,
                  type: 'highlight',
                  pageNumber: ann.pageNumber,
                  rects: ann.rects,
                  color: ann.color,
                  opacity: ann.opacity,
                  quotedText: ann.quotedText,
                  comment: ann.comment,
                  author: ann.author,
                }
          ),
          overlays: pdfOverlays.map((ov) =>
            ov.type === 'text'
              ? {
                  id: ov.id,
                  type: 'text',
                  pageNumber: ov.pageNumber,
                  xNorm: ov.xNorm,
                  yNorm: ov.yNorm,
                  widthNorm: ov.widthNorm,
                  heightNorm: ov.heightNorm,
                  text: ov.text,
                  fontSizePt: ov.fontSizePt,
                  color: ov.color,
                  backgroundColor: ov.backgroundColor,
                  borderColor: ov.borderColor,
                  bold: ov.bold,
                  rotation: ov.rotation,
                  opacity: ov.opacity,
                }
              : {
                  id: ov.id,
                  type: ov.type,
                  pageNumber: ov.pageNumber,
                  xNorm: ov.xNorm,
                  yNorm: ov.yNorm,
                  widthNorm: ov.widthNorm,
                  heightNorm: ov.heightNorm,
                  imageDataUrl: ov.imageDataUrl,
                  label: ov.label,
                  rotation: ov.rotation,
                  opacity: ov.opacity,
                }
          ),
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Failed to bake annotations' }));
        throw new Error(err.error || 'Failed to bake annotations into PDF');
      }

      const bakedResult = await res.json();
      clearFileAnnotationDraft(lastResult.fileName);
      setLastResult(bakedResult);
      setSelectedPageNumber((prev) => Math.min(prev, bakedResult.pages || 1));
      setPdfAnnotations([]);
      setPdfOverlays([]);
      setBakedPdfNotice({
        fileName: bakedResult.fileName,
        annotationCount: bakedResult.annotationCount ?? validAnnotations.length,
        stickyNoteCount: bakedResult.stickyNoteCount ?? 0,
        highlightCount: bakedResult.highlightCount ?? 0,
        overlayCount: bakedResult.overlayCount ?? pdfOverlays.length,
      });
      fetchHistory();
      pushActionToast({
        variant: 'success',
        title: 'Annotations Baked to PDF',
        message: bakedResult.fileName,
      });

      if (triggerDownload && bakedResult.downloadUrl) {
        const link = document.createElement('a');
        link.href = bakedResult.downloadUrl;
        link.download = bakedResult.fileName || 'annotated.pdf';
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to bake PDF annotations');
    } finally {
      setIsBakingAnnotations(false);
    }
  };

  const handleApplyCrop = async (crop: {
    pageNumber: number;
    xNorm: number;
    yNorm: number;
    widthNorm: number;
    heightNorm: number;
    applyToAll: boolean;
  }) => {
    if (!lastResult) return;
    setIsCroppingPdf(true);
    setErrorMsg(null);
    setCroppedPdfNotice(null);
    setBakedPdfNotice(null);
    try {
      const res = await fetch('/api/crop-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: lastResult.fileName,
          pageNumber: crop.pageNumber,
          applyToAll: crop.applyToAll,
          rect: {
            xNorm: crop.xNorm,
            yNorm: crop.yNorm,
            widthNorm: crop.widthNorm,
            heightNorm: crop.heightNorm,
          },
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Failed to crop PDF' }));
        throw new Error(err.error || 'Failed to crop PDF');
      }
      const croppedResult = await res.json();
      setLastResult(croppedResult);
      setSelectedPageNumber((prev) => Math.min(prev, croppedResult.pages || 1));
      setCroppedPdfNotice({
        fileName: croppedResult.fileName,
        scopeLabel: crop.applyToAll ? 'all pages' : `Page ${crop.pageNumber}`,
        croppedPagesCount: croppedResult.croppedPagesCount ?? (crop.applyToAll ? croppedResult.pages || 1 : 1),
      });
      fetchHistory();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to crop PDF margins');
    } finally {
      setIsCroppingPdf(false);
    }
  };

  const handleReorderPages = async (newPageOrder: number[]) => {
    if (!lastResult) return;
    setIsReorderingPages(true);
    setErrorMsg(null);
    setReorderedPdfNotice(null);
    try {
      const res = await fetch('/api/reorder-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: lastResult.fileName,
          pageOrder: newPageOrder,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Failed to reorder PDF pages' }));
        throw new Error(err.error || 'Failed to reorder PDF pages');
      }
      const reorderedResult = await res.json();
      setLastResult(reorderedResult);
      setSelectedPageNumber((prev) => Math.min(prev, reorderedResult.pages || 1));
      setReorderedPdfNotice({
        fileName: reorderedResult.fileName,
        originalOrder: reorderedResult.originalOrder || [],
        newOrder: newPageOrder,
      });
      fetchHistory();
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to reorder PDF pages');
      throw err;
    } finally {
      setIsReorderingPages(false);
    }
  };

  // Helper to load templates (Expanded Starter Gallery)
  const loadSample = async (type: 'invoice' | 'report' | 'contract' | 'academic' | 'resume' | 'shipping') => {
    try {
      if (type === 'contract' || type === 'academic' || type === 'resume' || type === 'shipping') {
        setRawHtml(GALLERY_HTML_TEMPLATES[type]);
        setInputMode('code');
        setUploadedFile(null);
        setPreviewKey((k) => k + 1);
        return;
      }
      const path = type === 'invoice' ? '/samples/invoice.html' : '/samples/report.html';
      const res = await fetch(path);
      if (res.ok) {
        const html = await res.text();
        setRawHtml(html);
        setInputMode('code');
        setUploadedFile(null);
        setPreviewKey((k) => k + 1);
      }
    } catch (err) {
      console.error('Failed to load sample:', err);
    }
  };

  // Insert snippet or transform selection in active HTML/Markdown textarea
  const insertTextAtCursor = (snippet: string, wrapSelectedPrefix?: string, wrapSelectedSuffix?: string) => {
    const isMd = inputMode === 'markdown';
    const current = isMd ? markdownCode : rawHtml;
    const ta = codeTextareaRef.current;
    const start = ta ? ta.selectionStart : current.length;
    const end = ta ? ta.selectionEnd : current.length;
    let nextValue = current;
    let nextCursorPos = start;

    if (wrapSelectedPrefix !== undefined && wrapSelectedSuffix !== undefined && end > start) {
      const selected = current.slice(start, end);
      const replaced = `${wrapSelectedPrefix}${selected}${wrapSelectedSuffix}`;
      nextValue = current.slice(0, start) + replaced + current.slice(end);
      nextCursorPos = start + replaced.length;
    } else {
      nextValue = current.slice(0, start) + snippet + current.slice(end);
      nextCursorPos = start + snippet.length;
    }

    if (isMd) {
      setMarkdownCode(nextValue);
    } else {
      userEditedDraftRef.current = true;
      setRawHtml(nextValue);
    }
    setEditorSelection(null);
    setPreviewKey((k) => k + 1);
    window.setTimeout(() => {
      if (codeTextareaRef.current) {
        codeTextareaRef.current.focus();
        codeTextareaRef.current.setSelectionRange(nextCursorPos, nextCursorPos);
      }
    }, 20);
  };

  // Phase 10 Task E2: Quick-Insert catalog filtering, insertion + live variable sync
  const quickInsertItems: QuickInsertSnippetItem[] = useMemo(
    () => filterQuickInsertCatalog(quickInsertQuery, quickInsertCategory, detectedVariables),
    [quickInsertQuery, quickInsertCategory, detectedVariables]
  );

  const handleQuickInsertItemSelect = (item: QuickInsertSnippetItem) => {
    const text = resolveQuickInsertText(item, inputMode === 'markdown' ? 'markdown' : 'code');
    insertTextAtCursor(text);
    userEditedDraftRef.current = true;
    setPreviewKey((k) => k + 1);
    const names = Array.from(text.matchAll(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g))
      .map((m) => m[1])
      .filter((n): n is string => Boolean(n));
    if (names.length > 0) {
      setInlineVariables((prev) => {
        const next = { ...prev };
        names.forEach((n) => {
          if (!(n in next)) next[n] = '';
        });
        return next;
      });
    }
    pushActionToast({ variant: 'success', title: 'Quick Insert Added', message: item.label });
  };

  const maybeAutoOpenQuickInsert = (value: string, cursor: number | null) => {
    const pos = typeof cursor === 'number' && Number.isFinite(cursor) ? cursor : value.length;
    const before = value.slice(0, Math.max(0, Math.min(pos, value.length)));
    if (before.endsWith('{{')) {
      setQuickInsertCategory('variable');
      setQuickInsertQuery('');
      setQuickInsertActiveIdx(0);
      setShowQuickInsertBar(true);
      return;
    }
    const lineStart = before.lastIndexOf('\n') + 1;
    if (before.slice(lineStart) === '/') {
      setQuickInsertCategory('slash');
      setQuickInsertQuery('');
      setQuickInsertActiveIdx(0);
      setShowQuickInsertBar(true);
    }
  };

  const handleQuickInsertSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setShowQuickInsertBar(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setQuickInsertActiveIdx((i) => (quickInsertItems.length === 0 ? 0 : (i + 1) % quickInsertItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setQuickInsertActiveIdx((i) =>
        quickInsertItems.length === 0 ? 0 : (i - 1 + quickInsertItems.length) % quickInsertItems.length
      );
    } else if (e.key === 'Enter') {
      const target = quickInsertItems[Math.min(quickInsertActiveIdx, Math.max(0, quickInsertItems.length - 1))];
      if (target) {
        e.preventDefault();
        handleQuickInsertItemSelect(target);
      }
    }
  };

  const renderQuickInsertBar = () => {
    if (!showQuickInsertBar) return null;
    const totalCatalog = QUICK_INSERT_CATALOG.length + detectedVariables.length;
    const activeItem = quickInsertItems[Math.min(quickInsertActiveIdx, Math.max(0, quickInsertItems.length - 1))];
    return (
      <div
        data-testid="quick-insert-autocomplete-bar"
        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 shadow-lg p-2 space-y-2 text-[11px]"
      >
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            data-testid="quick-insert-search-input"
            value={quickInsertQuery}
            onChange={(e) => {
              setQuickInsertQuery(e.target.value);
              setQuickInsertActiveIdx(0);
            }}
            onKeyDown={handleQuickInsertSearchKeyDown}
            placeholder="Type to filter blocks or {{variables}}… (Esc to dismiss)"
            className="flex-1 min-w-0 bg-transparent border border-slate-300 dark:border-slate-700 rounded px-2 py-1 font-mono text-[11px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={() => setShowQuickInsertBar(false)}
            className="px-1.5 py-1 rounded text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
            title="Dismiss (Esc)"
          >
            ×
          </button>
        </div>
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'slash', label: 'Blocks (/)' },
              { id: 'variable', label: 'Variables ({{)' },
            ] as Array<{ id: QuickInsertTriggerFilter; label: string }>
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                setQuickInsertCategory(f.id);
                setQuickInsertActiveIdx(0);
              }}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                quickInsertCategory === f.id
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
          <span className="ml-auto font-mono tabular-nums text-[10px] text-slate-500">
            {quickInsertItems.length}/{totalCatalog}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1 max-h-44 overflow-y-auto">
          {quickInsertItems.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              data-testid={`quick-insert-item-${item.id}`}
              onClick={() => handleQuickInsertItemSelect(item)}
              onMouseEnter={() => setQuickInsertActiveIdx(idx)}
              className={`text-left px-2 py-1 rounded border ${
                activeItem && activeItem.id === item.id
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              } hover:border-indigo-400`}
              title={item.description}
            >
              <span className="flex items-center justify-between gap-1">
                <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">{item.label}</span>
                <span className="font-mono text-[9px] text-slate-500 shrink-0">{item.shortcutHint}</span>
              </span>
              <span className="block text-[9px] text-slate-500 truncate">
                {item.category} · {item.description}
              </span>
            </button>
          ))}
          {quickInsertItems.length === 0 && (
            <span className="col-span-2 text-center text-slate-500 py-2">No matching blocks or variables.</span>
          )}
        </div>
      </div>
    );
  };

  const scrollSyncRafRef = useRef<number | null>(null);
  const updateEditorCursorPos = (ta: HTMLTextAreaElement) => {
    const pos = ta.selectionStart || 0;
    const before = ta.value.slice(0, pos);
    const lines = before.split('\n');
    setEditorCursorPos({
      line: lines.length,
      column: lines[lines.length - 1].length + 1,
    });
  };

  // Scroll-sync between active editor textarea & HTML/Markdown preview iframe (rAF + postMessage)
  const syncEditorToPreviewScroll = () => {
    if (!scrollSyncEnabled || scrollSyncLockRef.current === 'preview') return;
    if (scrollSyncRafRef.current !== null) return;
    scrollSyncRafRef.current = window.requestAnimationFrame(() => {
      scrollSyncRafRef.current = null;
      const ta = codeTextareaRef.current;
      const iframeEl = previewTab === 'print' ? printPreviewIframeRef.current : screenPreviewIframeRef.current;
      if (!ta || !iframeEl?.contentWindow) return;
      const maxEditor = Math.max(1, ta.scrollHeight - ta.clientHeight);
      const ratio = Math.max(0, Math.min(1, ta.scrollTop / maxEditor));
      setMinimapScrollRatio(ratio);
      const lines = ta.value.slice(0, ta.selectionStart || 0).split('\n');
      const currentLineText = (ta.value.split('\n')[lines.length - 1] || '')
        .replace(/<[^>]+>/g, '')
        .replace(/^[#>*-\s]+/, '')
        .trim()
        .slice(0, 40);
      scrollSyncLockRef.current = 'editor';
      try {
        iframeEl.contentWindow.postMessage(
          { type: 'STUDIO_SCROLL_RATIO', ratio, targetText: currentLineText },
          '*'
        );
        if (iframeEl.contentDocument?.documentElement) {
          const docEl = iframeEl.contentDocument.documentElement;
          const bodyEl = iframeEl.contentDocument.body;
          const maxPreview = Math.max(
            1,
            Math.max(docEl.scrollHeight, bodyEl?.scrollHeight || 0) - iframeEl.contentWindow.innerHeight
          );
          iframeEl.contentWindow.scrollTo({ top: ratio * maxPreview });
        }
      } catch {
        // ignore cross-origin URL frame
      }
      window.setTimeout(() => {
        if (scrollSyncLockRef.current === 'editor') scrollSyncLockRef.current = null;
      }, 60);
    });
  };

  const attachPreviewScrollSync = (iframeEl: HTMLIFrameElement | null) => {
    if (!iframeEl?.contentWindow) return;
    try {
      const win = iframeEl.contentWindow;
      win.onscroll = () => {
        if (!scrollSyncEnabled || scrollSyncLockRef.current === 'editor') return;
        const ta = codeTextareaRef.current;
        const docEl = iframeEl.contentDocument?.documentElement;
        const bodyEl = iframeEl.contentDocument?.body;
        if (!ta || !docEl) return;
        const maxPreview = Math.max(1, Math.max(docEl.scrollHeight, bodyEl?.scrollHeight || 0) - win.innerHeight);
        const ratio = Math.max(0, Math.min(1, win.scrollY / maxPreview));
        const maxEditor = Math.max(1, ta.scrollHeight - ta.clientHeight);
        scrollSyncLockRef.current = 'preview';
        setMinimapScrollRatio(ratio);
        ta.scrollTop = ratio * maxEditor;
        window.setTimeout(() => {
          if (scrollSyncLockRef.current === 'preview') scrollSyncLockRef.current = null;
        }, 60);
      };
    } catch {
      // cross-origin iframe url mode safely ignored
    }
  };

  // Phase 10 Task E1: jump editor + live preview to a minimap ratio (0..1)
  const jumpMinimapToRatio = (rawRatio: number) => {
    const ratio = clampMinimapRatio(rawRatio);
    setMinimapScrollRatio(ratio);
    const ta = codeTextareaRef.current;
    const iframeEl = previewTab === 'print' ? printPreviewIframeRef.current : screenPreviewIframeRef.current;
    if (ta) {
      const maxEditor = Math.max(1, ta.scrollHeight - ta.clientHeight);
      ta.scrollTop = ratio * maxEditor;
      const allLines = ta.value.split('\n');
      const targetLine = minimapRatioToLineNumber(ratio, allLines.length);
      const currentLineText = (allLines[targetLine - 1] || '')
        .replace(/<[^>]+>/g, '')
        .replace(/^[#>*-\s]+/, '')
        .trim()
        .slice(0, 40);
      try {
        iframeEl?.contentWindow?.postMessage({ type: 'STUDIO_SCROLL_RATIO', ratio, targetText: currentLineText }, '*');
        if (iframeEl?.contentDocument?.documentElement) {
          const docEl = iframeEl.contentDocument.documentElement;
          const bodyEl = iframeEl.contentDocument.body;
          const maxPreview = Math.max(
            1,
            Math.max(docEl.scrollHeight, bodyEl?.scrollHeight || 0) - (iframeEl.contentWindow?.innerHeight || 0)
          );
          iframeEl.contentWindow?.scrollTo({ top: ratio * maxPreview });
        }
      } catch {
        // cross-origin URL frame safely ignored
      }
    } else {
      try {
        iframeEl?.contentWindow?.postMessage({ type: 'STUDIO_SCROLL_RATIO', ratio }, '*');
      } catch {
        // cross-origin URL frame safely ignored
      }
    }
  };

  const handleMinimapTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    jumpMinimapToRatio(minimapClientYToRatio(e.clientY, rect.top, rect.height));
  };

  const jumpMinimapToBlock = (block: MinimapBlockItem) => {
    jumpMinimapToRatio(block.offsetRatio);
  };

  // Handle file uploads (HTML or ZIP)
  const handleFileUpload = async (file: File) => {
    setErrorMsg(null);
    setIsConverting(true);
    setConvertStep('Uploading and unzipping document assets...');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: 'Upload failed' }));
        throw new Error(errData.error || 'Upload failed');
      }

      const data = await res.json();
      setUploadedFile({
        id: data.id,
        fileName: data.fileName,
        previewUrl: data.previewUrl,
        fullDiskPath: data.fullDiskPath,
        assetCount: data.assetCount,
      });

      if (data.rawHtml) {
        setRawHtml(data.rawHtml);
      }

      setInputMode('upload');
      setPreviewKey((k) => k + 1);
    } catch (err: any) {
      setErrorMsg(err.message || 'File upload error');
    } finally {
      setIsConverting(false);
      setConvertStep('');
    }
  };

  // Add multiple files to the batch queue
  const addFilesToBatch = (fileList: FileList | File[]) => {
    const newItems: BatchItem[] = Array.from(fileList).map((f) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file: f,
      name: f.name,
      size: f.size,
      status: 'pending',
    }));
    setBatchQueue((prev) => [...prev, ...newItems]);
    setIsBatchMode(true);
  };

  // Remove single item from batch queue
  const removeBatchItem = (id: string) => {
    setBatchQueue((prev) => prev.filter((item) => item.id !== id));
  };

  // Drag-and-drop or step-wise batch queue reorder
  const moveBatchItem = (fromIndex: number, toIndex: number) => {
    if (isBatchRunning || fromIndex === toIndex || toIndex < 0 || toIndex >= batchQueue.length) return;
    setBatchQueue((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  // Retry a single failed batch item (or all failed items)
  const retryFailedBatchItems = (targetItemId?: string) => {
    setBatchQueue((prev) =>
      prev.map((item) => {
        if (targetItemId ? item.id === targetItemId : item.status === 'error') {
          return { ...item, status: 'pending', error: undefined };
        }
        return item;
      })
    );
    window.setTimeout(() => {
      runBatchQueue('convert');
    }, 30);
  };

  // Clear entire batch queue
  const clearBatchQueue = () => {
    if (isBatchRunning) {
      batchCancelRef.current = true;
    }
    setBatchQueue([]);
    setBatchProgress({ current: 0, total: 0 });
    setShowBatchRename(false);
  };

  // Apply bulk pattern-based names to batch queue items (and rename any already-converted files)
  const applyBatchRenamePattern = async (renamedMap: Record<string, string>) => {
    const updatedResults: Record<string, { fileName: string; pdfPath: string; downloadUrl: string }> = {};
    let renamedAnyDiskFile = false;

    for (const item of batchQueue) {
      const desired = renamedMap[item.id];
      if (!desired) continue;
      if (item.status === 'done' && item.result && item.result.fileName !== desired) {
        try {
          const res = await fetch('/api/rename-pdf', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileName: item.result.fileName,
              newFileName: desired,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            updatedResults[item.id] = data;
            renamedAnyDiskFile = true;
            if (lastResult?.fileName === item.result.fileName) {
              setLastResult((prev) =>
                prev
                  ? {
                      ...prev,
                      fileName: data.fileName,
                      pdfPath: data.pdfPath,
                      downloadUrl: data.downloadUrl,
                    }
                  : prev
              );
            }
          }
        } catch (err) {
          console.warn(`[BatchRename] Failed renaming ${item.result.fileName}:`, err);
        }
      }
    }

    setBatchQueue((prev) =>
      prev.map((item) => {
        const nextOutputName = renamedMap[item.id] ?? item.outputName;
        const renamedRes = updatedResults[item.id];
        if (renamedRes && item.result) {
          return {
            ...item,
            outputName: renamedRes.fileName,
            result: {
              ...item.result,
              fileName: renamedRes.fileName,
              pdfPath: renamedRes.pdfPath,
              downloadUrl: renamedRes.downloadUrl,
            },
          };
        }
        return {
          ...item,
          outputName: nextOutputName,
        };
      })
    );

    if (renamedAnyDiskFile) {
      fetchHistory();
    }
  };

  const resetBatchOutputNames = () => {
    setBatchQueue((prev) => prev.map((item) => ({ ...item, outputName: undefined })));
  };

  // Sequential Batch Queue Executor
  const runBatchQueue = async (mode: 'convert' | 'print' = 'convert') => {
    if (batchQueue.length === 0 || isBatchRunning) return;

    setIsBatchRunning(true);
    batchCancelRef.current = false;
    setErrorMsg(null);
    setConvertStep('Starting sequential batch conversion...');

    // Build common conversion options payload
    const margins =
      options.marginPreset === 'none'
        ? { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' }
        : options.marginPreset === 'minimal'
        ? { top: '5mm', bottom: '5mm', left: '5mm', right: '5mm' }
        : options.marginPreset === 'custom'
        ? {
            top: `${options.marginTop}mm`,
            bottom: `${options.marginBottom}mm`,
            left: `${options.marginLeft}mm`,
            right: `${options.marginRight}mm`,
          }
        : { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' };

    const pageSize =
      options.pageSize === 'Custom'
        ? { width: `${options.customWidth}mm`, height: `${options.customHeight}mm` }
        : options.pageSize;

    const payloadOptions = {
      pageSize,
      orientation: options.orientation,
      pageRotation: options.pageRotation,
      margins,
      scale: options.scale,
      background: options.background,
      displayHeaderFooter: options.enableHeaderFooter,
      headerTemplate: options.enableHeaderFooter ? options.headerTemplate : undefined,
      footerTemplate: options.enableHeaderFooter ? options.footerTemplate : undefined,
      headerFooterRules: options.enableHeaderFooter ? options.headerFooterRules : undefined,
      pageRanges: options.pageRanges,
      pageRangeRules: options.pageRangeRules
        .filter((r) => r.enabled && r.pages.trim().length > 0)
        .map((r) => ({
          id: r.id,
          enabled: r.enabled,
          pages: r.pages.trim(),
          action: r.action,
          watermarkText: r.watermarkText?.trim() || undefined,
        })),
      css: options.customCss,
      rasterMode: options.rasterMode,
      compression: options.compression,
      renderDpi: options.renderDpi ?? studioSettings.renderEngineProfile.defaultDpi,
      waitStrategy: options.waitStrategy ?? studioSettings.renderEngineProfile.waitStrategy,
      fontHinting: options.fontHinting ?? studioSettings.renderEngineProfile.fontHinting,
      pdfStandard: options.pdfStandard ?? studioSettings.renderEngineProfile.pdfStandardDefault,
      toc: options.enableToc
        ? {
            enabled: true,
            title: options.tocTitle.trim() || 'Table of Contents',
            maxLevel: options.tocMaxLevel,
          }
        : undefined,
      metadata: options.enableMetadata
        ? {
            title: options.metaTitle.trim() || undefined,
            author: options.metaAuthor.trim() || undefined,
            subject: options.metaSubject.trim() || undefined,
            keywords: options.metaKeywords.trim() || undefined,
          }
        : undefined,
      watermark: options.watermarkEnabled
        ? {
            enabled: true,
            type: options.watermarkType,
            text: options.watermarkText,
            fontSize: options.watermarkFontSize,
            color: options.watermarkColor,
            imageUrl: options.watermarkImageUrl,
            imageWidth: options.watermarkImageWidth,
            opacity: options.watermarkOpacity,
            rotation: options.watermarkRotation,
            layout: options.watermarkLayout,
            x: options.watermarkX,
            y: options.watermarkY,
            coordinateUnit: options.watermarkUnit,
            zIndex: options.watermarkZIndex,
          }
        : undefined,
      qrCode:
        options.qrEnabled && options.qrContent.trim()
          ? {
              enabled: true,
              content: options.qrContent.trim(),
              sizeMm: options.qrSizeMm,
              position: options.qrPosition,
              x: options.qrX,
              y: options.qrY,
              coordinateUnit: options.qrUnit,
              marginMm: options.qrMarginMm,
              pages: options.qrPages,
              label: options.qrLabel.trim() || undefined,
              clickableLink: options.qrClickableLink,
            }
          : undefined,
      accessibility: options.accessibilityEnabled
        ? {
            enabled: true,
            highContrast: options.accessibilityHighContrast,
            screenReaderTags: options.accessibilityScreenReaderTags,
            language: options.accessibilityLanguage.trim() || 'en-US',
            displayDocTitle: options.accessibilityDisplayDocTitle,
          }
        : undefined,
      fontEmbed:
        options.fontEmbedEnabled && options.fontEmbedList.length > 0
          ? {
              enabled: true,
              fonts: options.fontEmbedList,
            }
          : undefined,
    };

    const endpoint = mode === 'print' ? '/api/print-pdf' : '/api/convert';
    const queueSnapshot = [...batchQueue];
    let lastGenerated: ConvertResult | null = null;

    for (let i = 0; i < queueSnapshot.length; i++) {
      if (batchCancelRef.current) {
        break;
      }

      const item = queueSnapshot[i];
      // Skip already done items
      if (item.status === 'done') continue;

      setBatchProgress({ current: i + 1, total: queueSnapshot.length });
      setConvertStep(`[Batch ${i + 1}/${queueSnapshot.length}] Uploading ${item.name}...`);

      // 1. Mark uploading
      setBatchQueue((prev) =>
        prev.map((q) => (q.id === item.id ? { ...q, status: 'uploading' } : q))
      );

      try {
        const formData = new FormData();
        formData.append('file', item.file);

        const uploadRes = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });

        if (!uploadRes.ok) {
          const errData = await uploadRes.json().catch(() => ({ error: 'Upload failed' }));
          throw new Error(errData.error || 'Upload failed');
        }

        const uploadData = await uploadRes.json();

        // 2. Mark converting
        setBatchQueue((prev) =>
          prev.map((q) => (q.id === item.id ? { ...q, status: 'converting' } : q))
        );
        setConvertStep(`[Batch ${i + 1}/${queueSnapshot.length}] Rendering PDF for ${item.name}...`);

        const activePresetObj = exportPresets.find((p) => p.id === activePresetId);
        const batchResolvedName =
          item.outputName ||
          (filenamePattern.trim()
            ? resolveFilenamePatternClient(filenamePattern, {
                title: item.name.replace(/\.(html|htm|zip)$/i, ''),
                preset: activePresetObj?.name,
                index: i + 1,
              })
            : undefined);

        const convertRes = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: uploadData.previewUrl,
            options: {
              ...payloadOptions,
              ...(batchResolvedName ? { outputFileName: batchResolvedName } : {}),
            },
          }),
        });

        if (!convertRes.ok) {
          const errData = await convertRes.json().catch(() => ({ error: 'Convert failed' }));
          throw new Error(errData.error || 'Convert failed');
        }

        const convertData: ConvertResult = await convertRes.json();
        lastGenerated = convertData;

        // 3. Mark done
        setBatchQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'done', result: convertData, error: undefined } : q
          )
        );
      } catch (itemErr: any) {
        console.error(`Batch error on ${item.name}:`, itemErr);
        setBatchQueue((prev) =>
          prev.map((q) =>
            q.id === item.id ? { ...q, status: 'error', error: itemErr.message || 'Failed' } : q
          )
        );
      }
    }

    if (lastGenerated) {
      setLastResult(lastGenerated);
      setSelectedPageNumber(1);
      setPdfAnnotations([]);
      setPdfOverlays([]);
      setBakedPdfNotice(null);
      setPreviewTab('pdf');
      fetchHistory();
    }

    setIsBatchRunning(false);
    setConvertStep('');
  };

  // Drag and drop handlers
  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const onDragLeave = () => setIsDragging(false);
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      if (isBatchMode || e.dataTransfer.files.length > 1) {
        addFilesToBatch(e.dataTransfer.files);
      } else {
        handleFileUpload(e.dataTransfer.files[0]);
      }
    }
  };

  // Auto-detect Document Metadata & SEO from HTML
  const autoDetectMetadataFromHtml = () => {
    if (!rawHtml) return;
    const titleMatch = rawHtml.match(/<title[^>]*>([^<]+)<\/title>/i);
    const authorMatch = rawHtml.match(/<meta[^>]*name=["']author["'][^>]*content=["']([^"']+)["']/i);
    const descMatch = rawHtml.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
    const kwMatch = rawHtml.match(/<meta[^>]*name=["']keywords["'][^>]*content=["']([^"']+)["']/i);

    setOptions((prev) => ({
      ...prev,
      enableMetadata: true,
      metaTitle: titleMatch ? titleMatch[1].trim() : prev.metaTitle || (uploadedFile ? uploadedFile.fileName.replace(/\.(html|htm)$/i, '') : 'HTML Document'),
      metaAuthor: authorMatch ? authorMatch[1].trim() : prev.metaAuthor || 'HTML2PDF Studio',
      metaSubject: descMatch ? descMatch[1].trim() : prev.metaSubject || 'Generated with HTML2PDF Studio',
      metaKeywords: kwMatch ? kwMatch[1].trim() : prev.metaKeywords || 'html2pdf, export, document',
    }));
    setOpenSection('metadata');
  };

  // Build normalized backend payload options from a ConversionOptions object
  const buildPayloadOptions = (opts: ConversionOptions) => {
    const margins =
      opts.marginPreset === 'none'
        ? { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' }
        : opts.marginPreset === 'minimal'
        ? { top: '5mm', bottom: '5mm', left: '5mm', right: '5mm' }
        : opts.marginPreset === 'custom'
        ? {
            top: `${opts.marginTop}mm`,
            bottom: `${opts.marginBottom}mm`,
            left: `${opts.marginLeft}mm`,
            right: `${opts.marginRight}mm`,
          }
        : { top: '10mm', bottom: '10mm', left: '10mm', right: '10mm' };

    const pageSize =
      opts.pageSize === 'Custom'
        ? { width: `${opts.customWidth}mm`, height: `${opts.customHeight}mm` }
        : opts.pageSize;

    return {
      pageSize,
      orientation: opts.orientation,
      pageRotation: opts.pageRotation,
      margins,
      scale: opts.scale,
      background: opts.background,
      displayHeaderFooter: opts.enableHeaderFooter,
      headerTemplate: opts.enableHeaderFooter ? opts.headerTemplate : undefined,
      footerTemplate: opts.enableHeaderFooter ? opts.footerTemplate : undefined,
      headerFooterRules: opts.enableHeaderFooter ? opts.headerFooterRules : undefined,
      pageRanges: opts.pageRanges,
      pageRangeRules: opts.pageRangeRules
        .filter((r) => r.enabled && r.pages.trim().length > 0)
        .map((r) => ({
          id: r.id,
          enabled: r.enabled,
          pages: r.pages.trim(),
          action: r.action,
          watermarkText: r.watermarkText?.trim() || undefined,
        })),
      css: opts.customCss,
      rasterMode: opts.rasterMode,
      compression: opts.compression,
      renderDpi: opts.renderDpi ?? studioSettings.renderEngineProfile.defaultDpi,
      waitStrategy: opts.waitStrategy ?? studioSettings.renderEngineProfile.waitStrategy,
      fontHinting: opts.fontHinting ?? studioSettings.renderEngineProfile.fontHinting,
      pdfStandard: opts.pdfStandard ?? studioSettings.renderEngineProfile.pdfStandardDefault,
      toc: opts.enableToc
        ? {
            enabled: true,
            title: opts.tocTitle.trim() || 'Table of Contents',
            maxLevel: opts.tocMaxLevel,
          }
        : undefined,
      metadata: opts.enableMetadata
        ? {
            title: opts.metaTitle.trim() || undefined,
            author: opts.metaAuthor.trim() || undefined,
            subject: opts.metaSubject.trim() || undefined,
            keywords: opts.metaKeywords.trim() || undefined,
          }
        : undefined,
      watermark: opts.watermarkEnabled
        ? {
            enabled: true,
            type: opts.watermarkType,
            text: opts.watermarkText,
            fontSize: opts.watermarkFontSize,
            color: opts.watermarkColor,
            imageUrl: opts.watermarkImageUrl,
            imageWidth: opts.watermarkImageWidth,
            opacity: opts.watermarkOpacity,
            rotation: opts.watermarkRotation,
            layout: opts.watermarkLayout,
            x: opts.watermarkX,
            y: opts.watermarkY,
            coordinateUnit: opts.watermarkUnit,
            zIndex: opts.watermarkZIndex,
          }
        : undefined,
      qrCode:
        opts.qrEnabled && opts.qrContent.trim()
          ? {
              enabled: true,
              content: opts.qrContent.trim(),
              sizeMm: opts.qrSizeMm,
              position: opts.qrPosition,
              x: opts.qrX,
              y: opts.qrY,
              coordinateUnit: opts.qrUnit,
              marginMm: opts.qrMarginMm,
              pages: opts.qrPages,
              label: opts.qrLabel.trim() || undefined,
              clickableLink: opts.qrClickableLink,
            }
          : undefined,
      accessibility: opts.accessibilityEnabled
        ? {
            enabled: true,
            highContrast: opts.accessibilityHighContrast,
            screenReaderTags: opts.accessibilityScreenReaderTags,
            language: opts.accessibilityLanguage.trim() || 'en-US',
            displayDocTitle: opts.accessibilityDisplayDocTitle,
          }
        : undefined,
      fontEmbed:
        opts.fontEmbedEnabled && opts.fontEmbedList.length > 0
          ? {
              enabled: true,
              fonts: opts.fontEmbedList,
            }
          : undefined,
      prepressMarks: Boolean(opts.prepressMarks),
      widowOrphanPolish: Boolean(opts.widowOrphanPolish),
      svgAutoScale: Boolean(opts.svgAutoScale),
      printCssTheme: opts.printCssTheme || undefined,
      printImageShader:
        opts.printImageShader && opts.printImageShader !== 'none' ? opts.printImageShader : undefined,
    };
  };

  // Inject active @font-face / @import rules into browser document head for live specimen previews
  useEffect(() => {
    const styleId = 'html2pdf-live-font-embed-preview';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!options.fontEmbedEnabled || options.fontEmbedList.length === 0) {
      if (styleEl) styleEl.textContent = '';
      return;
    }
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    let rules = '';
    for (const f of options.fontEmbedList) {
      if (f.enabled === false) continue;
      if (f.source === 'google') {
        const query = f.googleFontName || `${f.fontFamily}:wght@${f.weight || '400;600;700'}`;
        rules += `@import url('https://fonts.googleapis.com/css2?family=${query.replace(/\s+/g, '+')}&display=swap');\n`;
      } else if (f.source === 'local' && f.localBase64) {
        rules += `@font-face { font-family: '${f.fontFamily}'; src: url('${f.localBase64}') format('${f.localFormat || 'woff2'}'); font-weight: ${f.weight || 'normal'}; font-style: ${f.style || 'normal'}; font-display: swap; }\n`;
      }
    }
    styleEl.textContent = rules;
  }, [options.fontEmbedEnabled, options.fontEmbedList]);

  const addGoogleFontToEmbed = (
    fontFamily: string,
    weight = '400;600;700',
    applyTo: FontEmbedItem['applyTo'] = 'body',
    customSelector?: string
  ) => {
    const cleanName = fontFamily.trim();
    if (!cleanName) return;
    const newItem: FontEmbedItem = {
      id: `font-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${cleanName} (Google Font)`,
      source: 'google',
      fontFamily: cleanName,
      googleFontName: `${cleanName}:wght@${weight || '400;600;700'}`,
      weight: weight || '400;600;700',
      style: 'normal',
      applyTo,
      customSelector: applyTo === 'custom' ? customSelector || '.accent-text' : undefined,
      enabled: true,
    };
    setOptions((prev) => ({
      ...prev,
      fontEmbedEnabled: true,
      fontEmbedList: [...prev.fontEmbedList.filter((item) => item.fontFamily.toLowerCase() !== cleanName.toLowerCase()), newItem],
    }));
  };

  const handleLocalFontUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'woff2';
      const localFormat: FontEmbedItem['localFormat'] =
        ext === 'woff'
          ? 'woff'
          : ext === 'ttf'
          ? 'truetype'
          : ext === 'otf'
          ? 'opentype'
          : 'woff2';
      const familyName = file.name
        .replace(/\.(woff2|woff|ttf|otf)$/i, '')
        .replace(/[-_]+/g, ' ')
        .trim() || 'CustomFont';

      const reader = new FileReader();
      reader.onload = () => {
        const base64DataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (!base64DataUrl) return;
        const newItem: FontEmbedItem = {
          id: `local-font-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          name: `${file.name}`,
          source: 'local',
          fontFamily: familyName,
          localBase64: base64DataUrl,
          localFormat,
          weight: '400',
          style: 'normal',
          applyTo: customFontApplyTo,
          customSelector: customFontApplyTo === 'custom' ? customFontSelector : undefined,
          enabled: true,
        };
        setOptions((prev) => ({
          ...prev,
          fontEmbedEnabled: true,
          fontEmbedList: [...prev.fontEmbedList, newItem],
        }));
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const updateEmbeddedFont = (id: string, patch: Partial<FontEmbedItem>) => {
    setOptions((prev) => ({
      ...prev,
      fontEmbedList: prev.fontEmbedList.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const removeEmbeddedFont = (id: string) => {
    setOptions((prev) => ({
      ...prev,
      fontEmbedList: prev.fontEmbedList.filter((f) => f.id !== id),
    }));
  };

  // Run WCAG 2.1 AA & PDF/UA Document Structure Compliance Audit
  const runComplianceAudit = async (
    overrideOptions?: ConversionOptions,
    overrideHtml?: string,
    auditFlags?: { preserveSummary?: boolean }
  ) => {
    const activeOpts = overrideOptions || options;
    const activeHtml = overrideHtml !== undefined ? overrideHtml : rawHtml;
    if (!auditFlags?.preserveSummary) {
      setFixAllComplianceSummary(null);
    }
    setShowComplianceAuditModal(true);
    setIsAuditingCompliance(true);
    try {
      const bodyData: any = {
        options: buildPayloadOptions(activeOpts),
        fileName: lastResult?.fileName,
      };
      if (inputMode === 'upload' && uploadedFile && overrideHtml === undefined) {
        bodyData.url = uploadedFile.previewUrl;
      } else if (inputMode === 'url' && overrideHtml === undefined) {
        bodyData.url = urlInput;
      } else if (inputMode === 'markdown' && overrideHtml === undefined) {
        bodyData.html = renderedMarkdownHtml || rawHtml || '<html><body><h1>Markdown Document</h1></body></html>';
      } else {
        bodyData.html = activeHtml || '<html><body><h1>Sample Document</h1><p>Content</p></body></html>';
      }

      const res = await fetch('/api/audit-compliance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Compliance audit failed');
      }
      setComplianceAuditResult(data as ComplianceAuditResult);
    } catch (err: any) {
      console.error('Compliance audit error:', err);
      setErrorMsg(err?.message || 'Failed to run compliance audit');
    } finally {
      setIsAuditingCompliance(false);
    }
  };

  type QuickFixType = NonNullable<ComplianceAuditItem['quickFix']>['type'];

  const applyComplianceFixesToDocAndOptions = (
    fixTypes: QuickFixType[],
    currentHtml: string,
    currentOpts: ConversionOptions
  ): { nextHtml: string; nextOptions: ConversionOptions; appliedActions: string[]; totalMutations: number } => {
    const uniqueTypes = Array.from(new Set(fixTypes));
    let nextOptions = { ...currentOpts };
    const appliedActions: string[] = [];
    let totalMutations = 0;

    const canMutateHtml = inputMode === 'code';
    const baseHtml = currentHtml || '<html><body><h1>Sample Document</h1><p>Content</p></body></html>';
    const isFullDocument = /<html[\s>]|<!doctype/i.test(baseHtml);
    const parser = new DOMParser();
    const doc = parser.parseFromString(baseHtml, 'text/html');

    const changeElementTag = (el: Element, newTag: string): Element => {
      const replacement = doc.createElement(newTag);
      Array.from(el.attributes).forEach((attr) => replacement.setAttribute(attr.name, attr.value));
      while (el.firstChild) {
        replacement.appendChild(el.firstChild);
      }
      el.parentNode?.replaceChild(replacement, el);
      return replacement;
    };

    const deriveDescriptiveAlt = (el: Element, index: number): string => {
      const ariaLabel = el.getAttribute('aria-label')?.trim();
      if (ariaLabel) return ariaLabel;
      const titleAttr = el.getAttribute('title')?.trim();
      if (titleAttr) return titleAttr;
      const src = (el.getAttribute('src') || el.getAttribute('data-src') || '').trim();
      if (src && !src.startsWith('data:')) {
        const filePart = src.split('/').pop()?.split('?')[0]?.split('#')[0] || '';
        const cleaned = filePart
          .replace(/\.(png|jpe?g|gif|webp|svg|avif|bmp)$/i, '')
          .replace(/[-_]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (cleaned && !/^(img|image|photo|pic|picture|graphic|icon|untitled|\d+)$/i.test(cleaned)) {
          return cleaned.replace(/\b\w/g, (c) => c.toUpperCase());
        }
      }
      return `Document visual asset ${index + 1}`;
    };

    // 1. Sequential heading fixes (also subsumes promote_h2_to_h1 and inject_h1 when batched)
    const wantsFullHeadingNormalize = uniqueTypes.includes('fix_heading_sequence');
    const wantsPromoteH2 = uniqueTypes.includes('promote_h2_to_h1');
    const wantsInjectH1 = uniqueTypes.includes('inject_h1');

    if (canMutateHtml && (wantsFullHeadingNormalize || wantsPromoteH2 || wantsInjectH1)) {
      let headingEls = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6'));

      if (headingEls.length === 0 && (wantsInjectH1 || wantsFullHeadingNormalize)) {
        const h1 = doc.createElement('h1');
        h1.textContent = nextOptions.metaTitle.trim() || doc.title?.trim() || 'Document Overview';
        const targetContainer = doc.querySelector('main') || doc.body;
        targetContainer.insertBefore(h1, targetContainer.firstChild);
        appliedActions.push('inserted primary <h1> heading');
        totalMutations += 1;
      } else if (headingEls.length > 0) {
        if (wantsFullHeadingNormalize) {
          let headingChangeCount = 0;
          const hasAnyH1 = headingEls.some((h) => h.tagName.toLowerCase() === 'h1');
          let seenH1 = false;
          let prevLevel = 0;

          headingEls.forEach((el, idx) => {
            let currentEl = el;
            const rawLevel = parseInt(currentEl.tagName.charAt(1), 10);
            let targetLevel = rawLevel;

            if ((currentEl.textContent || '').trim().length === 0) {
              currentEl.textContent = `Section Heading ${idx + 1}`;
              headingChangeCount += 1;
            }

            if (idx === 0 && !hasAnyH1) {
              targetLevel = 1;
              seenH1 = true;
            } else if (rawLevel === 1) {
              if (!seenH1) {
                seenH1 = true;
                targetLevel = 1;
              } else {
                targetLevel = 2;
              }
            } else if (prevLevel > 0 && rawLevel > prevLevel + 1) {
              targetLevel = prevLevel + 1;
            }

            if (targetLevel !== rawLevel) {
              currentEl = changeElementTag(currentEl, `h${targetLevel}`);
              headingChangeCount += 1;
            }
            prevLevel = targetLevel;
          });

          if (headingChangeCount > 0) {
            appliedActions.push(
              `fixed ${headingChangeCount} heading level${headingChangeCount > 1 ? 's' : ''} sequentially`
            );
            totalMutations += headingChangeCount;
          }
        } else if (wantsPromoteH2) {
          const firstH2 = doc.querySelector('h2') || headingEls[0];
          if (firstH2 && firstH2.tagName.toLowerCase() !== 'h1') {
            changeElementTag(firstH2, 'h1');
            appliedActions.push('promoted first subheading to <h1>');
            totalMutations += 1;
          }
        }
      }
    }

    // 2. Missing alt tags & generic placeholder alt tags
    const wantsAddAlt = uniqueTypes.includes('add_alt_tags');
    const wantsFixSuspiciousAlt = uniqueTypes.includes('fix_suspicious_alt');
    if (canMutateHtml && (wantsAddAlt || wantsFixSuspiciousAlt)) {
      const imgEls = Array.from(doc.querySelectorAll('img, svg[role="img"]'));
      let addedCount = 0;
      let enhancedCount = 0;

      imgEls.forEach((img, idx) => {
        const alt = img.getAttribute('alt');
        if (alt === null && wantsAddAlt) {
          img.setAttribute('alt', deriveDescriptiveAlt(img, idx));
          addedCount += 1;
        } else if (
          alt !== null &&
          wantsFixSuspiciousAlt &&
          /^(image|photo|pic|picture|graphic|icon|untitled|img_\d+|\d+\.(png|jpg|jpeg|webp))$/i.test(alt.trim())
        ) {
          img.setAttribute('alt', deriveDescriptiveAlt(img, idx));
          enhancedCount += 1;
        }
      });

      if (addedCount > 0) {
        appliedActions.push(`added ${addedCount} missing alt tag${addedCount > 1 ? 's' : ''}`);
        totalMutations += addedCount;
      }
      if (enhancedCount > 0) {
        appliedActions.push(`enhanced ${enhancedCount} generic alt tag${enhancedCount > 1 ? 's' : ''}`);
        totalMutations += enhancedCount;
      }
    }

    // 3. Wrap primary content in <main> landmark
    if (canMutateHtml && uniqueTypes.includes('wrap_main_landmark')) {
      const hasLandmarks = Boolean(
        doc.querySelector(
          'header, nav, main, article, section, footer, aside, [role="banner"], [role="main"], [role="contentinfo"]'
        )
      );
      if (!hasLandmarks && doc.body) {
        const mainEl = doc.createElement('main');
        const nodesToWrap = Array.from(doc.body.childNodes).filter((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            const tag = (node as Element).tagName.toLowerCase();
            return tag !== 'script' && tag !== 'style' && tag !== 'link';
          }
          return true;
        });
        if (nodesToWrap.length > 0) {
          doc.body.insertBefore(mainEl, doc.body.firstChild);
          nodesToWrap.forEach((node) => mainEl.appendChild(node));
          appliedActions.push('wrapped content in <main> landmark');
          totalMutations += 1;
        }
      }
    }

    // 4. Table header cells (promote first row <td> to <th scope="col">)
    if (canMutateHtml && uniqueTypes.includes('fix_table_headers')) {
      const tableEls = Array.from(doc.querySelectorAll('table'));
      let fixedTables = 0;
      tableEls.forEach((tbl) => {
        if (tbl.querySelectorAll('th').length === 0) {
          const firstRow = tbl.querySelector('tr');
          if (firstRow) {
            const tdCells = Array.from(firstRow.querySelectorAll(':scope > td'));
            if (tdCells.length > 0) {
              tdCells.forEach((td) => {
                const th = changeElementTag(td, 'th');
                if (!th.hasAttribute('scope')) {
                  th.setAttribute('scope', 'col');
                }
              });
              fixedTables += 1;
            }
          }
        }
      });
      if (fixedTables > 0) {
        appliedActions.push(`added <th> headers to ${fixedTables} table${fixedTables > 1 ? 's' : ''}`);
        totalMutations += fixedTables;
      }
    }

    // 5. Document Language (WCAG 3.1.1)
    if (uniqueTypes.includes('set_lang')) {
      const lang = nextOptions.accessibilityLanguage?.trim() || 'en-US';
      nextOptions = {
        ...nextOptions,
        accessibilityEnabled: true,
        accessibilityLanguage: lang,
      };
      if (canMutateHtml) {
        doc.documentElement.setAttribute('lang', lang);
      }
      appliedActions.push(`set document language (${lang})`);
      totalMutations += 1;
    }

    // 6. Document Title (WCAG 2.4.2)
    if (uniqueTypes.includes('set_title')) {
      const resolvedTitle = nextOptions.metaTitle.trim() || doc.title?.trim() || 'Executive Document';
      nextOptions = {
        ...nextOptions,
        enableMetadata: true,
        metaTitle: resolvedTitle,
        accessibilityEnabled: true,
        accessibilityDisplayDocTitle: true,
      };
      if (canMutateHtml) {
        doc.title = resolvedTitle;
      }
      appliedActions.push(`set document title`);
      totalMutations += 1;
    }

    // 7. PDF/UA Screen Reader Tags
    if (uniqueTypes.includes('enable_tags')) {
      nextOptions = {
        ...nextOptions,
        accessibilityEnabled: true,
        accessibilityScreenReaderTags: true,
      };
      appliedActions.push('enabled PDF/UA screen-reader tags');
      totalMutations += 1;
    }

    let nextHtml = currentHtml;
    if (canMutateHtml) {
      const needsFullDocSerialization =
        isFullDocument ||
        uniqueTypes.includes('set_lang') ||
        uniqueTypes.includes('set_title') ||
        doc.documentElement.hasAttribute('lang') ||
        Boolean(doc.head && doc.head.children.length > 0);
      nextHtml = needsFullDocSerialization ? `<!DOCTYPE html>\n${doc.documentElement.outerHTML}` : doc.body.innerHTML;
    }

    return { nextHtml, nextOptions, appliedActions, totalMutations };
  };

  const handleApplyComplianceFix = async (fix: ComplianceAuditItem['quickFix']) => {
    if (!fix) return;
    const { nextHtml, nextOptions, appliedActions } = applyComplianceFixesToDocAndOptions(
      [fix.type],
      rawHtml,
      options
    );
    if (nextHtml !== rawHtml) {
      setRawHtml(nextHtml);
      setPreviewKey((k) => k + 1);
    }
    setOptions(nextOptions);
    if (appliedActions.length > 0) {
      setFixAllComplianceSummary(`Applied automated fix: ${appliedActions.join(', ')}.`);
    }
    await runComplianceAudit(nextOptions, inputMode === 'code' ? nextHtml : undefined, { preserveSummary: true });
  };

  const handleFixAllComplianceIssues = async () => {
    if (!complianceAuditResult) return;
    const fixTypes = complianceAuditResult.items
      .filter((item) => (item.status === 'fail' || item.status === 'warn') && item.quickFix)
      .map((item) => item.quickFix!.type);

    if (fixTypes.length === 0) return;

    setIsFixingAllCompliance(true);
    try {
      const { nextHtml, nextOptions, appliedActions, totalMutations } = applyComplianceFixesToDocAndOptions(
        fixTypes,
        rawHtml,
        options
      );
      if (nextHtml !== rawHtml) {
        setRawHtml(nextHtml);
        setPreviewKey((k) => k + 1);
      }
      setOptions(nextOptions);

      const summaryText =
        appliedActions.length > 0
          ? `Applied ${totalMutations} automated accessibility fix${totalMutations > 1 ? 'es' : ''}: ${appliedActions.join(', ')}.`
          : 'Applied available accessibility option updates.';
      setFixAllComplianceSummary(summaryText);

      await runComplianceAudit(nextOptions, inputMode === 'code' ? nextHtml : undefined, { preserveSummary: true });
    } finally {
      setIsFixingAllCompliance(false);
    }
  };

  // Extract live document headings from HTML source for PDF toolbar Smart Heading Fix
  const documentHeadings = useMemo<DocumentHeadingSummary[]>(() => {
    if (inputMode !== 'code' || !rawHtml.trim() || typeof DOMParser === 'undefined') {
      return [];
    }
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(rawHtml, 'text/html');
      const els = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6'));
      if (els.length === 0) return [];

      const hasAnyH1 = els.some((h) => h.tagName.toLowerCase() === 'h1');
      let seenH1 = false;
      let prevLevel = 0;

      return els.map((el, index) => {
        const level = parseInt(el.tagName.charAt(1), 10);
        const text = (el.textContent || '').trim() || '(Empty Heading)';
        const isEmpty = (el.textContent || '').trim().length === 0;
        const isMissingH1 = index === 0 && !hasAnyH1;
        const isDuplicateH1 = level === 1 && seenH1;
        const isSkipped = prevLevel > 0 && level > prevLevel + 1;
        const hasIssue = isMissingH1 || isDuplicateH1 || isSkipped || isEmpty;

        let smartTargetLevel = level;
        if (isMissingH1) {
          smartTargetLevel = 1;
        } else if (isDuplicateH1) {
          smartTargetLevel = 2;
        } else if (isSkipped) {
          smartTargetLevel = prevLevel + 1;
        } else if (level === 1) {
          smartTargetLevel = 2;
        } else if (level === 2) {
          smartTargetLevel = hasAnyH1 ? 3 : 1;
        } else {
          smartTargetLevel = Math.max(hasAnyH1 ? 2 : 1, level - 1);
        }

        if (level === 1) seenH1 = true;
        prevLevel = level;

        return {
          index,
          level,
          text,
          isSkipped,
          isEmpty,
          isDuplicateH1,
          isMissingH1,
          hasIssue,
          smartTargetLevel,
        };
      });
    } catch {
      return [];
    }
  }, [inputMode, rawHtml]);

  // Keep selected heading and target level synchronized cleanly
  useEffect(() => {
    if (documentHeadings.length === 0) {
      if (selectedHeadingIndex !== 0) setSelectedHeadingIndex(0);
      setSmartHeadingTargetLevel(1);
      return;
    }
    const clampedIdx = Math.min(Math.max(0, selectedHeadingIndex), documentHeadings.length - 1);
    const active = documentHeadings[clampedIdx];
    if (clampedIdx !== selectedHeadingIndex) {
      setSelectedHeadingIndex(clampedIdx);
    }
    if (active) {
      setSmartHeadingTargetLevel(active.smartTargetLevel);
    }
  }, [documentHeadings, selectedHeadingIndex]);

  // Auto-select the first problematic heading when document headings load or change
  useEffect(() => {
    if (documentHeadings.length === 0) return;
    const current = documentHeadings[selectedHeadingIndex];
    if (!current || !current.hasIssue) {
      const firstIssueIdx = documentHeadings.findIndex((h) => h.hasIssue);
      if (firstIssueIdx >= 0 && firstIssueIdx !== selectedHeadingIndex) {
        setSelectedHeadingIndex(firstIssueIdx);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentHeadings]);

  // One-click Smart Heading Fix directly from the PDF viewer toolbar (re-levels a single heading without opening modal)
  const handleSmartHeadingFix = async (overrideIndex?: number, overrideTargetLevel?: number) => {
    if (inputMode !== 'code' || isFixingSingleHeading) return;
    setIsFixingSingleHeading(true);
    setErrorMsg(null);

    try {
      const baseHtml = rawHtml || '<html><body><p>Content</p></body></html>';
      const isFullDocument = /<html[\s>]|<!doctype/i.test(baseHtml);
      const parser = new DOMParser();
      const doc = parser.parseFromString(baseHtml, 'text/html');
      const headingEls = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6'));

      let fromLevel = 0;
      let toLevel = 1;
      let headingText = 'Document Overview';

      if (headingEls.length === 0) {
        const h1 = doc.createElement('h1');
        headingText = options.metaTitle.trim() || doc.title?.trim() || 'Document Overview';
        h1.textContent = headingText;
        const container = doc.querySelector('main') || doc.body;
        container.insertBefore(h1, container.firstChild);
        fromLevel = 0;
        toLevel = 1;
      } else {
        const targetIdx = Math.min(
          Math.max(0, overrideIndex !== undefined ? overrideIndex : selectedHeadingIndex),
          headingEls.length - 1
        );
        const targetEl = headingEls[targetIdx];
        fromLevel = parseInt(targetEl.tagName.charAt(1), 10);
        const computedSummary = documentHeadings[targetIdx];
        toLevel = Math.min(
          6,
          Math.max(
            1,
            overrideTargetLevel !== undefined
              ? overrideTargetLevel
              : smartHeadingTargetLevel || computedSummary?.smartTargetLevel || Math.max(1, fromLevel - 1)
          )
        );
        if ((targetEl.textContent || '').trim().length === 0) {
          targetEl.textContent = `Section Heading ${targetIdx + 1}`;
        }
        headingText = (targetEl.textContent || '').trim() || `Section Heading ${targetIdx + 1}`;

        if (toLevel !== fromLevel) {
          const replacement = doc.createElement(`h${toLevel}`);
          Array.from(targetEl.attributes).forEach((attr) => replacement.setAttribute(attr.name, attr.value));
          while (targetEl.firstChild) {
            replacement.appendChild(targetEl.firstChild);
          }
          targetEl.parentNode?.replaceChild(replacement, targetEl);
        }
      }

      const needsFullDocSerialization =
        isFullDocument ||
        doc.documentElement.hasAttribute('lang') ||
        Boolean(doc.head && doc.head.children.length > 0);
      const nextHtml = needsFullDocSerialization
        ? `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`
        : doc.body.innerHTML;

      setRawHtml(nextHtml);
      setPreviewKey((k) => k + 1);

      // Determine next heading with an issue so repeated single-heading clicks flow naturally
      const updatedHeadings = Array.from(doc.querySelectorAll('h1, h2, h3, h4, h5, h6'));
      const hasH1Now = updatedHeadings.some((h) => h.tagName.toLowerCase() === 'h1');
      let seenH1Now = false;
      let prevLvlNow = 0;
      let nextIssueIdx = -1;
      updatedHeadings.forEach((el, idx) => {
        const lvl = parseInt(el.tagName.charAt(1), 10);
        const empty = (el.textContent || '').trim().length === 0;
        const missingH1 = idx === 0 && !hasH1Now;
        const dupH1 = lvl === 1 && seenH1Now;
        const skipped = prevLvlNow > 0 && lvl > prevLvlNow + 1;
        if (nextIssueIdx === -1 && (empty || missingH1 || dupH1 || skipped)) {
          nextIssueIdx = idx;
        }
        if (lvl === 1) seenH1Now = true;
        prevLvlNow = lvl;
      });
      if (nextIssueIdx !== -1) {
        setSelectedHeadingIndex(nextIssueIdx);
      }

      let refreshedPdf = false;
      if (lastResult) {
        const res = await fetch('/api/convert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            options: buildPayloadOptions(options),
            html: nextHtml,
          }),
        });
        if (res.ok) {
          const updatedPdf: ConvertResult = await res.json();
          setLastResult(updatedPdf);
          setSelectedPageNumber((pg) => Math.min(pg, Math.max(1, updatedPdf.pages)));
          refreshedPdf = true;
          fetchHistory();
        }
      }

      // Silently keep compliance badge fresh in background if previously audited (never opens modal)
      if (complianceAuditResult) {
        fetch('/api/audit-compliance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            options: buildPayloadOptions(options),
            fileName: lastResult?.fileName,
            html: nextHtml,
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((auditData) => {
            if (auditData) setComplianceAuditResult(auditData as ComplianceAuditResult);
          })
          .catch(() => {});
      }

      setSmartHeadingFixNotice({
        text: headingText,
        fromLevel: fromLevel || 1,
        toLevel,
        refreshedPdf,
      });
    } catch (err: any) {
      console.error('Smart Heading Fix error:', err);
      setErrorMsg(err?.message || 'Failed to apply Smart Heading Fix');
    } finally {
      setIsFixingSingleHeading(false);
    }
  };

  // Export PDF Metadata Structure (Headings, Bookmarks, Alt-Tags, WCAG Audit) as Sidecar JSON / XML
  const exportMetadataSidecar = async (overrideOptions?: ConversionOptions) => {
    const activeOpts = overrideOptions || options;
    setShowSidecarModal(true);
    setIsExportingSidecar(true);
    try {
      const bodyData: any = {
        options: buildPayloadOptions(activeOpts),
        fileName: lastResult?.fileName,
      };
      if (inputMode === 'upload' && uploadedFile) {
        bodyData.url = uploadedFile.previewUrl;
      } else if (inputMode === 'url') {
        bodyData.url = urlInput;
      } else if (inputMode === 'markdown') {
        bodyData.html = renderedMarkdownHtml || rawHtml || '<html><body><h1>Markdown Document</h1></body></html>';
      } else {
        bodyData.html = rawHtml || '<html><body><h1>Sample Document</h1><p>Content</p></body></html>';
      }

      const res = await fetch('/api/export-metadata-sidecar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate metadata sidecar');
      }
      setSidecarData(data as SidecarExportPayload);
    } catch (err: any) {
      console.error('Export metadata sidecar error:', err);
      setErrorMsg(err?.message || 'Failed to export metadata sidecar');
    } finally {
      setIsExportingSidecar(false);
    }
  };

  // Analyze rendered PDF preview & DOM geometry for Layout Optimizations
  const analyzePdfLayout = async (
    overrideOptions?: ConversionOptions,
    fileNameOverride?: string
  ) => {
    const activeOpts = overrideOptions || options;
    const activeFileName = fileNameOverride || lastResult?.fileName;
    setIsAnalyzingLayout(true);
    setLayoutAnalysisError(null);

    try {
      const bodyData: any = {
        options: buildPayloadOptions(activeOpts),
        fileName: activeFileName,
      };
      if (inputMode === 'upload' && uploadedFile) {
        bodyData.url = uploadedFile.previewUrl;
      } else if (inputMode === 'url') {
        bodyData.url = urlInput;
      } else if (inputMode === 'markdown') {
        bodyData.html = renderedMarkdownHtml || rawHtml;
      } else {
        bodyData.html = rawHtml;
      }

      const res = await fetch('/api/analyze-layout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Layout analysis failed');
      }
      setLayoutAnalysis(data as LayoutAnalysisResult);
    } catch (err: any) {
      console.error('Layout analysis error:', err);
      setLayoutAnalysisError(err?.message || 'Failed to analyze layout');
    } finally {
      setIsAnalyzingLayout(false);
    }
  };

  // Apply a layout optimization patch cleanly onto a ConversionOptions snapshot
  const applyOptimizationPatchToOptions = (
    baseOpts: ConversionOptions,
    suggestion: LayoutOptimizationSuggestion
  ): ConversionOptions => {
    const next: ConversionOptions = {
      ...baseOpts,
      pageRangeRules: [...baseOpts.pageRangeRules],
    };

    const act = suggestion.action;
    if (act.type === 'page_range_rule' && act.rule) {
      const targetPages = act.rule.pages.trim();
      const targetAction = act.rule.action;
      // Avoid duplicate identical rule; replace conflicting orientation rule on same page
      const filtered = next.pageRangeRules.filter(
        (r) =>
          !(
            r.pages.trim() === targetPages &&
            (r.action === targetAction ||
              ((targetAction === 'landscape' || targetAction === 'portrait') &&
                (r.action === 'landscape' || r.action === 'portrait')))
          )
      );
      filtered.push({
        id: `opt-rule-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        enabled: true,
        pages: targetPages,
        action: targetAction,
      });
      next.pageRangeRules = filtered;
    } else if (act.type === 'custom_css' && act.cssSnippet) {
      const existing = next.customCss ? next.customCss.trimEnd() : '';
      if (!existing.includes(act.cssSnippet)) {
        next.customCss = existing ? `${existing}\n\n${act.cssSnippet}` : act.cssSnippet;
      }
    } else if (act.type === 'update_options' && act.optionPatch) {
      if (act.optionPatch.orientation) next.orientation = act.optionPatch.orientation;
      if (act.optionPatch.marginPreset) next.marginPreset = act.optionPatch.marginPreset;
      if (typeof act.optionPatch.scale === 'number') next.scale = act.optionPatch.scale;
    }

    return next;
  };

  const applyLayoutOptimization = async (suggestion: LayoutOptimizationSuggestion) => {
    setIsApplyingOptimization(true);
    setApplyingOptimizationId(suggestion.id);
    setLayoutAnalysisError(null);
    try {
      const nextOptions = applyOptimizationPatchToOptions(options, suggestion);
      setOptions(nextOptions);
      setLayoutOptimizationNotice(`Applied: ${suggestion.title}`);
      await executeConversion('convert', nextOptions, {
        keepOptimizationNotice: true,
        preservePageNumber: suggestion.pageNumber,
      });
    } catch (err: any) {
      setLayoutAnalysisError(err?.message || 'Failed to apply layout optimization');
    } finally {
      setIsApplyingOptimization(false);
      setApplyingOptimizationId(null);
    }
  };

  const applyAllLayoutOptimizations = async () => {
    const items = layoutAnalysis?.suggestions || [];
    if (items.length === 0) return;
    setIsApplyingOptimization(true);
    setApplyingOptimizationId('__all__');
    setLayoutAnalysisError(null);
    try {
      let nextOptions = options;
      for (const item of items) {
        nextOptions = applyOptimizationPatchToOptions(nextOptions, item);
      }
      setOptions(nextOptions);
      setLayoutOptimizationNotice(`Applied ${items.length} layout optimization${items.length === 1 ? '' : 's'}!`);
      await executeConversion('convert', nextOptions, { keepOptimizationNotice: true });
    } catch (err: any) {
      setLayoutAnalysisError(err?.message || 'Failed to apply layout optimizations');
    } finally {
      setIsApplyingOptimization(false);
      setApplyingOptimizationId(null);
    }
  };

  // Trigger PDF Generation
  const executeConversion = async (
    mode: 'convert' | 'print',
    overrideOptions?: ConversionOptions,
    extra?: { keepOptimizationNotice?: boolean; preservePageNumber?: number }
  ) => {
    const activeOpts = overrideOptions || options;
    setErrorMsg(null);
    setIsConverting(true);
    setConvertStep(mode === 'print' ? 'Emulating browser print dialog...' : 'Initializing rendering engine...');
    if (!extra?.keepOptimizationNotice) {
      setLayoutOptimizationNotice(null);
    }

    try {
      const activePresetObj = exportPresets.find((p) => p.id === activePresetId);
      const docTitleGuess =
        activeOpts.metaTitle.trim() ||
        extractDocumentTitleFromHtml(rawHtml) ||
        uploadedFile?.fileName?.replace(/\.(html|htm|zip)$/i, '') ||
        'document';
      const resolvedOutName = filenamePattern.trim()
        ? resolveFilenamePatternClient(filenamePattern, {
            title: docTitleGuess,
            preset: activePresetObj?.name,
            index: historyList.length + 1,
          })
        : undefined;

      const activeThemeCss = activePrintThemeCss;
      const payloadOptions = {
        ...buildPayloadOptions(activeOpts),
        css: [activeThemeCss, activeOpts.customCss].filter(Boolean).join('\n\n'),
        ...(resolvedOutName ? { outputFileName: resolvedOutName } : {}),
      };

      let bodyData: any = { options: payloadOptions };
      let endpoint = mode === 'print' ? '/api/print-pdf' : '/api/convert';

      if (inputMode === 'upload' && uploadedFile) {
        bodyData.url = uploadedFile.previewUrl;
      } else if (inputMode === 'url') {
        bodyData.url = urlInput;
      } else if (inputMode === 'slides') {
        bodyData.html = compiledSlidesHtml || hydratedPreviewHtml || rawHtml;
        if (!payloadOptions.pageSize || payloadOptions.pageSize === 'A4') {
          payloadOptions.orientation = 'landscape';
        }
      } else if (inputMode === 'markdown') {
        endpoint = '/api/convert-markdown';
        bodyData = {
          markdown: applyInlineVariables(markdownCode, inlineVariables),
          theme: markdownTheme,
          options: payloadOptions,
          outputFileName: resolvedOutName,
        };
      } else {
        bodyData.html = applyInlineVariables(rawHtml, inlineVariables);
      }

      setConvertStep('Waiting for webfonts and networkidle...');

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyData),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Conversion failed' }));
        throw new Error(err.error || 'Conversion failed');
      }

      setConvertStep('Rendering high-fidelity vector pages...');
      const result: ConvertResult = await res.json();
      setLastResult(result);
      const targetPage =
        extra?.preservePageNumber && extra.preservePageNumber <= result.pages
          ? extra.preservePageNumber
          : 1;
      setSelectedPageNumber(targetPage);
      setPdfAnnotations([]);
      setPdfOverlays([]);
      setBakedPdfNotice(null);
      setPreviewTab('pdf');
      fetchHistory();
      if (inputMode === 'code' || inputMode === 'markdown') {
        const activeSrc = inputMode === 'markdown' ? markdownCode : rawHtml;
        if (activeSrc && activeSrc !== documentVersions[0]?.content) {
          const nextRev = createRevisionEntry(
            `Rendered: ${result.fileName}`,
            inputMode === 'markdown' ? 'markdown' : 'code',
            activeSrc,
            options.customCss || ''
          );
          setDocumentVersions((prev) => {
            const nextList = [nextRev, ...prev].slice(0, 40);
            saveVersionTimeline(nextList);
            return nextList;
          });
        }
      }
      pushActionToast({
        variant: 'success',
        title: mode === 'print' ? 'Print PDF Rendered' : 'PDF Generated',
        message: `${result.fileName} (${result.pages}p · ${(result.fileSize / 1024).toFixed(1)} KB)`,
        actionLabel: 'Open PDF',
        actionIcon: 'open',
        onAction: () => {
          setLastResult(result);
          setPreviewTab('pdf');
        },
      });
      // Auto-analyze PDF layout in background so optimization badge & suggestions stay fresh
      analyzePdfLayout(activeOpts, result.fileName).catch(() => {});
    } catch (err: any) {
      console.error('Conversion failed:', err);
      setErrorMsg(err.message || 'Conversion failed');
    } finally {
      setIsConverting(false);
      setConvertStep('');
    }
  };

  // AI Print Optimizer
  const handleAiOptimize = async () => {
    setIsOptimizingAi(true);
    setErrorMsg(null);
    try {
      const content =
        inputMode === 'code'
          ? rawHtml
          : uploadedFile
          ? rawHtml || '<div class="page">Document</div>'
          : `<html><body><h1>Web Page Preview</h1><p>${urlInput}</p></body></html>`;

      const res = await fetch('/api/ai/optimize-css', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ html: content }),
      });

      if (!res.ok) {
        throw new Error('AI optimization failed');
      }

      const data = await res.json();
      setOptions((prev) => ({
        ...prev,
        customCss: prev.customCss ? `${prev.customCss}\n\n${data.css}` : data.css,
      }));
      setAiSuggestions({
        summary: data.summary,
        explanations: data.explanations,
      });
      setOpenSection('css');
    } catch (err: any) {
      setErrorMsg(err.message || 'AI Print Optimization failed');
    } finally {
      setIsOptimizingAi(false);
    }
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API unavailable');
      }
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2500);
  };

  // Determine iframe source
  const getIframeSrc = () => {
    if (inputMode === 'upload' && uploadedFile) {
      return `${uploadedFile.previewUrl}?v=${previewKey}`;
    }
    return null;
  };

  // Watermark Live Preview overlay
  const renderWatermarkOverlay = () => {
    if (!options.watermarkEnabled) return null;

    const zIndexVal = options.watermarkZIndex === 'back' ? 5 : 30;
    const posX = `${options.watermarkX}${options.watermarkUnit}`;
    const posY = `${options.watermarkY}${options.watermarkUnit}`;

    return (
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: zIndexVal,
          overflow: 'hidden',
          display: options.watermarkLayout === 'absolute' ? 'block' : 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {options.watermarkLayout === 'tiled' ? (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gridTemplateRows: 'repeat(4, 1fr)',
              width: '180%',
              height: '180%',
              gap: '60px',
              alignItems: 'center',
              justifyItems: 'center',
              opacity: options.watermarkOpacity,
              transform: `rotate(${options.watermarkRotation}deg)`,
              userSelect: 'none',
            }}
          >
            {Array.from({ length: 16 }).map((_, i) =>
              options.watermarkType === 'image' && options.watermarkImageUrl ? (
                <img
                  key={i}
                  src={options.watermarkImageUrl}
                  alt="Watermark"
                  style={{
                    width: `${Math.round(options.watermarkImageWidth * 0.55)}px`,
                    maxWidth: '100%',
                    objectFit: 'contain',
                  }}
                />
              ) : (
                <div
                  key={i}
                  style={{
                    fontSize: `${Math.round(options.watermarkFontSize * 0.5)}px`,
                    fontFamily: 'sans-serif',
                    fontWeight: 800,
                    letterSpacing: '3px',
                    color: options.watermarkColor,
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {options.watermarkText || 'CONFIDENTIAL'}
                </div>
              )
            )}
          </div>
        ) : options.watermarkLayout === 'absolute' ? (
          <div
            style={{
              position: 'absolute',
              left: posX,
              top: posY,
              opacity: options.watermarkOpacity,
              transform: `rotate(${options.watermarkRotation}deg)`,
              transformOrigin: 'center center',
              userSelect: 'none',
              display: 'inline-block',
            }}
          >
            {options.watermarkType === 'image' && options.watermarkImageUrl ? (
              <img
                src={options.watermarkImageUrl}
                alt="Watermark"
                style={{
                  width: `${options.watermarkImageWidth}px`,
                  maxWidth: '100%',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            ) : (
              <div
                style={{
                  fontSize: `${options.watermarkFontSize}px`,
                  fontFamily: 'sans-serif',
                  fontWeight: 800,
                  letterSpacing: '4px',
                  color: options.watermarkColor,
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                  border: `3px solid ${options.watermarkColor}`,
                  padding: '6px 20px',
                  borderRadius: '6px',
                }}
              >
                {options.watermarkText || 'STAMP'}
              </div>
            )}
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: options.watermarkOpacity,
              transform: `rotate(${options.watermarkRotation}deg)`,
              userSelect: 'none',
            }}
          >
            {options.watermarkType === 'image' && options.watermarkImageUrl ? (
              <img
                src={options.watermarkImageUrl}
                alt="Watermark"
                style={{
                  width: `${options.watermarkImageWidth}px`,
                  maxWidth: '85%',
                  objectFit: 'contain',
                }}
              />
            ) : (
              <div
                style={{
                  fontSize: `${options.watermarkFontSize}px`,
                  fontFamily: 'sans-serif',
                  fontWeight: 800,
                  letterSpacing: '6px',
                  color: options.watermarkColor,
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                  border: `4px solid ${options.watermarkColor}`,
                  padding: '8px 28px',
                  borderRadius: '8px',
                }}
              >
                {options.watermarkText || 'CONFIDENTIAL'}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // Smart Find / Replace & {{Variable}} Refactoring helpers
  const activeEditorSource = inputMode === 'markdown' ? markdownCode : rawHtml;
  const setActiveEditorSource = (next: string) => {
    if (inputMode === 'markdown') {
      setMarkdownCode(next);
    } else {
      userEditedDraftRef.current = true;
      setRawHtml(next);
    }
    setPreviewKey((k) => k + 1);
  };

  const findMatchesList = useMemo(() => {
    if (!findQuery) return [] as Array<{ start: number; end: number }>;
    const results: Array<{ start: number; end: number }> = [];
    try {
      const flags = findCaseSensitive ? 'g' : 'gi';
      const pattern = findRegex
        ? findQuery
        : findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(pattern, flags);
      let m: RegExpExecArray | null;
      while ((m = rx.exec(activeEditorSource)) !== null) {
        if (m[0].length === 0) {
          rx.lastIndex++;
          continue;
        }
        results.push({ start: m.index, end: m.index + m[0].length });
        if (results.length >= 500) break;
      }
    } catch {
      return [];
    }
    return results;
  }, [activeEditorSource, findQuery, findRegex, findCaseSensitive]);

  const jumpToFindMatch = (idx: number) => {
    if (findMatchesList.length === 0 || !codeTextareaRef.current) return;
    const norm = ((idx % findMatchesList.length) + findMatchesList.length) % findMatchesList.length;
    setActiveFindMatchIdx(norm);
    const match = findMatchesList[norm];
    const ta = codeTextareaRef.current;
    ta.focus();
    ta.setSelectionRange(match.start, match.end);
    updateEditorCursorPos(ta);
  };

  const handleReplaceSingleMatch = () => {
    if (findMatchesList.length === 0) return;
    const norm = ((activeFindMatchIdx % findMatchesList.length) + findMatchesList.length) % findMatchesList.length;
    const match = findMatchesList[norm];
    const next =
      activeEditorSource.slice(0, match.start) +
      replaceQuery +
      activeEditorSource.slice(match.end);
    setActiveEditorSource(next);
  };

  const handleReplaceAllMatches = () => {
    if (!findQuery || findMatchesList.length === 0) return;
    try {
      const flags = findCaseSensitive ? 'g' : 'gi';
      const pattern = findRegex
        ? findQuery
        : findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(pattern, flags);
      const count = findMatchesList.length;
      setActiveEditorSource(activeEditorSource.replace(rx, replaceQuery));
      pushActionToast({
        variant: 'success',
        title: 'Replaced All Occurrences',
        message: `Updated ${count} match(es) in ${inputMode === 'markdown' ? 'Markdown' : 'HTML'} source.`,
      });
    } catch {
      // invalid regex guard
    }
  };

  const handleRefactorSelectionToVariable = () => {
    const literal = (findQuery || editorSelection?.text || '').trim();
    if (!literal) return;
    const rawCandidate = replaceQuery.trim() || literal.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
    const varName = (rawCandidate || 'extracted_var').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 32) || 'extracted_var';
    const token = `{{${varName}}}`;
    const escaped = literal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const rx = new RegExp(escaped, findCaseSensitive ? 'g' : 'gi');
    const next = activeEditorSource.replace(rx, token);
    setActiveEditorSource(next);
    setInlineVariables((prev) => ({ ...prev, [varName]: literal }));
    setFindQuery('');
    setReplaceQuery('');
    pushActionToast({
      variant: 'success',
      title: `Refactored to ${token}`,
      message: `Replaced occurrences and seeded "${varName}" = "${literal.slice(0, 32)}".`,
    });
  };

  const handleOptimizeAndEmbedImages = async (files: FileList | File[]) => {
    const imgFiles = Array.from(files).filter((f) => f.type.startsWith('image/') && !f.name.toLowerCase().endsWith('.svg'));
    const svgFiles = Array.from(files).filter((f) => f.name.toLowerCase().endsWith('.svg'));
    if (svgFiles.length > 0) {
      handleEmbedImageFilesInEditor(svgFiles);
    }
    if (imgFiles.length === 0) return;
    setIsOptimizingImage(true);
    try {
      for (const file of imgFiles) {
        const res = await optimizeImageFileForPrint(file, {
          maxWidthPx: imageOptimizeMaxWidth,
          quality: 0.86,
          targetShader: options.printImageShader || 'none',
        });
        const altName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        const snippet =
          inputMode === 'markdown'
            ? `\n![${altName} (${res.width}x${res.height})](${res.dataUrl})\n`
            : `\n<figure style="margin:12px 0;break-inside:avoid;"><img src="${res.dataUrl}" alt="${altName}" style="max-width:100%;height:auto;border-radius:6px;" /><figcaption style="font-size:10px;color:#64748b;margin-top:4px;">${altName} · ${res.width}×${res.height}px Print-Optimized</figcaption></figure>\n`;
        insertTextAtCursor(snippet);
        pushActionToast({
          variant: 'success',
          title: '300-DPI Print Image Optimized',
          message: `${file.name}: ${(res.originalBytes / 1024).toFixed(1)}KB → ${(res.optimizedBytes / 1024).toFixed(1)}KB (${res.savingsPercent}% saved)`,
        });
      }
    } catch (err: any) {
      pushActionToast({
        variant: 'error',
        title: 'Image Optimization Failed',
        message: err?.message || 'Unable to process clipboard/selected image.',
      });
    } finally {
      setIsOptimizingImage(false);
    }
  };

  const handleJumpToOutlineNode = (node: ReturnType<typeof extractDomOutlineNodes>[number]) => {
    if (node.kind === 'variable' && node.varName) {
      const varInput = document.querySelector(`[data-testid="inline-var-input-${node.varName}"]`) as HTMLInputElement | null;
      if (varInput) {
        varInput.focus();
        varInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
    }
    const ta = codeTextareaRef.current;
    if (ta) {
      ta.focus();
      ta.setSelectionRange(node.offset, node.offset + Math.min(node.label.length, 28));
      updateEditorCursorPos(ta);
      const totalLines = Math.max(1, activeEditorSource.split('\n').length);
      ta.scrollTop = Math.max(0, ((node.line - 2) / totalLines) * ta.scrollHeight);
    }
    const iframeEl = previewTab === 'print' ? printPreviewIframeRef.current : screenPreviewIframeRef.current;
    if (iframeEl?.contentWindow) {
      try {
        iframeEl.contentWindow.postMessage(
          { type: 'STUDIO_SCROLL_TO_NODE', text: node.label },
          '*'
        );
      } catch {
        // ignore cross-origin
      }
    }
  };

  const cyclePaperStock = () => {
    const order: Array<'pure-white' | 'warm-ivory' | 'recycled-matte' | 'blueprint'> = [
      'pure-white',
      'warm-ivory',
      'recycled-matte',
      'blueprint',
    ];
    const next = order[(order.indexOf(paperStock) + 1) % order.length];
    setPaperStock(next);
  };

  return (
    <div
      data-studio-theme={studioTheme}
      data-workspace-layout={workspaceLayout}
      data-ui-density={uiDensity}
      className="studio-shell flex flex-col h-screen w-screen overflow-hidden bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors"
    >
      {/* ── Top Header ────────────────────────────────────────────── */}
      <header className="studio-surface studio-border h-14 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/90 px-3 flex items-center justify-between gap-2 shrink-0 z-20 backdrop-blur">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 shrink-0">
            <Printer className="w-4 h-4 text-white" />
          </div>
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white">HTML2PDF Studio</span>
            <span className="text-[10px] bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400 font-medium px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-500/30 tabular-nums">
              v1.0.0
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Status Indicators */}
          <div className="hidden 2xl:flex items-center gap-2 text-xs bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700/60 whitespace-nowrap shrink-0">
            <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-emerald-400 animate-pulse" />
              Chromium Ready
            </span>
            <span className="text-slate-300 dark:text-slate-600">|</span>
            <span className="text-indigo-700 dark:text-indigo-400 flex items-center gap-1">
              <Terminal className="w-3 h-3" />
              MCP: <code className="text-slate-700 dark:text-slate-300">/mcp</code>
            </span>
            {serverHealth?.hasGeminiApiKey && (
              <>
                <span className="text-slate-300 dark:text-slate-600">|</span>
                <span className="text-amber-700 dark:text-amber-300 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" />
                  Gemini AI
                </span>
              </>
            )}
          </div>

          {/* 5 Curated Studio Themes + Quick Light/Dark Toggle */}
          <div className="flex items-center gap-1 shrink-0">
            <select
              data-testid="studio-theme-select"
              value={studioTheme}
              onChange={(e) => setStudioTheme(e.target.value as StudioUiTheme)}
              title="Switch Studio UI Color Theme"
              className="px-2 py-1.5 text-xs font-medium rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 max-w-[132px] truncate shrink-0 cursor-pointer"
            >
              {STUDIO_UI_THEMES.map((t) => (
                <option key={t.id} value={t.id}>
                  Theme: {t.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              data-testid="theme-toggle-btn"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-pressed={theme === 'light'}
              aria-label={theme === 'dark' ? 'Switch to high-visibility light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to high-visibility light mode' : 'Switch to dark mode'}
              className="flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span className="hidden xl:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-600" />
                  <span className="hidden xl:inline">Dark</span>
                </>
              )}
            </button>
          </div>

          {/* 14-Mode Workspace Layout Switcher (Alt+1..0, -, =, [, ]) */}
          <select
            data-testid="workspace-layout-select"
            value={workspaceLayout}
            onChange={(e) => selectWorkspaceLayout(e.target.value as WorkspaceLayoutMode)}
            title="Switch Workspace Layout Mode (14 layouts: Alt+1..0, -, =, [, ])"
            className="px-2 py-1.5 text-xs font-medium rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 max-w-[132px] truncate shrink-0 cursor-pointer"
          >
            {WORKSPACE_LAYOUT_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                Layout: {m.label}
              </option>
            ))}
          </select>

          {/* Dedicated Studio Settings Tab Button (Phase 10 Task E4) */}
          <button
            type="button"
            data-testid="studio-settings-tab-btn"
            aria-pressed={showStudioSettingsTab}
            onClick={() => setShowStudioSettingsTab((v) => !v)}
            title="Open Studio Settings Tab (Alt+S)"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition whitespace-nowrap shrink-0 ${
              showStudioSettingsTab
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
            }`}
          >
            <Settings className="w-3.5 h-3.5 shrink-0" />
            <span>Settings</span>
          </button>

          {/* WCAG Compliance Audit Button */}
          <button
            type="button"
            data-testid="header-compliance-audit-btn"
            onClick={() => runComplianceAudit()}
            className="flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-600/20 dark:hover:bg-emerald-600/30 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 transition whitespace-nowrap shrink-0 tabular-nums"
            title="Scan document headings, alt-tags, and reading order against WCAG 2.1 AA & PDF/UA standards"
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>
              Compliance{complianceAuditResult ? ` (${complianceAuditResult.score}%)` : ''}
            </span>
          </button>

          {/* Export Metadata Sidecar (JSON / XML / CSV) Button */}
          <button
            type="button"
            data-testid="header-export-sidecar-btn"
            onClick={() => exportMetadataSidecar()}
            className="flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-blue-600/20 dark:hover:bg-blue-600/30 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-500/30 transition whitespace-nowrap shrink-0"
            title="Export PDF metadata structure (headings, bookmarks, alt-tags) as a sidecar JSON, XML, or CSV file for external audit reporting"
          >
            <FileJson className="w-3.5 h-3.5 shrink-0" />
            <span>Sidecar</span>
          </button>

          {/* Workspace Export Profile Switcher */}
          <select
            data-testid="header-profile-switcher"
            value={activePresetId || ''}
            onChange={(e) => handleSwitchExportProfile(e.target.value)}
            title="Quick-switch saved workspace export profile (A4, Letter, etc.)"
            className="px-2 py-1.5 text-xs font-medium rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 max-w-[138px] truncate shrink-0 cursor-pointer"
          >
            <option value="">Profile: Custom</option>
            {exportPresets.map((p) => (
              <option key={p.id} value={p.id}>
                Profile: {p.name}
              </option>
            ))}
          </select>

          {/* Command Palette Trigger */}
          <button
            type="button"
            data-testid="header-command-palette-btn"
            onClick={() => setShowCommandPalette(true)}
            className="flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition whitespace-nowrap shrink-0"
            title="Open Command Palette (Cmd+K / Ctrl+K)"
          >
            <Command className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-blue-400" />
            <span className="hidden 2xl:inline">Commands</span>
            <kbd className="text-[10px] font-mono px-1 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400">
              ⌘K
            </kbd>
          </button>

          {/* Keyboard Shortcuts Cheat-Sheet & Mapper Trigger */}
          <button
            type="button"
            data-testid="header-shortcuts-btn"
            onClick={() => setShowShortcutsModal(true)}
            className="flex items-center justify-center w-8 h-8 text-xs font-semibold rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition shrink-0"
            title="Keyboard Shortcut Cheat-Sheet & Mapper (?)"
            aria-label="Keyboard Shortcuts"
          >
            <Keyboard className="w-3.5 h-3.5" />
          </button>

          {/* PDF Power-Tools Dropdown */}
          <div ref={toolsDropdownRef} className="relative shrink-0">
            <button
              type="button"
              data-testid="header-pdf-tools-btn"
              aria-expanded={showToolsMenu}
              aria-haspopup="menu"
              onClick={() => setShowToolsMenu((open) => !open)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white border border-slate-900 dark:border-slate-700 transition whitespace-nowrap shrink-0"
            >
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              <span>PDF Tools</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showToolsMenu ? 'rotate-180' : ''}`} />
            </button>

            {showToolsMenu && (
              <div
                role="menu"
                data-testid="header-pdf-tools-menu"
                className="absolute right-0 mt-2 w-96 max-h-[78vh] overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-2 z-50 space-y-2"
              >
                <div className="px-2 py-1.5 border-b border-slate-100 dark:border-slate-800 text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center justify-between">
                  <span>Post-Processing Studio</span>
                  <span className="truncate max-w-[160px] font-mono">
                    {lastResult ? lastResult.fileName : `${historyList.length} in History`}
                  </span>
                </div>

                {[
                  {
                    section: 'Author & Forms',
                    items: [
                      {
                        id: 'signature' as const,
                        testId: 'tool-menu-signature',
                        title: 'Drawn Signature & Stamp Pad',
                        desc: 'Draw, type, or stamp reusable signatures onto PDF pages',
                        icon: PenTool,
                        color: 'text-violet-600 dark:text-violet-400',
                      },
                      {
                        id: 'acroform' as const,
                        testId: 'tool-menu-acroform',
                        title: 'Interactive AcroForm Field Builder',
                        desc: 'Insert fillable text fields, checkboxes, dropdowns & radios',
                        icon: FormInput,
                        color: 'text-sky-600 dark:text-sky-400',
                      },
                      {
                        id: 'outline' as const,
                        testId: 'tool-menu-outline',
                        title: 'Bookmark Outline & TOC Builder',
                        desc: 'Build sidebar PDF bookmarks + clickable TOC cover page',
                        icon: Bookmark,
                        color: 'text-blue-600 dark:text-blue-400',
                      },
                      {
                        id: 'ocr' as const,
                        testId: 'tool-menu-ocr',
                        title: 'Searchable OCR Text Layer',
                        desc: 'Run local Tesseract OCR to inject selectable text over scans',
                        icon: ScanText,
                        color: 'text-cyan-600 dark:text-cyan-400',
                      },
                      {
                        id: 'organize' as const,
                        testId: 'tool-menu-organize',
                        title: 'Full-Screen Thumbnail Organizer',
                        desc: 'Reorder, rotate 90°, duplicate, or remove pages in grid view',
                        icon: LayoutGrid,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'accessibility' as const,
                        testId: 'tool-menu-accessibility',
                        title: 'Accessibility Reading-Order & Alt-Text',
                        desc: 'Remediate PDF/UA structure tree, reading order & figure alt-text',
                        icon: Accessibility,
                        color: 'text-teal-600 dark:text-teal-400',
                      },
                      {
                        id: 'vectorstamp' as const,
                        testId: 'tool-menu-vectorstamp',
                        title: 'Vector Rubber Stamp & Dynamic Seal',
                        desc: 'Stamp circular/rect seals with {{date}}, {{doc_hash}} & Code128',
                        icon: Stamp,
                        color: 'text-rose-600 dark:text-rose-400',
                      },
                      {
                        id: 'acroform-design' as const,
                        testId: 'tool-menu-acroform-design',
                        title: 'Visual AcroForm Field Designer',
                        desc: 'Click & place fillable text, checkbox, date & signature widgets',
                        icon: FormInput,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'clickable-toc' as const,
                        testId: 'tool-menu-clickable-toc',
                        title: 'Clickable Table of Contents Injector',
                        desc: 'Scan headings to inject a hyperlinked TOC page & PDF outline',
                        icon: ListTree,
                        color: 'text-blue-600 dark:text-blue-400',
                      },
                      {
                        id: 'cover-slipsheet' as const,
                        testId: 'tool-menu-cover-slipsheet',
                        title: 'Executive Cover Page & Slip-Sheet Studio',
                        desc: 'Prepend executive cover pages & section slip-sheets with numbering',
                        icon: BookMarked,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'executive-briefing' as const,
                        testId: 'tool-menu-executive-briefing',
                        title: 'Executive Briefing & Abstract Page',
                        desc: 'Extract metrics & takeaways into a crisp prepended board briefing sheet',
                        icon: FileText,
                        color: 'text-blue-600 dark:text-blue-400',
                      },
                      {
                        id: 'academic-citations' as const,
                        testId: 'tool-menu-academic-citations',
                        title: 'Academic Citation & Footnote Engine',
                        desc: 'Compile BibTeX/CSL-JSON citations in IEEE, APA 7th, or Bluebook format',
                        icon: BookOpen,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'pdf-bookmarks' as const,
                        testId: 'tool-menu-pdf-bookmarks',
                        title: 'Interactive PDF Bookmarks & Destinations',
                        desc: 'Build hierarchical /Outlines tree, named destinations & /GoTo links',
                        icon: Bookmark,
                        color: 'text-blue-600 dark:text-blue-400',
                      },
                    ],
                  },
                  {
                    section: 'Data, Print & Containers',
                    items: [
                      {
                        id: 'mailmerge' as const,
                        testId: 'tool-menu-mailmerge',
                        title: 'Mail-Merge & CSV/JSON Binder',
                        desc: 'Generate combined or per-row PDFs from CSV/JSON datasets',
                        icon: Database,
                        color: 'text-blue-600 dark:text-blue-400',
                      },
                      {
                        id: 'mail-merge-p6' as const,
                        testId: 'tool-menu-mail-merge-p6',
                        title: 'CSV/JSON Variable Mail-Merge (ZIP/Batch)',
                        desc: 'Substitute {{vars}} across datasets into combined, per-row or ZIP',
                        icon: FileSpreadsheet,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'facturx' as const,
                        testId: 'tool-menu-facturx',
                        title: 'ZUGFeRD / Factur-X E-Invoice',
                        desc: 'Embed EN16931 CII factur-x.xml & XMP into invoice PDFs',
                        icon: Receipt,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'extract-tables' as const,
                        testId: 'tool-menu-extract-tables',
                        title: 'Structured Table & Invoice Extractor',
                        desc: 'Extract multi-column CSV/Markdown tables & invoice metadata',
                        icon: Table2,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'pdflinks' as const,
                        testId: 'tool-menu-pdflinks',
                        title: 'PDF Link Checker & Hotspot Builder',
                        desc: 'Inspect links, batch-rewrite URLs & draw clickable hotspots',
                        icon: Link2,
                        color: 'text-blue-600 dark:text-blue-400',
                      },
                      {
                        id: 'pdfreflow' as const,
                        testId: 'tool-menu-pdfreflow',
                        title: 'PDF to Reflowed HTML5 & Markdown',
                        desc: 'Export PDF pages into clean responsive HTML5 or Markdown',
                        icon: FileCode2,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'preflight' as const,
                        testId: 'tool-menu-preflight',
                        title: 'Print Preflight & Font/DPI Inspector',
                        desc: 'Audit font embedding, image DPI, bleed boxes & size savings',
                        icon: PrinterCheck,
                        color: 'text-cyan-600 dark:text-cyan-400',
                      },
                      {
                        id: 'colorconvert' as const,
                        testId: 'tool-menu-colorconvert',
                        title: 'CMYK & Grayscale Color Converter',
                        desc: 'Convert RGB PDFs to CMYK prepress or Grayscale print stock',
                        icon: Palette,
                        color: 'text-fuchsia-600 dark:text-fuchsia-400',
                      },
                      {
                        id: 'booklet' as const,
                        testId: 'tool-menu-booklet',
                        title: 'Booklet Cover & Spine Calculator',
                        desc: 'Compute spine mm from page count & caliper; render wrap cover',
                        icon: BookCopy,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'attachments' as const,
                        testId: 'tool-menu-attachments',
                        title: 'PDF Embedded File Attachments',
                        desc: 'Bundle CSV/JSON/HTML payloads or extract /EmbeddedFiles',
                        icon: Paperclip,
                        color: 'text-amber-600 dark:text-amber-400',
                      },
                      {
                        id: 'graphics-studio' as const,
                        testId: 'tool-menu-graphics-studio',
                        title: 'Guilloche, SVG Charts, Callouts & Frame Studio',
                        desc: 'Vector rosettes, data cards, leader-line callouts, shaders & borders',
                        icon: Palette,
                        color: 'text-violet-600 dark:text-violet-400',
                      },
                    ],
                  },
                  {
                    section: 'Protect & Verify',
                    items: [
                      {
                        id: 'certsign' as const,
                        testId: 'tool-menu-certsign',
                        title: 'Digital Certificate (X.509 / RSA-SHA256)',
                        desc: 'Sign PDFs with X.509 cryptographic signature seals & verify',
                        icon: ShieldCheck,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'x509-signature' as const,
                        testId: 'tool-menu-x509-signature',
                        title: 'X.509 Digital Signature & Inspect',
                        desc: 'Sign PDFs with X.509 certificate seals & inspect tamper state',
                        icon: ShieldCheck,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'contract-clause-matrix' as const,
                        testId: 'tool-menu-contract-clause-matrix',
                        title: 'Contract Clause Library & Risk Matrix',
                        desc: 'Assemble 8-clause agreements with posture-aware risk scoring',
                        icon: Scale,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'scientific-formula-sheet' as const,
                        testId: 'tool-menu-scientific-formula-sheet',
                        title: 'Scientific Formula Sheet Compiler',
                        desc: 'Compile multi-column STEM sheets with SVG plots & constants',
                        icon: Calculator,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'pdfa3-efiling' as const,
                        testId: 'tool-menu-pdfa3-efiling',
                        title: 'PDF/A-3u E-Filing Packager',
                        desc: 'Embed UBL XML + JSON payloads in a PDF/A-3u hybrid archive',
                        icon: Archive,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'multilingual-typesetter' as const,
                        testId: 'tool-menu-multilingual-typesetter',
                        title: 'Multilingual Bi-Directional Typesetter',
                        desc: 'Typeset mixed LTR/RTL and CJK with ruby, bidi isolation & vertical mode',
                        icon: Languages,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'presentation-handout' as const,
                        testId: 'tool-menu-presentation-handout',
                        title: 'Presentation Handout & Speaker Notes Studio',
                        desc: 'Impose slide decks into 3-up ruled notes, 2-up scripts & 4-up grids',
                        icon: Presentation,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'geospatial-map-grid' as const,
                        testId: 'tool-menu-geospatial-map-grid',
                        title: 'Geospatial Map Scale & Coordinate Grid Studio',
                        desc: 'Stamp UTM/Lat-Lon graticules, north arrows & scale bars onto site plans',
                        icon: Globe,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'bulk-regex-replace' as const,
                        testId: 'tool-menu-bulk-regex-replace',
                        title: 'Bulk Regex Find-and-Replace Studio',
                        desc: 'Ordered multi-rule regex transforms with presets, snippets & PDF compile',
                        icon: Replace,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'pdf-table-extractor' as const,
                        testId: 'tool-menu-table-extractor',
                        title: 'PDF Table-to-CSV/JSON Extractor',
                        desc: 'Structured tables into JSON records, CSV, Markdown & column stats',
                        icon: Table2,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'a11y-tag-remediator' as const,
                        testId: 'tool-menu-a11y-remediator',
                        title: 'Accessibility Tag Remediator',
                        desc: 'Auto-fix alt text, SVG ARIA, th scope, heading order, lang & title',
                        icon: Accessibility,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'icc-gamut-analyzer' as const,
                        testId: 'tool-menu-icc-gamut',
                        title: 'ICC Gamut Warning Analyzer',
                        desc: 'Out-of-gamut sRGB vs press ICC profiles with safe-hex fixes',
                        icon: Palette,
                        color: 'text-fuchsia-600 dark:text-fuchsia-400',
                      },
                      {
                        id: 'merkle-page-verifier' as const,
                        testId: 'tool-menu-merkle-verifier',
                        title: 'Merkle-Tree Page Verifier',
                        desc: 'Per-page SHA-256 Merkle tree with single-page inclusion proofs',
                        icon: ShieldCheck,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'encrypt' as const,
                        testId: 'tool-menu-encrypt',
                        title: 'Password Encryption & Permissions',
                        desc: 'Lock PDFs with user/owner passwords & print/copy permissions',
                        icon: Lock,
                        color: 'text-rose-600 dark:text-rose-400',
                      },
                      {
                        id: 'unlock' as const,
                        testId: 'tool-menu-unlock',
                        title: 'PDF Password Unlock & Decryption',
                        desc: 'Decrypt password-locked PDFs into unrestricted editable copies',
                        icon: Unlock,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'qrseal' as const,
                        testId: 'tool-menu-qrseal',
                        title: 'QR Verification Seal & Checksum',
                        desc: 'Embed tamper-evident SHA-256 QR seal or verify PDF integrity',
                        icon: QrCode,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'redaction' as const,
                        testId: 'tool-menu-redaction',
                        title: 'Smart Redaction & PII Scrubber',
                        desc: 'Auto-scan PII patterns or draw permanent burn-in masks',
                        icon: ShieldAlert,
                        color: 'text-rose-600 dark:text-rose-400',
                      },
                      {
                        id: 'pii-cert' as const,
                        testId: 'tool-menu-pii-cert',
                        title: 'PII & Secret Scanner + Redaction Cert',
                        desc: 'Scan PII/API keys, burn redaction masks & issue compliance PDF',
                        icon: ShieldAlert,
                        color: 'text-rose-600 dark:text-rose-400',
                      },
                      {
                        id: 'watermark' as const,
                        testId: 'tool-menu-watermark',
                        title: 'Watermark & Metadata Scrubber',
                        desc: 'Stamp diagonal/tiled watermarks and strip info keys',
                        icon: Stamp,
                        color: 'text-amber-600 dark:text-amber-400',
                      },
                      {
                        id: 'bates-numbering' as const,
                        testId: 'tool-menu-bates-numbering',
                        title: 'Bates Numbering & Discovery Paginator',
                        desc: 'Sequential ACME-DISC-000101 stamps across multi-PDFs + CSV index',
                        icon: Scale,
                        color: 'text-blue-600 dark:text-blue-400',
                      },
                      {
                        id: 'redline-report' as const,
                        testId: 'tool-menu-redline-report',
                        title: 'Change-Summary & Visual Redline PDF',
                        desc: 'Audit PDF showing line-by-line additions/deletions across versions',
                        icon: FileDiff,
                        color: 'text-rose-600 dark:text-rose-400',
                      },
                      {
                        id: 'pdf-contract-assert' as const,
                        testId: 'tool-menu-pdf-contract-assert',
                        title: 'Deterministic PDF Contract Assertion',
                        desc: 'Assert page bounds, required text, regex, zero-PII & signatures',
                        icon: ShieldCheck,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'provenance-watermark' as const,
                        testId: 'tool-menu-provenance-watermark',
                        title: 'Digital Watermark & Provenance Stamp',
                        desc: 'Stamp HMAC-SHA256 provenance watermark, zero-width canary & micro-dots',
                        icon: ShieldCheck,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'rfc3161-timestamp' as const,
                        testId: 'tool-menu-rfc3161-timestamp',
                        title: 'RFC-3161 Timestamp & Audit Trail',
                        desc: 'Embed cryptographic Merkle audit trail & RFC-3161 TSA seal',
                        icon: ShieldCheck,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'magazine-typesetter' as const,
                        testId: 'tool-menu-magazine-typesetter',
                        title: 'Magazine & Broadsheet Typesetter',
                        desc: 'Automated 2/3/4 column magazine typesetter with drop caps',
                        icon: Columns,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'calculated-acroform' as const,
                        testId: 'tool-menu-calculated-acroform',
                        title: 'Calculated AcroForm Engine',
                        desc: 'Compile dynamic computed AcroForm formulas & validation rules',
                        icon: Calculator,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'dataroom-dealbinder' as const,
                        testId: 'tool-menu-dataroom-dealbinder',
                        title: 'Data-Room Deal-Binder Studio',
                        desc: 'M&A deal binder with dynamic exhibit index & Bates pagination',
                        icon: FolderLock,
                        color: 'text-amber-600 dark:text-amber-400',
                      },
                      {
                        id: 'vdp-matrix' as const,
                        testId: 'tool-menu-vdp-matrix',
                        title: 'Variable Data Publishing Matrix',
                        desc: 'Template substitution & high-speed batch document streaming',
                        icon: Layers,
                        color: 'text-blue-600 dark:text-blue-400',
                      },
                      {
                        id: 'graphics-phase9' as const,
                        testId: 'tool-menu-graphics-phase9',
                        title: 'Prepress & Vector Graphics Studio',
                        desc: 'Halftone stipple, polar Nightingale, rosette & CAD dimensioning',
                        icon: Sparkles,
                        color: 'text-purple-600 dark:text-purple-400',
                      },
                    ],
                  },
                  {
                    section: 'Layout & Batch',
                    items: [
                      {
                        id: 'poster' as const,
                        testId: 'tool-menu-poster',
                        title: 'PDF Poster & Banner Tiler (2x2–4x4)',
                        desc: 'Tile pages across multi-sheet posters with overlap & cut marks',
                        icon: LayoutGrid,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'redline' as const,
                        testId: 'tool-menu-redline',
                        title: 'Text Redline & Version Diff',
                        desc: 'Word-level diff highlighting insertions & deletions',
                        icon: FileDiff,
                        color: 'text-rose-600 dark:text-rose-400',
                      },
                      {
                        id: 'blankclean' as const,
                        testId: 'tool-menu-blankclean',
                        title: 'Blank & Duplicate Page Auto-Detector',
                        desc: 'Detect blank or near-duplicate scans & remove selectively',
                        icon: FileX2,
                        color: 'text-amber-600 dark:text-amber-400',
                      },
                      {
                        id: 'normalize' as const,
                        testId: 'tool-menu-normalize',
                        title: 'Page Margin & Bleed Normalizer',
                        desc: 'Unify A4/Letter/Legal sizes, margins & print bleed marks',
                        icon: Maximize2,
                        color: 'text-teal-600 dark:text-teal-400',
                      },
                      {
                        id: 'optimize' as const,
                        testId: 'tool-menu-optimize',
                        title: 'Page Rotation & Size Optimizer',
                        desc: 'Rotate pages 90°/180° and downsample heavy media',
                        icon: Minimize2,
                        color: 'text-emerald-600 dark:text-emerald-400',
                      },
                      {
                        id: 'nup' as const,
                        testId: 'tool-menu-nup',
                        title: 'Multi-Page N-Up Print Imposition',
                        desc: 'Arrange 2-up, 4-up, 6-up grids or saddle-stitch booklets',
                        icon: LayoutGrid,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'booklet-nup' as const,
                        testId: 'tool-menu-booklet-nup',
                        title: 'Booklet & N-Up Print Imposition Studio',
                        desc: '2-Up, 4-Up grid & saddle-stitch booklet folding signatures',
                        icon: BookOpen,
                        color: 'text-blue-600 dark:text-blue-400',
                      },
                      {
                        id: 'portfolio' as const,
                        testId: 'tool-menu-portfolio',
                        title: 'PDF Portfolio & Multi-File Packager',
                        desc: 'Embed multiple PDF/CSV/JSON files with index cover sheet',
                        icon: FolderArchive,
                        color: 'text-amber-600 dark:text-amber-400',
                      },
                      {
                        id: 'exhibit-tabs' as const,
                        testId: 'tool-menu-exhibit-tabs',
                        title: 'Legal Exhibit & Tab-Divider Studio',
                        desc: 'Stamp Exhibit A/B/1 divider pages & right-margin bleeds',
                        icon: Bookmark,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'pipeline' as const,
                        testId: 'tool-menu-pipeline',
                        title: 'Batch Workflow Pipeline Recipes',
                        desc: 'Run saved multi-step pipelines across selected History PDFs',
                        icon: Workflow,
                        color: 'text-indigo-600 dark:text-indigo-400',
                      },
                      {
                        id: 'geometry-normalizer' as const,
                        testId: 'tool-menu-geometry-normalizer',
                        title: 'PDF Page Geometry Normalizer & Bleed Trimmer',
                        desc: 'Standardize heterogeneous pages to A4/Letter/Legal + 3mm bleed',
                        icon: Maximize,
                        color: 'text-teal-600 dark:text-teal-400',
                      },
                    ],
                  },
                ].map((group) => (
                  <div key={group.section} className="space-y-0.5">
                    <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {group.section}
                    </div>
                    {group.items.map((tool) => {
                      const IconComp = tool.icon;
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          role="menuitem"
                          data-testid={tool.testId}
                          onClick={() => {
                            setShowToolsMenu(false);
                            if (['rfc3161-timestamp', 'magazine-typesetter', 'calculated-acroform', 'dataroom-dealbinder', 'vdp-matrix', 'graphics-phase9'].includes(tool.id)) {
                              setPhase9Modal(tool.id as Phase9ModalType);
                            } else if (['x509-signature', 'contract-clause-matrix', 'scientific-formula-sheet', 'pdfa3-efiling', 'multilingual-typesetter', 'presentation-handout', 'geospatial-map-grid', 'bulk-regex-replace', 'pdf-table-extractor', 'a11y-tag-remediator', 'icc-gamut-analyzer', 'merkle-page-verifier'].includes(tool.id)) {
                              setPhase10Modal(tool.id as Phase10ModalType);
                            } else {
                              setActiveStudioTool(tool.id as any);
                            }
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-start gap-2.5 transition"
                        >
                          <IconComp className={`w-4 h-4 shrink-0 mt-0.5 ${tool.color}`} />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {tool.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                              {tool.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Universal AI Agents & MCP Config Button */}
          <button
            type="button"
            data-testid="open-agent-modal-btn"
            onClick={() => setShowMcpModal(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-600/20 dark:hover:bg-indigo-600/30 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-500/30 transition whitespace-nowrap shrink-0"
          >
            <Bot className="w-3.5 h-3.5 shrink-0" />
            <span>AI Agents / MCP</span>
          </button>

          {/* History Button */}
          <button
            type="button"
            data-testid="open-history-drawer-btn"
            onClick={() => setShowHistoryDrawer(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 transition whitespace-nowrap shrink-0 tabular-nums"
          >
            <History className="w-3.5 h-3.5 shrink-0" />
            <span>Output ({historyList.length})</span>
          </button>
        </div>
      </header>

      {/* ── Pinned Favorite Tools Quick-Launch Bar ──────────────────── */}
      {!isZenMode && workspaceLayout !== 'presentation-theater' && workspaceLayout !== 'zen-print-proof' && (
        <div
          data-testid="pinned-tools-bar"
          className="studio-surface studio-border h-8 px-3 border-b border-slate-200 dark:border-slate-800/80 bg-slate-100/90 dark:bg-slate-900/90 flex items-center justify-between gap-2 overflow-x-auto shrink-0 text-[11px]"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="font-bold uppercase tracking-wider text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1 shrink-0">
              <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
              <span>Pinned:</span>
            </span>
            {[
              { id: 'poster', label: 'Poster Tiler', icon: LayoutGrid },
              { id: 'certsign', label: 'X.509 Sign', icon: ShieldCheck },
              { id: 'vectorstamp', label: 'Vector Stamp', icon: Stamp },
              { id: 'pdfreflow', label: 'Reflow HTML/MD', icon: FileCode2 },
              { id: 'bates-numbering', label: 'Bates', icon: Scale },
              { id: 'graphics-studio', label: 'Graphics Studio', icon: Palette },
              { id: 'cover-slipsheet', label: 'Cover Sheet', icon: BookMarked },
              { id: 'geometry-normalizer', label: 'Geometry', icon: Maximize },
              { id: 'redline-report', label: 'Redline PDF', icon: FileDiff },
              { id: 'pdf-contract-assert', label: 'Contract QA', icon: ShieldCheck },
              { id: 'provenance-watermark', label: 'Provenance', icon: ShieldCheck },
              { id: 'executive-briefing', label: 'Briefing', icon: FileText },
              { id: 'academic-citations', label: 'Citations', icon: BookOpen },
              { id: 'pdf-bookmarks', label: 'Bookmarks', icon: Bookmark },
              { id: 'accessibility', label: 'PDF/UA', icon: Accessibility },
              { id: 'pdflinks', label: 'Link Check', icon: Link2 },
              { id: 'ocr', label: 'OCR Layer', icon: ScanText },
              { id: 'facturx', label: 'Factur-X', icon: Receipt },
              { id: 'organize', label: 'Organizer', icon: LayoutGrid },
              { id: 'booklet-nup', label: 'Booklet/N-Up', icon: BookOpen },
              { id: 'pii-cert', label: 'PII Cert', icon: ShieldAlert },
              { id: 'mail-merge-p6', label: 'Mail-Merge', icon: FileSpreadsheet },
              { id: 'portfolio', label: 'Portfolio', icon: FolderArchive },
              { id: 'exhibit-tabs', label: 'Exhibits', icon: Bookmark },
              { id: 'acroform-design', label: 'Form Design', icon: FormInput },
              { id: 'clickable-toc', label: 'Click TOC', icon: ListTree },
            ]
              .filter((t) => pinnedToolIds.includes(t.id))
              .map((tool) => {
                const IconComp = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    data-testid={`pinned-tool-btn-${tool.id}`}
                    onClick={() => setActiveStudioTool(tool.id as any)}
                    className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-700 flex items-center gap-1 font-medium transition shrink-0 whitespace-nowrap"
                  >
                    <IconComp className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                    <span>{tool.label}</span>
                  </button>
                );
              })}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="open-command-palette-btn"
              onClick={() => setShowCommandPalette(true)}
              className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 text-blue-700 dark:text-blue-300 border border-slate-300 dark:border-slate-700 text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap"
              title="Open Command Palette (Ctrl+K / Cmd+K)"
            >
              <Command className="w-2.5 h-2.5" />
              <span>Palette</span>
            </button>
            <button
              type="button"
              data-testid="workspace-snapshots-btn"
              onClick={() => setShowSnapshotsModal(true)}
              className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 text-indigo-700 dark:text-indigo-300 border border-slate-300 dark:border-slate-700 text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap"
              title="Workspace Snapshots & Checkpoints (Ctrl+Shift+S)"
            >
              <Camera className="w-2.5 h-2.5" />
              <span>Snapshots ({workspaceSnapshots.length})</span>
            </button>
            <button
              type="button"
              data-testid="ui-density-toggle-btn"
              onClick={() => setUiDensity((d) => (d === 'compact' ? 'comfortable' : 'compact'))}
              className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 text-[10px] font-semibold whitespace-nowrap"
              title="Toggle UI Control Density (Compact / Comfortable)"
            >
              {uiDensity === 'compact' ? 'Compact' : 'Comfortable'}
            </button>
            <select
              data-testid="editor-font-size-select"
              value={editorFontSizePx}
              onChange={(e) => setEditorFontSizePx(Number(e.target.value) as 12 | 13 | 14 | 15)}
              title="Editor Font Scale (px)"
              className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-[10px] font-mono"
            >
              <option value={12}>12px</option>
              <option value={13}>13px</option>
              <option value={14}>14px</option>
              <option value={15}>15px</option>
            </select>
            <input
              ref={projectJsonInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportProjectBundle}
            />
            <button
              type="button"
              data-testid="export-project-json-btn"
              onClick={handleExportProjectBundle}
              className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap"
              title="Export portable .pdfstudio.json project bundle"
            >
              <Download className="w-2.5 h-2.5" />
              <span>Export .pdfstudio.json</span>
            </button>
            <button
              type="button"
              data-testid="import-project-json-btn"
              onClick={() => projectJsonInputRef.current?.click()}
              className="px-2 py-0.5 rounded bg-white dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap"
              title="Import portable .pdfstudio.json project bundle"
            >
              <Upload className="w-2.5 h-2.5" />
              <span>Import</span>
            </button>
          </div>
        </div>
      )}

      {showStudioSettingsTab ? (
        <section
          data-testid="studio-settings-tab"
          aria-label="Studio Settings"
          className="flex-1 overflow-y-auto bg-slate-50 dark:bg-slate-950 p-5 md:p-6"
        >
          <div className="max-w-6xl mx-auto space-y-5">
            {/* Settings Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Settings className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  <span>Studio Settings &amp; Runtime Policies</span>
                </h1>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Configure deterministic Chromium PDF rendering, AI agent governance defaults, and Fedora 41 sandbox &amp; retention policies.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="reset-studio-settings-btn"
                  disabled={isSavingStudioSettings}
                  onClick={() => void syncStudioSettingsToBackend(DEFAULT_STUDIO_PHASE10_SETTINGS, { reset: true })}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Defaults</span>
                </button>
                <button
                  type="button"
                  data-testid="save-studio-settings-btn"
                  disabled={isSavingStudioSettings}
                  onClick={() => void syncStudioSettingsToBackend(studioSettings)}
                  className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{isSavingStudioSettings ? 'Syncing...' : 'Save & Sync Studio Settings'}</span>
                </button>
                <button
                  type="button"
                  data-testid="close-studio-settings-btn"
                  onClick={() => setShowStudioSettingsTab(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Back to Workspace</span>
                </button>
              </div>
            </div>

            {/* 3-Column Setting Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Option 1: Deterministic Render Engine Profile */}
              <div
                data-testid="settings-option-render-engine"
                className="studio-surface studio-border rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3.5"
              >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Printer className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                      1. Render Engine Profile
                    </h2>
                  </div>
                  <span className="font-mono tabular-nums text-[10px] px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    {studioSettings.renderEngineProfile.defaultDpi} DPI
                  </span>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Default Render DPI</span>
                  <select
                    data-testid="settings-render-dpi-select"
                    value={studioSettings.renderEngineProfile.defaultDpi}
                    onChange={(e) => {
                      const nextDpi = Number(e.target.value) as RenderEngineDpi;
                      setStudioSettings((prev) => ({
                        ...prev,
                        renderEngineProfile: { ...prev.renderEngineProfile, defaultDpi: nextDpi },
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-xs"
                  >
                    <option value={150}>150 DPI Draft</option>
                    <option value={300}>300 DPI Commercial</option>
                    <option value={600}>600 DPI Archival</option>
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Chromium Wait Strategy</span>
                  <select
                    data-testid="settings-wait-strategy-select"
                    value={studioSettings.renderEngineProfile.waitStrategy}
                    onChange={(e) => {
                      const waitStrategy = e.target.value as RenderWaitStrategy;
                      setStudioSettings((prev) => ({
                        ...prev,
                        renderEngineProfile: { ...prev.renderEngineProfile, waitStrategy },
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono text-xs"
                  >
                    <option value="networkidle0">networkidle0 (Full Asset Settle)</option>
                    <option value="networkidle2">networkidle2 (Fast Stream Tolerant)</option>
                    <option value="domcontentloaded">domcontentloaded (Instant Local)</option>
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Font Hinting Mode</span>
                  <select
                    data-testid="settings-font-hinting-select"
                    value={studioSettings.renderEngineProfile.fontHinting}
                    onChange={(e) => {
                      const fontHinting = e.target.value as RenderFontHinting;
                      setStudioSettings((prev) => ({
                        ...prev,
                        renderEngineProfile: { ...prev.renderEngineProfile, fontHinting },
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono text-xs"
                  >
                    <option value="full-prepress">full-prepress (geometricPrecision)</option>
                    <option value="slight">slight (optimizeLegibility)</option>
                    <option value="none">none (optimizeSpeed)</option>
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Default PDF Standard</span>
                  <select
                    data-testid="settings-pdf-standard-select"
                    value={studioSettings.renderEngineProfile.pdfStandardDefault}
                    onChange={(e) => {
                      const pdfStandardDefault = e.target.value as RenderPdfStandard;
                      setStudioSettings((prev) => ({
                        ...prev,
                        renderEngineProfile: { ...prev.renderEngineProfile, pdfStandardDefault },
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono text-xs"
                  >
                    <option value="Standard">Standard (PDF 1.7)</option>
                    <option value="PDF/X-4">PDF/X-4 (Commercial Prepress)</option>
                    <option value="PDF/A-3u">PDF/A-3u (Archival Hybrid)</option>
                    <option value="PDF/UA-2">PDF/UA-2 (Accessible Tagged)</option>
                  </select>
                </label>
              </div>

              {/* Option 2: Autonomous Agent Governance Policy */}
              <div
                data-testid="settings-option-agent-governance"
                className="studio-surface studio-border rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3.5"
              >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Bot className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                      2. Agent Governance Policy
                    </h2>
                  </div>
                  <span className="font-mono tabular-nums text-[10px] px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    {studioSettings.agentGovernancePolicy.defaultTokenBudgetCap.toLocaleString()} tok
                  </span>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Schema Auto-Coercion Level</span>
                  <select
                    data-testid="settings-agent-coercion-select"
                    value={studioSettings.agentGovernancePolicy.autoCoercionLevel}
                    onChange={(e) => {
                      const autoCoercionLevel = e.target.value as AgentAutoCoercionLevel;
                      setStudioSettings((prev) => ({
                        ...prev,
                        agentGovernancePolicy: { ...prev.agentGovernancePolicy, autoCoercionLevel },
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono text-xs"
                  >
                    <option value="strict-reject">Strict Reject</option>
                    <option value="safe-coerce">Safe Coerce</option>
                    <option value="aggressive-repair">Aggressive Grammar Repair</option>
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Default Token Budget Cap</span>
                  <select
                    data-testid="settings-agent-token-cap-select"
                    value={studioSettings.agentGovernancePolicy.defaultTokenBudgetCap}
                    onChange={(e) => {
                      const defaultTokenBudgetCap = Number(e.target.value) as AgentTokenBudgetCap;
                      setStudioSettings((prev) => ({
                        ...prev,
                        agentGovernancePolicy: { ...prev.agentGovernancePolicy, defaultTokenBudgetCap },
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-xs"
                  >
                    <option value={2000}>2,000 tokens</option>
                    <option value={4000}>4,000 tokens</option>
                    <option value={8000}>8,000 tokens</option>
                    <option value={16000}>16,000 tokens</option>
                  </select>
                </label>

                <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 cursor-pointer text-xs">
                  <div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">Cryptographic Receipt Auto-Signing</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Sign agent tool outputs with Merkle &amp; HMAC receipts</div>
                  </div>
                  <input
                    type="checkbox"
                    data-testid="settings-agent-autosign-toggle"
                    checked={studioSettings.agentGovernancePolicy.autoSignReceipts}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setStudioSettings((prev) => ({
                        ...prev,
                        agentGovernancePolicy: { ...prev.agentGovernancePolicy, autoSignReceipts: checked },
                      }));
                    }}
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 cursor-pointer text-xs">
                  <div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">Semantic SimHash Cache Default</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Deduplicate near-identical agent HTML renders</div>
                  </div>
                  <input
                    type="checkbox"
                    data-testid="settings-agent-semantic-cache-toggle"
                    checked={studioSettings.agentGovernancePolicy.semanticCacheDefault}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setStudioSettings((prev) => ({
                        ...prev,
                        agentGovernancePolicy: { ...prev.agentGovernancePolicy, semanticCacheDefault: checked },
                      }));
                    }}
                    className="w-4 h-4 accent-indigo-600"
                  />
                </label>
              </div>

              {/* Option 3: Fedora Linux Sandbox & Storage Policy */}
              <div
                data-testid="settings-option-fedora-sandbox"
                className="studio-surface studio-border rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col gap-3.5"
              >
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2.5">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                      3. Fedora Sandbox &amp; Storage
                    </h2>
                  </div>
                  <span className="font-mono tabular-nums text-[10px] px-2 py-0.5 rounded bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                    {studioSettings.fedoraSandboxPolicy.outputRetentionQuotaMb} MB
                  </span>
                </div>

                <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 cursor-pointer text-xs">
                  <div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">SSRF Loopback Strict Firewall (nftables)</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Enforce <code className="font-mono">strict-loopback-only</code> on URL fetches
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    data-testid="settings-fedora-ssrf-toggle"
                    checked={studioSettings.fedoraSandboxPolicy.ssrfLoopbackStrictMode}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setStudioSettings((prev) => ({
                        ...prev,
                        fedoraSandboxPolicy: { ...prev.fedoraSandboxPolicy, ssrfLoopbackStrictMode: checked },
                      }));
                    }}
                    className="w-4 h-4 accent-sky-600"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 cursor-pointer text-xs">
                  <div>
                    <div className="font-semibold text-slate-800 dark:text-slate-200">Auto-Btrfs Reflink Scratchpad Snapshots</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">Instant CoW snapshot after each PDF render</div>
                  </div>
                  <input
                    type="checkbox"
                    data-testid="settings-fedora-btrfs-toggle"
                    checked={studioSettings.fedoraSandboxPolicy.autoBtrfsReflinkSnapshots}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setStudioSettings((prev) => ({
                        ...prev,
                        fedoraSandboxPolicy: { ...prev.fedoraSandboxPolicy, autoBtrfsReflinkSnapshots: checked },
                      }));
                    }}
                    className="w-4 h-4 accent-sky-600"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Output Retention Quota</span>
                  <select
                    data-testid="settings-fedora-quota-select"
                    value={studioSettings.fedoraSandboxPolicy.outputRetentionQuotaMb}
                    onChange={(e) => {
                      const outputRetentionQuotaMb = Number(e.target.value) as FedoraRetentionQuotaMb;
                      setStudioSettings((prev) => ({
                        ...prev,
                        fedoraSandboxPolicy: { ...prev.fedoraSandboxPolicy, outputRetentionQuotaMb },
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-xs"
                  >
                    <option value={250}>250 MB</option>
                    <option value={500}>500 MB</option>
                    <option value={1000}>1,000 MB</option>
                    <option value={2500}>2,500 MB</option>
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Default tuned-adm Kernel Profile</span>
                  <select
                    data-testid="settings-fedora-tuned-select"
                    value={studioSettings.fedoraSandboxPolicy.defaultTunedProfile}
                    onChange={(e) => {
                      const defaultTunedProfile = e.target.value as FedoraDefaultTunedProfile;
                      setStudioSettings((prev) => ({
                        ...prev,
                        fedoraSandboxPolicy: { ...prev.fedoraSandboxPolicy, defaultTunedProfile },
                      }));
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono text-xs"
                  >
                    <option value="throughput-performance">throughput-performance</option>
                    <option value="latency-performance">latency-performance</option>
                    <option value="balanced">balanced</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Live JSON / CLI Policy Summary Preview */}
            <div
              data-testid="settings-policy-summary-preview"
              className="studio-surface studio-border rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>Active Policy Summary &amp; Fedora CLI Preview</span>
                </span>
                <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                  nftables: {studioSettingsSyncMeta.nftProfile || (studioSettings.fedoraSandboxPolicy.ssrfLoopbackStrictMode ? 'strict-loopback-only' : 'standard-egress-filter')} · tuned: {studioSettingsSyncMeta.tunedProfile || studioSettings.fedoraSandboxPolicy.defaultTunedProfile}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-[11px]">
                <pre className="p-3 rounded-lg bg-slate-950 text-slate-100 border border-slate-800 overflow-x-auto leading-relaxed">
                  {JSON.stringify(studioSettings, null, 2)}
                </pre>
                <pre className="p-3 rounded-lg bg-slate-950 text-sky-200 border border-slate-800 overflow-x-auto leading-relaxed">
                  {[
                    `# Fedora 41 Runtime Sync Commands`,
                    `sudo tuned-adm profile ${studioSettings.fedoraSandboxPolicy.defaultTunedProfile}`,
                    `sudo nft -f /etc/nftables/html2pdf-sandbox.nft # profile=${studioSettings.fedoraSandboxPolicy.ssrfLoopbackStrictMode ? 'strict-loopback-only' : 'standard-egress-filter'}`,
                    studioSettings.fedoraSandboxPolicy.autoBtrfsReflinkSnapshots
                      ? `cp --reflink=always output/*.pdf /dev/shm/html2pdf_btrfs_cow_scratch/`
                      : `# autoBtrfsReflinkSnapshots=false (manual snapshots)`,
                    `# Output Quota: ${studioSettings.fedoraSandboxPolicy.outputRetentionQuotaMb} MB · DPI: ${studioSettings.renderEngineProfile.defaultDpi} · Standard: ${studioSettings.renderEngineProfile.pdfStandardDefault}`,
                  ].join('\n')}
                </pre>
              </div>
            </div>
          </div>
        </section>
      ) : (
      /* ── Main Workspace ────────────────────────────────────────── */
      <div className={`flex-1 flex ${workspaceLayout === 'vertical-ultrawide' ? 'flex-col' : 'flex-row'} overflow-hidden relative min-w-0`}>
        {/* LEFT COLUMN: Input & Controls (Resizable + Zen/Theater-collapsible) */}
        {!isZenMode && workspaceLayout !== 'presentation-theater' && workspaceLayout !== 'zen-print-proof' && (
        <div
          style={
            workspaceLayout === 'vertical-ultrawide'
              ? { width: '100%', height: '44%' }
              : {
                  width:
                    workspaceLayout === 'focus-authoring'
                      ? 'min(62vw, 860px)'
                      : `${leftPaneWidthPx}px`,
                }
          }
          className={`studio-surface studio-border shrink-0 min-w-0 ${
            workspaceLayout === 'vertical-ultrawide' ? 'border-b' : 'border-r'
          } border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 flex flex-col overflow-hidden`}
        >
          {/* Multi-Tab Document & Editor Workspace Bar */}
          <div
            data-testid="workspace-tabs-bar"
            className="px-2.5 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-950/80 flex items-center justify-between gap-1 overflow-x-auto shrink-0"
          >
            <div className="flex items-center gap-1 min-w-0 overflow-x-auto">
              {workspaceTabs.map((tab) => {
                const isActive = tab.id === activeWorkspaceTabId;
                return (
                  <div
                    key={tab.id}
                    data-testid={`workspace-tab-${tab.id}`}
                    onClick={() => handleSelectWorkspaceTab(tab.id)}
                    className={`group flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer border transition shrink-0 ${
                      isActive
                        ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-300 border-slate-300 dark:border-slate-700 shadow-xs'
                        : 'bg-transparent text-slate-600 dark:text-slate-400 border-transparent hover:bg-white/60 dark:hover:bg-slate-900'
                    }`}
                  >
                    <span className="truncate max-w-[110px]">{tab.title}</span>
                    {tab.dirty && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" title="Modified in session" />
                    )}
                    {workspaceTabs.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => handleCloseWorkspaceTab(tab.id, e)}
                        className="opacity-60 hover:opacity-100 text-slate-400 hover:text-rose-500"
                        title="Close tab"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                data-testid="workspace-add-tab-btn"
                onClick={handleAddWorkspaceTab}
                className="px-2 py-0.5 rounded text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-700 shrink-0"
                title="Open new document buffer tab"
              >
                + Tab
              </button>
              <button
                type="button"
                data-testid="toggle-pinned-scratchpad-btn"
                onClick={() => setShowPinnedScratchpad((v) => !v)}
                className={`px-2 py-0.5 rounded text-[11px] font-medium border shrink-0 transition ${
                  showPinnedScratchpad
                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                    : 'text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800'
                }`}
                title="Toggle Pinned Reference Scratchpad"
              >
                Scratchpad
              </button>
            </div>
          </div>

          {/* Multi-Tab Document Bar and Pinned Reference Scratchpad (E4) */}
          <div data-testid="multi-tab-document-bar" className="hidden" aria-hidden="true" />
          {showPinnedScratchpad && (
            <div
              data-testid="pinned-reference-scratchpad"
              className="p-2.5 border-b border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/30 text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between font-mono text-[10px] text-amber-800 dark:text-amber-400">
                <span className="font-semibold uppercase tracking-wider">Pinned Reference Scratchpad</span>
                <button
                  type="button"
                  onClick={() => setShowPinnedScratchpad(false)}
                  className="hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <textarea
                rows={3}
                value={pinnedScratchpadNotes}
                onChange={(e) => setPinnedScratchpadNotes(e.target.value)}
                placeholder="Pin references, snippet fragments, or Bates ranges..."
                className="w-full p-2 font-mono text-[11px] rounded border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200"
              />
            </div>
          )}

          {/* Input Source Tabs */}
          <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between gap-2">
              <span>Source Document</span>
              <div className="flex items-center gap-1.5">
                <select
                  data-testid="starter-template-select"
                  defaultValue=""
                  onChange={(e) => {
                    const val = e.target.value as 'invoice' | 'report' | 'contract' | 'academic' | 'resume' | 'shipping' | '';
                    if (val) {
                      loadSample(val);
                      e.target.value = '';
                    }
                  }}
                  className="text-[11px] font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-1.5 py-0.5 text-slate-700 dark:text-slate-200 cursor-pointer"
                  title="Load an HTML Starter Template"
                >
                  <option value="">Templates...</option>
                  <option value="invoice">Invoice Sample</option>
                  <option value="report">Executive Report</option>
                  <option value="contract">Legal Contract (MSA)</option>
                  <option value="academic">Academic Two-Col Paper</option>
                  <option value="resume">Modern Resume / CV</option>
                  <option value="shipping">4x6 Thermal Shipping</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                data-testid="input-tab-upload"
                onClick={() => setInputMode('upload')}
                className={`flex items-center justify-center gap-1 py-1.5 text-[10px] font-medium rounded-md transition ${
                  inputMode === 'upload'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900'
                }`}
              >
                <Upload className="w-3 h-3 shrink-0" />
                <span>Upload</span>
              </button>
              <button
                type="button"
                data-testid="input-tab-code"
                onClick={() => setInputMode('code')}
                className={`flex items-center justify-center gap-1 py-1.5 text-[10px] font-medium rounded-md transition ${
                  inputMode === 'code'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900'
                }`}
              >
                <Code className="w-3 h-3 shrink-0" />
                <span>HTML</span>
              </button>
              <button
                type="button"
                data-testid="input-tab-markdown"
                onClick={() => setInputMode('markdown')}
                className={`flex items-center justify-center gap-1 py-1.5 text-[10px] font-medium rounded-md transition ${
                  inputMode === 'markdown'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900'
                }`}
              >
                <FileCode2 className="w-3 h-3 shrink-0" />
                <span>MD</span>
              </button>
              <button
                type="button"
                data-testid="input-tab-slides"
                onClick={() => setInputMode('slides')}
                className={`flex items-center justify-center gap-1 py-1.5 text-[10px] font-medium rounded-md transition ${
                  inputMode === 'slides'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900'
                }`}
              >
                <Presentation className="w-3 h-3 shrink-0" />
                <span>Slides</span>
              </button>
              <button
                type="button"
                data-testid="input-tab-invoice"
                onClick={() => setInputMode('invoice')}
                className={`flex items-center justify-center gap-1 py-1.5 text-[10px] font-medium rounded-md transition ${
                  inputMode === 'invoice'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900'
                }`}
              >
                <Receipt className="w-3 h-3 shrink-0" />
                <span>Invoice</span>
              </button>
              <button
                type="button"
                data-testid="input-tab-bilingual"
                onClick={() => setInputMode('bilingual')}
                className={`flex items-center justify-center gap-1 py-1.5 text-[10px] font-medium rounded-md transition ${
                  inputMode === 'bilingual'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900'
                }`}
              >
                <Columns2 className="w-3 h-3 shrink-0" />
                <span>Biling</span>
              </button>
              <button
                type="button"
                data-testid="input-tab-url"
                onClick={() => setInputMode('url')}
                className={`flex items-center justify-center gap-1 py-1.5 text-[10px] font-medium rounded-md transition ${
                  inputMode === 'url'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900'
                }`}
              >
                <Globe className="w-3 h-3 shrink-0" />
                <span>URL</span>
              </button>
            </div>
          </div>

          {/* Active Input Panel */}
          <div className={`p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 ${inputMode === 'upload' && isBatchMode ? 'max-h-[54vh] overflow-y-auto' : ''}`}>
            {inputMode === 'upload' && (
              <div className="space-y-3">
                {/* Single vs Batch Mode Switcher */}
                <div className="flex items-center justify-between p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
                    <ListChecks className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Mode:</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setIsBatchMode(false)}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium transition ${
                        !isBatchMode ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      Single File
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsBatchMode(true)}
                      className={`px-2.5 py-1 rounded text-[11px] font-medium transition flex items-center gap-1 ${
                        isBatchMode ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      <span>Batch Queue</span>
                      {batchQueue.length > 0 && (
                        <span className={`px-1.5 py-0.2 rounded-full text-[9px] font-mono tabular-nums ${isBatchMode ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700 dark:bg-white/20 dark:text-white'}`}>
                          {batchQueue.length}
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Dropzone */}
                <div
                  onDragOver={onDragOver}
                  onDragLeave={onDragLeave}
                  onDrop={onDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition ${
                    isDragging
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10'
                      : isBatchMode
                      ? 'border-indigo-400 hover:border-indigo-500 bg-indigo-50/70 dark:border-indigo-600/60 dark:hover:border-indigo-500 dark:bg-indigo-950/20'
                      : 'border-slate-300 hover:border-slate-400 bg-white dark:border-slate-700/80 dark:hover:border-slate-600 dark:bg-slate-900/50'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple={isBatchMode}
                    accept=".html,.htm,.zip"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        if (isBatchMode || e.target.files.length > 1) {
                          addFilesToBatch(e.target.files);
                        } else {
                          handleFileUpload(e.target.files[0]);
                        }
                      }
                    }}
                  />
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center mx-auto mb-1.5 ${
                    isBatchMode ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400' : 'bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400'
                  }`}>
                    {isBatchMode ? <ListChecks className="w-4 h-4" /> : <FolderArchive className="w-4 h-4" />}
                  </div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {isBatchMode
                      ? 'Drop multiple .html, .htm or .zip files here'
                      : 'Drop .html, .htm or .zip bundle here'}
                  </p>
                  <p className="text-[10px] text-slate-600 dark:text-slate-400 mt-0.5">
                    {isBatchMode
                      ? 'Select multiple files to convert sequentially in a queue'
                      : 'ZIP archives automatically unzip and preserve relative images/CSS'}
                  </p>
                </div>

                {/* Single file upload active preview */}
                {!isBatchMode && uploadedFile && (
                  <div className="p-2.5 bg-white dark:bg-slate-800/80 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <FileCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <div className="truncate">
                        <div className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                          {uploadedFile.fileName}
                        </div>
                        <div className="text-[10px] text-slate-600 dark:text-slate-400">
                          {uploadedFile.assetCount > 0 ? `${uploadedFile.assetCount} linked assets extracted` : 'Single file'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewKey((k) => k + 1)}
                      title="Reload Preview"
                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded text-slate-600 dark:text-slate-300"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Batch Queue Section */}
                {isBatchMode && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5 tabular-nums">
                        <ListChecks className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                        <span>Pending Batch Queue ({batchQueue.length})</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        {batchQueue.some((b) => b.status === 'error') && !isBatchRunning && (
                          <button
                            type="button"
                            data-testid="batch-retry-failed-btn"
                            onClick={() => retryFailedBatchItems()}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 dark:hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 flex items-center gap-1 font-medium"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>Retry Failed</span>
                          </button>
                        )}
                        {batchQueue.length > 0 && (
                          <button
                            type="button"
                            data-testid="toggle-batch-rename-btn"
                            onClick={() => setShowBatchRename((v) => !v)}
                            className={`text-[10px] px-1.5 py-0.5 rounded border flex items-center gap-1 transition ${
                              showBatchRename
                                ? 'bg-indigo-100 text-indigo-800 border-indigo-400 dark:bg-indigo-600/25 dark:text-indigo-200 dark:border-indigo-500/60'
                                : 'bg-white text-indigo-700 border-slate-300 hover:border-indigo-400 dark:bg-slate-900 dark:text-indigo-300 dark:border-slate-700 dark:hover:border-indigo-500/50'
                            }`}
                            title="Open pattern-based bulk renaming utility"
                          >
                            <FileEdit className="w-3 h-3" />
                            <span>Bulk Rename</span>
                          </button>
                        )}
                        {batchQueue.length > 0 && !isBatchRunning && (
                          <button
                            type="button"
                            onClick={clearBatchQueue}
                            className="text-[10px] text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 flex items-center gap-1"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Clear All</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {showBatchRename && batchQueue.length > 0 && (
                      <BatchRenameUtility
                        items={batchQueue}
                        isRunning={isBatchRunning}
                        onApplyNames={applyBatchRenamePattern}
                        onResetNames={resetBatchOutputNames}
                        onClose={() => setShowBatchRename(false)}
                      />
                    )}

                    {(batchQueue.length > 1 || isBatchRunning) && (
                      <BatchProgressChart
                        items={batchQueue}
                        isRunning={isBatchRunning}
                        progress={batchProgress}
                        theme={theme}
                      />
                    )}

                    {batchQueue.length === 0 ? (
                      <div className="p-3 bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80 rounded-lg text-center text-slate-600 dark:text-slate-400 text-[11px]">
                        No files in queue. Click above to select multiple HTML or ZIP files.
                      </div>
                    ) : (
                      <div className="max-h-44 overflow-y-auto space-y-1.5 pr-0.5">
                        {batchQueue.map((item, idx) => (
                          <div
                            key={item.id}
                            data-testid={`batch-queue-item-${idx}`}
                            draggable={!isBatchRunning}
                            onDragStart={() => setDraggedBatchIdx(idx)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.preventDefault();
                              if (draggedBatchIdx !== null && draggedBatchIdx !== idx) {
                                moveBatchItem(draggedBatchIdx, idx);
                              }
                              setDraggedBatchIdx(null);
                            }}
                            onDragEnd={() => setDraggedBatchIdx(null)}
                            className={`p-2 rounded-lg border flex items-center justify-between text-xs transition ${
                              draggedBatchIdx === idx
                                ? 'opacity-60 border-indigo-500 border-dashed'
                                : item.status === 'converting' || item.status === 'uploading'
                                ? 'bg-indigo-50 border-indigo-400 dark:bg-indigo-950/40 dark:border-indigo-600/60 shadow-sm'
                                : item.status === 'done'
                                ? 'bg-emerald-50 border-emerald-300 dark:bg-emerald-950/20 dark:border-emerald-800/50'
                                : item.status === 'error'
                                ? 'bg-rose-50 border-rose-300 dark:bg-rose-950/20 dark:border-rose-800/50'
                                : 'bg-white border-slate-200 dark:bg-slate-900/70 dark:border-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 overflow-hidden flex-1 mr-2">
                              {!isBatchRunning && (
                                <span
                                  className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 shrink-0"
                                  title="Drag to reorder batch queue"
                                >
                                  <GripVertical className="w-3.5 h-3.5" />
                                </span>
                              )}
                              <span className="font-mono tabular-nums text-[10px] text-slate-500 w-4 text-right shrink-0">
                                {idx + 1}.
                              </span>
                              <div className="truncate flex-1">
                                <div className="text-slate-800 dark:text-slate-200 font-medium truncate text-[11px]">
                                  {item.name}
                                </div>
                                {(item.outputName || item.result?.fileName) && (
                                  <div
                                    data-testid={`batch-item-output-name-${idx}`}
                                    className="text-[9px] font-mono text-indigo-700 dark:text-indigo-300 truncate"
                                    title={item.result?.fileName || item.outputName}
                                  >
                                    → {item.result?.fileName || item.outputName}
                                  </div>
                                )}
                                <div className="text-[9px] text-slate-600 dark:text-slate-400 flex items-center gap-2 tabular-nums">
                                  <span>{(item.size / 1024).toFixed(1)} KB</span>
                                  {item.result && (
                                    <span className="text-emerald-700 dark:text-emerald-400 font-mono">
                                      {item.result.pages}p • {(item.result.fileSize / 1024).toFixed(1)}KB • {item.result.durationMs}ms
                                    </span>
                                  )}
                                  {item.error && <span className="text-rose-600 dark:text-rose-400">{item.error}</span>}
                                </div>
                              </div>
                            </div>

                            {/* Status and Action */}
                            <div className="flex items-center gap-1 shrink-0">
                              {!isBatchRunning && batchQueue.length > 1 && (
                                <div className="flex flex-col -my-1">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    data-testid={`batch-move-up-${idx}`}
                                    onClick={() => moveBatchItem(idx, idx - 1)}
                                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-25 leading-none"
                                    title="Move up"
                                  >
                                    <ChevronUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === batchQueue.length - 1}
                                    data-testid={`batch-move-down-${idx}`}
                                    onClick={() => moveBatchItem(idx, idx + 1)}
                                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-25 leading-none"
                                    title="Move down"
                                  >
                                    <ChevronDown className="w-3 h-3" />
                                  </button>
                                </div>
                              )}
                              {item.status === 'pending' && (
                                <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded text-[9px] uppercase font-mono">
                                  Pending
                                </span>
                              )}
                              {(item.status === 'uploading' || item.status === 'converting') && (
                                <span className="px-1.5 py-0.5 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded text-[9px] font-medium flex items-center gap-1">
                                  <Loader2 className="w-2.5 h-2.5 animate-spin text-indigo-600 dark:text-indigo-400" />
                                  <span>{item.status === 'uploading' ? 'Upload...' : 'Rendering...'}</span>
                                </span>
                              )}
                              {item.status === 'done' && (
                                <div className="flex items-center gap-1">
                                  <span className="px-1.5 py-0.5 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 rounded text-[9px] font-semibold flex items-center gap-0.5">
                                    <Check className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                                    <span>Done</span>
                                  </span>
                                  {item.result && (
                                    <a
                                      href={item.result.downloadUrl}
                                      download={item.result.fileName}
                                      title="Download generated PDF"
                                      className="p-1 text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded"
                                    >
                                      <Download className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>
                              )}
                              {item.status === 'error' && (
                                <button
                                  type="button"
                                  data-testid={`batch-retry-item-${idx}`}
                                  onClick={() => retryFailedBatchItems(item.id)}
                                  className="px-1.5 py-0.5 bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 rounded text-[9px] font-semibold flex items-center gap-0.5"
                                  title="Retry this failed conversion"
                                >
                                  <RotateCcw className="w-2.5 h-2.5" />
                                  <span>Retry</span>
                                </button>
                              )}

                              {!isBatchRunning && (
                                <button
                                  type="button"
                                  onClick={() => removeBatchItem(item.id)}
                                  className="p-1 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 rounded"
                                  title="Remove item"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Batch Actions Button */}
                    {batchQueue.length > 0 && (
                      <div className="pt-1.5 space-y-1.5">
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            disabled={isBatchRunning}
                            onClick={() => runBatchQueue('convert')}
                            className="py-2 px-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/20 transition"
                          >
                            {isBatchRunning ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Play className="w-3.5 h-3.5" />
                            )}
                            <span>{isBatchRunning ? `Processing ${batchProgress.current}/${batchProgress.total}` : `Convert All (${batchQueue.length})`}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBatchRunning}
                            onClick={() => runBatchQueue('print')}
                            className="py-2 px-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-200 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 border border-slate-300 dark:border-slate-700 transition"
                          >
                            <Printer className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                            <span>Print All ({batchQueue.length})</span>
                          </button>
                        </div>

                        {isBatchRunning && (
                          <button
                            type="button"
                            onClick={() => {
                              batchCancelRef.current = true;
                              setIsBatchRunning(false);
                            }}
                            className="w-full py-1 text-[11px] text-rose-700 hover:text-rose-800 dark:text-rose-400 dark:hover:text-rose-300 bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-900/50 rounded text-center transition"
                          >
                            Cancel Remaining Queue
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {inputMode === 'code' && (
              <div className="space-y-2 relative">
                {recoverableDraft && (
                  <div
                    data-testid="draft-recovery-banner"
                    className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-600/50 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>Unsaved workspace draft found</span>
                      </div>
                      <div className="text-[10px] text-amber-700 dark:text-amber-300 truncate">
                        Saved {new Date(recoverableDraft.savedAt).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        data-testid="restore-draft-btn"
                        onClick={() => {
                          setRawHtml(recoverableDraft.rawHtml);
                          if (recoverableDraft.customCss) {
                            setOptions((prev) => ({ ...prev, customCss: recoverableDraft.customCss }));
                          }
                          setPreviewKey((k) => k + 1);
                          userEditedDraftRef.current = true;
                          setRecoverableDraft(null);
                        }}
                        className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold"
                      >
                        Restore Draft
                      </button>
                      <button
                        type="button"
                        data-testid="discard-draft-btn"
                        onClick={() => {
                          try {
                            localStorage.removeItem(WORKSPACE_DRAFT_KEY);
                          } catch {
                            // ignore
                          }
                          setRecoverableDraft(null);
                        }}
                        className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-amber-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium"
                      >
                        Discard
                      </button>
                    </div>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate">HTML Source:</span>
                  <div className="flex flex-wrap items-center gap-1 shrink-0">
                    <button
                      type="button"
                      data-testid="toggle-find-replace-btn"
                      onClick={() => setShowFindReplace((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition ${
                        showFindReplace
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                      }`}
                      title="Smart Find, Replace & {{Variable}} Refactoring (Ctrl+F)"
                    >
                      <Replace className="w-3 h-3" />
                      <span>Find</span>
                    </button>
                    <button
                      type="button"
                      data-testid="toggle-dom-outline-btn"
                      onClick={() => setShowDomOutline((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition ${
                        showDomOutline
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                      }`}
                      title="Toggle Live DOM Outline & Section Navigator"
                    >
                      <Columns3 className="w-3 h-3" />
                      <span>Outline</span>
                    </button>
                    <button
                      type="button"
                      data-testid="print-block-gallery-btn"
                      onClick={() => setShowPrintBlocksGallery((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition ${
                        showPrintBlocksGallery
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 border-violet-300 dark:border-violet-600/40'
                      }`}
                      title="One-Click Print Block & Callout Gallery"
                    >
                      <Blocks className="w-3 h-3" />
                      <span>Blocks</span>
                    </button>
                    <button
                      type="button"
                      data-testid="optimize-print-image-btn"
                      onClick={() => setShowImageOptimizerPopover((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition ${
                        showImageOptimizerPopover
                          ? 'bg-cyan-600 text-white border-cyan-600'
                          : 'bg-white dark:bg-slate-900 text-cyan-700 dark:text-cyan-300 border-cyan-300 dark:border-cyan-600/40'
                      }`}
                      title="300-DPI Print Image & Clipboard Screenshot Auto-Optimizer"
                    >
                      <ImageIcon className="w-3 h-3" />
                      <span>300DPI</span>
                    </button>
                    <button
                      type="button"
                      data-testid="insert-page-break-btn"
                      onClick={() => {
                        insertTextAtCursor('\n<div class="page-break" style="page-break-before: always; break-before: page;"></div>\n');
                        setShowPageBreaks(true);
                      }}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-amber-300 dark:border-amber-600/40 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100"
                      title="Insert explicit print page-break & enable boundary visualizer"
                    >
                      <span>+ Break</span>
                    </button>
                    <button
                      type="button"
                      data-testid="insert-csv-table-btn"
                      onClick={() => setShowCsvPasteBox((v) => !v)}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-emerald-300 dark:border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100"
                      title="Convert pasted CSV or Excel TSV rows into a styled print table"
                    >
                      <Table2 className="w-3 h-3" />
                      <span>CSV→Tbl</span>
                    </button>
                    <button
                      type="button"
                      data-testid="open-smart-table-builder-btn"
                      onClick={() => setShowSmartTableModal(true)}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-emerald-300 dark:border-emerald-600/40 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50"
                      title="Open Visual Smart Table & Financial Grid Builder"
                    >
                      <Table2 className="w-3 h-3" />
                      <span>Table</span>
                    </button>
                    <button
                      type="button"
                      data-testid="open-version-history-btn"
                      onClick={() => setShowVersionHistoryModal(true)}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-blue-300 dark:border-blue-600/40 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 hover:bg-blue-50"
                      title="Document Version History Diff & Time-Travel Inspector"
                    >
                      <History className="w-3 h-3" />
                      <span>Diff</span>
                    </button>
                    <button
                      type="button"
                      data-testid="toggle-selection-toolbar-btn"
                      onClick={() => setSelectionToolbarEnabled((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition ${
                        selectionToolbarEnabled
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                      }`}
                      title="Toggle Contextual Selection Floating Toolbar"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>SelBar</span>
                    </button>
                    <button
                      type="button"
                      data-testid="open-snippets-btn"
                      onClick={() => setShowSnippetDrawer((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition ${
                        showSnippetDrawer
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-500/40'
                      }`}
                    >
                      <Braces className="w-3 h-3" />
                      <span>Snippets</span>
                    </button>
                    <button
                      type="button"
                      data-testid="open-quick-insert-btn"
                      onClick={() => {
                        setQuickInsertQuery('');
                        setQuickInsertCategory('all');
                        setQuickInsertActiveIdx(0);
                        setShowQuickInsertBar((v) => !v);
                      }}
                      aria-pressed={showQuickInsertBar}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition ${
                        showQuickInsertBar
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-500/40'
                      }`}
                      title="Quick Insert (/ · {{) blocks & variable pills"
                    >
                      <Zap className="w-3 h-3" />
                      <span>Quick Insert</span>
                    </button>
                    <span className="text-[10px] text-slate-500 tabular-nums">{(rawHtml.length / 1024).toFixed(1)} KB</span>
                  </div>
                </div>
                {selectionToolbarEnabled && editorSelection && editorSelection.text.trim().length > 0 && (
                  <div
                    data-testid="editor-selection-floating-toolbar"
                    className="flex flex-wrap items-center gap-1 p-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white border border-slate-700 shadow-lg text-[10px]"
                  >
                    <span className="px-1.5 text-slate-400 font-mono tabular-nums">
                      {editorSelection.text.length} chars
                    </span>
                    <button
                      type="button"
                      data-testid="selection-action-keep-together"
                      onClick={() => {
                        const res = applySelectionTransform('keep-together', editorSelection.text, 'code');
                        userEditedDraftRef.current = true;
                        setRawHtml((prev) => prev.slice(0, editorSelection.start) + res.replacement + prev.slice(editorSelection.end));
                        setEditorSelection(null);
                        setPreviewKey((k) => k + 1);
                        pushActionToast({ variant: 'success', title: 'Selection Transformed', message: res.message });
                      }}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-blue-600 font-semibold"
                    >
                      Keep Together
                    </button>
                    <button
                      type="button"
                      data-testid="selection-action-to-variable"
                      onClick={() => {
                        const res = applySelectionTransform('to-variable', editorSelection.text, 'code');
                        userEditedDraftRef.current = true;
                        setRawHtml((prev) => prev.slice(0, editorSelection.start) + res.replacement + prev.slice(editorSelection.end));
                        setEditorSelection(null);
                        setPreviewKey((k) => k + 1);
                        pushActionToast({ variant: 'success', title: 'Extracted Variable', message: res.message });
                      }}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-indigo-600 font-semibold"
                    >
                      &#8594; Variable
                    </button>
                    <button
                      type="button"
                      data-testid="selection-action-callout"
                      onClick={() => {
                        const res = applySelectionTransform('callout', editorSelection.text, 'code');
                        userEditedDraftRef.current = true;
                        setRawHtml((prev) => prev.slice(0, editorSelection.start) + res.replacement + prev.slice(editorSelection.end));
                        setEditorSelection(null);
                        setPreviewKey((k) => k + 1);
                        pushActionToast({ variant: 'success', title: 'Callout Inserted', message: res.message });
                      }}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-600 font-semibold"
                    >
                      Callout
                    </button>
                    <button
                      type="button"
                      data-testid="selection-action-citation"
                      onClick={() => {
                        const res = applySelectionTransform('citation', editorSelection.text, 'code');
                        userEditedDraftRef.current = true;
                        setRawHtml((prev) => prev.slice(0, editorSelection.start) + res.replacement + prev.slice(editorSelection.end));
                        setEditorSelection(null);
                        setPreviewKey((k) => k + 1);
                        pushActionToast({ variant: 'success', title: 'Citation Added', message: res.message });
                      }}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-violet-600 font-semibold"
                    >
                      + Cite
                    </button>
                    <button
                      type="button"
                      data-testid="selection-action-divider"
                      onClick={() => {
                        const res = applySelectionTransform('divider', editorSelection.text, 'code');
                        userEditedDraftRef.current = true;
                        setRawHtml((prev) => prev.slice(0, editorSelection.start) + res.replacement + prev.slice(editorSelection.end));
                        setEditorSelection(null);
                        setPreviewKey((k) => k + 1);
                        pushActionToast({ variant: 'success', title: 'Divider Added', message: res.message });
                      }}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-amber-600 font-semibold"
                    >
                      + Divider
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(editorSelection.text, 'selection')}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-600 font-semibold"
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorSelection(null)}
                      className="ml-auto px-1 text-slate-400 hover:text-white"
                    >
                      ×
                    </button>
                  </div>
                )}
                {renderQuickInsertBar()}
                <textarea
                  ref={codeTextareaRef}
                  data-testid="html-source-textarea"
                  value={rawHtml}
                  style={{ fontSize: `${editorFontSizePx}px` }}
                  onChange={(e) => {
                    userEditedDraftRef.current = true;
                    setRawHtml(e.target.value);
                    setPreviewKey((k) => k + 1);
                    maybeAutoOpenQuickInsert(e.target.value, e.target.selectionStart);
                  }}
                  onScroll={syncEditorToPreviewScroll}
                  onClick={(e) => updateEditorCursorPos(e.currentTarget)}
                  onSelect={(e) => {
                    const ta = e.currentTarget;
                    updateEditorCursorPos(ta);
                    if (ta.selectionEnd > ta.selectionStart) {
                      setEditorSelection({
                        start: ta.selectionStart,
                        end: ta.selectionEnd,
                        text: ta.value.slice(ta.selectionStart, ta.selectionEnd),
                      });
                    } else if (editorSelection) {
                      setEditorSelection(null);
                    }
                  }}
                  onMouseUp={(e) => {
                    const ta = e.currentTarget;
                    updateEditorCursorPos(ta);
                    if (ta.selectionEnd > ta.selectionStart) {
                      setEditorSelection({
                        start: ta.selectionStart,
                        end: ta.selectionEnd,
                        text: ta.value.slice(ta.selectionStart, ta.selectionEnd),
                      });
                    } else if (editorSelection) {
                      setEditorSelection(null);
                    }
                  }}
                  onKeyUp={(e) => {
                    const ta = e.currentTarget;
                    updateEditorCursorPos(ta);
                    if (ta.selectionEnd > ta.selectionStart) {
                      setEditorSelection({
                        start: ta.selectionStart,
                        end: ta.selectionEnd,
                        text: ta.value.slice(ta.selectionStart, ta.selectionEnd),
                      });
                    } else if (editorSelection) {
                      setEditorSelection(null);
                    }
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                      e.preventDefault();
                      handleOptimizeAndEmbedImages(e.dataTransfer.files);
                    }
                  }}
                  onPaste={(e) => {
                    const files = e.clipboardData?.files;
                    if (files && files.length > 0 && Array.from(files).some((f) => f.type.startsWith('image/'))) {
                      e.preventDefault();
                      handleOptimizeAndEmbedImages(files);
                      return;
                    }
                    const text = e.clipboardData?.getData('text/plain') || '';
                    if (text.includes('\n') && (text.includes('\t') || /^[^,\n]+,[^,\n]+/m.test(text))) {
                      const converted = tabularTextToHtmlTable(text);
                      if (converted) {
                        e.preventDefault();
                        insertTextAtCursor(converted);
                        pushActionToast({
                          variant: 'success',
                          title: 'Converted Tabular Paste',
                          message: 'Formatted clipboard CSV/TSV into styled HTML table.',
                        });
                      }
                    }
                  }}
                  rows={6}
                  placeholder="<!DOCTYPE html><html><body><h1>Hello World</h1></body></html>"
                  className="w-full font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg p-2.5 text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500 leading-relaxed resize-none"
                />
                <SnippetLibraryDrawer
                  isOpen={showSnippetDrawer}
                  onClose={() => setShowSnippetDrawer(false)}
                  editorMode="html"
                  onInsertSnippet={(code) => insertTextAtCursor(code)}
                />
              </div>
            )}

            {inputMode === 'markdown' && (
              <div className="space-y-2 relative">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">Theme:</span>
                    <select
                      data-testid="markdown-theme-select"
                      value={markdownTheme}
                      onChange={(e) => setMarkdownTheme(e.target.value as 'editorial' | 'technical' | 'executive')}
                      className="text-[11px] font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-0.5 text-slate-800 dark:text-slate-200"
                    >
                      <option value="technical">Technical</option>
                      <option value="editorial">Editorial Serif</option>
                      <option value="executive">Executive Blue</option>
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 shrink-0">
                    <span className="text-[10px] font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                      {markdownStats.mathCount}m · {markdownStats.mermaidCount}d
                    </span>
                    <button
                      type="button"
                      data-testid="toggle-find-replace-btn"
                      onClick={() => setShowFindReplace((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                        showFindReplace
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <Replace className="w-3 h-3" />
                      <span>Find</span>
                    </button>
                    <button
                      type="button"
                      data-testid="toggle-dom-outline-btn"
                      onClick={() => setShowDomOutline((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                        showDomOutline
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <Columns3 className="w-3 h-3" />
                      <span>Outline</span>
                    </button>
                    <button
                      type="button"
                      data-testid="print-block-gallery-btn"
                      onClick={() => setShowPrintBlocksGallery((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                        showPrintBlocksGallery
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 border-violet-300 dark:border-violet-600/40'
                      }`}
                    >
                      <Blocks className="w-3 h-3" />
                      <span>Blocks</span>
                    </button>
                    <button
                      type="button"
                      data-testid="optimize-print-image-btn"
                      onClick={() => setShowImageOptimizerPopover((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                        showImageOptimizerPopover
                          ? 'bg-cyan-600 text-white border-cyan-600'
                          : 'bg-white dark:bg-slate-900 text-cyan-700 dark:text-cyan-300 border-cyan-300 dark:border-cyan-600/40'
                      }`}
                    >
                      <ImageIcon className="w-3 h-3" />
                      <span>300DPI</span>
                    </button>
                    <button
                      type="button"
                      data-testid="insert-page-break-btn"
                      onClick={() => {
                        insertTextAtCursor('\n\n<div style="page-break-before: always; break-before: page;"></div>\n\n');
                        setShowPageBreaks(true);
                      }}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-amber-300 dark:border-amber-600/40 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
                    >
                      <span>+ Break</span>
                    </button>
                    <button
                      type="button"
                      data-testid="insert-csv-table-btn"
                      onClick={() => setShowCsvPasteBox((v) => !v)}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-emerald-300 dark:border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300"
                    >
                      <Table2 className="w-3 h-3" />
                      <span>CSV→Tbl</span>
                    </button>
                    <button
                      type="button"
                      data-testid="open-smart-table-builder-btn"
                      onClick={() => setShowSmartTableModal(true)}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-emerald-300 dark:border-emerald-600/40 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300"
                      title="Open Visual Smart Table Builder"
                    >
                      <Table2 className="w-3 h-3" />
                      <span>Table</span>
                    </button>
                    <button
                      type="button"
                      data-testid="open-version-history-btn"
                      onClick={() => setShowVersionHistoryModal(true)}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-blue-300 dark:border-blue-600/40 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300"
                      title="Document Version History Diff Inspector"
                    >
                      <History className="w-3 h-3" />
                      <span>Diff</span>
                    </button>
                    <button
                      type="button"
                      data-testid="toggle-selection-toolbar-btn"
                      onClick={() => setSelectionToolbarEnabled((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition ${
                        selectionToolbarEnabled
                          ? 'bg-sky-600 text-white border-sky-600'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>SelBar</span>
                    </button>
                    <button
                      type="button"
                      data-testid="open-snippets-btn"
                      onClick={() => setShowSnippetDrawer((v) => !v)}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition ${
                        showSnippetDrawer
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-500/40'
                      }`}
                    >
                      <Braces className="w-3 h-3" />
                      <span>Snippets</span>
                    </button>
                    <button
                      type="button"
                      data-testid="open-quick-insert-btn"
                      onClick={() => {
                        setQuickInsertQuery('');
                        setQuickInsertCategory('all');
                        setQuickInsertActiveIdx(0);
                        setShowQuickInsertBar((v) => !v);
                      }}
                      aria-pressed={showQuickInsertBar}
                      className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border transition ${
                        showQuickInsertBar
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-500/40'
                      }`}
                      title="Quick Insert (/ · {{) blocks & variable pills"
                    >
                      <Zap className="w-3 h-3" />
                      <span>Quick Insert</span>
                    </button>
                  </div>
                </div>
                {selectionToolbarEnabled && editorSelection && editorSelection.text.trim().length > 0 && (
                  <div
                    data-testid="editor-selection-floating-toolbar"
                    className="flex flex-wrap items-center gap-1 p-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white border border-slate-700 shadow-lg text-[10px]"
                  >
                    <span className="px-1.5 text-slate-400 font-mono tabular-nums">
                      {editorSelection.text.length} chars
                    </span>
                    <button
                      type="button"
                      data-testid="selection-action-keep-together"
                      onClick={() => {
                        const res = applySelectionTransform('keep-together', editorSelection.text, 'markdown');
                        setMarkdownCode((prev) => prev.slice(0, editorSelection.start) + res.replacement + prev.slice(editorSelection.end));
                        setEditorSelection(null);
                        setPreviewKey((k) => k + 1);
                      }}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-blue-600 font-semibold"
                    >
                      Keep Together
                    </button>
                    <button
                      type="button"
                      data-testid="selection-action-to-variable"
                      onClick={() => {
                        const res = applySelectionTransform('to-variable', editorSelection.text, 'markdown');
                        setMarkdownCode((prev) => prev.slice(0, editorSelection.start) + res.replacement + prev.slice(editorSelection.end));
                        setEditorSelection(null);
                        setPreviewKey((k) => k + 1);
                      }}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-indigo-600 font-semibold"
                    >
                      &#8594; Variable
                    </button>
                    <button
                      type="button"
                      data-testid="selection-action-callout"
                      onClick={() => {
                        const res = applySelectionTransform('callout', editorSelection.text, 'markdown');
                        setMarkdownCode((prev) => prev.slice(0, editorSelection.start) + res.replacement + prev.slice(editorSelection.end));
                        setEditorSelection(null);
                        setPreviewKey((k) => k + 1);
                      }}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-600 font-semibold"
                    >
                      Callout
                    </button>
                    <button
                      type="button"
                      data-testid="selection-action-citation"
                      onClick={() => {
                        const res = applySelectionTransform('citation', editorSelection.text, 'markdown');
                        setMarkdownCode((prev) => prev.slice(0, editorSelection.start) + res.replacement + prev.slice(editorSelection.end));
                        setEditorSelection(null);
                        setPreviewKey((k) => k + 1);
                      }}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-violet-600 font-semibold"
                    >
                      + Cite
                    </button>
                    <button
                      type="button"
                      data-testid="selection-action-divider"
                      onClick={() => {
                        const res = applySelectionTransform('divider', editorSelection.text, 'markdown');
                        setMarkdownCode((prev) => prev.slice(0, editorSelection.start) + res.replacement + prev.slice(editorSelection.end));
                        setEditorSelection(null);
                        setPreviewKey((k) => k + 1);
                      }}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-amber-600 font-semibold"
                    >
                      + Divider
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(editorSelection.text, 'selection')}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-emerald-600 font-semibold"
                    >
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorSelection(null)}
                      className="ml-auto px-1 text-slate-400 hover:text-white"
                    >
                      ×
                    </button>
                  </div>
                )}
                {renderQuickInsertBar()}
                <textarea
                  ref={codeTextareaRef}
                  data-testid="markdown-source-textarea"
                  value={markdownCode}
                  style={{ fontSize: `${editorFontSizePx}px` }}
                  onChange={(e) => {
                    setMarkdownCode(e.target.value);
                    setPreviewKey((k) => k + 1);
                    maybeAutoOpenQuickInsert(e.target.value, e.target.selectionStart);
                  }}
                  onScroll={syncEditorToPreviewScroll}
                  onClick={(e) => updateEditorCursorPos(e.currentTarget)}
                  onSelect={(e) => {
                    const ta = e.currentTarget;
                    updateEditorCursorPos(ta);
                    if (ta.selectionEnd > ta.selectionStart) {
                      setEditorSelection({
                        start: ta.selectionStart,
                        end: ta.selectionEnd,
                        text: ta.value.slice(ta.selectionStart, ta.selectionEnd),
                      });
                    } else if (editorSelection) {
                      setEditorSelection(null);
                    }
                  }}
                  onMouseUp={(e) => {
                    const ta = e.currentTarget;
                    updateEditorCursorPos(ta);
                    if (ta.selectionEnd > ta.selectionStart) {
                      setEditorSelection({
                        start: ta.selectionStart,
                        end: ta.selectionEnd,
                        text: ta.value.slice(ta.selectionStart, ta.selectionEnd),
                      });
                    } else if (editorSelection) {
                      setEditorSelection(null);
                    }
                  }}
                  onKeyUp={(e) => {
                    const ta = e.currentTarget;
                    updateEditorCursorPos(ta);
                    if (ta.selectionEnd > ta.selectionStart) {
                      setEditorSelection({
                        start: ta.selectionStart,
                        end: ta.selectionEnd,
                        text: ta.value.slice(ta.selectionStart, ta.selectionEnd),
                      });
                    } else if (editorSelection) {
                      setEditorSelection(null);
                    }
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                      e.preventDefault();
                      handleOptimizeAndEmbedImages(e.dataTransfer.files);
                    }
                  }}
                  onPaste={(e) => {
                    const files = e.clipboardData?.files;
                    if (files && files.length > 0 && Array.from(files).some((f) => f.type.startsWith('image/'))) {
                      e.preventDefault();
                      handleOptimizeAndEmbedImages(files);
                      return;
                    }
                    const text = e.clipboardData?.getData('text/plain') || '';
                    if (text.includes('\n') && (text.includes('\t') || /^[^,\n]+,[^,\n]+/m.test(text))) {
                      const converted = tabularTextToMarkdownTable(text);
                      if (converted) {
                        e.preventDefault();
                        insertTextAtCursor(converted);
                        pushActionToast({
                          variant: 'success',
                          title: 'Converted Tabular Paste',
                          message: 'Formatted clipboard CSV/TSV into Markdown table.',
                        });
                      }
                    }
                  }}
                  rows={8}
                  placeholder="# Document Title&#10;&#10;Write Markdown + MDX + KaTeX ($E=mc^2$) + Mermaid diagrams..."
                  className="w-full font-mono bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg p-2.5 text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500 leading-relaxed resize-none"
                />
                <SnippetLibraryDrawer
                  isOpen={showSnippetDrawer}
                  onClose={() => setShowSnippetDrawer(false)}
                  editorMode="markdown"
                  onInsertSnippet={(code) => insertTextAtCursor(code)}
                />
              </div>
            )}

            {(inputMode === 'code' || inputMode === 'markdown') && (
              <>
                {showFindReplace && (
                  <div
                    data-testid="editor-find-replace-bar"
                    className="mt-2 p-2 rounded-lg border border-blue-300 dark:border-blue-700/60 bg-blue-50/80 dark:bg-blue-950/30 space-y-1.5 text-[11px]"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1 flex-1 min-w-0">
                        <input
                          type="text"
                          data-testid="find-query-input"
                          value={findQuery}
                          onChange={(e) => {
                            setFindQuery(e.target.value);
                            setActiveFindMatchIdx(0);
                          }}
                          placeholder="Find text or regex..."
                          className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px] text-slate-900 dark:text-slate-100"
                        />
                        <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[10px] tabular-nums shrink-0">
                          {findMatchesList.length} match{findMatchesList.length === 1 ? '' : 'es'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFindRegex((v) => !v)}
                        className={`px-1.5 py-0.5 rounded font-mono text-[10px] border ${
                          findRegex ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                        }`}
                        title="Toggle Regular Expression"
                      >
                        .*
                      </button>
                      <button
                        type="button"
                        onClick={() => setFindCaseSensitive((v) => !v)}
                        className={`px-1.5 py-0.5 rounded font-mono text-[10px] border ${
                          findCaseSensitive ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700'
                        }`}
                        title="Toggle Case Sensitive"
                      >
                        Aa
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToFindMatch(activeFindMatchIdx - 1)}
                        className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[10px]"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        onClick={() => jumpToFindMatch(activeFindMatchIdx + 1)}
                        className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[10px]"
                      >
                        Next
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowFindReplace(false)}
                        className="p-0.5 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        data-testid="replace-query-input"
                        value={replaceQuery}
                        onChange={(e) => setReplaceQuery(e.target.value)}
                        placeholder="Replace with (or varName)..."
                        className="flex-1 min-w-[130px] px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px] text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={handleReplaceSingleMatch}
                        disabled={findMatchesList.length === 0}
                        className="px-2 py-1 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-semibold text-[10px] disabled:opacity-40"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        data-testid="replace-all-btn"
                        onClick={handleReplaceAllMatches}
                        disabled={findMatchesList.length === 0}
                        className="px-2 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold text-[10px] disabled:opacity-40"
                      >
                        Replace All
                      </button>
                      <button
                        type="button"
                        data-testid="refactor-to-variable-btn"
                        onClick={handleRefactorSelectionToVariable}
                        disabled={!findQuery.trim() && !editorSelection?.text.trim()}
                        className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[10px] disabled:opacity-40"
                        title="Extract repeated literal into {{variable}} and bind it in Live Variables"
                      >
                        Extract → &#123;&#123;var&#125;&#125;
                      </button>
                    </div>
                  </div>
                )}

                {showPrintBlocksGallery && (
                  <div
                    data-testid="print-block-gallery-popover"
                    className="mt-2 p-2.5 rounded-lg border border-violet-300 dark:border-violet-700/60 bg-violet-50/80 dark:bg-violet-950/30 space-y-2 text-[11px]"
                  >
                    <div className="flex items-center justify-between font-semibold text-violet-900 dark:text-violet-200">
                      <span>One-Click Print Block &amp; Callout Gallery</span>
                      <button
                        type="button"
                        onClick={() => setShowPrintBlocksGallery(false)}
                        className="text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {PRINT_BLOCKS_GALLERY.map((blk) => (
                        <button
                          key={blk.id}
                          type="button"
                          data-testid={`insert-print-block-${blk.id}`}
                          onClick={() => {
                            insertTextAtCursor(inputMode === 'markdown' ? blk.markdown : blk.html);
                            setShowPrintBlocksGallery(false);
                            pushActionToast({
                              variant: 'success',
                              title: 'Inserted Print Block',
                              message: `Added ${blk.title} at cursor.`,
                            });
                          }}
                          className="p-2 rounded border border-violet-200 dark:border-violet-800 bg-white dark:bg-slate-900 hover:border-violet-500 text-left transition"
                        >
                          <div className="font-semibold text-[10px] text-slate-900 dark:text-slate-100 truncate">
                            {blk.title}
                          </div>
                          <div className="text-[9px] text-slate-500 dark:text-slate-400 truncate">
                            {blk.subtitle}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {showImageOptimizerPopover && (
                  <div
                    data-testid="image-optimizer-popover"
                    className="mt-2 p-2.5 rounded-lg border border-cyan-300 dark:border-cyan-700/60 bg-cyan-50/80 dark:bg-cyan-950/30 space-y-2 text-[11px]"
                  >
                    <div className="flex items-center justify-between font-semibold text-cyan-900 dark:text-cyan-200">
                      <span>300-DPI Canvas Image &amp; Clipboard Print Optimizer</span>
                      <button
                        type="button"
                        onClick={() => setShowImageOptimizerPopover(false)}
                        className="text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="flex items-center gap-1 text-[10px]">
                        <span>Max Width:</span>
                        <select
                          value={imageOptimizeMaxWidth}
                          onChange={(e) => setImageOptimizeMaxWidth(Number(e.target.value))}
                          className="px-1.5 py-0.5 rounded border border-cyan-300 dark:border-cyan-700 bg-white dark:bg-slate-950 text-[10px]"
                        >
                          <option value={1200}>1200px (Compact)</option>
                          <option value={1600}>1600px (300 DPI Print)</option>
                          <option value={2200}>2200px (Ultra Hi-DPI)</option>
                        </select>
                      </label>
                      <input
                        ref={optimizedImageInputRef}
                        type="file"
                        accept="image/*,.svg"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            handleOptimizeAndEmbedImages(e.target.files);
                            e.target.value = '';
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => optimizedImageInputRef.current?.click()}
                        className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-cyan-400 text-[10px] font-semibold"
                      >
                        Choose File...
                      </button>
                      <button
                        type="button"
                        data-testid="insert-sample-optimized-img-btn"
                        disabled={isOptimizingImage}
                        onClick={async () => {
                          const f = await generateSamplePrintFigureFile();
                          await handleOptimizeAndEmbedImages([f]);
                          setShowImageOptimizerPopover(false);
                        }}
                        className="px-2 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-semibold"
                      >
                        {isOptimizingImage ? 'Optimizing...' : 'Insert Sample Optimized Print Figure'}
                      </button>
                    </div>
                  </div>
                )}
                {showCsvPasteBox && (
                  <div
                    data-testid="csv-table-inserter-box"
                    className="mt-2 p-2.5 rounded-lg border border-emerald-300 dark:border-emerald-700/60 bg-emerald-50/70 dark:bg-emerald-950/30 space-y-2 text-[11px]"
                  >
                    <div className="flex items-center justify-between font-semibold text-emerald-900 dark:text-emerald-200">
                      <span>Paste CSV / Excel TSV Rows → Insert Formatted Table</span>
                      <button
                        type="button"
                        onClick={() => setShowCsvPasteBox(false)}
                        className="text-slate-500 hover:text-slate-800 dark:hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <textarea
                      data-testid="csv-table-textarea"
                      rows={3}
                      value={csvPasteInput}
                      onChange={(e) => setCsvPasteInput(e.target.value)}
                      placeholder={'Item,Qty,Price\nServer License,2,$450\nSupport Plan,1,$190'}
                      className="w-full font-mono text-[10px] p-2 rounded border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        data-testid="csv-table-apply-btn"
                        onClick={() => {
                          const tableStr =
                            inputMode === 'markdown'
                              ? tabularTextToMarkdownTable(csvPasteInput)
                              : tabularTextToHtmlTable(csvPasteInput);
                          if (tableStr) {
                            insertTextAtCursor(tableStr);
                            setShowCsvPasteBox(false);
                            setCsvPasteInput('');
                          }
                        }}
                        className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[10px]"
                      >
                        Insert {inputMode === 'markdown' ? 'Markdown' : 'HTML'} Table
                      </button>
                    </div>
                  </div>
                )}

                {detectedVariables.length > 0 && (
                  <div
                    data-testid="inline-variables-bar"
                    className="mt-2 p-2 rounded-lg border border-indigo-200 dark:border-indigo-700/50 bg-indigo-50/70 dark:bg-indigo-950/30 space-y-1.5 text-[10px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-indigo-800 dark:text-indigo-300">
                        Live {'{{variable}}'} Substitutions ({detectedVariables.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setInlineVariables({})}
                        className="text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Reset
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {detectedVariables.map((vName) => (
                        <div key={vName} className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded px-1.5 py-0.5">
                          <span className="font-mono text-[9px] text-indigo-700 dark:text-indigo-300 shrink-0">
                            {`{{${vName}}}`}
                          </span>
                          <input
                            type="text"
                            data-testid={`inline-var-input-${vName}`}
                            value={inlineVariables[vName] || ''}
                            onChange={(e) =>
                              setInlineVariables((prev) => ({ ...prev, [vName]: e.target.value }))
                            }
                            placeholder={vName}
                            className="w-full min-w-0 bg-transparent text-[10px] text-slate-900 dark:text-slate-100 focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div
                  data-testid="editor-stats-ink-bar"
                  className="mt-2 pt-2 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-400"
                >
                  <div className="flex items-center gap-2">
                    <span>{liveDocumentStats.words} words</span>
                    <span>·</span>
                    <span>~{liveDocumentStats.readingTimeMin}m read</span>
                    <span>·</span>
                    <span>Est. {liveDocumentStats.estPages}p</span>
                    <span>·</span>
                    <span
                      className={`px-1.5 py-0.2 rounded font-semibold ${
                        liveDocumentStats.inkLevel === 'heavy'
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                          : liveDocumentStats.inkLevel === 'medium'
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                            : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      }`}
                      title="Estimated printer ink/toner coverage per page"
                    >
                      Ink ~{liveDocumentStats.inkPercent}%
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      ref={inlineImageInputRef}
                      type="file"
                      accept="image/*,.svg"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          handleEmbedImageFilesInEditor(e.target.files);
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      type="button"
                      data-testid="embed-inline-image-btn"
                      onClick={() => inlineImageInputRef.current?.click()}
                      className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-800 text-blue-700 dark:text-blue-300 border border-slate-300 dark:border-slate-700 font-sans font-semibold flex items-center gap-1"
                      title="Drag & drop or select PNG/JPEG/SVG to embed inline as base64"
                    >
                      <ImageIcon className="w-2.5 h-2.5" />
                      <span>+ Image/SVG</span>
                    </button>
                    <button
                      type="button"
                      data-testid="toggle-minimap-btn"
                      onClick={() => setShowMinimapNavigator((v) => !v)}
                      aria-pressed={showMinimapNavigator}
                      className={`px-2 py-0.5 rounded font-sans font-semibold flex items-center gap-1 border transition ${
                        showMinimapNavigator
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                      }`}
                      title="Toggle Synchronized Minimap Navigator rail (44-52px)"
                    >
                      <Columns3 className="w-2.5 h-2.5" />
                      <span>Minimap</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {inputMode === 'slides' && (
              <div className="h-[46vh] overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
                <SlideDeckBuilderView
                  onCompiledHtmlChange={(html) => {
                    setCompiledSlidesHtml(html);
                    setPreviewKey((k) => k + 1);
                  }}
                  onConvertedPdf={(res) => {
                    handleOpenStudioResultInViewer(res);
                    fetchHistory();
                    pushActionToast({
                      variant: 'success',
                      title: 'Slide Deck PDF Ready',
                      message: `${res.fileName} (${res.pages} slides)`,
                    });
                  }}
                />
              </div>
            )}

            {inputMode === 'invoice' && (
              <div className="max-h-[46vh] overflow-y-auto pr-1">
                <InvoiceBuilderView
                  onLoadHtmlToEditor={(html) => {
                    userEditedDraftRef.current = true;
                    setRawHtml(html);
                    setInputMode('code');
                    setPreviewTab('screen');
                    setPreviewKey((k) => k + 1);
                  }}
                  onGeneratePdfResult={(res, msg) => {
                    handleOpenStudioResultInViewer(res);
                    pushActionToast({
                      variant: 'success',
                      title: 'Invoice Ready',
                      message: msg,
                    });
                  }}
                  onError={(msg) => setErrorMsg(msg)}
                />
              </div>
            )}

            {inputMode === 'bilingual' && (
              <div className="max-h-[46vh] overflow-y-auto pr-1">
                <BilingualBuilderView
                  onLoadHtmlToEditor={(html) => {
                    userEditedDraftRef.current = true;
                    setRawHtml(html);
                    setInputMode('code');
                    setPreviewTab('screen');
                    setPreviewKey((k) => k + 1);
                  }}
                  onGeneratePdfResult={(res, msg) => {
                    handleOpenStudioResultInViewer(res);
                    pushActionToast({
                      variant: 'success',
                      title: 'Bilingual Contract PDF Ready',
                      message: msg,
                    });
                  }}
                  onError={(msg) => setErrorMsg(msg)}
                />
              </div>
            )}

            {inputMode === 'url' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1.5">
                  Target Web URL:
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Globe className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                    <input
                      type="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://example.com"
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <button
                    onClick={() => setPreviewKey((k) => k + 1)}
                    className="px-3 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg border border-slate-300 dark:border-slate-700"
                  >
                    Load
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Engine waits for full networkidle and webfonts before converting.
                </p>
              </div>
            )}
          </div>

          {/* Conversion Options Accordion */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-slate-50/40 dark:bg-transparent">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1">
              <span className="flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Print & PDF Options
              </span>
            </div>

            {/* Section 0: PDF Export Presets */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900/40 shadow-xs dark:shadow-none">
              <button
                type="button"
                onClick={() => setOpenSection(openSection === 'presets' ? null : 'presets')}
                className="w-full px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <Bookmark className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>PDF Export Presets</span>
                  <span className="px-1.5 py-0.2 bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 rounded text-[9px] font-mono border border-amber-300 dark:border-amber-500/30 truncate max-w-[140px]">
                    {activePresetId
                      ? exportPresets.find((p) => p.id === activePresetId)?.name || `${exportPresets.length} saved`
                      : `${exportPresets.length} saved`}
                  </span>
                </span>
                {openSection === 'presets' ? <ChevronDown className="w-3.5 h-3.5 shrink-0" /> : <ChevronRight className="w-3.5 h-3.5 shrink-0" />}
              </button>
              {openSection === 'presets' && (
                <ExportPresetsPanel
                  presets={exportPresets}
                  activePresetId={activePresetId}
                  onSavePreset={handleSavePreset}
                  onLoadPreset={handleLoadPreset}
                  onDeletePreset={handleDeletePreset}
                />
              )}
            </div>

            {/* Section 1: Page Format & Layout */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900/40 shadow-xs dark:shadow-none">
              <button
                onClick={() => setOpenSection(openSection === 'page' ? null : 'page')}
                className="w-full px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex items-center gap-1.5">
                  <span>Page Size &amp; Orientation</span>
                  {options.pageRotation !== 0 && (
                    <span className="px-1.5 py-0.2 bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400 rounded text-[9px] font-semibold border border-blue-200 dark:border-blue-500/30 flex items-center gap-0.5 tabular-nums">
                      <RotateCw className="w-2.5 h-2.5" />
                      +{options.pageRotation}°
                    </span>
                  )}
                  {options.qrEnabled && (
                    <span className="px-1.5 py-0.2 bg-cyan-50 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 rounded text-[9px] font-semibold border border-cyan-300 dark:border-cyan-500/30 flex items-center gap-0.5">
                      <QrCode className="w-2.5 h-2.5" />
                      QR
                    </span>
                  )}
                  {options.pageRangeRules.some((r) => r.enabled && r.pages.trim().length > 0) && (
                    <span className="px-1.5 py-0.2 bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 rounded text-[9px] font-semibold border border-amber-300 dark:border-amber-500/30 tabular-nums">
                      {options.pageRangeRules.filter((r) => r.enabled && r.pages.trim().length > 0).length} Rules
                    </span>
                  )}
                </span>
                {openSection === 'page' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
              {openSection === 'page' && (
                <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-950/30 text-xs">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-slate-600 dark:text-slate-400 block mb-1">Page Format</label>
                      <select
                        value={options.pageSize}
                        onChange={(e) => setOptions({ ...options, pageSize: e.target.value })}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200"
                      >
                        <option value="A4">A4 (210 × 297 mm)</option>
                        <option value="Letter">US Letter (8.5 × 11 in)</option>
                        <option value="A3">A3 (297 × 420 mm)</option>
                        <option value="Legal">Legal (8.5 × 14 in)</option>
                        <option value="Tabloid">Tabloid (11 × 17 in)</option>
                        <option value="Executive">Executive</option>
                        <option value="Custom">Custom Dimensions</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-slate-600 dark:text-slate-400 block mb-1">Orientation</label>
                      <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded border border-slate-200 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => setOptions({ ...options, orientation: 'portrait' })}
                          className={`py-1 text-center rounded ${
                            options.orientation === 'portrait' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          Portrait
                        </button>
                        <button
                          type="button"
                          onClick={() => setOptions({ ...options, orientation: 'landscape' })}
                          className={`py-1 text-center rounded ${
                            options.orientation === 'landscape' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          Landscape
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Page Rotation (0, 90, 180, 270 degrees) */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-slate-700 dark:text-slate-400 flex items-center gap-1.5">
                        <RotateCw className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>Page Rotation</span>
                      </label>
                      <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                        {options.pageRotation === 0 ? 'Standard (0°)' : `Rotated +${options.pageRotation}°`}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 bg-slate-100 dark:bg-slate-900 p-0.5 rounded border border-slate-200 dark:border-slate-800 text-[11px]">
                      {([0, 90, 180, 270] as const).map((deg) => (
                        <button
                          key={deg}
                          type="button"
                          onClick={() => setOptions({ ...options, pageRotation: deg })}
                          className={`py-1 text-center rounded font-medium transition tabular-nums ${
                            options.pageRotation === deg
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          {deg === 0 ? '0° (None)' : `${deg}°`}
                        </button>
                      ))}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1">
                      Rotates all pages in the exported PDF file clockwise by the selected angle.
                    </p>
                  </div>

                  {options.pageSize === 'Custom' && (
                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                      <div>
                        <label className="text-slate-600 dark:text-slate-400 block mb-1">Width (mm)</label>
                        <input
                          type="number"
                          value={options.customWidth}
                          onChange={(e) => setOptions({ ...options, customWidth: e.target.value })}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="text-slate-600 dark:text-slate-400 block mb-1">Height (mm)</label>
                        <input
                          type="number"
                          value={options.customHeight}
                          onChange={(e) => setOptions({ ...options, customHeight: e.target.value })}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200"
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 items-center">
                    <div>
                      <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1 tabular-nums">
                        <span>Scale: {Math.round(options.scale * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.5"
                        max="2.0"
                        step="0.05"
                        value={options.scale}
                        onChange={(e) => setOptions({ ...options, scale: parseFloat(e.target.value) })}
                        className="w-full accent-blue-600 dark:accent-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 dark:text-slate-400 block mb-1">Page Ranges</label>
                      <input
                        type="text"
                        placeholder="e.g. 1-3, 5 (all)"
                        value={options.pageRanges}
                        onChange={(e) => setOptions({ ...options, pageRanges: e.target.value })}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-4 pt-1">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={options.background}
                        onChange={(e) => setOptions({ ...options, background: e.target.checked })}
                        className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 accent-blue-600 dark:accent-blue-500"
                      />
                      <span>Background graphics</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={options.rasterMode}
                        onChange={(e) => setOptions({ ...options, rasterMode: e.target.checked })}
                        className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 accent-blue-600 dark:accent-blue-500"
                      />
                      <span>Raster 2x mode (Canvas)</span>
                    </label>
                  </div>

                  {/* Compression & Optimization Settings */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-slate-700 dark:text-slate-300 font-medium flex items-center gap-1.5">
                        <Gauge className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span>Compression & Quality</span>
                      </label>
                      <span className="text-[10px] text-slate-600 dark:text-slate-400 uppercase tracking-wider font-mono">
                        {options.compression === 'high' ? 'Lossless' : options.compression === 'balanced' ? 'Balanced' : 'Max Compact'}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-1" data-testid="compression-estimator-grid">
                      <button
                        type="button"
                        onClick={() => setOptions({ ...options, compression: 'high' })}
                        className={`p-2 rounded-lg border text-left transition flex flex-col justify-between ${
                          options.compression === 'high'
                            ? 'bg-blue-50 border-blue-500 text-blue-900 dark:bg-blue-600/20 dark:border-blue-500 dark:text-white shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 dark:bg-slate-900/70 dark:border-slate-800 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="font-semibold text-[11px] leading-tight flex items-center justify-between mb-1">
                          <span>High Quality</span>
                          {options.compression === 'high' && <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />}
                        </div>
                        <span className="text-[10px] text-slate-600 dark:text-slate-400 leading-snug">
                          Uncompressed, 100% original image fidelity
                        </span>
                        {compressionEstimates?.estimates?.high && (
                          <span className="mt-1.5 text-[9px] font-mono tabular-nums text-blue-700 dark:text-blue-300 font-semibold">
                            ~{Math.max(1, Math.round(compressionEstimates.estimates.high.bytes / 1024))} KB (Base)
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setOptions({ ...options, compression: 'balanced' })}
                        className={`p-2 rounded-lg border text-left transition flex flex-col justify-between ${
                          options.compression === 'balanced'
                            ? 'bg-blue-50 border-blue-500 text-blue-900 dark:bg-blue-600/20 dark:border-blue-500 dark:text-white shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 dark:bg-slate-900/70 dark:border-slate-800 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="font-semibold text-[11px] leading-tight flex items-center justify-between mb-1">
                          <span>Balanced</span>
                          {options.compression === 'balanced' && <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />}
                        </div>
                        <span className="text-[10px] text-slate-600 dark:text-slate-400 leading-snug">
                          Optimal web size (max 1200px, 80% JPEG)
                        </span>
                        {compressionEstimates?.estimates?.balanced && (
                          <span className="mt-1.5 text-[9px] font-mono tabular-nums text-emerald-700 dark:text-emerald-300 font-semibold">
                            ~{Math.max(1, Math.round(compressionEstimates.estimates.balanced.bytes / 1024))} KB (-{compressionEstimates.estimates.balanced.savingsPct}%)
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setOptions({ ...options, compression: 'small' })}
                        className={`p-2 rounded-lg border text-left transition flex flex-col justify-between ${
                          options.compression === 'small'
                            ? 'bg-blue-50 border-blue-500 text-blue-900 dark:bg-blue-600/20 dark:border-blue-500 dark:text-white shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 dark:bg-slate-900/70 dark:border-slate-800 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="font-semibold text-[11px] leading-tight flex items-center justify-between mb-1">
                          <span>Small Size</span>
                          {options.compression === 'small' && <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />}
                        </div>
                        <span className="text-[10px] text-slate-600 dark:text-slate-400 leading-snug">
                          Compressed / Downsampled (max 800px, 60%)
                        </span>
                        {compressionEstimates?.estimates?.small && (
                          <span className="mt-1.5 text-[9px] font-mono tabular-nums text-emerald-700 dark:text-emerald-300 font-semibold">
                            ~{Math.max(1, Math.round(compressionEstimates.estimates.small.bytes / 1024))} KB (-{compressionEstimates.estimates.small.savingsPct}%)
                          </span>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Embedded QR Code Reference Link */}
                  <div data-testid="qr-code-section" className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between p-2 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded">
                      <div className="flex items-center gap-2 min-w-0">
                        <QrCode className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                        <div className="min-w-0">
                          <span className="font-medium text-slate-800 dark:text-slate-200 block">Embed QR Code Link</span>
                          <span className="text-[10px] text-slate-600 dark:text-slate-400 block truncate">
                            Permanent vector QR reference &amp; clickable URI on PDF
                          </span>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer shrink-0">
                        <input
                          type="checkbox"
                          data-testid="qr-code-toggle"
                          checked={options.qrEnabled}
                          onChange={(e) => setOptions({ ...options, qrEnabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-8 h-4 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-cyan-600"></div>
                      </label>
                    </div>

                    {options.qrEnabled && (
                      <div className="space-y-2.5 pl-0.5">
                        {/* URL or Text Content + Live Preview */}
                        <div className="flex gap-2.5 items-start">
                          <div className="flex-1 space-y-1.5">
                            <div>
                              <label className="text-slate-600 dark:text-slate-400 block mb-1">URL or Text Content</label>
                              <input
                                type="text"
                                data-testid="qr-code-content-input"
                                value={options.qrContent}
                                onChange={(e) => setOptions({ ...options, qrContent: e.target.value })}
                                placeholder="https://example.com/verify or reference text..."
                                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                              />
                            </div>
                            <div>
                              <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
                                <span>QR Size</span>
                                <span className="font-mono tabular-nums text-cyan-700 dark:text-cyan-300 font-semibold">{options.qrSizeMm} mm</span>
                              </div>
                              <input
                                type="range"
                                data-testid="qr-code-size-slider"
                                min="10"
                                max="60"
                                step="2"
                                value={options.qrSizeMm}
                                onChange={(e) => setOptions({ ...options, qrSizeMm: parseInt(e.target.value, 10) })}
                                className="w-full accent-cyan-600 dark:accent-cyan-500"
                              />
                            </div>
                          </div>

                          <div className="w-16 h-16 shrink-0 bg-white rounded-md border border-slate-300 dark:border-slate-700 p-1 flex items-center justify-center shadow">
                            {qrPreviewDataUrl ? (
                              <img
                                src={qrPreviewDataUrl}
                                alt="QR Code Preview"
                                className="w-full h-full object-contain"
                              />
                            ) : (
                              <QrCode className="w-6 h-6 text-slate-400" />
                            )}
                          </div>
                        </div>

                        {/* Placement Position */}
                        <div>
                          <label className="text-slate-600 dark:text-slate-400 block mb-1">Placement Position</label>
                          <div className="grid grid-cols-5 gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded border border-slate-200 dark:border-slate-800 text-[10px]">
                            {([
                              { id: 'top-left', label: 'Top L' },
                              { id: 'top-right', label: 'Top R' },
                              { id: 'bottom-left', label: 'Bot L' },
                              { id: 'bottom-right', label: 'Bot R' },
                              { id: 'custom', label: 'Custom' },
                            ] as const).map((pos) => (
                              <button
                                key={pos.id}
                                type="button"
                                data-testid={`qr-pos-${pos.id}`}
                                onClick={() => setOptions({ ...options, qrPosition: pos.id })}
                                className={`py-1 text-center rounded font-medium transition ${
                                  options.qrPosition === pos.id
                                    ? 'bg-cyan-600 text-white shadow-sm'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-white dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/60'
                                }`}
                              >
                                {pos.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Custom X/Y Coordinates OR Corner Edge Margin */}
                        {options.qrPosition === 'custom' ? (
                          <div className="p-2 bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-slate-600 dark:text-slate-400">Custom Coordinates</span>
                              <div className="flex bg-slate-100 dark:bg-slate-950 p-0.5 rounded border border-slate-200 dark:border-slate-800 text-[10px]">
                                {(['mm', '%', 'px'] as const).map((unit) => (
                                  <button
                                    key={unit}
                                    type="button"
                                    onClick={() => setOptions({ ...options, qrUnit: unit })}
                                    className={`px-1.5 py-0.5 rounded ${
                                      options.qrUnit === unit ? 'bg-cyan-600 text-white' : 'text-slate-600 dark:text-slate-400'
                                    }`}
                                  >
                                    {unit}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">X ({options.qrUnit})</label>
                                <input
                                  type="number"
                                  data-testid="qr-custom-x"
                                  value={options.qrX}
                                  onChange={(e) => setOptions({ ...options, qrX: parseFloat(e.target.value) || 0 })}
                                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs"
                                />
                              </div>
                              <div>
                                <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Y ({options.qrUnit})</label>
                                <input
                                  type="number"
                                  data-testid="qr-custom-y"
                                  value={options.qrY}
                                  onChange={(e) => setOptions({ ...options, qrY: parseFloat(e.target.value) || 0 })}
                                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Edge Margin (mm)</label>
                              <input
                                type="number"
                                min="0"
                                max="60"
                                value={options.qrMarginMm}
                                onChange={(e) => setOptions({ ...options, qrMarginMm: Math.max(0, parseFloat(e.target.value) || 0) })}
                                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs"
                              />
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Apply To Pages</label>
                              <select
                                value={options.qrPages}
                                onChange={(e) => setOptions({ ...options, qrPages: e.target.value as 'all' | 'first' | 'last' })}
                                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs"
                              >
                                <option value="all">All Pages</option>
                                <option value="first">First Page Only</option>
                                <option value="last">Last Page Only</option>
                              </select>
                            </div>
                          </div>
                        )}

                        {/* Optional Label & Clickable URI Toggle */}
                        <div className="grid grid-cols-2 gap-2 items-center">
                          <div>
                            <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Optional Caption</label>
                            <input
                              type="text"
                              value={options.qrLabel}
                              onChange={(e) => setOptions({ ...options, qrLabel: e.target.value })}
                              placeholder="e.g. Scan to verify"
                              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs"
                            />
                          </div>
                          {options.qrPosition === 'custom' && (
                            <div>
                              <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Apply To Pages</label>
                              <select
                                value={options.qrPages}
                                onChange={(e) => setOptions({ ...options, qrPages: e.target.value as 'all' | 'first' | 'last' })}
                                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs"
                              >
                                <option value="all">All Pages</option>
                                <option value="first">First Page Only</option>
                                <option value="last">Last Page Only</option>
                              </select>
                            </div>
                          )}
                          {options.qrPosition !== 'custom' && (
                            <label className="flex items-center gap-1.5 cursor-pointer text-[11px] text-slate-700 dark:text-slate-300 pt-3">
                              <input
                                type="checkbox"
                                checked={options.qrClickableLink}
                                onChange={(e) => setOptions({ ...options, qrClickableLink: e.target.checked })}
                                className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 accent-cyan-600 dark:accent-cyan-500"
                              />
                              <span>Clickable PDF link</span>
                            </label>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Page Range Rules */}
                  <div data-testid="page-range-rules-section" className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <ListTree className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <div className="min-w-0">
                          <span className="font-medium text-slate-800 dark:text-slate-200 block">Page Range Rules</span>
                          <span className="text-[10px] text-slate-600 dark:text-slate-400 block">
                            Override watermark, orientation, or header/footer by comma-separated page indices
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="add-page-rule-btn"
                        onClick={() => {
                          const newRule: PageRangeRuleItem = {
                            id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                            enabled: true,
                            pages: '1',
                            action: 'watermark_only',
                            watermarkText: options.watermarkText || 'CONFIDENTIAL',
                          };
                          setOptions((prev) => ({
                            ...prev,
                            pageRangeRules: [...prev.pageRangeRules, newRule],
                          }));
                        }}
                        className="px-2 py-1 bg-amber-50 hover:bg-amber-100 dark:bg-amber-600/20 dark:hover:bg-amber-600/35 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-500/40 rounded text-[10px] font-semibold shrink-0 transition"
                      >
                        + Add Rule
                      </button>
                    </div>

                    {/* Quick Rule Presets */}
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        data-testid="quick-rule-watermark-p1"
                        onClick={() =>
                          setOptions((prev) => ({
                            ...prev,
                            pageRangeRules: [
                              ...prev.pageRangeRules,
                              {
                                id: `rule-${Date.now()}-wm`,
                                enabled: true,
                                pages: '1',
                                action: 'watermark_only',
                                watermarkText: prev.watermarkText || 'CONFIDENTIAL',
                              },
                            ],
                          }))
                        }
                        className="px-1.5 py-0.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded text-[9px] transition"
                      >
                        + Watermark P1 Only
                      </button>
                      <button
                        type="button"
                        data-testid="quick-rule-landscape-p5"
                        onClick={() =>
                          setOptions((prev) => ({
                            ...prev,
                            pageRangeRules: [
                              ...prev.pageRangeRules,
                              {
                                id: `rule-${Date.now()}-land`,
                                enabled: true,
                                pages: '5',
                                action: 'landscape',
                              },
                            ],
                          }))
                        }
                        className="px-1.5 py-0.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded text-[9px] transition"
                      >
                        + Landscape P5
                      </button>
                      <button
                        type="button"
                        data-testid="quick-rule-noheader-p2"
                        onClick={() =>
                          setOptions((prev) => ({
                            ...prev,
                            pageRangeRules: [
                              ...prev.pageRangeRules,
                              {
                                id: `rule-${Date.now()}-nohdr`,
                                enabled: true,
                                pages: '2',
                                action: 'remove_header',
                              },
                            ],
                          }))
                        }
                        className="px-1.5 py-0.5 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded text-[9px] transition"
                      >
                        + Remove Header P2
                      </button>
                    </div>

                    {options.pageRangeRules.length === 0 ? (
                      <div className="p-2.5 bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80 rounded text-[10px] text-slate-500 text-center">
                        No page rules defined. Add a rule or click a quick preset above.
                      </div>
                    ) : (
                      <div data-testid="page-range-rules-list" className="space-y-2">
                        {options.pageRangeRules.map((rule, idx) => {
                          const parsedPages = parsePageIndicesPreview(rule.pages);
                          return (
                            <div
                              key={rule.id}
                              data-testid={`page-rule-card-${idx}`}
                              className={`p-2 rounded-lg border space-y-1.5 transition ${
                                rule.enabled
                                  ? 'bg-white dark:bg-slate-900/80 border-slate-300 dark:border-slate-700'
                                  : 'bg-slate-100 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800/60 opacity-60'
                              }`}
                            >
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  data-testid={`page-rule-enabled-${idx}`}
                                  checked={rule.enabled}
                                  onChange={(e) => {
                                    const checked = e.target.checked;
                                    setOptions((prev) => ({
                                      ...prev,
                                      pageRangeRules: prev.pageRangeRules.map((r) =>
                                        r.id === rule.id ? { ...r, enabled: checked } : r
                                      ),
                                    }));
                                  }}
                                  className="rounded bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 accent-amber-500 shrink-0"
                                  title="Enable or disable this rule"
                                />
                                <select
                                  data-testid={`page-rule-action-${idx}`}
                                  value={rule.action}
                                  onChange={(e) => {
                                    const nextAction = e.target.value as PageRangeRuleAction;
                                    setOptions((prev) => ({
                                      ...prev,
                                      pageRangeRules: prev.pageRangeRules.map((r) =>
                                        r.id === rule.id
                                          ? {
                                              ...r,
                                              action: nextAction,
                                              watermarkText:
                                                nextAction === 'watermark_only' && !r.watermarkText
                                                  ? prev.watermarkText || 'CONFIDENTIAL'
                                                  : r.watermarkText,
                                            }
                                          : r
                                      ),
                                    }));
                                  }}
                                  className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1 text-[11px] text-slate-900 dark:text-slate-200"
                                >
                                  <option value="watermark_only">Apply watermark only to pages</option>
                                  <option value="watermark_exclude">Exclude watermark from pages</option>
                                  <option value="landscape">Landscape orientation on pages</option>
                                  <option value="portrait">Portrait orientation on pages</option>
                                  <option value="remove_header">Remove header from pages</option>
                                  <option value="remove_footer">Remove footer from pages</option>
                                  <option value="remove_header_footer">Remove header &amp; footer from pages</option>
                                </select>
                                <button
                                  type="button"
                                  data-testid={`page-rule-delete-${idx}`}
                                  onClick={() =>
                                    setOptions((prev) => ({
                                      ...prev,
                                      pageRangeRules: prev.pageRangeRules.filter((r) => r.id !== rule.id),
                                    }))
                                  }
                                  className="p-1 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 rounded shrink-0"
                                  title="Delete rule"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="grid grid-cols-1 gap-1.5">
                                <div className="flex items-center gap-2">
                                  <label className="text-[10px] text-slate-600 dark:text-slate-400 shrink-0">
                                    Page Indices:
                                  </label>
                                  <input
                                    type="text"
                                    data-testid={`page-rule-pages-${idx}`}
                                    value={rule.pages}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setOptions((prev) => ({
                                        ...prev,
                                        pageRangeRules: prev.pageRangeRules.map((r) =>
                                          r.id === rule.id ? { ...r, pages: val } : r
                                        ),
                                      }));
                                    }}
                                    placeholder="e.g. 1, 3, 5"
                                    className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-[11px] font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                                  />
                                </div>

                                {rule.action === 'watermark_only' && (
                                  <div className="flex items-center gap-2">
                                    <label className="text-[10px] text-slate-600 dark:text-slate-400 shrink-0">
                                      Watermark Text:
                                    </label>
                                    <input
                                      type="text"
                                      data-testid={`page-rule-wm-text-${idx}`}
                                      value={rule.watermarkText ?? ''}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setOptions((prev) => ({
                                          ...prev,
                                          pageRangeRules: prev.pageRangeRules.map((r) =>
                                            r.id === rule.id ? { ...r, watermarkText: val } : r
                                          ),
                                        }));
                                      }}
                                      placeholder={options.watermarkText || 'CONFIDENTIAL'}
                                      className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-[10px] font-mono text-slate-900 dark:text-slate-200 focus:outline-none focus:border-amber-500"
                                    />
                                  </div>
                                )}

                                <div className="flex items-center justify-between text-[9px]">
                                  {parsedPages.length > 0 ? (
                                    <span className="text-amber-700 dark:text-amber-300 font-mono">
                                      Targets: {parsedPages.map((n) => `P${n}`).join(', ')}
                                    </span>
                                  ) : (
                                    <span className="text-rose-600 dark:text-rose-400">
                                      Enter comma-separated page numbers (e.g. 1, 2, 5)
                                    </span>
                                  )}
                                  <span className="text-slate-500">Comma-separated or ranges (2-4)</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Section 2: Margins */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900/40 shadow-xs dark:shadow-none">
              <button
                onClick={() => setOpenSection(openSection === 'margins' ? null : 'margins')}
                className="w-full px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span>Margins (Presets & Custom mm)</span>
                {openSection === 'margins' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
              {openSection === 'margins' && (
                <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50/70 dark:bg-slate-950/30 text-xs">
                  <div className="grid grid-cols-4 gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded border border-slate-200 dark:border-slate-800">
                    {(['none', 'normal', 'minimal', 'custom'] as const).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setOptions({ ...options, marginPreset: preset })}
                        className={`py-1 text-center capitalize rounded ${
                          options.marginPreset === preset ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>

                  {options.marginPreset === 'custom' && (
                    <div className="grid grid-cols-4 gap-2 pt-1">
                      <div>
                        <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Top (mm)</label>
                        <input
                          type="number"
                          value={options.marginTop}
                          onChange={(e) => setOptions({ ...options, marginTop: e.target.value })}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Bottom (mm)</label>
                        <input
                          type="number"
                          value={options.marginBottom}
                          onChange={(e) => setOptions({ ...options, marginBottom: e.target.value })}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Left (mm)</label>
                        <input
                          type="number"
                          value={options.marginLeft}
                          onChange={(e) => setOptions({ ...options, marginLeft: e.target.value })}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Right (mm)</label>
                        <input
                          type="number"
                          value={options.marginRight}
                          onChange={(e) => setOptions({ ...options, marginRight: e.target.value })}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Section 3: Headers & Footers with Dynamic Variables */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900/40 shadow-xs dark:shadow-none">
              <button
                type="button"
                data-testid="header-footer-accordion-btn"
                onClick={() => setOpenSection(openSection === 'header' ? null : 'header')}
                className="w-full px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Header & Footer (Page Numbers)</span>
                  {options.enableHeaderFooter && (
                    <span className="text-[10px] text-blue-700 dark:text-blue-300 font-mono">
                      · ON
                    </span>
                  )}
                  {hasUnappliedHfChanges && (
                    <span className="text-[10px] text-amber-700 dark:text-amber-300 font-medium">
                      · Draft
                    </span>
                  )}
                </span>
                {openSection === 'header' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
              {openSection === 'header' && (
                <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-950/30 text-xs">
                  {/* Master Toggle */}
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        data-testid="enable-header-footer-checkbox"
                        checked={options.enableHeaderFooter}
                        onChange={(e) => setOptions({ ...options, enableHeaderFooter: e.target.checked })}
                        className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 accent-blue-600 dark:accent-blue-500"
                      />
                      <span className="font-medium text-slate-800 dark:text-slate-200">Inject Header & Footer into PDF</span>
                    </label>
                    {options.enableHeaderFooter && (
                      <div className="flex gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded border border-slate-200 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => setHfViewMode('builder')}
                          className={`px-2 py-0.5 rounded text-[10px] ${
                            hfViewMode === 'builder' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                        >
                          Visual Builder
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (hfViewMode === 'builder') {
                              setRawHeaderDraft(draftHeaderHtml);
                              setRawFooterDraft(draftFooterHtml);
                            }
                            setHfViewMode('raw');
                          }}
                          className={`px-2 py-0.5 rounded text-[10px] ${
                            hfViewMode === 'raw' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                        >
                          Raw HTML
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Real-Time Miniaturized Page Layout Preview */}
                  <HeaderFooterPageLayoutPreview
                    pageSize={options.pageSize}
                    customWidth={options.customWidth}
                    customHeight={options.customHeight}
                    orientation={options.orientation}
                    marginTop={options.marginTop}
                    marginBottom={options.marginBottom}
                    marginLeft={options.marginLeft}
                    marginRight={options.marginRight}
                    isMasterEnabled={options.enableHeaderFooter}
                    viewMode={hfViewMode}
                    headerEnabled={headerEnabled}
                    headerLeft={headerLeft}
                    headerCenter={headerCenter}
                    headerRight={headerRight}
                    headerBorder={headerBorder}
                    footerEnabled={footerEnabled}
                    footerLeft={footerLeft}
                    footerCenter={footerCenter}
                    footerRight={footerRight}
                    footerBorder={footerBorder}
                    fontSize={hfFontSize}
                    color={hfColor}
                    rawHeaderHtml={rawHeaderDraft}
                    rawFooterHtml={rawFooterDraft}
                    documentTitle={extractDocumentTitleFromHtml(rawHtml, options.metaTitle)}
                    documentUrl={urlInput || 'https://studio.local/document'}
                    hasUnappliedChanges={hasUnappliedHfChanges}
                    appliedNotice={hfAppliedNotice}
                    onApplyTemplate={handleApplyHfTemplate}
                    onRevertDraft={handleRevertHfDraft}
                    onSlotClick={handleFocusHfSlot}
                  />

                  {options.enableHeaderFooter && (
                    <div className="space-y-3 pt-1 border-t border-slate-200 dark:border-slate-800/80">
                      {/* 1-Click Auto-Injection Presets */}
                      <div>
                        <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">1-Click Layout Presets</label>
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() => applyHfPreset('page-x-of-y')}
                            className={`p-1.5 rounded text-left border transition text-[10px] ${
                              hfPreset === 'page-x-of-y'
                                ? 'bg-blue-50 text-blue-900 border-blue-500 dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-500'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800'
                            }`}
                          >
                            <div className="font-semibold">Page X of Y (Center)</div>
                            <div className="text-[9px] text-slate-600 dark:text-slate-400">Clean footer page count only</div>
                          </button>
                          <button
                            type="button"
                            data-testid="hf-preset-formal"
                            onClick={() => applyHfPreset('formal')}
                            className={`p-1.5 rounded text-left border transition text-[10px] ${
                              hfPreset === 'formal'
                                ? 'bg-blue-50 text-blue-900 border-blue-500 dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-500'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800'
                            }`}
                          >
                            <div className="font-semibold">Formal Document</div>
                            <div className="text-[9px] text-slate-600 dark:text-slate-400">Title + Date header, Page # footer</div>
                          </button>
                          <button
                            type="button"
                            data-testid="hf-preset-executive"
                            onClick={() => applyHfPreset('executive')}
                            className={`p-1.5 rounded text-left border transition text-[10px] ${
                              hfPreset === 'executive'
                                ? 'bg-blue-50 text-blue-900 border-blue-500 dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-500'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800'
                            }`}
                          >
                            <div className="font-semibold">Executive Report</div>
                            <div className="text-[9px] text-slate-600 dark:text-slate-400">Title + Date, Confidential notice</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => applyHfPreset('metadata')}
                            className={`p-1.5 rounded text-left border transition text-[10px] ${
                              hfPreset === 'metadata'
                                ? 'bg-blue-50 text-blue-900 border-blue-500 dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-500'
                                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800'
                            }`}
                          >
                            <div className="font-semibold">Audit Metadata</div>
                            <div className="text-[9px] text-slate-600 dark:text-slate-400">Title, URL, Date & Page #</div>
                          </button>
                        </div>
                      </div>

                      {/* 1-Click Page X vs Page X of Y Toggle */}
                      <div className="p-2 bg-white dark:bg-slate-900/80 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] font-medium text-slate-800 dark:text-slate-200">Page Number Format</div>
                          <div className="text-[9px] text-slate-600 dark:text-slate-400">
                            Active:{' '}
                            <span data-testid="page-format-status" className="font-mono text-blue-700 dark:text-blue-300">
                              {currentPageNumberFormat === 'page-x-of-y'
                                ? 'Page X of Y'
                                : currentPageNumberFormat === 'page-x'
                                ? 'Page X'
                                : 'None'}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid="toggle-page-format-btn"
                          onClick={handleTogglePageNumberFormat}
                          className="px-2.5 py-1.5 rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-blue-600/20 dark:hover:bg-blue-600/35 text-blue-700 dark:text-blue-200 border border-blue-300 dark:border-blue-500/40 text-[10px] font-semibold flex items-center gap-1.5 transition shrink-0"
                          title="Automatically toggle between 'Page X' and 'Page X of Y' without editing HTML"
                        >
                          <RotateCw className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                          <span>
                            {currentPageNumberFormat === 'page-x-of-y'
                              ? 'Toggle to Page X'
                              : 'Toggle to Page X of Y'}
                          </span>
                        </button>
                      </div>

                      {/* Dynamic Variable Token Badges */}
                      <div className="p-2 bg-white dark:bg-slate-900/80 rounded-lg border border-slate-200 dark:border-slate-800">
                        <div className="text-[10px] text-slate-600 dark:text-slate-400 mb-1 font-medium">Available Dynamic Variables:</div>
                        <div className="flex flex-wrap gap-1">
                          <button
                            type="button"
                            onClick={() => setFooterCenter((prev) => `${prev} {{pageNumber}}`)}
                            className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-blue-700 dark:text-blue-300 rounded font-mono text-[9px] border border-slate-300 dark:border-slate-700"
                            title="Click to insert"
                          >
                            + {'{{pageNumber}}'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setFooterCenter((prev) => `${prev} {{totalPages}}`)}
                            className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-blue-700 dark:text-blue-300 rounded font-mono text-[9px] border border-slate-300 dark:border-slate-700"
                            title="Click to insert"
                          >
                            + {'{{totalPages}}'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setHeaderRight('{{date}}')}
                            className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-emerald-700 dark:text-emerald-300 rounded font-mono text-[9px] border border-slate-300 dark:border-slate-700"
                            title="Click to insert"
                          >
                            + {'{{date}}'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setHeaderLeft('{{title}}')}
                            className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-amber-800 dark:text-amber-300 rounded font-mono text-[9px] border border-slate-300 dark:border-slate-700"
                            title="Click to insert"
                          >
                            + {'{{title}}'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setHeaderRight('{{url}}')}
                            className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-indigo-700 dark:text-indigo-300 rounded font-mono text-[9px] border border-slate-300 dark:border-slate-700"
                            title="Click to insert"
                          >
                            + {'{{url}}'}
                          </button>
                        </div>
                      </div>

                      {hfViewMode === 'builder' ? (
                        <div className="space-y-3">
                          {/* HEADER BUILDER */}
                          <div className="p-2.5 bg-white dark:bg-slate-900/60 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-800 dark:text-slate-200">
                                <input
                                  type="checkbox"
                                  data-testid="hf-header-enabled-checkbox"
                                  checked={headerEnabled}
                                  onChange={(e) => setHeaderEnabled(e.target.checked)}
                                  className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 accent-blue-600 dark:accent-blue-500"
                                />
                                <span>Header Section</span>
                              </label>
                              {headerEnabled && (
                                <label className="flex items-center gap-1 text-[10px] text-slate-600 dark:text-slate-400 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={headerBorder}
                                    onChange={(e) => setHeaderBorder(e.target.checked)}
                                    className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 accent-blue-600 dark:accent-blue-500"
                                  />
                                  <span>Divider Line</span>
                                </label>
                              )}
                            </div>

                            {headerEnabled && (
                              <div className="grid grid-cols-3 gap-1.5 pt-1">
                                <div>
                                  <label className="text-[9px] text-slate-600 dark:text-slate-400 block mb-0.5">Left</label>
                                  <input
                                    ref={headerLeftInputRef}
                                    type="text"
                                    data-testid="hf-header-left-input"
                                    value={headerLeft}
                                    onChange={(e) => setHeaderLeft(e.target.value)}
                                    placeholder="{{title}}"
                                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded p-1 text-[10px] text-slate-900 dark:text-slate-200 font-mono"
                                  />
                                </div>
                                <div>
                                  <label className="text-[9px] text-slate-600 dark:text-slate-400 block mb-0.5">Center</label>
                                  <input
                                    ref={headerCenterInputRef}
                                    type="text"
                                    data-testid="hf-header-center-input"
                                    value={headerCenter}
                                    onChange={(e) => setHeaderCenter(e.target.value)}
                                    placeholder="Company Name"
                                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded p-1 text-[10px] text-slate-900 dark:text-slate-200 font-mono"
                                  />
                                </div>
                                <div>
                                  <label className="text-[9px] text-slate-600 dark:text-slate-400 block mb-0.5">Right</label>
                                  <input
                                    ref={headerRightInputRef}
                                    type="text"
                                    data-testid="hf-header-right-input"
                                    value={headerRight}
                                    onChange={(e) => setHeaderRight(e.target.value)}
                                    placeholder="{{date}}"
                                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded p-1 text-[10px] text-slate-900 dark:text-slate-200 font-mono"
                                  />
                                </div>
                              </div>
                            )}
                          </div>

                          {/* FOOTER BUILDER */}
                          <div className="p-2.5 bg-white dark:bg-slate-900/60 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-800 dark:text-slate-200">
                                <input
                                  type="checkbox"
                                  data-testid="hf-footer-enabled-checkbox"
                                  checked={footerEnabled}
                                  onChange={(e) => setFooterEnabled(e.target.checked)}
                                  className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 accent-blue-600 dark:accent-blue-500"
                                />
                                <span>Footer Section</span>
                              </label>
                              {footerEnabled && (
                                <label className="flex items-center gap-1 text-[10px] text-slate-600 dark:text-slate-400 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={footerBorder}
                                    onChange={(e) => setFooterBorder(e.target.checked)}
                                    className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 accent-blue-600 dark:accent-blue-500"
                                  />
                                  <span>Divider Line</span>
                                </label>
                              )}
                            </div>

                            {footerEnabled && (
                              <div className="grid grid-cols-3 gap-1.5 pt-1">
                                <div>
                                  <label className="text-[9px] text-slate-600 dark:text-slate-400 block mb-0.5">Left</label>
                                  <input
                                    ref={footerLeftInputRef}
                                    type="text"
                                    data-testid="hf-footer-left-input"
                                    value={footerLeft}
                                    onChange={(e) => setFooterLeft(e.target.value)}
                                    placeholder="Notice"
                                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded p-1 text-[10px] text-slate-900 dark:text-slate-200 font-mono"
                                  />
                                </div>
                                <div>
                                  <label className="text-[9px] text-slate-600 dark:text-slate-400 block mb-0.5">Center (Page Numbers)</label>
                                  <input
                                    ref={footerCenterInputRef}
                                    type="text"
                                    data-testid="hf-footer-center-input"
                                    value={footerCenter}
                                    onChange={(e) => setFooterCenter(e.target.value)}
                                    placeholder="Page {{pageNumber}} of {{totalPages}}"
                                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded p-1 text-[10px] text-slate-900 dark:text-slate-200 font-mono"
                                  />
                                </div>
                                <div>
                                  <label className="text-[9px] text-slate-600 dark:text-slate-400 block mb-0.5">Right</label>
                                  <input
                                    ref={footerRightInputRef}
                                    type="text"
                                    data-testid="hf-footer-right-input"
                                    value={footerRight}
                                    onChange={(e) => setFooterRight(e.target.value)}
                                    placeholder="{{date}}"
                                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded p-1 text-[10px] text-slate-900 dark:text-slate-200 font-mono"
                                  />
                                </div>
                              </div>
                            )}
                          </div>

                          {/* STYLE & MARGIN CONTROLS */}
                          <div className="grid grid-cols-2 gap-2 pt-1">
                            <div>
                              <label className="text-slate-600 dark:text-slate-400 block mb-1">Font Size</label>
                              <select
                                value={hfFontSize}
                                onChange={(e) => setHfFontSize(e.target.value)}
                                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs"
                              >
                                <option value="8px">8px (Micro)</option>
                                <option value="9px">9px (Standard Small)</option>
                                <option value="10px">10px (Regular)</option>
                                <option value="11px">11px (Prominent)</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-slate-600 dark:text-slate-400 block mb-1">Text Color</label>
                              <div className="flex items-center gap-1.5">
                                {['#64748b', '#1e293b', '#4f46e5', '#dc2626'].map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => setHfColor(c)}
                                    style={{ backgroundColor: c }}
                                    className={`w-4 h-4 rounded-full border-2 transition ${
                                      hfColor === c ? 'border-slate-900 dark:border-white ring-1 ring-slate-400 dark:ring-0 scale-110' : 'border-transparent'
                                    }`}
                                  />
                                ))}
                                <input
                                  type="color"
                                  value={hfColor}
                                  onChange={(e) => setHfColor(e.target.value)}
                                  className="w-6 h-5 rounded cursor-pointer bg-transparent border-0 ml-1"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* RAW HTML MODE */
                        <div className="space-y-2">
                          <div>
                            <label className="text-slate-600 dark:text-slate-400 block mb-1">Header HTML Template</label>
                            <input
                              type="text"
                              data-testid="hf-raw-header-input"
                              value={rawHeaderDraft}
                              onChange={(e) => setRawHeaderDraft(e.target.value)}
                              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 font-mono text-[10px] text-slate-900 dark:text-slate-200"
                            />
                          </div>
                          <div>
                            <label className="text-slate-600 dark:text-slate-400 block mb-1">Footer HTML Template</label>
                            <input
                              type="text"
                              data-testid="hf-raw-footer-input"
                              value={rawFooterDraft}
                              onChange={(e) => setRawFooterDraft(e.target.value)}
                              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 font-mono text-[10px] text-slate-900 dark:text-slate-200"
                            />
                          </div>
                        </div>
                      )}

                      {/* Conditional Header/Footer Page Rules */}
                      <div
                        data-testid="hf-conditional-rules-panel"
                        className="p-2.5 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-800 dark:text-slate-200 text-[11px]">
                            Conditional Page Rules
                          </span>
                          <label className="flex items-center gap-1.5 cursor-pointer text-[10px] text-slate-600 dark:text-slate-400">
                            <input
                              type="checkbox"
                              data-testid="hf-conditional-rules-toggle"
                              checked={Boolean(options.headerFooterRules.enabled)}
                              onChange={(e) =>
                                setOptions((prev) => ({
                                  ...prev,
                                  headerFooterRules: { ...prev.headerFooterRules, enabled: e.target.checked },
                                }))
                              }
                              className="rounded accent-blue-600"
                            />
                            <span>Enable Rules</span>
                          </label>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5 text-[11px] text-slate-700 dark:text-slate-300">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              data-testid="hf-suppress-first-checkbox"
                              checked={Boolean(options.headerFooterRules.suppressFirstPage)}
                              onChange={(e) =>
                                setOptions((prev) => ({
                                  ...prev,
                                  headerFooterRules: {
                                    ...prev.headerFooterRules,
                                    enabled: true,
                                    suppressFirstPage: e.target.checked,
                                  },
                                }))
                              }
                              className="rounded accent-blue-600"
                            />
                            <span>Suppress header &amp; footer on Cover / Page 1</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              data-testid="hf-suppress-last-checkbox"
                              checked={Boolean(options.headerFooterRules.suppressLastPage)}
                              onChange={(e) =>
                                setOptions((prev) => ({
                                  ...prev,
                                  headerFooterRules: {
                                    ...prev.headerFooterRules,
                                    enabled: true,
                                    suppressLastPage: e.target.checked,
                                  },
                                }))
                              }
                              className="rounded accent-blue-600"
                            />
                            <span>Suppress header &amp; footer on Final Page</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              data-testid="hf-odd-even-mirror-checkbox"
                              checked={Boolean(options.headerFooterRules.oddEvenMirror)}
                              onChange={(e) =>
                                setOptions((prev) => ({
                                  ...prev,
                                  headerFooterRules: {
                                    ...prev.headerFooterRules,
                                    enabled: true,
                                    oddEvenMirror: e.target.checked,
                                  },
                                }))
                              }
                              className="rounded accent-blue-600"
                            />
                            <span>Mirror Odd / Even page alignment (Duplex Book)</span>
                          </label>
                          <div>
                            <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-0.5">
                              Skip Pages (e.g. 1, 3-4)
                            </label>
                            <input
                              type="text"
                              data-testid="hf-skip-pages-input"
                              value={options.headerFooterRules.skipPages || ''}
                              onChange={(e) =>
                                setOptions((prev) => ({
                                  ...prev,
                                  headerFooterRules: {
                                    ...prev.headerFooterRules,
                                    enabled: true,
                                    skipPages: e.target.value,
                                  },
                                }))
                              }
                              placeholder="e.g. 1, 4-5"
                              className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-[10px] text-slate-900 dark:text-slate-100"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="p-2 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 rounded text-[10px] text-blue-800 dark:text-blue-300">
                        <strong>Automatic Margin Safety:</strong> Playwright reserves at least 15mm top and bottom margin room when headers/footers are active, preventing text clipping and overlapping.
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Section 4: Watermark (Text & Image) */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900/40 shadow-xs dark:shadow-none">
              <button
                type="button"
                data-testid="watermark-accordion-btn"
                onClick={() => setOpenSection(openSection === 'watermark' ? null : 'watermark')}
                className="w-full px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex items-center gap-1.5">
                  <Stamp className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                  <span>Watermark</span>
                  {options.watermarkEnabled && (
                    <span className="text-[9px] bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 px-1.5 py-0.5 rounded-full border border-rose-300 dark:border-rose-500/40 font-mono">
                      ON ({options.watermarkType})
                    </span>
                  )}
                </span>
                {openSection === 'watermark' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
              {openSection === 'watermark' && (
                <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-950/30 text-xs">
                  {/* Watermark Toggle */}
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={options.watermarkEnabled}
                        onChange={(e) => setOptions({ ...options, watermarkEnabled: e.target.checked })}
                        className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-rose-600 accent-rose-600 dark:accent-rose-500"
                      />
                      <span className="font-medium text-slate-800 dark:text-slate-200">Inject Watermark across all pages</span>
                    </label>
                  </div>

                  {/* ── Watermark Gallery Section ──────────────────────────── */}
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-semibold text-xs">
                        <Stamp className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                        <span>Watermark Gallery</span>
                      </div>
                      <span className="text-[10px] text-slate-600 dark:text-slate-400 font-mono">1-click presets</span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                      Pick from pre-configured watermark templates with pre-set rotation, color, opacity, and positioning.
                    </p>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {WATERMARK_TEMPLATES.map((tmpl) => {
                        const isActive =
                          options.watermarkEnabled &&
                          options.watermarkType === 'text' &&
                          options.watermarkText === tmpl.text &&
                          options.watermarkColor.toLowerCase() === tmpl.color.toLowerCase();

                        return (
                          <button
                            key={tmpl.id}
                            type="button"
                            data-testid={`watermark-template-${tmpl.id}`}
                            onClick={() => {
                              setOptions((prev) => ({
                                ...prev,
                                watermarkEnabled: true,
                                watermarkType: 'text',
                                watermarkText: tmpl.text,
                                watermarkColor: tmpl.color,
                                watermarkFontSize: tmpl.fontSize,
                                watermarkOpacity: tmpl.opacity,
                                watermarkRotation: tmpl.rotation,
                                watermarkLayout: tmpl.layout,
                                watermarkUnit: tmpl.unit || prev.watermarkUnit || 'px',
                                watermarkX: tmpl.x !== undefined ? tmpl.x : prev.watermarkX,
                                watermarkY: tmpl.y !== undefined ? tmpl.y : prev.watermarkY,
                              }));
                            }}
                            className={`group relative text-left p-2 rounded-lg border transition flex flex-col justify-between ${
                              isActive
                                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 ring-1 ring-rose-500/50 shadow-md shadow-rose-500/10 dark:shadow-rose-950/40'
                                : 'bg-white hover:bg-slate-50 dark:bg-slate-900/80 dark:hover:bg-slate-800 border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span className="font-semibold text-slate-800 dark:text-slate-200 text-[11px] truncate group-hover:text-rose-700 dark:group-hover:text-rose-200">
                                {tmpl.name}
                              </span>
                              <span
                                className={`text-[8px] font-mono px-1 py-0.2 rounded border uppercase font-bold shrink-0 ${tmpl.badgeColor}`}
                              >
                                {tmpl.badge}
                              </span>
                            </div>

                            {/* Visual mini-preview chip */}
                            <div className="my-1 py-1 px-1.5 rounded bg-slate-100 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800/80 flex items-center justify-center overflow-hidden h-7">
                              <span
                                style={{
                                  color: tmpl.color,
                                  transform: `rotate(${tmpl.rotation}deg)`,
                                }}
                                className="font-black text-[10px] tracking-wider uppercase whitespace-nowrap transition-transform"
                              >
                                {tmpl.text}
                              </span>
                            </div>

                            <p className="text-[9px] text-slate-600 dark:text-slate-400 line-clamp-1 leading-tight mb-1">
                              {tmpl.description}
                            </p>

                            <div className="flex items-center justify-between text-[8px] text-slate-600 dark:text-slate-400 font-mono border-t border-slate-200 dark:border-slate-800/60 pt-1 tabular-nums">
                              <span>
                                {tmpl.rotation !== 0 ? `${tmpl.rotation}°` : '0°'}
                              </span>
                              <span className="capitalize">{tmpl.layout}</span>
                              <span>{Math.round(tmpl.opacity * 100)}%</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {options.watermarkEnabled && (
                    <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                      {/* Watermark Type Selector */}
                      <div className="grid grid-cols-2 gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded border border-slate-200 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => setOptions({ ...options, watermarkType: 'text' })}
                          className={`flex items-center justify-center gap-1.5 py-1 rounded text-center transition ${
                            options.watermarkType === 'text' ? 'bg-rose-600 text-white font-medium' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                        >
                          <Type className="w-3.5 h-3.5" />
                          <span>Text Watermark</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setOptions({ ...options, watermarkType: 'image' })}
                          className={`flex items-center justify-center gap-1.5 py-1 rounded text-center transition ${
                            options.watermarkType === 'image' ? 'bg-rose-600 text-white font-medium' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>Image / Stamp</span>
                        </button>
                      </div>

                      {/* TEXT CONTROLS */}
                      {options.watermarkType === 'text' && (
                        <div className="space-y-2.5">
                          {/* Quick Text Presets */}
                          <div>
                            <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Quick Text Presets</label>
                            <div className="flex flex-wrap gap-1">
                              {[
                                { text: 'CONFIDENTIAL', color: '#dc2626' },
                                { text: 'DRAFT', color: '#4f46e5' },
                                { text: 'SAMPLE', color: '#64748b' },
                                { text: 'DO NOT COPY', color: '#dc2626' },
                                { text: 'INTERNAL ONLY', color: '#d97706' },
                              ].map((preset) => (
                                <button
                                  key={preset.text}
                                  type="button"
                                  onClick={() =>
                                    setOptions({
                                      ...options,
                                      watermarkText: preset.text,
                                      watermarkColor: preset.color,
                                    })
                                  }
                                  className={`px-2 py-0.5 rounded text-[10px] border transition ${
                                    options.watermarkText === preset.text
                                      ? 'bg-rose-50 text-rose-800 border-rose-500 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-600'
                                      : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-300 dark:border-slate-800'
                                  }`}
                                >
                                  {preset.text}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Custom Text input */}
                          <div>
                            <label className="text-slate-600 dark:text-slate-400 block mb-1">Watermark Text</label>
                            <input
                              type="text"
                              value={options.watermarkText}
                              onChange={(e) => setOptions({ ...options, watermarkText: e.target.value })}
                              placeholder="e.g. CONFIDENTIAL or PRIVATE"
                              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200 font-semibold tracking-wider uppercase text-xs"
                            />
                          </div>

                          {/* Color picker & presets */}
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-slate-600 dark:text-slate-400">Color</label>
                              <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400">{options.watermarkColor}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="flex gap-1.5">
                                {['#dc2626', '#64748b', '#4f46e5', '#059669', '#d97706'].map((c) => (
                                  <button
                                    key={c}
                                    type="button"
                                    onClick={() => setOptions({ ...options, watermarkColor: c })}
                                    style={{ backgroundColor: c }}
                                    className={`w-5 h-5 rounded-full border-2 transition ${
                                      options.watermarkColor === c ? 'border-slate-900 dark:border-white ring-1 ring-slate-400 dark:ring-0 scale-110' : 'border-transparent'
                                    }`}
                                  />
                                ))}
                              </div>
                              <input
                                type="color"
                                value={options.watermarkColor}
                                onChange={(e) => setOptions({ ...options, watermarkColor: e.target.value })}
                                className="w-7 h-6 rounded cursor-pointer bg-transparent border-0"
                              />
                            </div>
                          </div>

                          {/* Font size */}
                          <div>
                            <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
                              <span>Font Size</span>
                              <span className="font-mono tabular-nums text-slate-800 dark:text-slate-300">{options.watermarkFontSize}px</span>
                            </div>
                            <input
                              type="range"
                              min="24"
                              max="120"
                              step="2"
                              value={options.watermarkFontSize}
                              onChange={(e) => setOptions({ ...options, watermarkFontSize: parseInt(e.target.value, 10) })}
                              className="w-full accent-rose-600 dark:accent-rose-500"
                            />
                          </div>
                        </div>
                      )}

                      {/* IMAGE CONTROLS */}
                      {options.watermarkType === 'image' && (
                        <div className="space-y-2.5">
                          {/* Vector Stamp Presets */}
                          <div>
                            <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Vector Stamp Presets</label>
                            <div className="grid grid-cols-3 gap-1">
                              <button
                                type="button"
                                onClick={() => setOptions({ ...options, watermarkImageUrl: STAMP_PRESETS.confidential, watermarkImageWidth: 260 })}
                                className="px-2 py-1 bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/40 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 rounded text-[10px] font-bold"
                              >
                                [CONFIDENTIAL]
                              </button>
                              <button
                                type="button"
                                onClick={() => setOptions({ ...options, watermarkImageUrl: STAMP_PRESETS.approved, watermarkImageWidth: 260 })}
                                className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/40 border border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rounded text-[10px] font-bold"
                              >
                                [APPROVED]
                              </button>
                              <button
                                type="button"
                                onClick={() => setOptions({ ...options, watermarkImageUrl: STAMP_PRESETS.draft, watermarkImageWidth: 260 })}
                                className="px-2 py-1 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/40 border border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 rounded text-[10px] font-bold"
                              >
                                [DRAFT]
                              </button>
                            </div>
                          </div>

                          {/* Image File Upload */}
                          <div>
                            <label className="text-slate-600 dark:text-slate-400 block mb-1">Upload Local Image (Logo / Stamp)</label>
                            <label className="flex items-center justify-center gap-1.5 py-1.5 px-3 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer text-slate-700 dark:text-slate-300 transition">
                              <Upload className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                              <span className="text-[11px]">Choose PNG, SVG, or JPG</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  if (e.target.files && e.target.files[0]) {
                                    const reader = new FileReader();
                                    reader.onload = (event) => {
                                      if (event.target?.result) {
                                        setOptions({
                                          ...options,
                                          watermarkImageUrl: event.target.result as string,
                                        });
                                      }
                                    };
                                    reader.readAsDataURL(e.target.files[0]);
                                  }
                                }}
                              />
                            </label>
                          </div>

                          {/* Image URL input */}
                          <div>
                            <label className="text-slate-600 dark:text-slate-400 block mb-1">Or Direct Image URL / Base64</label>
                            <input
                              type="text"
                              value={options.watermarkImageUrl.startsWith('data:') ? '[Base64 Image Loaded]' : options.watermarkImageUrl}
                              onChange={(e) => setOptions({ ...options, watermarkImageUrl: e.target.value })}
                              placeholder="https://example.com/logo.png"
                              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200 text-xs font-mono"
                            />
                          </div>

                          {/* Image Width slider */}
                          <div>
                            <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
                              <span>Image Width</span>
                              <span className="font-mono tabular-nums text-slate-800 dark:text-slate-300">{options.watermarkImageWidth}px</span>
                            </div>
                            <input
                              type="range"
                              min="80"
                              max="500"
                              step="10"
                              value={options.watermarkImageWidth}
                              onChange={(e) => setOptions({ ...options, watermarkImageWidth: parseInt(e.target.value, 10) })}
                              className="w-full accent-rose-600 dark:accent-rose-500"
                            />
                          </div>
                        </div>
                      )}

                      {/* SHARED CONTROLS: Opacity, Rotation, Layout */}
                      <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800/80">
                        {/* Opacity */}
                        <div>
                          <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-1">
                            <span>Opacity</span>
                            <span className="font-mono tabular-nums text-slate-800 dark:text-slate-300 font-semibold">{Math.round(options.watermarkOpacity * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min="0.05"
                            max="0.80"
                            step="0.05"
                            value={options.watermarkOpacity}
                            onChange={(e) => setOptions({ ...options, watermarkOpacity: parseFloat(e.target.value) })}
                            className="w-full accent-rose-600 dark:accent-rose-500"
                          />
                        </div>

                        {/* Rotation */}
                        <div>
                          <div className="flex justify-between items-center text-slate-600 dark:text-slate-400 mb-1">
                            <span>Rotation Angle</span>
                            <div className="flex items-center gap-1">
                              <span className="font-mono tabular-nums text-slate-800 dark:text-slate-300 font-semibold">{options.watermarkRotation}°</span>
                              <button
                                type="button"
                                onClick={() => setOptions({ ...options, watermarkRotation: -45 })}
                                className="px-1 text-[9px] bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 rounded text-slate-800 dark:text-slate-300"
                              >
                                -45°
                              </button>
                              <button
                                type="button"
                                onClick={() => setOptions({ ...options, watermarkRotation: 0 })}
                                className="px-1 text-[9px] bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 rounded text-slate-800 dark:text-slate-300"
                              >
                                0°
                              </button>
                              <button
                                type="button"
                                onClick={() => setOptions({ ...options, watermarkRotation: 45 })}
                                className="px-1 text-[9px] bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 rounded text-slate-800 dark:text-slate-300"
                              >
                                45°
                              </button>
                            </div>
                          </div>
                          <input
                            type="range"
                            min="-90"
                            max="90"
                            step="5"
                            value={options.watermarkRotation}
                            onChange={(e) => setOptions({ ...options, watermarkRotation: parseInt(e.target.value, 10) })}
                            className="w-full accent-rose-600 dark:accent-rose-500"
                          />
                        </div>

                        {/* Layout Placement */}
                        <div>
                          <label className="text-slate-600 dark:text-slate-400 block mb-1">Layout Placement</label>
                          <div className="grid grid-cols-3 gap-1 bg-slate-100 dark:bg-slate-900 p-0.5 rounded border border-slate-200 dark:border-slate-800 text-[11px]">
                            <button
                              type="button"
                              onClick={() => setOptions({ ...options, watermarkLayout: 'center' })}
                              className={`py-1 rounded text-center transition ${
                                options.watermarkLayout === 'center' ? 'bg-rose-600 text-white font-medium' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                              }`}
                            >
                              Center
                            </button>
                            <button
                              type="button"
                              onClick={() => setOptions({ ...options, watermarkLayout: 'tiled' })}
                              className={`py-1 rounded text-center transition ${
                                options.watermarkLayout === 'tiled' ? 'bg-rose-600 text-white font-medium' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                              }`}
                            >
                              Tiled Grid
                            </button>
                            <button
                              type="button"
                              onClick={() => setOptions({ ...options, watermarkLayout: 'absolute' })}
                              className={`py-1 rounded text-center transition ${
                                options.watermarkLayout === 'absolute' ? 'bg-rose-600 text-white font-medium' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                              }`}
                            >
                              Custom (X, Y)
                            </button>
                          </div>
                        </div>

                        {/* Absolute Coordinates (X, Y) Controls */}
                        {options.watermarkLayout === 'absolute' && (
                          <div className="p-2.5 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5">
                            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 font-medium">
                              <span>Position Coordinates</span>
                              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-0.5 rounded border border-slate-200 dark:border-slate-800">
                                {(['px', 'mm', '%'] as const).map((unit) => (
                                  <button
                                    key={unit}
                                    type="button"
                                    onClick={() => setOptions({ ...options, watermarkUnit: unit })}
                                    className={`px-1.5 py-0.2 rounded text-[10px] font-mono ${
                                      options.watermarkUnit === unit
                                        ? 'bg-rose-600 text-white font-semibold'
                                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                                    }`}
                                  >
                                    {unit}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                                  <span>X (Left)</span>
                                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-300">{options.watermarkX}{options.watermarkUnit}</span>
                                </div>
                                <input
                                  type="number"
                                  value={options.watermarkX}
                                  onChange={(e) => setOptions({ ...options, watermarkX: parseFloat(e.target.value) || 0 })}
                                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs font-mono"
                                />
                              </div>
                              <div>
                                <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-0.5 text-[11px]">
                                  <span>Y (Top)</span>
                                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-300">{options.watermarkY}{options.watermarkUnit}</span>
                                </div>
                                <input
                                  type="number"
                                  value={options.watermarkY}
                                  onChange={(e) => setOptions({ ...options, watermarkY: parseFloat(e.target.value) || 0 })}
                                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs font-mono"
                                />
                              </div>
                            </div>

                            {/* Quick Position Presets */}
                            <div>
                              <span className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Corner Presets:</span>
                              <div className="grid grid-cols-4 gap-1 text-[9px]">
                                <button
                                  type="button"
                                  onClick={() => setOptions({ ...options, watermarkX: 20, watermarkY: 20, watermarkUnit: 'px', watermarkRotation: 0 })}
                                  className="px-1 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-center"
                                >
                                  Top-Left
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setOptions({ ...options, watermarkX: 80, watermarkY: 5, watermarkUnit: '%', watermarkRotation: 0 })}
                                  className="px-1 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-center"
                                >
                                  Top-Right
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setOptions({ ...options, watermarkX: 10, watermarkY: 85, watermarkUnit: '%', watermarkRotation: 0 })}
                                  className="px-1 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-center"
                                >
                                  Bot-Left
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setOptions({ ...options, watermarkX: 75, watermarkY: 85, watermarkUnit: '%', watermarkRotation: -15 })}
                                  className="px-1 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-center"
                                >
                                  Bot-Right
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Z-Index Layering (Front vs Back) */}
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80">
                          <label className="text-slate-600 dark:text-slate-400 block mb-1">Layer Ordering (Z-Index)</label>
                          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 dark:bg-slate-900 p-0.5 rounded border border-slate-200 dark:border-slate-800 text-[11px]">
                            <button
                              type="button"
                              onClick={() => setOptions({ ...options, watermarkZIndex: 'front' })}
                              className={`py-1 rounded text-center transition ${
                                options.watermarkZIndex === 'front'
                                  ? 'bg-rose-600 text-white font-medium'
                                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                              }`}
                            >
                              Front (Overlay on Content)
                            </button>
                            <button
                              type="button"
                              onClick={() => setOptions({ ...options, watermarkZIndex: 'back' })}
                              className={`py-1 rounded text-center transition ${
                                options.watermarkZIndex === 'back'
                                  ? 'bg-rose-600 text-white font-medium'
                                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                              }`}
                            >
                              Back (Underlay behind Content)
                            </button>
                          </div>
                          <span className="text-[10px] text-slate-500 mt-1 block">
                            {options.watermarkZIndex === 'front'
                              ? 'Watermark renders on top of text, tables, and images with transparency.'
                              : 'Watermark renders as a subtle background under document text.'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Section 5: Document Metadata & SEO */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900/40 shadow-xs dark:shadow-none">
              <button
                type="button"
                onClick={() => setOpenSection(openSection === 'metadata' ? null : 'metadata')}
                className="w-full px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Document Metadata & SEO</span>
                  {options.enableMetadata && (
                    <span className="px-1 py-0.2 bg-teal-50 dark:bg-teal-500/20 text-teal-700 dark:text-teal-400 rounded text-[9px] font-semibold border border-teal-300 dark:border-teal-500/30">
                      ON
                    </span>
                  )}
                </span>
                {openSection === 'metadata' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>

              {openSection === 'metadata' && (
                <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-950/30 text-xs">
                  {/* Smart Filename Pattern Reference */}
                  <div
                    data-testid="smart-filename-pattern-panel"
                    className="p-2.5 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800 dark:text-slate-200 text-[11px]">
                        Smart Output Filename Pattern
                      </span>
                      <span className="text-[10px] font-mono text-teal-700 dark:text-teal-300 truncate max-w-[165px]">
                        → {resolveFilenamePatternClient(filenamePattern, {
                          title: options.metaTitle.trim() || extractDocumentTitleFromHtml(rawHtml),
                          preset: exportPresets.find((p) => p.id === activePresetId)?.name,
                          index: historyList.length + 1,
                        })}.pdf
                      </span>
                    </div>
                    <input
                      type="text"
                      data-testid="filename-pattern-input"
                      value={filenamePattern}
                      onChange={(e) => setFilenamePattern(e.target.value)}
                      placeholder="{title}_{date}"
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-[11px] text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex flex-wrap gap-1">
                      {['{title}', '{date}', '{time}', '{theme}', '{pageSize}', '{mode}', '{tab}', '{sha8}'].map((tok) => (
                        <button
                          key={tok}
                          type="button"
                          onClick={() => setFilenamePattern((prev) => (prev ? `${prev}_${tok}` : tok))}
                          className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-teal-700 dark:text-teal-300 font-mono text-[10px] border border-slate-200 dark:border-slate-700"
                        >
                          +{tok}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Master Toggle */}
                  <div className="flex items-center justify-between p-2 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded">
                    <div>
                      <span className="font-medium text-slate-800 dark:text-slate-200 block">Embed PDF Metadata</span>
                      <span className="text-[10px] text-slate-600 dark:text-slate-400">Sets Title, Author, Subject & Keywords into PDF binary</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={options.enableMetadata}
                        onChange={(e) => setOptions({ ...options, enableMetadata: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-8 h-4 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-teal-600"></div>
                    </label>
                  </div>

                  {options.enableMetadata && (
                    <div className="space-y-2.5">
                      {/* Auto-detect button */}
                      <button
                        type="button"
                        onClick={autoDetectMetadataFromHtml}
                        className="w-full py-1.5 px-2 bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/60 dark:hover:bg-teal-900/60 text-teal-800 dark:text-teal-300 border border-teal-300 dark:border-teal-800/60 rounded flex items-center justify-center gap-1.5 text-[11px] transition"
                      >
                        <Search className="w-3 h-3" />
                        <span>Auto-Detect from HTML &lt;title&gt; and &lt;meta&gt;</span>
                      </button>

                      {/* Title */}
                      <div>
                        <label className="text-slate-600 dark:text-slate-400 block mb-1">Document Title (PDF Title)</label>
                        <input
                          type="text"
                          value={options.metaTitle}
                          onChange={(e) => setOptions({ ...options, metaTitle: e.target.value })}
                          placeholder="e.g., Annual Financial Report 2026"
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200 text-xs"
                        />
                      </div>

                      {/* Author */}
                      <div>
                        <label className="text-slate-600 dark:text-slate-400 block mb-1">Author / Organization (PDF Author)</label>
                        <input
                          type="text"
                          value={options.metaAuthor}
                          onChange={(e) => setOptions({ ...options, metaAuthor: e.target.value })}
                          placeholder="e.g., Acme Corp / Jane Doe"
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200 text-xs"
                        />
                      </div>

                      {/* Subject */}
                      <div>
                        <label className="text-slate-600 dark:text-slate-400 block mb-1">Subject / Description (PDF Subject)</label>
                        <input
                          type="text"
                          value={options.metaSubject}
                          onChange={(e) => setOptions({ ...options, metaSubject: e.target.value })}
                          placeholder="e.g., Comprehensive quarterly financial report & analytics"
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200 text-xs"
                        />
                      </div>

                      {/* Keywords */}
                      <div>
                        <label className="text-slate-600 dark:text-slate-400 block mb-1">Keywords / Tags (Comma-separated)</label>
                        <input
                          type="text"
                          value={options.metaKeywords}
                          onChange={(e) => setOptions({ ...options, metaKeywords: e.target.value })}
                          placeholder="e.g., report, finance, quarterly, audit"
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200 text-xs"
                        />
                        {/* Quick Presets */}
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {['Report', 'Invoice', 'Documentation', 'Executive', 'Confidential', 'Audit'].map((kw) => (
                            <button
                              key={kw}
                              type="button"
                              onClick={() => {
                                const current = options.metaKeywords
                                  .split(',')
                                  .map((k) => k.trim())
                                  .filter(Boolean);
                                if (!current.includes(kw.toLowerCase())) {
                                  const updated = [...current, kw.toLowerCase()].join(', ');
                                  setOptions({ ...options, metaKeywords: updated });
                                }
                              }}
                              className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-transparent rounded text-[10px] transition"
                            >
                              + {kw}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="p-2 bg-white dark:bg-slate-900/60 rounded border border-slate-200 dark:border-slate-800/80 text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        <strong className="text-slate-800 dark:text-slate-300">SEO & Indexing Note:</strong> Embedded metadata is written directly into the PDF Info dictionary (Title, Author, Subject, Keywords, Creator) as well as the HTML head, allowing spotlight search, document management systems, and web crawlers to categorize your PDF accurately.
                      </div>

                      <button
                        type="button"
                        data-testid="metadata-export-sidecar-btn"
                        onClick={() => exportMetadataSidecar()}
                        className="w-full py-2 px-3 bg-blue-50 hover:bg-blue-100 dark:bg-blue-600/20 dark:hover:bg-blue-600/30 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-500/30 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                      >
                        <FileJson className="w-3.5 h-3.5" />
                        <span>Export Metadata Sidecar (JSON / XML / CSV)</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Section 5b: Accessibility (WCAG High-Contrast & Tagged PDF) */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900/40 shadow-xs dark:shadow-none">
              <button
                type="button"
                data-testid="accessibility-accordion-btn"
                onClick={() => setOpenSection(openSection === 'accessibility' ? null : 'accessibility')}
                className="w-full px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex items-center gap-1.5">
                  <Accessibility className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Accessibility (WCAG &amp; Tagged PDF)</span>
                  {options.accessibilityEnabled && (
                    <span className="px-1 py-0.2 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded text-[9px] font-semibold border border-emerald-300 dark:border-emerald-500/30">
                      {options.accessibilityScreenReaderTags ? 'PDF/UA' : 'WCAG'}
                    </span>
                  )}
                </span>
                {openSection === 'accessibility' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>

              {openSection === 'accessibility' && (
                <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-950/30 text-xs">
                  {/* Master Toggle */}
                  <div className="flex items-center justify-between p-2 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded">
                    <div>
                      <span className="font-medium text-slate-800 dark:text-slate-200 block">Accessible &amp; Tagged PDF Export</span>
                      <span className="text-[10px] text-slate-600 dark:text-slate-400">
                        Enforce high-contrast styling &amp; screen-reader structure tags
                      </span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="accessibility-master-toggle"
                        checked={options.accessibilityEnabled}
                        onChange={(e) => setOptions({ ...options, accessibilityEnabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-8 h-4 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>

                  {options.accessibilityEnabled && (
                    <div className="space-y-2.5">
                      {/* High-Contrast Toggle */}
                      <div className="flex items-center justify-between p-2 bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80 rounded">
                        <div className="pr-2">
                          <span className="font-medium text-slate-800 dark:text-slate-200 block text-[11px]">High-Contrast Mode (WCAG AAA)</span>
                          <span className="text-[10px] text-slate-600 dark:text-slate-400">
                            Pure black text on white canvas, underlined links &amp; crisp borders
                          </span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            data-testid="accessibility-high-contrast-toggle"
                            checked={options.accessibilityHighContrast}
                            onChange={(e) => setOptions({ ...options, accessibilityHighContrast: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-8 h-4 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-600"></div>
                        </label>
                      </div>

                      {/* Screen-Reader Friendly Tagging Toggle */}
                      <div className="flex items-center justify-between p-2 bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80 rounded">
                        <div className="pr-2">
                          <span className="font-medium text-slate-800 dark:text-slate-200 block text-[11px]">Screen-Reader Friendly Tagging (PDF/UA)</span>
                          <span className="text-[10px] text-slate-600 dark:text-slate-400">
                            Embeds structure tree, outline bookmarks, &lt;img alt&gt; &amp; &lt;th scope&gt; attributes
                          </span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            data-testid="accessibility-tagging-toggle"
                            checked={options.accessibilityScreenReaderTags}
                            onChange={(e) => setOptions({ ...options, accessibilityScreenReaderTags: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-8 h-4 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-600"></div>
                        </label>
                      </div>

                      {/* Document Language */}
                      <div>
                        <label className="text-slate-600 dark:text-slate-400 block mb-1">Document Language (BCP-47 /Lang)</label>
                        <div className="flex gap-1.5">
                          <select
                            data-testid="accessibility-lang-select"
                            value={
                              ['en-US', 'en-GB', 'es-ES', 'fr-FR', 'de-DE', 'ja-JP', 'zh-CN', 'pt-BR', 'it-IT'].includes(
                                options.accessibilityLanguage
                              )
                                ? options.accessibilityLanguage
                                : 'custom'
                            }
                            onChange={(e) => {
                              if (e.target.value !== 'custom') {
                                setOptions({ ...options, accessibilityLanguage: e.target.value });
                              }
                            }}
                            className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200 text-xs"
                          >
                            <option value="en-US">English (en-US)</option>
                            <option value="en-GB">English UK (en-GB)</option>
                            <option value="es-ES">Spanish (es-ES)</option>
                            <option value="fr-FR">French (fr-FR)</option>
                            <option value="de-DE">German (de-DE)</option>
                            <option value="it-IT">Italian (it-IT)</option>
                            <option value="pt-BR">Portuguese (pt-BR)</option>
                            <option value="ja-JP">Japanese (ja-JP)</option>
                            <option value="zh-CN">Chinese (zh-CN)</option>
                            <option value="custom">Custom BCP-47...</option>
                          </select>
                          <input
                            type="text"
                            data-testid="accessibility-lang-input"
                            value={options.accessibilityLanguage}
                            onChange={(e) => setOptions({ ...options, accessibilityLanguage: e.target.value })}
                            placeholder="en-US"
                            className="w-20 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200 text-xs font-mono"
                          />
                        </div>
                      </div>

                      {/* DisplayDocTitle Toggle */}
                      <div className="flex items-center justify-between p-2 bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80 rounded">
                        <div className="pr-2">
                          <span className="font-medium text-slate-800 dark:text-slate-200 block text-[11px]">Display Document Title (/DisplayDocTitle)</span>
                          <span className="text-[10px] text-slate-600 dark:text-slate-400">
                            Signals assistive readers to announce title instead of filename
                          </span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            data-testid="accessibility-display-title-toggle"
                            checked={options.accessibilityDisplayDocTitle}
                            onChange={(e) => setOptions({ ...options, accessibilityDisplayDocTitle: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-8 h-4 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-600"></div>
                        </label>
                      </div>

                      {/* Compliance Summary Checklist */}
                      <div className="p-2 bg-emerald-50 dark:bg-emerald-950/25 rounded border border-emerald-200 dark:border-emerald-800/40 text-[10px] text-slate-700 dark:text-slate-300 space-y-1">
                        <div className="flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Active Web Accessibility Compliance</span>
                        </div>
                        <ul className="space-y-0.5 text-slate-600 dark:text-slate-400 pl-1">
                          <li className="flex items-center gap-1.5">
                            <Check className={`w-3 h-3 ${options.accessibilityScreenReaderTags ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-600'}`} />
                            <span>Tagged Structure Tree &amp; Outline (/StructTreeRoot)</span>
                          </li>
                          <li className="flex items-center gap-1.5">
                            <Check className={`w-3 h-3 ${options.accessibilityHighContrast ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-600'}`} />
                            <span>WCAG AAA High-Contrast Palette (#000 on #FFF)</span>
                          </li>
                          <li className="flex items-center gap-1.5">
                            <Check className={`w-3 h-3 ${options.accessibilityScreenReaderTags ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-600'}`} />
                            <span>Catalog Language (/Lang {options.accessibilityLanguage.trim() || 'en-US'})</span>
                          </li>
                          <li className="flex items-center gap-1.5">
                            <Check className={`w-3 h-3 ${options.accessibilityDisplayDocTitle && options.accessibilityScreenReaderTags ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400 dark:text-slate-600'}`} />
                            <span>Reader Title Preference (/DisplayDocTitle)</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Interactive Compliance Audit & Sidecar Export Launch Buttons */}
                  <div className="pt-1 space-y-2">
                    <button
                      type="button"
                      data-testid="sidebar-compliance-audit-btn"
                      onClick={() => runComplianceAudit()}
                      className="w-full py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 dark:shadow-emerald-950/50 transition tabular-nums"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        Run WCAG &amp; PDF/UA Compliance Audit
                        {complianceAuditResult ? ` (${complianceAuditResult.score}%)` : ''}
                      </span>
                    </button>
                    <button
                      type="button"
                      data-testid="sidebar-export-sidecar-btn"
                      onClick={() => exportMetadataSidecar()}
                      className="w-full py-2 px-3 bg-blue-50 hover:bg-blue-100 dark:bg-blue-600/20 dark:hover:bg-blue-600/30 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-500/30 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <FileJson className="w-3.5 h-3.5" />
                      <span>Export Metadata Sidecar (JSON / XML / CSV)</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Section 6: Table of Contents (TOC) Generator */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900/40 shadow-xs dark:shadow-none">
              <button
                type="button"
                onClick={() => setOpenSection(openSection === 'toc' ? null : 'toc')}
                className="w-full px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex items-center gap-1.5">
                  <ListTree className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Table of Contents (TOC)</span>
                  {options.enableToc && (
                    <span className="px-1 py-0.2 bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400 rounded text-[9px] font-semibold border border-blue-200 dark:border-blue-500/30">
                      ON (H1-H{options.tocMaxLevel})
                    </span>
                  )}
                </span>
                {openSection === 'toc' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>

              {openSection === 'toc' && (
                <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-950/30 text-xs">
                  {/* Master Toggle */}
                  <div className="flex items-center justify-between p-2 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded">
                    <div>
                      <span className="font-medium text-slate-800 dark:text-slate-200 block">Generate Table of Contents</span>
                      <span className="text-[10px] text-slate-600 dark:text-slate-400">
                        Automatically scans &lt;h1&gt;-&lt;h3&gt; tags and prepends a formatted index page
                      </span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={options.enableToc}
                        onChange={(e) => setOptions({ ...options, enableToc: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-8 h-4 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  {options.enableToc && (
                    <div className="space-y-3 pt-1">
                      {/* TOC Title */}
                      <div>
                        <label className="text-slate-600 dark:text-slate-400 block mb-1">TOC Page Title</label>
                        <input
                          type="text"
                          value={options.tocTitle}
                          onChange={(e) => setOptions({ ...options, tocTitle: e.target.value })}
                          placeholder="Table of Contents"
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-200 text-xs"
                        />
                      </div>

                      {/* Heading Depth Level */}
                      <div>
                        <label className="text-slate-600 dark:text-slate-400 block mb-1">Include Heading Levels</label>
                        <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded border border-slate-200 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => setOptions({ ...options, tocMaxLevel: 1 })}
                            className={`py-1 px-2 rounded text-center transition text-[11px] font-medium ${
                              options.tocMaxLevel === 1 ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                          >
                            H1 Only
                          </button>
                          <button
                            type="button"
                            onClick={() => setOptions({ ...options, tocMaxLevel: 2 })}
                            className={`py-1 px-2 rounded text-center transition text-[11px] font-medium ${
                              options.tocMaxLevel === 2 ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                          >
                            H1 &amp; H2
                          </button>
                          <button
                            type="button"
                            onClick={() => setOptions({ ...options, tocMaxLevel: 3 })}
                            className={`py-1 px-2 rounded text-center transition text-[11px] font-medium ${
                              options.tocMaxLevel === 3 ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                            }`}
                          >
                            H1, H2, H3
                          </button>
                        </div>
                      </div>

                      {/* Feature overview card */}
                      <div className="p-2.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 rounded-lg space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
                        <div className="flex items-center gap-1.5 font-semibold text-blue-800 dark:text-blue-300">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>TOC Features &amp; Page Calculation</span>
                        </div>
                        <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400 text-[10px] leading-relaxed">
                          <li>Detects heading hierarchy, indentation, and dot-leader alignment.</li>
                          <li>Automatically computes page numbers using print layout geometry and page-breaks.</li>
                          <li>Clickable intra-document links navigate directly to each section in PDF viewers.</li>
                          <li>Adds clean page breaks after the TOC so chapter 1 begins on a fresh page.</li>
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Section 6b: Font Embed (Google Fonts & Local @font-face) */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900/40 shadow-xs dark:shadow-none">
              <button
                type="button"
                data-testid="font-embed-accordion-btn"
                onClick={() => setOpenSection(openSection === 'fonts' ? null : 'fonts')}
                className="w-full px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Font Embed (Google &amp; Local Fonts)</span>
                  {options.fontEmbedEnabled && options.fontEmbedList.length > 0 && (
                    <span className="text-[10px] text-amber-700 dark:text-amber-400 font-mono tabular-nums">
                      · {options.fontEmbedList.filter((f) => f.enabled !== false).length} active
                    </span>
                  )}
                </span>
                {openSection === 'fonts' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>

              {openSection === 'fonts' && (
                <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-950/30 text-xs">
                  {/* Master Toggle */}
                  <div className="flex items-center justify-between p-2 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded">
                    <div>
                      <span className="font-medium text-slate-800 dark:text-slate-200 block">Inject Custom @font-face &amp; Webfonts</span>
                      <span className="text-[10px] text-slate-600 dark:text-slate-400">
                        Embeds Google Fonts or uploaded .woff2/.ttf/.otf files into the print engine
                      </span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="font-embed-master-toggle"
                        checked={options.fontEmbedEnabled}
                        onChange={(e) => setOptions({ ...options, fontEmbedEnabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-8 h-4 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-amber-500"></div>
                    </label>
                  </div>

                  {/* Curated Google Fonts Quick-Pick Grid */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                        Curated Google Fonts (1-Click Embed)
                      </span>
                      <span className="text-[10px] text-slate-500">Auto-waits for document.fonts.ready</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
                      {CURATED_GOOGLE_FONTS.map((gf) => {
                        const isAdded = options.fontEmbedList.some(
                          (f) => f.fontFamily.toLowerCase() === gf.name.toLowerCase()
                        );
                        return (
                          <button
                            key={gf.name}
                            type="button"
                            data-testid={`add-google-font-${gf.name.replace(/\s+/g, '-')}`}
                            onClick={() =>
                              addGoogleFontToEmbed(gf.name, gf.weights.join(';'), gf.recommendedFor)
                            }
                            className={`p-2 rounded border text-left transition flex flex-col justify-between ${
                              isAdded
                                ? 'bg-amber-50 border-amber-400 text-amber-900 dark:bg-amber-950/30 dark:border-amber-500/60 dark:text-amber-200'
                                : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-800 dark:bg-slate-900/70 dark:hover:bg-slate-800/80 dark:border-slate-800 dark:text-slate-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-semibold text-[11px] truncate">{gf.name}</span>
                              <span className="text-[9px] text-slate-600 dark:text-slate-400 shrink-0">
                                {isAdded ? 'Added ✓' : gf.category}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
                              Target: {gf.recommendedFor} · {gf.description}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Google Font or Local Font File Upload */}
                  <div className="p-2.5 bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg space-y-2">
                    <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      Add Custom Google Font or Local Font File
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        data-testid="custom-google-font-input"
                        value={customGoogleFontName}
                        onChange={(e) => setCustomGoogleFontName(e.target.value)}
                        placeholder="Google Font name (e.g. DM Sans, Space Grotesk)"
                        className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1.5 text-slate-900 dark:text-slate-200 text-xs"
                      />
                      <select
                        data-testid="custom-font-apply-select"
                        value={customFontApplyTo}
                        onChange={(e) => setCustomFontApplyTo(e.target.value as FontEmbedItem['applyTo'])}
                        className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1.5 text-slate-900 dark:text-slate-200 text-xs"
                      >
                        <option value="body">Body Text</option>
                        <option value="headings">Headings (H1-H6)</option>
                        <option value="monospace">Code / Mono</option>
                        <option value="custom">Custom Selector</option>
                      </select>
                      <button
                        type="button"
                        data-testid="add-custom-google-font-btn"
                        disabled={!customGoogleFontName.trim()}
                        onClick={() => {
                          addGoogleFontToEmbed(
                            customGoogleFontName,
                            customGoogleFontWeight,
                            customFontApplyTo,
                            customFontSelector
                          );
                          setCustomGoogleFontName('');
                        }}
                        className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-semibold rounded text-xs shrink-0 transition"
                      >
                        + Add
                      </button>
                    </div>

                    {customFontApplyTo === 'custom' && (
                      <div>
                        <input
                          type="text"
                          value={customFontSelector}
                          onChange={(e) => setCustomFontSelector(e.target.value)}
                          placeholder="CSS Selector (e.g. .invoice-header, blockquote)"
                          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-slate-900 dark:text-slate-200 text-[11px] font-mono"
                        />
                      </div>
                    )}

                    {/* Upload Local Font File (.woff2, .woff, .ttf, .otf) */}
                    <div className="pt-1 flex items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800/80">
                      <span className="text-[10px] text-slate-600 dark:text-slate-400">
                        Have a proprietary brand font (.woff2, .ttf, .otf)?
                      </span>
                      <button
                        type="button"
                        data-testid="upload-local-font-btn"
                        onClick={() => localFontInputRef.current?.click()}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-amber-800 dark:text-amber-300 border border-slate-300 dark:border-slate-700 rounded text-[11px] font-medium flex items-center gap-1 shrink-0 transition"
                      >
                        <Upload className="w-3 h-3" />
                        <span>Upload Font File</span>
                      </button>
                      <input
                        ref={localFontInputRef}
                        type="file"
                        data-testid="local-font-file-input"
                        accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf"
                        multiple
                        className="hidden"
                        onChange={handleLocalFontUpload}
                      />
                    </div>
                  </div>

                  {/* Active Embedded Fonts List */}
                  {options.fontEmbedList.length > 0 && (
                    <div className="space-y-1.5" data-testid="embedded-fonts-list">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                        <span>Embedded Font Rules ({options.fontEmbedList.length})</span>
                        <button
                          type="button"
                          onClick={() => setOptions({ ...options, fontEmbedList: [] })}
                          className="text-[10px] text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300"
                        >
                          Clear All
                        </button>
                      </div>

                      {options.fontEmbedList.map((font) => (
                        <div
                          key={font.id}
                          data-testid={`embedded-font-item-${font.fontFamily.replace(/\s+/g, '-')}`}
                          className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <label className="flex items-center gap-1.5 cursor-pointer min-w-0">
                              <input
                                type="checkbox"
                                checked={font.enabled !== false}
                                onChange={(e) => updateEmbeddedFont(font.id, { enabled: e.target.checked })}
                                className="rounded bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-amber-500 accent-amber-500"
                              />
                              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                                {font.fontFamily}
                              </span>
                              <span className="text-[10px] text-slate-600 dark:text-slate-400 shrink-0">
                                · {font.source === 'google' ? 'Google Font' : `Local (${font.localFormat})`}
                              </span>
                            </label>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <select
                                value={font.applyTo}
                                onChange={(e) =>
                                  updateEmbeddedFont(font.id, {
                                    applyTo: e.target.value as FontEmbedItem['applyTo'],
                                  })
                                }
                                className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-1.5 py-0.5 text-[10px] text-slate-900 dark:text-slate-200"
                              >
                                <option value="body">All Body Text</option>
                                <option value="headings">Headings (H1-H6)</option>
                                <option value="monospace">Code / Monospace</option>
                                <option value="custom">Custom Selector</option>
                                <option value="none">@font-face Only</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => removeEmbeddedFont(font.id)}
                                className="p-1 text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 rounded"
                                title="Remove embedded font"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {font.applyTo === 'custom' && (
                            <input
                              type="text"
                              value={font.customSelector || ''}
                              onChange={(e) =>
                                updateEmbeddedFont(font.id, { customSelector: e.target.value })
                              }
                              placeholder="CSS selector (e.g. .title, h1, .signature)"
                              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-[10px] font-mono text-slate-900 dark:text-slate-200"
                            />
                          )}

                          {/* Live Typography Specimen Preview */}
                          <div
                            style={{ fontFamily: `'${font.fontFamily}', sans-serif` }}
                            className="px-2 py-1 bg-slate-100 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80 rounded text-xs text-slate-800 dark:text-slate-200 truncate"
                          >
                            The quick brown fox jumps over the lazy dog · 0123456789
                          </div>
                        </div>
                      ))}

                      {/* Generated @font-face / @import CSS Preview */}
                      <div className="pt-1">
                        <div className="text-[10px] text-slate-600 dark:text-slate-400 mb-1 flex items-center justify-between">
                          <span>Injected Print Engine @font-face Rules:</span>
                          <button
                            type="button"
                            onClick={() =>
                              copyToClipboard(
                                generateFontEmbedCss({
                                  enabled: options.fontEmbedEnabled,
                                  fonts: options.fontEmbedList,
                                }),
                                'font-css'
                              )
                            }
                            className="text-amber-700 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300 font-medium"
                          >
                            {copiedText === 'font-css' ? 'Copied!' : 'Copy Rules'}
                          </button>
                        </div>
                        <pre
                          data-testid="font-embed-css-preview"
                          className="p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded font-mono text-[10px] text-amber-800 dark:text-amber-200/90 max-h-24 overflow-auto whitespace-pre-wrap"
                        >
                          {generateFontEmbedCss({
                            enabled: options.fontEmbedEnabled,
                            fonts: options.fontEmbedList,
                          }) || '/* Enable Font Embed above to inject rules */'}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Section 7: Custom CSS & AI Optimizer */}
            <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900/40 shadow-xs dark:shadow-none">
              <button
                type="button"
                data-testid="custom-css-accordion-btn"
                onClick={() => setOpenSection(openSection === 'css' ? null : 'css')}
                className="w-full px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <span className="flex items-center gap-1.5">
                  <span>Custom CSS & Print Rules</span>
                  {options.customCss && <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />}
                </span>
                {openSection === 'css' ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              </button>
              {openSection === 'css' && (
                <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50/70 dark:bg-slate-950/30 text-xs">
                  {/* AI Optimize button */}
                  <div className="p-2.5 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/60 dark:to-indigo-950/60 border border-blue-200 dark:border-blue-800/50 rounded-lg">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-semibold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                        Gemini Print Optimizer
                      </span>
                      <button
                        type="button"
                        disabled={isOptimizingAi}
                        onClick={handleAiOptimize}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded font-medium text-[11px] flex items-center gap-1 transition"
                      >
                        {isOptimizingAi ? (
                          <>
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            Analyzing...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3 h-3" />
                            Auto-Fix Print CSS
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-[10px] text-blue-800/80 dark:text-blue-300/80">
                      Analyzes your DOM to eliminate awkward page splits, repeat multi-page table headers, and hide screen-only headers.
                    </p>

                    {aiSuggestions && (
                      <div className="mt-2 p-2 bg-white dark:bg-slate-900/90 rounded border border-blue-200 dark:border-blue-500/30 text-[11px]">
                        <div className="font-medium text-emerald-700 dark:text-emerald-400 mb-1">{aiSuggestions.summary}</div>
                        <ul className="list-disc pl-4 space-y-0.5 text-slate-700 dark:text-slate-300 text-[10px]">
                          {aiSuggestions.explanations.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Quick rule injection presets */}
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setOptions((o) => ({
                          ...o,
                          customCss:
                            o.customCss +
                            '\ntable, tr, td { page-break-inside: avoid !important; break-inside: avoid !important; }',
                        }))
                      }
                      className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-transparent rounded text-[10px]"
                    >
                      + Avoid Table Break
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setOptions((o) => ({
                          ...o,
                          customCss:
                            o.customCss +
                            '\nnav, header.navbar, .sidebar, button { display: none !important; }',
                        }))
                      }
                      className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-transparent rounded text-[10px]"
                    >
                      + Hide Navbars
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setOptions((o) => ({
                          ...o,
                          customCss:
                            o.customCss +
                            '\nh1, .new-page { page-break-before: always !important; break-before: page !important; }',
                        }))
                      }
                      className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-transparent rounded text-[10px]"
                    >
                      + Section Page Breaks
                    </button>
                  </div>

                  {/* CSS Editor Header with Copy CSS button */}
                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                      CSS Editor {options.customCss ? `(${options.customCss.length} chars)` : ''}
                    </span>
                    <button
                      type="button"
                      data-testid="copy-custom-css-btn"
                      disabled={!options.customCss.trim()}
                      onClick={() => copyToClipboard(options.customCss, 'custom-css')}
                      className="px-2 py-1 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded text-[10px] font-medium flex items-center gap-1 transition"
                      title="Copy current CSS editor content to clipboard for external debugging"
                    >
                      {copiedText === 'custom-css' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-emerald-700 dark:text-emerald-300">Copied CSS!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy CSS</span>
                        </>
                      )}
                    </button>
                  </div>

                  <textarea
                    rows={4}
                    data-testid="custom-css-textarea"
                    value={options.customCss}
                    onChange={(e) => setOptions({ ...options, customCss: e.target.value })}
                    placeholder="/* Custom CSS injected before print / PDF */&#10;@page { margin: 15mm; }"
                    className="w-full font-mono text-[11px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded p-2 text-slate-900 dark:text-slate-200 resize-none"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Primary Action Buttons & Output Filename Template Builder */}
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 space-y-2 shrink-0">
            <div
              data-testid="filename-template-builder"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 space-y-1 text-[10px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-600 dark:text-slate-400 shrink-0">Filename:</span>
                <span
                  data-testid="filename-template-preview"
                  className="font-mono text-teal-700 dark:text-teal-300 truncate"
                  title="Resolved output PDF filename"
                >
                  {resolveFilenamePatternClient(filenamePattern, {
                    title: options.metaTitle.trim() || extractDocumentTitleFromHtml(rawHtml),
                    preset: exportPresets.find((p) => p.id === activePresetId)?.name,
                    index: historyList.length + 1,
                  })}
                  .pdf
                </span>
              </div>
              <input
                type="text"
                data-testid="filename-template-input"
                value={filenamePattern}
                onChange={(e) => setFilenamePattern(e.target.value)}
                placeholder="{title}_{date}"
                className="w-full px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px] text-slate-900 dark:text-slate-100"
              />
              <div className="flex flex-wrap gap-1">
                {['{title}', '{date}', '{time}', '{theme}', '{pageSize}', '{mode}', '{tab}', '{sha8}'].map((tok) => (
                  <button
                    key={tok}
                    type="button"
                    data-testid={`filename-token-${tok.replace(/[{}]/g, '')}`}
                    onClick={() => setFilenamePattern((prev) => (prev ? `${prev}_${tok}` : tok))}
                    className="px-1 py-0.2 rounded bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-teal-700 dark:text-teal-300 font-mono text-[9px] border border-slate-200 dark:border-slate-700"
                  >
                    {tok}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div className="p-2.5 bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-800/80 rounded-lg text-xs text-red-800 dark:text-red-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <span className="flex-1">{errorMsg}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {isBatchMode && batchQueue.length > 0 ? (
                <>
                  <button
                    type="button"
                    disabled={isBatchRunning || isConverting}
                    onClick={() => runBatchQueue('convert')}
                    className="py-2.5 px-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/20 transition"
                  >
                    {isBatchRunning ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                    <span>{isBatchRunning ? `Processing ${batchProgress.current}/${batchProgress.total}` : `Batch Convert (${batchQueue.length})`}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBatchRunning || isConverting}
                    onClick={() => runBatchQueue('print')}
                    className="py-2.5 px-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-purple-600/20 transition"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Batch Print ({batchQueue.length})</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={isConverting}
                    onClick={() => executeConversion('convert')}
                    className="py-2.5 px-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/20 transition"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Convert to PDF</span>
                  </button>

                  <button
                    type="button"
                    disabled={isConverting}
                    onClick={() => executeConversion('print')}
                    className="py-2.5 px-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/20 transition"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print to PDF</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
        )}

        {/* COLLAPSIBLE DOM OUTLINE & SECTION NAVIGATOR (3-Column / Quad-Grid Command Mode) */}
        {!isZenMode &&
          workspaceLayout !== 'presentation-theater' &&
          workspaceLayout !== 'zen-print-proof' &&
          (showDomOutline || workspaceLayout === 'three-column' || workspaceLayout === 'quad-grid-command') && (
            <aside
              data-testid="dom-outline-panel"
              className="studio-surface studio-border w-56 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex flex-col overflow-hidden"
            >
              <div className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1 shrink-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1">
                  <ListTree className="w-3.5 h-3.5 text-indigo-500" />
                  <span>DOM Outline</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowDomOutline(false);
                    if (workspaceLayout === 'three-column') setWorkspaceLayout('split-50-50');
                  }}
                  className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-0.5"
                  title="Close DOM Outline"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-2 border-b border-slate-200 dark:border-slate-800 shrink-0">
                <input
                  type="text"
                  value={domOutlineFilter}
                  onChange={(e) => setDomOutlineFilter(e.target.value)}
                  placeholder="Filter headings / {{vars}}..."
                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-[10px]"
                />
              </div>
              <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 text-[11px]">
                {filteredDomOutlineNodes.length === 0 ? (
                  <div className="text-[10px] text-slate-500 p-2">
                    No headings, tables, or &#123;&#123;variables&#125;&#125; detected yet.
                  </div>
                ) : (
                  filteredDomOutlineNodes.map((node, idx) => (
                    <button
                      key={node.id}
                      type="button"
                      data-testid={`dom-outline-item-${idx}`}
                      onClick={() => handleJumpToOutlineNode(node)}
                      style={{ paddingLeft: `${8 + (node.level - 1) * 10}px` }}
                      className="w-full text-left pr-2 py-1 rounded hover:bg-blue-50 dark:hover:bg-slate-800 flex items-center justify-between gap-1.5 transition"
                    >
                      <span className="truncate flex items-center gap-1">
                        <span
                          className={`text-[9px] font-mono px-1 rounded shrink-0 ${
                            node.kind === 'heading'
                              ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300'
                              : node.kind === 'page-break'
                                ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300'
                                : node.kind === 'variable'
                                  ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300'
                                  : 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {node.kind === 'heading'
                            ? `H${node.level}`
                            : node.kind === 'page-break'
                              ? 'BRK'
                              : node.kind === 'variable'
                                ? 'VAR'
                                : 'TBL'}
                        </span>
                        <span className="truncate text-slate-800 dark:text-slate-200">{node.label}</span>
                      </span>
                      <span className="text-[9px] font-mono tabular-nums text-slate-400 shrink-0">
                        L{node.line}
                      </span>
                    </button>
                  ))
                )}
              </div>
              {workspaceLayout === 'quad-grid-command' && (
                <div
                  data-testid="quad-grid-telemetry-pane"
                  className="p-2 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-[10px] space-y-1 shrink-0"
                >
                  <div className="flex items-center justify-between font-sans font-bold text-indigo-700 dark:text-indigo-300">
                    <span>Quad-Grid Telemetry</span>
                    <span>{editorSplitPercent}%</span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">
                    Est {liveDocumentStats.estPages}p · {liveDocumentStats.words}w · {detectedVariables.length} vars
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Theme: {studioTheme}
                  </div>
                  <button
                    type="button"
                    onClick={() => document.querySelector<HTMLButtonElement>('[data-testid="linux-drawer-toggle"]')?.click()}
                    className="w-full py-1 px-2 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-sans font-semibold text-[10px]"
                  >
                    Open Full Linux / PSI Drawer
                  </button>
                </div>
              )}
            </aside>
          )}

        {/* Resizable Workspace Divider */}
        {!isZenMode && workspaceLayout !== 'presentation-theater' && workspaceLayout !== 'zen-print-proof' && (
          <div
            data-testid="workspace-resize-divider"
            role="separator"
            aria-orientation="vertical"
            aria-valuenow={editorSplitPercent}
            aria-valuemin={25}
            aria-valuemax={75}
            tabIndex={0}
            title="Drag or use Left/Right arrows to resize workspace panes (Double-click to reset)"
            onMouseDown={() => {
              isResizingDividerRef.current = true;
              setIsDraggingDivider(true);
              document.body.style.cursor = 'col-resize';
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                applySplitRatioPreset(editorSplitPercent - 5);
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                applySplitRatioPreset(editorSplitPercent + 5);
              }
            }}
            onDoubleClick={() => applySplitRatioPreset(42)}
            className="w-1.5 shrink-0 cursor-col-resize bg-slate-200/80 dark:bg-slate-800/80 hover:bg-blue-500 dark:hover:bg-blue-500 focus:bg-blue-500 outline-none transition-colors flex items-center justify-center group"
          >
            <div
              data-testid="split-pane-resizer-handle"
              className="w-1 h-10 rounded-full bg-slate-400/70 dark:bg-slate-600 group-hover:bg-white"
            />
          </div>
        )}

        {/* Synchronized Split-Screen Minimap Navigator (Phase 10 Task E1) */}
        {!isZenMode &&
          workspaceLayout !== 'presentation-theater' &&
          workspaceLayout !== 'zen-print-proof' &&
          showMinimapNavigator && (
            <aside
              data-testid="studio-minimap-navigator"
              aria-label="Document minimap navigator"
              style={{ width: 48 }}
              className="studio-surface studio-border shrink-0 border-x border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 flex flex-col items-stretch overflow-hidden"
            >
              <div className="flex flex-col items-center gap-0.5 py-1 border-b border-slate-200 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => jumpMinimapToRatio(0)}
                  className="p-0.5 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Jump to Top (0%)"
                  aria-label="Jump minimap to top"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono tabular-nums text-[9px] font-bold text-slate-600 dark:text-slate-300">
                  {Math.round(minimapScrollRatio * 100)}%
                </span>
                <span className="text-[8px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Map
                </span>
              </div>
              <div
                data-testid="minimap-track"
                role="slider"
                aria-label="Document scroll position"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(minimapScrollRatio * 100)}
                aria-valuetext={`${Math.round(minimapScrollRatio * 100)} percent`}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowUp' || e.key === 'PageUp') {
                    e.preventDefault();
                    jumpMinimapToRatio(minimapScrollRatio - 0.1);
                  } else if (e.key === 'ArrowDown' || e.key === 'PageDown') {
                    e.preventDefault();
                    jumpMinimapToRatio(minimapScrollRatio + 0.1);
                  } else if (e.key === 'Home') {
                    e.preventDefault();
                    jumpMinimapToRatio(0);
                  } else if (e.key === 'End') {
                    e.preventDefault();
                    jumpMinimapToRatio(1);
                  }
                }}
                onClick={handleMinimapTrackClick}
                className="relative flex-1 min-h-0 cursor-pointer overflow-hidden focus:outline-none focus:ring-1 focus:ring-inset focus:ring-indigo-500"
                title="Click to jump editor + preview to this position"
              >
                <div className="absolute inset-x-1.5 top-1 bottom-1 flex flex-col gap-px">
                  {documentMinimapModel.blocks.map((block) =>
                    block.type === 'paragraph' ? (
                      <div
                        key={block.id}
                        title={`${block.label} · Ln ${block.lineNumber}`}
                        style={{ height: `${Math.max(0.25, block.heightRatio * 100)}%`, minHeight: 1 }}
                        className="w-full rounded-sm bg-slate-300 dark:bg-slate-700"
                      />
                    ) : (
                      <button
                        key={block.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          jumpMinimapToBlock(block);
                        }}
                        title={`${block.label} · Ln ${block.lineNumber}`}
                        aria-label={`Jump to ${block.type} ${block.label} at line ${block.lineNumber}`}
                        style={{ height: `${Math.max(0.35, block.heightRatio * 100)}%`, minHeight: 2 }}
                        className={`w-full rounded-sm transition hover:brightness-110 focus:outline-none focus:ring-1 focus:ring-indigo-500 ${
                          block.type === 'heading'
                            ? 'bg-indigo-500'
                            : block.type === 'table'
                              ? 'bg-emerald-500'
                              : block.type === 'figure'
                                ? 'bg-sky-500'
                                : 'border border-dashed border-amber-500 bg-amber-400/40'
                        }`}
                      />
                    )
                  )}
                </div>
                {documentMinimapModel.pageMarkers.map((marker) => (
                  <button
                    key={`minimap-page-${marker.pageNumber}-${marker.offsetRatio}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      jumpMinimapToRatio(marker.offsetRatio);
                    }}
                    title={`Go to page ${marker.pageNumber}`}
                    aria-label={`Jump minimap to page ${marker.pageNumber}`}
                    style={{ top: `${marker.offsetRatio * 100}%` }}
                    className="absolute inset-x-0.5 flex items-center gap-0.5 border-t border-dashed border-amber-500 text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 focus:outline-none focus:ring-1 focus:ring-amber-500"
                  >
                    <span className="font-mono tabular-nums text-[8px] font-bold leading-none pt-px">
                      P{marker.pageNumber}
                    </span>
                  </button>
                ))}
                <div
                  data-testid="minimap-viewport-slider"
                  aria-hidden="true"
                  style={{ top: `${minimapScrollRatio * 80}%` }}
                  className="absolute inset-x-0.5 h-[20%] rounded border border-indigo-500/70 bg-indigo-500/15 pointer-events-none"
                />
              </div>
              <div className="flex flex-col items-center py-1 border-t border-slate-200 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => jumpMinimapToRatio(1)}
                  className="p-0.5 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Jump to Bottom (100%)"
                  aria-label="Jump minimap to bottom"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </aside>
          )}

        {/* RIGHT COLUMN: Live Viewport, Print Preview & PDF Viewer */}
        <div className="flex-1 min-w-0 flex flex-col bg-slate-100 dark:bg-slate-950 overflow-hidden relative">
          {/* Viewport Control Bar */}
          <div className="h-11 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 px-4 flex items-center justify-between shrink-0">
            {/* View Mode Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setPreviewTab('screen')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition ${
                  previewTab === 'screen'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Live Browser View</span>
              </button>

              <button
                onClick={() => setPreviewTab('print')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition ${
                  previewTab === 'print'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Preview</span>
              </button>

              <button
                onClick={() => setPreviewTab('pdf')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium transition ${
                  previewTab === 'pdf'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="tabular-nums">Generated PDF {lastResult ? `(${lastResult.pages}p)` : ''}</span>
              </button>
            </div>

            {/* Viewport Size & Zoom Controls */}
            {previewTab !== 'pdf' && (
              <div className="flex items-center gap-3">
                {/* Device widths */}
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800">
                  <button
                    onClick={() => setPreviewWidth('100%')}
                    title="Responsive (100%)"
                    className={`p-1 rounded ${previewWidth === '100%' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setPreviewWidth('1440px')}
                    title="Desktop 1440px"
                    className={`px-1.5 py-0.5 text-[10px] rounded font-mono tabular-nums ${previewWidth === '1440px' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
                  >
                    1440
                  </button>
                  <button
                    onClick={() => setPreviewWidth('768px')}
                    title="Tablet 768px"
                    className={`p-1 rounded ${previewWidth === '768px' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
                  >
                    <Tablet className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setPreviewWidth('375px')}
                    title="Mobile 375px"
                    className={`p-1 rounded ${previewWidth === '375px' ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Zoom control */}
                <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
                  <button
                    onClick={() => setPreviewZoom((z) => Math.max(50, z - 25))}
                    className="p-1 hover:text-slate-900 dark:hover:text-slate-200"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono tabular-nums text-[11px] w-9 text-center">{previewZoom}%</span>
                  <button
                    onClick={() => setPreviewZoom((z) => Math.min(175, z + 25))}
                    className="p-1 hover:text-slate-900 dark:hover:text-slate-200"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Live Page-Break & Widow Inspector Toggle */}
                <button
                  type="button"
                  data-testid="toggle-page-breaks-btn"
                  onClick={() => setShowPageBreaks((v) => !v)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition whitespace-nowrap ${
                    showPageBreaks
                      ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-600/50'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                  title="Overlay live paper page boundaries & inspect orphaned headings or split blocks"
                >
                  <Ruler className="w-3.5 h-3.5 shrink-0" />
                  <span>Breaks</span>
                </button>

                {/* Scroll-Synced Preview Toggle */}
                {(inputMode === 'code' || inputMode === 'markdown') && (
                  <button
                    type="button"
                    data-testid="toggle-scroll-sync-btn"
                    onClick={() => setScrollSyncEnabled((v) => !v)}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition whitespace-nowrap ${
                      scrollSyncEnabled
                        ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-600/50'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                    }`}
                    title="Scroll-sync code/Markdown editor with live HTML preview"
                  >
                    <Link2 className="w-3 h-3 shrink-0" />
                    <span>Sync</span>
                  </button>
                )}

                {/* Visual Page Ruler & Margin Guides */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="toggle-rulers-btn"
                    onClick={() => setShowPageRuler((v) => !v)}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition whitespace-nowrap ${
                      showPageRuler
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                    title="Show calibrated Page Rulers & Print Margin Guides"
                  >
                    <Ruler className="w-3 h-3 shrink-0" />
                    <span>Ruler</span>
                  </button>
                  {showPageRuler && (
                    <select
                      data-testid="ruler-unit-select"
                      value={rulerUnit}
                      onChange={(e) => setRulerUnit(e.target.value as 'mm' | 'in' | 'px')}
                      className="px-1.5 py-1 rounded text-[10px] font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                    >
                      <option value="mm">mm</option>
                      <option value="in">in</option>
                      <option value="px">px</option>
                    </select>
                  )}
                </div>

                {/* Interactive Print CSS Visual Inspector */}
                <button
                  type="button"
                  data-testid="toggle-css-inspector-btn"
                  onClick={() => setShowCssInspector((v) => !v)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition whitespace-nowrap ${
                    showCssInspector
                      ? 'bg-violet-600 text-white border-violet-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                  title="Interactive Print CSS Visual Inspector (@page, break-inside, margin boxes)"
                >
                  <Sliders className="w-3 h-3 shrink-0" />
                  <span>CSS Inspect</span>
                </button>

                {/* Print Legibility & Color Contrast Auditor */}
                <button
                  type="button"
                  data-testid="toggle-legibility-audit-btn"
                  onClick={() => setShowLegibilityAudit((v) => !v)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition whitespace-nowrap ${
                    showLegibilityAudit
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                  title="Print Legibility & Color Contrast Auditor"
                >
                  <Accessibility className="w-3 h-3 shrink-0" />
                  <span>Legibility</span>
                </button>

                {/* Prepress Crop Marks & Color Calibration Bars */}
                <button
                  type="button"
                  data-testid="toggle-prepress-marks-btn"
                  onClick={() =>
                    setOptions((prev) => ({
                      ...prev,
                      prepressMarks: !prev.prepressMarks,
                    }))
                  }
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition whitespace-nowrap ${
                    options.prepressMarks
                      ? 'bg-fuchsia-600 text-white border-fuchsia-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                  title="Prepress Corner Crop Marks, Registration Targets & CMYK Calibration Bars"
                >
                  <PrinterCheck className="w-3 h-3 shrink-0" />
                  <span>Prepress Marks</span>
                </button>

                {/* Interactive Page Thumbnail Filmstrip Dock Toggle */}
                <button
                  type="button"
                  data-testid="page-thumbnail-filmstrip-btn"
                  onClick={() => setShowFilmstripDock((v) => !v)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition whitespace-nowrap ${
                    showFilmstripDock
                      ? 'bg-sky-600 text-white border-sky-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                  title="Toggle Interactive Page Thumbnail Filmstrip Dock"
                >
                  <Film className="w-3 h-3 shrink-0" />
                  <span>Filmstrip</span>
                </button>

                {/* Multi-Breakpoint Sheet Matrix Toggle (B1) */}
                <button
                  type="button"
                  data-testid="toggle-sheet-matrix-btn"
                  onClick={() => setShowSheetMatrix((v) => !v)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition whitespace-nowrap ${
                    showSheetMatrix
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                  title="Inspect A4, Letter, Legal & 80mm Receipt concurrently"
                >
                  <LayoutGrid className="w-3 h-3 shrink-0" />
                  <span>Matrix</span>
                </button>

                {/* Facing Spread Studio Toggle (E3) */}
                <button
                  type="button"
                  data-testid="toggle-facing-spread-btn"
                  onClick={() => setShowFacingSpread((v) => !v)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition whitespace-nowrap ${
                    showFacingSpread || workspaceLayout === 'magazine-spread-facing'
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                  title="Dual-page facing spread book preview"
                >
                  <Columns className="w-3 h-3 shrink-0" />
                  <span>Facing Spread</span>
                </button>

                {/* Print CSS Specificity Auditor Toggle (E5) */}
                <button
                  type="button"
                  data-testid="toggle-print-css-auditor-btn"
                  onClick={() => setShowPrintCssAuditor((v) => !v)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition whitespace-nowrap ${
                    showPrintCssAuditor
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                  title="Live CSS @media print specificity auditor"
                >
                  <Check className="w-3 h-3 shrink-0" />
                  <span>CSS Auditor</span>
                </button>

                {/* Zen Focus Mode */}
                <button
                  type="button"
                  data-testid="toggle-zen-mode-btn"
                  onClick={() => setIsZenMode((v) => !v)}
                  className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold border transition whitespace-nowrap ${
                    isZenMode
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                  title="Zen Focus Mode — collapse left panel"
                >
                  <Maximize2 className="w-3 h-3 shrink-0" />
                  <span>{isZenMode ? 'Exit Zen' : 'Zen'}</span>
                </button>

                {/* Refresh */}
                <button
                  onClick={() => setPreviewKey((k) => k + 1)}
                  title="Reload frame"
                  className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 rounded"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {previewTab === 'pdf' && lastResult && (() => {
              const validDraftCount =
                pdfAnnotations.filter((a) =>
                  a.type === 'sticky-note' ? a.text.trim().length > 0 : a.rects.length > 0
                ).length + pdfOverlays.length;

              return (
                <div className="flex items-center gap-2">
                  {validDraftCount > 0 ? (
                    <button
                      type="button"
                      data-testid="header-download-annotated-btn"
                      disabled={isBakingAnnotations}
                      onClick={() => handleBakeAnnotations(true)}
                      className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs font-semibold rounded-md shadow transition tabular-nums"
                      title="Bake sticky notes and highlights into the PDF and download"
                    >
                      {isBakingAnnotations ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>Download Annotated PDF ({validDraftCount})</span>
                    </button>
                  ) : (
                    <a
                      href={lastResult.downloadUrl}
                      download={lastResult.fileName}
                      className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-md shadow transition"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </a>
                  )}
                  <button
                    type="button"
                    data-testid="header-split-pdf-btn"
                    onClick={() => {
                      setSplitTargetFile({ fileName: lastResult.fileName, pages: lastResult.pages });
                      setShowSplitModal(true);
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700/80 text-xs font-semibold rounded-md shadow-sm transition"
                    title="Split PDF into individual files by page ranges or chapter headings"
                  >
                    <Scissors className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Split PDF</span>
                  </button>
                  {lastResult.pages > 1 && (
                    <button
                      type="button"
                      data-testid="header-reorder-pages-btn"
                      onClick={() => setShowReorderModal(true)}
                      className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700/80 text-xs font-semibold rounded-md shadow-sm whitespace-nowrap shrink-0 transition"
                      title="Visually rearrange and re-order PDF pages before final export"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Reorder Pages</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="header-extract-pages-btn"
                    onClick={() => setShowExtractModal(true)}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700/80 text-xs font-semibold rounded-md shadow-sm whitespace-nowrap shrink-0 transition"
                    title="Select a range of pages to extract into a new PDF file"
                  >
                    <FileOutput className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Extract Pages</span>
                  </button>
                  <a
                    href={`/api/output/${lastResult.fileName}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 rounded"
                    title="Open in new window"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              );
            })()}
          </div>

          {/* Studio Print Design, Paper Stock & Typography Polish Strip */}
          {previewTab !== 'pdf' && (
            <div
              data-testid="studio-design-strip"
              className="min-h-8 px-4 py-1 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/90 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0"
            >
              <div className="flex flex-wrap items-center gap-2">
                {/* Print CSS Theme Preset Manager */}
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Print Theme:</span>
                  <select
                    data-testid="print-css-theme-select"
                    value={options.printCssTheme || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setOptions((prev) => ({ ...prev, printCssTheme: val }));
                      setPreviewKey((k) => k + 1);
                    }}
                    className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  >
                    <option value="">Default CSS</option>
                    {allPrintCssThemes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}{t.builtIn ? '' : ' (Custom)'}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    data-testid="save-print-theme-btn"
                    onClick={() => setShowSaveThemePrompt((v) => !v)}
                    className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500"
                    title="Save active custom CSS as a reusable Print CSS Theme preset"
                  >
                    + Save Preset
                  </button>
                </div>

                {/* Paper Stock & Lighting Simulator */}
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Paper:</span>
                  <select
                    data-testid="paper-stock-select"
                    value={paperStock}
                    onChange={(e) => setPaperStock(e.target.value as any)}
                    className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  >
                    <option value="pure-white">Pure White</option>
                    <option value="warm-ivory">Warm Ivory (Cotton)</option>
                    <option value="recycled-matte">Recycled Matte</option>
                    <option value="blueprint">Technical Blueprint</option>
                  </select>
                </div>

                {/* High-DPI Print Image Shader */}
                <div className="flex items-center gap-1">
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Image Shader:</span>
                  <select
                    data-testid="print-image-shader-select"
                    value={options.printImageShader || 'none'}
                    onChange={(e) => {
                      const val = e.target.value as PrintImageShaderMode;
                      setOptions((prev) => ({ ...prev, printImageShader: val }));
                      setPreviewKey((k) => k + 1);
                    }}
                    className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200"
                  >
                    <option value="none">Original Color</option>
                    <option value="duotone-navy-gold">Duotone Navy/Gold</option>
                    <option value="duotone-charcoal-crimson">Duotone Charcoal/Crimson</option>
                    <option value="archival-sepia">Archival Sepia</option>
                    <option value="monochrome-high-contrast">Monochrome High-Contrast</option>
                    <option value="cmyk-halftone-sim">CMYK Halftone Sim</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  data-testid="toggle-margin-guides-btn"
                  onClick={() => setShowMarginGuides((v) => !v)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                    showMarginGuides
                      ? 'bg-cyan-600 text-white border-cyan-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                  title="Show interactive draggable mm margin guides directly on preview"
                >
                  Margin Guides ({options.marginTop}/{options.marginRight}/{options.marginBottom}/{options.marginLeft}mm)
                </button>

                <button
                  type="button"
                  data-testid="typography-polisher-btn"
                  onClick={() => {
                    setOptions((prev) => ({ ...prev, widowOrphanPolish: !prev.widowOrphanPolish }));
                    setPreviewKey((k) => k + 1);
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                    options.widowOrphanPolish
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                  title="Enforce CSS orphans/widows:3, heading break-after:avoid & hyphens:auto"
                >
                  Widow/Orphan Polish
                </button>

                <button
                  type="button"
                  data-testid="svg-autoscaler-btn"
                  onClick={() => {
                    setOptions((prev) => ({ ...prev, svgAutoScale: !prev.svgAutoScale }));
                    setPreviewKey((k) => k + 1);
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                    options.svgAutoScale
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                  title="Auto-fit vector SVG diagrams cleanly to printable width with viewBox"
                >
                  SVG Auto-Scale
                </button>

                <button
                  type="button"
                  data-testid="open-margin-box-designer-btn"
                  onClick={() => setShowMarginBoxDesigner((v) => !v)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                    showMarginBoxDesigner
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                  title="Visual CSS @page Margin-Box & Running Header/Footer Designer"
                >
                  @page Boxes
                </button>

                <button
                  type="button"
                  data-testid="toggle-cmyk-heatmap-btn"
                  onClick={() => setShowCmykHeatmap((v) => !v)}
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                    showCmykHeatmap
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                  title="CMYK Prepress Ink-Density (TAC%) Heatmap Overlay & Swatch Audit"
                >
                  CMYK TAC%
                </button>
              </div>
            </div>
          )}

          {/* B2. Visual CSS @page Margin-Box Designer Popover */}
          {previewTab !== 'pdf' && (
            <PageMarginBoxDesignerPopover
              isOpen={showMarginBoxDesigner}
              config={marginBoxConfig}
              onChange={setMarginBoxConfig}
              onApply={(compiledCss) => {
                const { headerHtml, footerHtml } = compileMarginBoxesHeaderFooterTemplates(marginBoxConfig);
                setOptions((prev) => ({
                  ...prev,
                  enableHeaderFooter: true,
                  headerTemplate: headerHtml,
                  footerTemplate: footerHtml,
                  customCss: `${prev.customCss || ''}\n${compiledCss}`.trim(),
                }));
                setPreviewTab('print');
                setPreviewKey((k) => k + 1);
                pushActionToast({
                  variant: 'success',
                  title: 'Applied @page Margin Boxes',
                  message: 'Synced running headers/footers & CSS @page slots.',
                });
              }}
              onClose={() => setShowMarginBoxDesigner(false)}
            />
          )}

          {/* E4. CMYK Ink-Density (TAC%) Prepress Audit Legend */}
          {previewTab !== 'pdf' && showCmykHeatmap && (() => {
            const swatches = extractDocumentColorsForCmyk(rawHtml, options.customCss || '');
            return (
              <div
                data-testid="cmyk-heatmap-legend"
                className="px-4 py-1.5 border-b border-rose-200 dark:border-rose-800 bg-rose-50/90 dark:bg-rose-950/40 flex flex-wrap items-center justify-between gap-2 text-[10px] shrink-0"
              >
                <div className="flex flex-wrap items-center gap-2 font-mono">
                  <span className="font-sans font-bold text-rose-800 dark:text-rose-200">
                    CMYK Ink-Density (TAC%) Audit:
                  </span>
                  {swatches.slice(0, 6).map((sw) => (
                    <span
                      key={sw.hex}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700"
                    >
                      <span style={{ backgroundColor: sw.hex }} className="w-2.5 h-2.5 rounded-xs border border-slate-400" />
                      <span>{sw.hex}</span>
                      <span
                        className={`font-bold ${
                          sw.severity === 'critical'
                            ? 'text-rose-600'
                            : sw.severity === 'warning'
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                        }`}
                      >
                        {sw.tacPercent}% TAC
                      </span>
                    </span>
                  ))}
                </div>
                <span className="font-mono text-slate-600 dark:text-slate-300">
                  C:{swatches[0]?.c ?? 0}% M:{swatches[0]?.m ?? 0}% Y:{swatches[0]?.y ?? 0}% K:{swatches[0]?.k ?? 0}% (Safe &le;240%, Limit 300%)
                </span>
              </div>
            );
          })()}

          {previewTab !== 'pdf' && showSaveThemePrompt && (
            <div className="px-4 py-1.5 border-b border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 flex items-center gap-2 text-xs">
              <span className="font-semibold text-blue-800 dark:text-blue-200">Save Custom Print CSS Preset:</span>
              <input
                type="text"
                value={newPrintThemeName}
                onChange={(e) => setNewPrintThemeName(e.target.value)}
                placeholder="e.g. Boardroom Dark Header"
                className="px-2 py-0.5 rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 text-xs flex-1 max-w-xs"
              />
              <button
                type="button"
                onClick={() => {
                  const name = newPrintThemeName.trim();
                  if (!name) return;
                  const id = `custom-${Date.now().toString(36)}`;
                  const nextCss = options.customCss.trim() || activePrintThemeCss || 'body { line-height: 1.5; }';
                  const nextList = [...customPrintThemes, { id, name, css: nextCss, builtIn: false }];
                  setCustomPrintThemes(nextList);
                  try {
                    localStorage.setItem(CUSTOM_PRINT_THEMES_KEY, JSON.stringify(nextList));
                  } catch {
                    // ignore
                  }
                  setOptions((prev) => ({ ...prev, printCssTheme: id }));
                  setNewPrintThemeName('');
                  setShowSaveThemePrompt(false);
                }}
                className="px-2.5 py-0.5 rounded bg-blue-600 text-white font-semibold"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setShowSaveThemePrompt(false)}
                className="text-slate-500 hover:text-slate-800 dark:hover:text-white"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Live Page-Break & Widow Inspector Diagnostic Strip */}
          {previewTab !== 'pdf' && showPageBreaks && (
            <div
              data-testid="page-break-inspector-bar"
              className="px-4 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-700/50 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
            >
              <div className="flex items-center gap-3 text-amber-900 dark:text-amber-200">
                <span className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Live Page-Break &amp; Widow Inspector
                </span>
                <span className="font-mono text-[11px] tabular-nums">
                  Est. {pageBreakStats?.estimatedPages ?? 1}p · {pageBreakStats?.crossingElements ?? 0} split block(s) ·{' '}
                  {pageBreakStats?.orphanHeadings ?? 0} orphan heading(s)
                </span>
                {pageBreakFixedNotice && (
                  <span
                    data-testid="page-break-fixed-badge"
                    className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                  >
                    Injected break-inside: avoid rules
                  </span>
                )}
              </div>
              <button
                type="button"
                data-testid="fix-page-breaks-btn"
                onClick={handleFixPageBreaksCss}
                className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold transition"
              >
                Fix Page Breaks (break-inside: avoid)
              </button>
            </div>
          )}

          {/* Interactive Print CSS Visual Inspector Banner */}
          {previewTab !== 'pdf' && showCssInspector && (
            <div
              data-testid="css-inspector-banner"
              className="px-4 py-2 bg-violet-50 dark:bg-violet-950/40 border-b border-violet-200 dark:border-violet-700/50 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
            >
              <div className="flex items-center gap-3 text-violet-900 dark:text-violet-200 font-mono text-[11px]">
                <span className="font-sans font-semibold flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  Print CSS Inspector:
                </span>
                <span>@page {options.pageSize} {options.orientation}</span>
                <span>·</span>
                <span>margin: {options.marginTop}mm {options.marginRight}mm {options.marginBottom}mm {options.marginLeft}mm</span>
                <span>·</span>
                <span>scale: {Math.round(options.scale * 100)}%</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const rule = `\n@page { size: ${options.pageSize} ${options.orientation}; margin: ${options.marginTop}mm; }\nsection, table, figure, blockquote { break-inside: avoid; }\n`;
                  setOptions((prev) => ({
                    ...prev,
                    customCss: prev.customCss.includes('@page') ? prev.customCss : `${prev.customCss || ''}${rule}`.trim(),
                  }));
                  setPreviewKey((k) => k + 1);
                }}
                className="px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 text-white text-[11px] font-semibold"
              >
                Inject @page &amp; Break Rules
              </button>
            </div>
          )}

          {/* Print Legibility & Color Contrast Auditor Banner */}
          {previewTab !== 'pdf' && showLegibilityAudit && (
            <div
              data-testid="legibility-audit-banner"
              className="px-4 py-2 bg-teal-50 dark:bg-teal-950/40 border-b border-teal-200 dark:border-teal-700/50 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
            >
              <div className="flex items-center gap-3 text-teal-900 dark:text-teal-200">
                <span className="font-semibold flex items-center gap-1.5">
                  <Accessibility className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  Print Legibility &amp; Contrast Auditor:
                </span>
                <span className="font-mono text-[11px] tabular-nums">
                  {legibilityAudit.tinyFontCount} sub-7pt font rule(s) · {legibilityAudit.lowContrastCount} low-contrast rule(s)
                </span>
                {legibilityFixedNotice && (
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    Applied minimum 8pt &amp; high-contrast print rules
                  </span>
                )}
              </div>
              <button
                type="button"
                data-testid="fix-legibility-btn"
                onClick={handleFixLegibilityCss}
                className="px-2.5 py-1 rounded bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-semibold"
              >
                Enforce Print Legibility (&ge;8pt + Contrast)
              </button>
            </div>
          )}

          {/* Print CSS Specificity Auditor Banner / Drawer */}
          {showPrintCssAuditor && (
            <div
              data-testid="print-css-specificity-auditor"
              className="px-4 py-2.5 bg-indigo-50 dark:bg-slate-900 border-b border-indigo-200 dark:border-indigo-800 flex flex-col gap-2 text-xs shrink-0"
            >
              {(() => {
                const audit = auditDocumentPrintCss(options.customCss || '');
                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                          <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                          CSS Specificity &amp; @media print Auditor
                        </span>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                          Score: {audit.score}/100
                        </span>
                        <span className="font-mono text-[11px] text-slate-600 dark:text-slate-400">
                          {audit.summary.totalRules} rules ({audit.summary.printMediaRules} print media) · {audit.summary.highSpecificityWarnings} warnings · {audit.summary.problematicProperties} print issues
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const fixes = compilePrintCssRemediationBlock(audit.items);
                            setOptions((prev) => ({
                              ...prev,
                              customCss: `${prev.customCss || ''}\n\n${fixes}`.trim(),
                            }));
                            setPreviewKey((k) => k + 1);
                            pushActionToast({
                              variant: 'success',
                              title: 'Remediation Applied',
                              message: 'Injected print-safe baseline rules into stylesheet.',
                            });
                          }}
                          className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold"
                        >
                          Auto-Remediate Print CSS
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowPrintCssAuditor(false)}
                          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {audit.items.length > 0 && (
                      <div className="max-h-36 overflow-y-auto space-y-1 font-mono text-[10px] bg-white dark:bg-slate-950 p-2 border border-indigo-100 dark:border-indigo-900 rounded">
                        {audit.items.map((item) => (
                          <div key={item.id} className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-1">
                            <div className="flex items-center gap-2 truncate">
                              <span className="font-semibold text-slate-800 dark:text-slate-200">{item.selector}</span>
                              <span className="text-[9px] px-1 py-0.2 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                                Spec: {item.specificity}
                              </span>
                              {item.issue && (
                                <span className="text-amber-600 dark:text-amber-400 truncate max-w-sm">
                                  {item.issue}
                                </span>
                              )}
                            </div>
                            <span className="text-[9px] uppercase px-1.5 py-0.2 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 shrink-0">
                              {item.mediaScope}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {/* Viewport Content Area */}
          <div className="flex-1 bg-slate-200/70 dark:bg-slate-950 p-4 overflow-auto flex flex-col items-center justify-center relative">
            {(isZenMode || workspaceLayout === 'zen-print-proof') && (
              <div
                data-testid="zen-proof-toolbar"
                className="mb-2 px-3 py-1 rounded-lg bg-slate-900/90 text-white border border-slate-700 shadow-lg flex items-center gap-3 text-[11px] font-mono shrink-0 z-30"
              >
                <span className="font-sans font-semibold text-emerald-400">Zen Print Proof</span>
                <span>{options.pageSize} {options.orientation}</span>
                <span>Zoom {previewZoom}%</span>
                <button
                  type="button"
                  data-testid="exit-zen-mode-btn"
                  onClick={() => {
                    setIsZenMode(false);
                    if (workspaceLayout === 'zen-print-proof') setWorkspaceLayout('split-50-50');
                  }}
                  className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-semibold text-[10px]"
                >
                  Exit Proof
                </button>
              </div>
            )}

            {/* B1. Multi-Breakpoint Print Sheet Matrix */}
            {previewTab !== 'pdf' && showSheetMatrix ? (
              <div className="w-full h-full flex flex-col">
                <MultiBreakpointSheetMatrix
                  rawHtml={hydratedPreviewHtml || rawHtml}
                  extraCss={`${activePrintThemeCss || ''}\n${options.customCss || ''}`}
                  activePageSize={options.pageSize}
                  onApplyFormat={(prof: PrintSheetProfile) => {
                    setOptions((prev) => ({
                      ...prev,
                      pageSize: (prof.id === 'Receipt' ? 'Custom' : prof.pageSizeValue) as any,
                      ...(prof.id === 'Receipt' ? { customWidth: '80mm', customHeight: '220mm' } : {}),
                      orientation: prof.orientation,
                    }));
                    setShowSheetMatrix(false);
                    setPreviewTab('print');
                    pushActionToast({
                      variant: 'success',
                      title: 'Applied Sheet Profile',
                      message: `Configured page geometry for ${prof.label}.`,
                    });
                  }}
                  onBatchRendered={(files) => {
                    fetchHistory();
                    pushActionToast({
                      variant: 'success',
                      title: 'Batch Matrix Rendered',
                      message: `Generated ${files.length} form-factor PDFs: ${files.join(', ')}`,
                    });
                  }}
                  onClose={() => setShowSheetMatrix(false)}
                />
              </div>
            ) : (
            <>
            {/* Live Screen Preview */}
            {previewTab === 'screen' && (
              (workspaceLayout === 'magazine-spread-facing' || showFacingSpread) ? (
                <div
                  data-testid="facing-spread-book-previewer"
                  className="w-full h-full flex flex-col bg-slate-950/85 rounded-lg border border-slate-700 p-4 overflow-y-auto"
                >
                  <div className="shrink-0 mb-3 pb-2 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-indigo-400" />
                        Facing-Page Book Spread
                      </span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800">
                        Spread {facingSpreadConfig.currentSpread} (Pages {facingSpreadConfig.currentSpread * 2} &amp; {facingSpreadConfig.currentSpread * 2 + 1})
                      </span>
                    </div>

                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <label className="flex items-center gap-1">
                        <span>Gutter:</span>
                        <input
                          type="number"
                          min={0}
                          max={35}
                          value={facingSpreadConfig.gutterMm}
                          onChange={(e) =>
                            setFacingSpreadConfig((prev) => ({
                              ...prev,
                              gutterMm: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-12 px-1.5 py-0.5 bg-slate-900 border border-slate-700 text-white rounded text-center"
                        />
                        <span>mm</span>
                      </label>

                      <label className="flex items-center gap-1 ml-2">
                        <span>Binding:</span>
                        <select
                          value={facingSpreadConfig.bindingType}
                          onChange={(e) =>
                            setFacingSpreadConfig((prev) => ({
                              ...prev,
                              bindingType: e.target.value as any,
                            }))
                          }
                          className="px-2 py-0.5 bg-slate-900 border border-slate-700 text-white rounded text-[10px]"
                        >
                          <option value="perfect">Perfect Bound</option>
                          <option value="saddle-stitch">Saddle-Stitch</option>
                          <option value="wire-o">Wire-O</option>
                          <option value="case-bound">Case-Bound</option>
                        </select>
                      </label>

                      <div className="flex items-center gap-1 ml-3">
                        <button
                          type="button"
                          onClick={() =>
                            setFacingSpreadConfig((prev) => ({
                              ...prev,
                              currentSpread: Math.max(1, prev.currentSpread - 1),
                            }))
                          }
                          disabled={facingSpreadConfig.currentSpread <= 1}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white"
                        >
                          Prev
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFacingSpreadConfig((prev) => ({
                              ...prev,
                              currentSpread: prev.currentSpread + 1,
                            }))
                          }
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-white"
                        >
                          Next
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowFacingSpread(false)}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-rose-300 ml-2"
                        >
                          Exit Spread View
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 flex items-center justify-center min-h-[560px]">
                    <div
                      className="w-full max-w-5xl"
                      dangerouslySetInnerHTML={{
                        __html: buildFacingSpreadPageHtml(
                          hydratedPreviewHtml || rawHtml,
                          `<div class="p-6 font-sans">
                            <h3 class="text-sm font-bold uppercase text-slate-800 mb-2">Section Continuance</h3>
                            <p class="text-xs text-slate-600 leading-relaxed mb-4">
                              This is the right-hand (recto) facing spread page. In editorial book production, odd-numbered pages sit on the right and even-numbered (verso) on the left.
                            </p>
                            <div class="p-3 bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-700">
                              Gutter Allowance: ${facingSpreadConfig.gutterMm}mm<br/>
                              Binding: ${facingSpreadConfig.bindingType}<br/>
                              Creep compensation: ${facingSpreadConfig.creepMm}mm
                            </div>
                          </div>`,
                          facingSpreadConfig.currentSpread,
                          facingSpreadConfig
                        ),
                      }}
                    />
                  </div>
                </div>
              ) : (
              <div
                ref={previewCardContainerRef}
                style={{
                  width: previewWidth,
                  maxWidth: '100%',
                  height: '100%',
                  transform: `scale(${previewZoom / 100})`,
                  transformOrigin: 'top center',
                  transition: 'width 0.2s ease, transform 0.15s ease',
                  backgroundColor:
                    paperStock === 'warm-ivory'
                      ? '#fbf7ed'
                      : paperStock === 'recycled-matte'
                      ? '#efede8'
                      : paperStock === 'blueprint'
                      ? '#0c2340'
                      : '#ffffff',
                }}
                className={`rounded-lg shadow-2xl border overflow-hidden flex flex-col relative ${
                  paperStock === 'blueprint'
                    ? 'border-sky-700 text-sky-100'
                    : paperStock === 'warm-ivory'
                    ? 'border-amber-200/90'
                    : paperStock === 'recycled-matte'
                    ? 'border-stone-300'
                    : 'border-slate-300 dark:border-slate-800'
                }`}
              >
                {showPageRuler && (
                  <div
                    data-testid="preview-ruler-bars"
                    className="pointer-events-none shrink-0 h-5 bg-slate-100 dark:bg-slate-900 border-b border-slate-300 dark:border-slate-700 flex items-center justify-between px-6 text-[9px] font-mono tabular-nums text-slate-500 dark:text-slate-400 select-none"
                  >
                    {[0, 1, 2, 3, 4, 5].map((step) => {
                      const val =
                        rulerUnit === 'mm'
                          ? `${step * 42}mm`
                          : rulerUnit === 'in'
                            ? `${(step * 1.65).toFixed(1)}in`
                            : `${step * 160}px`;
                      return <span key={step}>{val}</span>;
                    })}
                  </div>
                )}
                <div className="flex-1 relative flex overflow-hidden">
                  {showPageRuler && (
                    <div className="pointer-events-none w-5 shrink-0 bg-slate-100 dark:bg-slate-900 border-r border-slate-300 dark:border-slate-700 flex flex-col justify-between py-4 items-center text-[8px] font-mono tabular-nums text-slate-500 dark:text-slate-400 select-none">
                      {[0, 1, 2, 3, 4].map((step) => {
                        const val =
                          rulerUnit === 'mm' ? `${step * 60}` : rulerUnit === 'in' ? `${step * 2}"` : `${step * 220}`;
                        return <span key={step}>{val}</span>;
                      })}
                    </div>
                  )}
                  <div
                    className="flex-1 relative overflow-hidden"
                    style={
                      paperStock === 'warm-ivory'
                        ? { filter: 'sepia(0.08) contrast(0.98)' }
                        : paperStock === 'recycled-matte'
                        ? { filter: 'saturate(0.88) contrast(0.95)' }
                        : paperStock === 'blueprint'
                        ? { filter: 'invert(0.9) hue-rotate(190deg) saturate(1.25)' }
                        : undefined
                    }
                  >
                    {inputMode === 'upload' && uploadedFile ? (
                      <iframe
                        ref={screenPreviewIframeRef}
                        onLoad={() => inspectPageBreaksFromIframe(screenPreviewIframeRef.current)}
                        key={`upload-screen-${previewKey}`}
                        src={getIframeSrc() || 'about:blank'}
                        className={`w-full h-full border-0 ${isDraggingDivider ? 'pointer-events-none' : ''}`}
                        title="Live Upload Preview"
                        sandbox="allow-scripts allow-same-origin"
                      />
                    ) : inputMode === 'url' ? (
                      <iframe
                        ref={screenPreviewIframeRef}
                        onLoad={() => inspectPageBreaksFromIframe(screenPreviewIframeRef.current)}
                        key={`url-screen-${previewKey}`}
                        src={urlInput}
                        className={`w-full h-full border-0 ${isDraggingDivider ? 'pointer-events-none' : ''}`}
                        title="Live URL Preview"
                      />
                    ) : (
                      <iframe
                        ref={screenPreviewIframeRef}
                        onLoad={() => {
                          inspectPageBreaksFromIframe(screenPreviewIframeRef.current);
                          attachPreviewScrollSync(screenPreviewIframeRef.current);
                        }}
                        key={`code-screen-${previewKey}-${inputMode}-${markdownTheme}`}
                        srcDoc={hydratedPreviewHtml || rawHtml}
                        className={`w-full h-full border-0 ${isDraggingDivider ? 'pointer-events-none' : ''}`}
                        title="Live Document Preview"
                        sandbox="allow-scripts allow-same-origin"
                      />
                    )}
                    {showPageRuler && !showMarginGuides && (
                      <div
                        data-testid="preview-margin-guides"
                        style={{
                          top: `${Math.max(6, Math.min(48, Number(options.marginTop) * 2 || 16))}px`,
                          bottom: `${Math.max(6, Math.min(48, Number(options.marginBottom) * 2 || 16))}px`,
                          left: `${Math.max(6, Math.min(48, Number(options.marginLeft) * 2 || 16))}px`,
                          right: `${Math.max(6, Math.min(48, Number(options.marginRight) * 2 || 16))}px`,
                        }}
                        className="pointer-events-none absolute border border-dashed border-cyan-500/75 z-20"
                      />
                    )}
                    {showMarginGuides && (
                      <div data-testid="draggable-margin-guides" className="pointer-events-none absolute inset-0 z-30">
                        <div
                          onMouseDown={(e) => startMarginDrag('top', e)}
                          style={{ top: `${Math.max(6, Math.min(120, (Number(options.marginTop) || 10) * 3))}px` }}
                          className="pointer-events-auto absolute left-0 right-0 h-1.5 -mt-0.5 cursor-ns-resize border-t-2 border-dashed border-cyan-500 bg-cyan-500/15 flex justify-center"
                        >
                          <span className="mt-1 px-1.5 py-0.2 rounded bg-cyan-600 text-white text-[9px] font-mono tabular-nums">
                            Top {options.marginTop}mm
                          </span>
                        </div>
                        <div
                          onMouseDown={(e) => startMarginDrag('bottom', e)}
                          style={{ bottom: `${Math.max(6, Math.min(120, (Number(options.marginBottom) || 10) * 3))}px` }}
                          className="pointer-events-auto absolute left-0 right-0 h-1.5 -mb-0.5 cursor-ns-resize border-b-2 border-dashed border-cyan-500 bg-cyan-500/15 flex justify-center"
                        >
                          <span className="-mt-4 px-1.5 py-0.2 rounded bg-cyan-600 text-white text-[9px] font-mono tabular-nums">
                            Bottom {options.marginBottom}mm
                          </span>
                        </div>
                        <div
                          onMouseDown={(e) => startMarginDrag('left', e)}
                          style={{ left: `${Math.max(6, Math.min(120, (Number(options.marginLeft) || 10) * 3))}px` }}
                          className="pointer-events-auto absolute top-0 bottom-0 w-1.5 -ml-0.5 cursor-ew-resize border-l-2 border-dashed border-cyan-500 bg-cyan-500/15 flex items-center"
                        >
                          <span className="ml-1 px-1 py-0.5 rounded bg-cyan-600 text-white text-[9px] font-mono tabular-nums whitespace-nowrap">
                            L {options.marginLeft}mm
                          </span>
                        </div>
                        <div
                          onMouseDown={(e) => startMarginDrag('right', e)}
                          style={{ right: `${Math.max(6, Math.min(120, (Number(options.marginRight) || 10) * 3))}px` }}
                          className="pointer-events-auto absolute top-0 bottom-0 w-1.5 -mr-0.5 cursor-ew-resize border-r-2 border-dashed border-cyan-500 bg-cyan-500/15 flex items-center justify-end"
                        >
                          <span className="mr-1 px-1 py-0.5 rounded bg-cyan-600 text-white text-[9px] font-mono tabular-nums whitespace-nowrap">
                            R {options.marginRight}mm
                          </span>
                        </div>
                      </div>
                    )}
                    {showPageBreaks && (
                      <div
                        data-testid="page-break-overlay"
                        className="pointer-events-none absolute inset-0 overflow-hidden z-20"
                      >
                        {Array.from({ length: Math.max(1, pageBreakStats?.estimatedPages ?? 2) }).map((_, idx) => {
                          const topPx = (idx + 1) * (pageBreakStats?.pageHeightPx ?? 980);
                          return (
                            <div
                              key={idx}
                              style={{ top: `${topPx}px` }}
                              className="absolute left-0 right-0 border-t-2 border-dashed border-amber-500/80 flex justify-end pr-2"
                            >
                              <span className="-mt-3 px-1.5 py-0.5 text-[10px] font-mono font-bold bg-amber-500 text-white rounded">
                                Page {idx + 1} End / Page {idx + 2} Break
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {options.prepressMarks && (
                      <div
                        data-testid="preview-prepress-marks"
                        className="pointer-events-none absolute inset-2 border border-dashed border-fuchsia-500/70 z-20 flex flex-col justify-between p-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[8px] font-mono px-1 bg-fuchsia-950/80 text-fuchsia-200 rounded">
                            + CROP / BLEED 3MM
                          </span>
                          <div className="flex items-center gap-0.5">
                            <span className="w-3 h-2 bg-cyan-400 inline-block" title="Cyan 100%" />
                            <span className="w-3 h-2 bg-fuchsia-500 inline-block" title="Magenta 100%" />
                            <span className="w-3 h-2 bg-yellow-400 inline-block" title="Yellow 100%" />
                            <span className="w-3 h-2 bg-black inline-block" title="Key (Black) 100%" />
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[8px] font-mono text-fuchsia-600 dark:text-fuchsia-300">
                          <span>⊕ REG</span>
                          <span>GRAY 10-90%</span>
                          <span>⊕ REG</span>
                        </div>
                      </div>
                    )}
                    {showCmykHeatmap && (
                      <div
                        data-testid="cmyk-heatmap-overlay"
                        className="pointer-events-none absolute inset-0 z-25 bg-gradient-to-br from-rose-500/15 via-amber-400/10 to-cyan-500/15 border-2 border-dashed border-rose-500/70 flex items-start justify-end p-2"
                      >
                        <span className="px-2 py-0.5 rounded bg-rose-700/90 text-white text-[10px] font-mono shadow">
                          CMYK TAC% Prepress Heatmap Active
                        </span>
                      </div>
                    )}
                    {renderWatermarkOverlay()}
                  </div>
                </div>
              </div>
              )
            )}

            {/* Print Preview (Emulates @media print sheet) */}
            {previewTab === 'print' && (
              <div
                style={{
                  transform: `scale(${previewZoom / 100})`,
                  transformOrigin: 'top center',
                  transition: 'transform 0.15s ease',
                }}
                className="flex flex-col items-center py-6 w-full h-full overflow-y-auto"
              >
                <div className="text-center mb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 px-3 py-1 rounded-full border border-indigo-200 dark:border-indigo-800/60">
                    Print Media Simulation ({options.pageSize} {options.orientation})
                  </span>
                </div>

                {/* Simulated Paper Sheet */}
                <div
                  style={{
                    width: options.orientation === 'landscape' ? '297mm' : '210mm',
                    minHeight: options.orientation === 'landscape' ? '210mm' : '297mm',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
                    filter:
                      paperStock === 'warm-ivory'
                        ? 'sepia(0.08) contrast(0.98)'
                        : paperStock === 'recycled-matte'
                        ? 'saturate(0.88) contrast(0.95)'
                        : paperStock === 'blueprint'
                        ? 'invert(0.9) hue-rotate(190deg) saturate(1.25)'
                        : undefined,
                  }}
                  className="bg-white text-slate-900 rounded-sm border border-slate-300 dark:border-slate-700 overflow-hidden relative flex flex-col"
                >
                  {options.enableHeaderFooter && (
                    <div
                      data-testid="print-sim-applied-header"
                      className="w-full pt-3 pb-1 border-b border-slate-200/70 bg-slate-50/50"
                      dangerouslySetInnerHTML={{
                        __html: options.headerTemplate
                          .replace(/<span\s+class=["']pageNumber["']\s*><\/span>/gi, '1')
                          .replace(/<span\s+class=["']totalPages["']\s*><\/span>/gi, '1')
                          .replace(/<span\s+class=["']date["']\s*><\/span>/gi, new Date().toLocaleDateString())
                          .replace(/<span\s+class=["']title["']\s*><\/span>/gi, extractDocumentTitleFromHtml(rawHtml, options.metaTitle))
                          .replace(/<span\s+class=["']url["']\s*><\/span>/gi, urlInput || 'https://studio.local')
                          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ''),
                      }}
                    />
                  )}
                  {/* Print emulation iframe */}
                  <iframe
                    ref={printPreviewIframeRef}
                    onLoad={() => {
                      inspectPageBreaksFromIframe(printPreviewIframeRef.current);
                      attachPreviewScrollSync(printPreviewIframeRef.current);
                    }}
                    key={`print-sim-${previewKey}-${inputMode}-${markdownTheme}`}
                    srcDoc={`
                      <!DOCTYPE html>
                      <html>
                      <head>
                        <style>
                          @media screen {
                            /* Simulate print media on screen for preview */
                            body {
                              background: #ffffff !important;
                              color: #000000 !important;
                              margin: 0 !important;
                              padding: 15mm !important;
                              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
                            }
                          }
                          ${generateFontEmbedCss({
                            enabled: options.fontEmbedEnabled,
                            fonts: options.fontEmbedList,
                          })}
                          ${activePrintThemeCss || ''}
                          ${options.customCss || ''}
                        </style>
                        <style data-studio-katex="1">${katexCssText}</style>
                      </head>
                      <body>
                        ${inputMode === 'code' || inputMode === 'markdown' || inputMode === 'slides' ? (hydratedPreviewHtml || rawHtml) : '<div id="applet-body">Loading print document...</div>'}
                        <script>
                          // If loaded from URL or uploaded path, inject content
                          if (${JSON.stringify(inputMode === 'upload' && uploadedFile ? uploadedFile.previewUrl : null)}) {
                            window.location.href = "${uploadedFile?.previewUrl || ''}";
                          }
                        </script>
                      </body>
                      </html>
                    `}
                    className={`w-full flex-1 min-h-[900px] border-0 ${isDraggingDivider ? 'pointer-events-none' : ''}`}
                    title="Print Media Emulation"
                  />
                  {options.enableHeaderFooter && (
                    <div
                      data-testid="print-sim-applied-footer"
                      className="w-full pb-3 pt-1 border-t border-slate-200/70 bg-slate-50/50"
                      dangerouslySetInnerHTML={{
                        __html: options.footerTemplate
                          .replace(/<span\s+class=["']pageNumber["']\s*><\/span>/gi, '1')
                          .replace(/<span\s+class=["']totalPages["']\s*><\/span>/gi, '1')
                          .replace(/<span\s+class=["']date["']\s*><\/span>/gi, new Date().toLocaleDateString())
                          .replace(/<span\s+class=["']title["']\s*><\/span>/gi, extractDocumentTitleFromHtml(rawHtml, options.metaTitle))
                          .replace(/<span\s+class=["']url["']\s*><\/span>/gi, urlInput || 'https://studio.local')
                          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ''),
                      }}
                    />
                  )}
                  {showPageBreaks && (
                    <div
                      data-testid="page-break-overlay"
                      className="pointer-events-none absolute inset-0 overflow-hidden z-20"
                    >
                      {Array.from({ length: Math.max(1, pageBreakStats?.estimatedPages ?? 2) }).map((_, idx) => {
                        const topPx = (idx + 1) * (pageBreakStats?.pageHeightPx ?? 980);
                        return (
                          <div
                            key={idx}
                            style={{ top: `${topPx}px` }}
                            className="absolute left-0 right-0 border-t-2 border-dashed border-amber-500/80 flex justify-end pr-2"
                          >
                            <span className="-mt-3 px-1.5 py-0.5 text-[10px] font-mono font-bold bg-amber-500 text-white rounded">
                              Page {idx + 1} End / Page {idx + 2} Break
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {showCmykHeatmap && (
                    <div
                      data-testid="cmyk-heatmap-overlay"
                      className="pointer-events-none absolute inset-0 z-25 bg-gradient-to-br from-rose-500/15 via-amber-400/10 to-cyan-500/15 border-2 border-dashed border-rose-500/70 flex items-start justify-end p-2"
                    >
                      <span className="px-2 py-0.5 rounded bg-rose-700/90 text-white text-[10px] font-mono shadow">
                        CMYK TAC% Prepress Heatmap Active
                      </span>
                    </div>
                  )}
                  {renderWatermarkOverlay()}
                </div>
              </div>
            )}

            {/* Generated PDF Embedded Viewer */}
            {previewTab === 'pdf' && (
              <div className="w-full h-full flex flex-col items-center justify-center">
                {lastResult ? (
                  <div
                    data-testid="pdf-viewer-shell"
                    className="w-full h-full flex flex-col bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xl dark:shadow-2xl animate-pdf-fade-in"
                  >
                    <div className="bg-slate-50 dark:bg-slate-900 px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-slate-900 dark:text-white">{lastResult.fileName}</span>
                        <span className="bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded font-mono tabular-nums">
                          {lastResult.pages} {lastResult.pages === 1 ? 'page' : 'pages'}
                        </span>
                        <span className="text-slate-600 dark:text-slate-400 tabular-nums">
                          {(lastResult.fileSize / 1024).toFixed(1)} KB
                        </span>
                        <span className="text-slate-600 dark:text-slate-400 flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3 text-slate-500" />
                          {lastResult.durationMs}ms
                        </span>
                        {lastResult.metadata?.title && (
                          <span className="hidden lg:inline-flex items-center gap-1 px-2 py-0.5 bg-teal-50 dark:bg-teal-500/10 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-500/20 rounded font-medium text-[11px]" title={`Subject: ${lastResult.metadata.subject || 'None'}\nKeywords: ${lastResult.metadata.keywords || 'None'}`}>
                            <Tag className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                            <span className="max-w-[140px] truncate">{lastResult.metadata.title}</span>
                            {lastResult.metadata.author && <span className="text-teal-600 dark:text-teal-500 font-normal">by {lastResult.metadata.author}</span>}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {lastResult.metadata?.keywords && (
                          <div className="hidden xl:flex items-center gap-1">
                            {lastResult.metadata.keywords.split(',').slice(0, 3).map((kw, i) => (
                              <span key={i} className="px-1.5 py-0.5 bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded text-[10px]">
                                #{kw.trim()}
                              </span>
                            ))}
                          </div>
                        )}
                        <button
                          onClick={() => copyToClipboard(lastResult.pdfPath, 'path')}
                          className="px-2 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded flex items-center gap-1 text-[11px]"
                        >
                          {copiedText === 'path' ? <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          <span>{copiedText === 'path' ? 'Copied Path!' : 'Copy Local Path'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Interactive Text Search Bar */}
                    {(() => {
                      // Compute search matches across pages
                      const trimmedSearch = searchKeyword.trim().toLowerCase();
                      const matches: Array<{ pageNumber: number; matchIndexInPage: number; snippet: string }> = [];

                      if (trimmedSearch.length > 0 && lastResult.pageTexts) {
                        lastResult.pageTexts.forEach((pt) => {
                          const lower = pt.text.toLowerCase();
                          let pos = 0;
                          let matchIdx = 0;
                          while ((pos = lower.indexOf(trimmedSearch, pos)) !== -1) {
                            const start = Math.max(0, pos - 35);
                            const end = Math.min(pt.text.length, pos + trimmedSearch.length + 45);
                            const rawSnippet = pt.text.substring(start, end).replace(/\s+/g, ' ');
                            matches.push({
                              pageNumber: pt.pageNumber,
                              matchIndexInPage: matchIdx++,
                              snippet: (start > 0 ? '…' : '') + rawSnippet + (end < pt.text.length ? '…' : ''),
                            });
                            pos += trimmedSearch.length || 1;
                          }
                        });
                      }

                      const activeMatch = matches.length > 0 ? matches[activeSearchMatchIndex % matches.length] : null;

                      const handleSearchJump = (targetIndex: number) => {
                        if (matches.length === 0) return;
                        const newIndex = (targetIndex + matches.length) % matches.length;
                        setActiveSearchMatchIndex(newIndex);
                        const match = matches[newIndex];
                        if (match) {
                          setSelectedPageNumber(match.pageNumber);
                        }
                      };

                      return (
                        <div className="bg-slate-50/70 dark:bg-slate-900 px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                          {/* Search Input Box */}
                          <div className="flex items-center gap-2 flex-1 max-w-md">
                            <div className="relative flex-1">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                              <input
                                type="text"
                                value={searchKeyword}
                                onChange={(e) => {
                                  setSearchKeyword(e.target.value);
                                  setActiveSearchMatchIndex(0);
                                  if (e.target.value.trim().length > 0 && lastResult.pageTexts) {
                                    const first = lastResult.pageTexts.find((pt) =>
                                      pt.text.toLowerCase().includes(e.target.value.trim().toLowerCase())
                                    );
                                    if (first) {
                                      setSelectedPageNumber(first.pageNumber);
                                    }
                                  }
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    if (e.shiftKey) {
                                      handleSearchJump(activeSearchMatchIndex - 1);
                                    } else {
                                      handleSearchJump(activeSearchMatchIndex + 1);
                                    }
                                  }
                                }}
                                placeholder="Search keyword in PDF (e.g. invoice, total, summary)..."
                                className="w-full pl-8 pr-8 py-1 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-md text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                              />
                              {searchKeyword && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSearchKeyword('');
                                    setActiveSearchMatchIndex(0);
                                  }}
                                  className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            {/* Match navigation buttons */}
                            {trimmedSearch.length > 0 && (
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className={`text-[11px] font-mono tabular-nums px-2 py-0.5 rounded border ${
                                  matches.length > 0
                                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/80 font-semibold'
                                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-900/60'
                                }`}>
                                  {matches.length > 0 ? `${(activeSearchMatchIndex % matches.length) + 1} of ${matches.length}` : '0 found'}
                                </span>
                                <button
                                  type="button"
                                  disabled={matches.length <= 1}
                                  onClick={() => handleSearchJump(activeSearchMatchIndex - 1)}
                                  className="p-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 rounded text-slate-700 dark:text-slate-300 transition"
                                  title="Previous occurrence (Shift+Enter)"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={matches.length <= 1}
                                  onClick={() => handleSearchJump(activeSearchMatchIndex + 1)}
                                  className="p-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 rounded text-slate-700 dark:text-slate-300 transition"
                                  title="Next occurrence (Enter)"
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Quick Jump-to-Page for Matching Results */}
                          {trimmedSearch.length > 0 && matches.length > 0 && (
                            <div className="flex items-center gap-1 overflow-x-auto max-w-sm py-0.5">
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider mr-1">
                                Occurrences on:
                              </span>
                              {Array.from(new Set(matches.map((m) => m.pageNumber))).map((pg) => {
                                const countOnPage = matches.filter((m) => m.pageNumber === pg).length;
                                const isCurrent = selectedPageNumber === pg;
                                return (
                                  <button
                                    key={pg}
                                    type="button"
                                    onClick={() => {
                                      const firstIdxOnPage = matches.findIndex((m) => m.pageNumber === pg);
                                      if (firstIdxOnPage >= 0) {
                                        setActiveSearchMatchIndex(firstIdxOnPage);
                                      }
                                      setSelectedPageNumber(pg);
                                    }}
                                    className={`px-2 py-0.5 rounded text-[11px] font-mono tabular-nums font-medium transition flex items-center gap-1 ${
                                      isCurrent
                                        ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                                        : 'bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/30 border border-amber-300 dark:border-amber-500/30'
                                    }`}
                                  >
                                    <span>P{pg}</span>
                                    <span className={`text-[9px] px-1 rounded ${isCurrent ? 'bg-amber-600 text-slate-900' : 'bg-amber-200 dark:bg-amber-950/80 text-amber-900 dark:text-amber-200'}`}>
                                      {countOnPage}×
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Interactive Page Navigation & Metrics Toolbar */}
                    <div className="bg-slate-100 dark:bg-slate-950/90 px-4 py-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 max-w-full">
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1 mr-1">
                          <Ruler className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          <span>Inspect Page:</span>
                        </span>
                        {Array.from({ length: lastResult.pages }).map((_, i) => {
                          const pageNum = i + 1;
                          const metric = lastResult.pageMetrics?.find((m) => m.pageNumber === pageNum);
                          const isSelected = selectedPageNumber === pageNum;
                          const pageTextObj = lastResult.pageTexts?.find((pt) => pt.pageNumber === pageNum);
                          const term = searchKeyword.trim().toLowerCase();
                          const hasSearchMatch = term.length > 0 && pageTextObj && pageTextObj.text.toLowerCase().includes(term);

                          return (
                            <button
                              key={pageNum}
                              type="button"
                              onClick={() => {
                                setSelectedPageNumber(pageNum);
                                setShowPageInspector(true);
                              }}
                              className={`px-2.5 py-1 rounded-md text-xs font-mono tabular-nums font-medium transition flex items-center gap-1.5 shrink-0 ${
                                isSelected
                                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                                  : hasSearchMatch
                                  ? 'bg-amber-50 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 hover:bg-amber-100 dark:hover:bg-amber-500/30'
                                  : 'bg-white dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700/60'
                              }`}
                              title={metric ? `Page ${pageNum}: ${metric.paperName} (${metric.widthMm} × ${metric.heightMm} mm, ${metric.rotation}°)` : `Page ${pageNum}`}
                            >
                              <span>P{pageNum}</span>
                              {hasSearchMatch && (
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse" />
                              )}
                              {metric && (
                                <span className={`text-[9px] px-1 py-0.2 rounded font-sans uppercase ${
                                  isSelected ? 'bg-blue-700 dark:bg-blue-800/80 text-blue-100' : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                                }`}>
                                  {metric.paperName}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          data-testid="toggle-layout-optimizations-btn"
                          onClick={() => {
                            const nextOpen = !showLayoutOptimizations;
                            setShowLayoutOptimizations(nextOpen);
                            if (nextOpen && !layoutAnalysis && !isAnalyzingLayout) {
                              analyzePdfLayout().catch(() => {});
                            }
                          }}
                          className={`px-2.5 py-1 rounded text-xs flex items-center gap-1.5 border transition ${
                            showLayoutOptimizations
                              ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/50 font-semibold'
                              : layoutAnalysis && layoutAnalysis.suggestions.length > 0
                              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 font-medium'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
                          }`}
                          title="Analyze PDF layout and view one-click optimization suggestions"
                        >
                          {isAnalyzingLayout ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-600 dark:text-amber-400" />
                          ) : (
                            <Wand2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          )}
                          <span>Layout Optimizations</span>
                          {layoutAnalysis && (
                            <span
                              data-testid="toolbar-optimization-count"
                              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono tabular-nums font-bold ${
                                layoutAnalysis.suggestions.length > 0
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30'
                              }`}
                            >
                              {layoutAnalysis.suggestions.length}
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          data-testid="toggle-page-thumbnails-btn"
                          onClick={() => setShowThumbnails((v) => !v)}
                          className={`px-2.5 py-1 rounded text-xs flex items-center gap-1.5 border transition ${
                            showThumbnails
                              ? 'bg-indigo-50 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-500/40'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                          title="Toggle visual Page Thumbnails sidebar"
                        >
                          <PanelLeft className="w-3.5 h-3.5" />
                          <span>{showThumbnails ? 'Page Thumbnails' : 'Show Thumbnails'}</span>
                        </button>
                        <button
                          type="button"
                          data-testid="toolbar-export-sidecar-btn"
                          onClick={() => exportMetadataSidecar()}
                          className="px-2.5 py-1 rounded text-xs flex items-center gap-1.5 border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-700 dark:text-blue-300 hover:text-blue-900 dark:hover:text-white transition"
                          title="Export current PDF metadata structure (headings, bookmarks, alt-tags) as Sidecar JSON, XML, or CSV"
                        >
                          <FileJson className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          <span>Sidecar Export</span>
                        </button>
                        {lastResult.pages > 1 && (
                          <button
                            type="button"
                            data-testid="toolbar-reorder-pages-btn"
                            onClick={() => setShowReorderModal(true)}
                            className="px-2.5 py-1 rounded text-xs flex items-center gap-1.5 border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-indigo-700 dark:text-indigo-300 hover:text-indigo-900 dark:hover:text-white whitespace-nowrap shrink-0 transition"
                            title="Open visual drag-and-drop page re-arranger"
                          >
                            <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                            <span>Reorder Pages</span>
                          </button>
                        )}
                        <button
                          type="button"
                          data-testid="toolbar-extract-pages-btn"
                          onClick={() => setShowExtractModal(true)}
                          className="px-2.5 py-1 rounded text-xs flex items-center gap-1.5 border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-blue-700 dark:text-blue-300 hover:text-blue-900 dark:hover:text-white whitespace-nowrap shrink-0 transition"
                          title="Extract a range of pages into a new standalone PDF"
                        >
                          <FileOutput className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                          <span>Extract Pages</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowPageInspector((v) => !v)}
                          className={`px-2.5 py-1 rounded text-xs flex items-center gap-1.5 border transition ${
                            showPageInspector
                              ? 'bg-blue-50 dark:bg-slate-800 text-blue-700 dark:text-blue-400 border-blue-300 dark:border-blue-500/40'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          <Info className="w-3.5 h-3.5" />
                          <span>{showPageInspector ? 'Hide Page Metrics' : 'Show Page Metrics'}</span>
                        </button>
                      </div>
                    </div>

                    {/* Reordered Notice Banner */}
                    {reorderedPdfNotice && (
                      <div className="bg-indigo-50 dark:bg-indigo-950/70 border-b border-indigo-200 dark:border-indigo-500/40 px-3.5 py-1.5 flex items-center justify-between text-xs text-indigo-800 dark:text-indigo-200">
                        <div className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>
                            PDF Pages reordered successfully! Sequence:{' '}
                            <strong className="font-mono text-indigo-950 dark:text-white">
                              {reorderedPdfNotice.newOrder.join(' → ')}
                            </strong>
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReorderedPdfNotice(null)}
                          className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-0.5 rounded"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Page Specific Metrics & Metadata Banner */}
                    {showPageInspector && (() => {
                      const currentMetric = lastResult.pageMetrics?.find(
                        (m) => m.pageNumber === selectedPageNumber
                      ) || (lastResult.pageMetrics && lastResult.pageMetrics[0]);

                      return (
                        <>
                          <div className="bg-slate-50 dark:bg-slate-950/95 border-b border-slate-200 dark:border-slate-800 p-3 text-xs grid grid-cols-1 md:grid-cols-4 gap-3 animate-fadeIn">
                            {/* Dimensions & Standard Paper */}
                            <div className="p-2.5 bg-white dark:bg-slate-900/90 rounded-lg border border-slate-200 dark:border-slate-800/80 space-y-1">
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                                <Ruler className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                                <span>Page {selectedPageNumber} Dimensions</span>
                              </div>
                              {currentMetric ? (
                                <div className="space-y-0.5">
                                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                                    {currentMetric.widthMm} × {currentMetric.heightMm} mm
                                  </div>
                                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                                    {currentMetric.widthIn}″ × {currentMetric.heightIn}″ ({currentMetric.widthPt} × {currentMetric.heightPt} pt)
                                  </div>
                                  <div className="text-[10px] text-blue-600 dark:text-blue-400 font-medium">
                                    Standard Size: <span className="font-semibold text-slate-900 dark:text-white">{currentMetric.paperName}</span>
                                  </div>
                                </div>
                              ) : (
                                <div className="text-slate-500 dark:text-slate-400 text-xs">Standard {options.pageSize} Layout</div>
                              )}
                            </div>

                            {/* Orientation & Page Rotation */}
                            <div className="p-2.5 bg-white dark:bg-slate-900/90 rounded-lg border border-slate-200 dark:border-slate-800/80 space-y-1">
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                                <RotateCw className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                                <span>Orientation & Rotation</span>
                              </div>
                              {currentMetric ? (
                                <div className="space-y-0.5">
                                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 capitalize flex items-center gap-1.5">
                                    <span>{currentMetric.orientation}</span>
                                    {currentMetric.rotation !== 0 && (
                                      <span className="text-[10px] px-1.5 py-0.2 bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 rounded font-mono tabular-nums">
                                        +{currentMetric.rotation}°
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                    Rotation Angle: <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{currentMetric.rotation}°</span>
                                  </div>
                                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                    Aspect Ratio: <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{(currentMetric.widthPt / currentMetric.heightPt).toFixed(2)}:1</span>
                                  </div>
                                </div>
                              ) : (
                                <div className="text-slate-500 dark:text-slate-400 text-xs capitalize">{options.orientation}</div>
                              )}
                            </div>

                            {/* Embedded Document Metadata */}
                            <div className="p-2.5 bg-white dark:bg-slate-900/90 rounded-lg border border-slate-200 dark:border-slate-800/80 space-y-1">
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                                <Tag className="w-3 h-3 text-teal-600 dark:text-teal-400" />
                                <span>Embedded Metadata</span>
                              </div>
                              <div className="space-y-0.5 truncate">
                                <div className="text-slate-700 dark:text-slate-200 font-medium truncate" title={lastResult.metadata?.title || 'None'}>
                                  Title: <span className="text-slate-900 dark:text-white">{lastResult.metadata?.title || '(Untitled Document)'}</span>
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate" title={lastResult.metadata?.author || 'None'}>
                                  Author: <span className="text-slate-800 dark:text-slate-200">{lastResult.metadata?.author || 'None specified'}</span>
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate" title={lastResult.metadata?.subject || 'None'}>
                                  Subject: <span className="text-slate-800 dark:text-slate-200">{lastResult.metadata?.subject || 'None specified'}</span>
                                </div>
                              </div>
                            </div>

                            {/* Print Engine & File Stats */}
                            <div className="p-2.5 bg-white dark:bg-slate-900/90 rounded-lg border border-slate-200 dark:border-slate-800/80 space-y-1">
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider flex items-center gap-1">
                                <Cpu className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                                <span>Engine & File Info</span>
                              </div>
                              <div className="space-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                                <div>
                                  Page <span className="font-bold text-slate-900 dark:text-white font-mono tabular-nums">{selectedPageNumber}</span> of <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{lastResult.pages}</span>
                                </div>
                                <div>
                                  Total Size: <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{(lastResult.fileSize / 1024).toFixed(1)} KB</span>
                                </div>
                                <div>
                                  Compression: <span className="font-mono uppercase text-emerald-700 dark:text-emerald-400">{options.compression}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Keyword Occurrences & Snippets on Selected Page */}
                          {searchKeyword.trim() && (() => {
                            const currentPageText = lastResult.pageTexts?.find((pt) => pt.pageNumber === selectedPageNumber);
                            const term = searchKeyword.trim().toLowerCase();
                            if (!currentPageText || !currentPageText.text.toLowerCase().includes(term)) {
                              return null;
                            }

                            // Highlight occurrences in snippets
                            const text = currentPageText.text;
                            const lower = text.toLowerCase();
                            const matchesOnPage: string[] = [];
                            let pos = 0;
                            while ((pos = lower.indexOf(term, pos)) !== -1) {
                              const start = Math.max(0, pos - 40);
                              const end = Math.min(text.length, pos + term.length + 50);
                              matchesOnPage.push(
                                (start > 0 ? '…' : '') + text.substring(start, end).replace(/\s+/g, ' ') + (end < text.length ? '…' : '')
                              );
                              pos += term.length || 1;
                              if (matchesOnPage.length >= 4) break;
                            }

                            return (
                              <div className="bg-amber-50 dark:bg-amber-950/20 border-t border-amber-200 dark:border-amber-900/40 px-3 py-2 flex items-start gap-2 text-xs">
                                <Search className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                                <div className="flex-1 overflow-hidden">
                                  <div className="text-[10px] font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider mb-1 flex items-center justify-between">
                                    <span>Occurrences on Page {selectedPageNumber} ({matchesOnPage.length} snippet{matchesOnPage.length === 1 ? '' : 's'}):</span>
                                    <span className="font-mono text-amber-700 dark:text-amber-400/90 font-normal">Term: "{searchKeyword.trim()}"</span>
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {matchesOnPage.map((snippet, idx) => {
                                      const regex = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
                                      const parts = snippet.split(regex);
                                      return (
                                        <div
                                          key={idx}
                                          className="bg-white dark:bg-slate-900/90 border border-amber-300 dark:border-amber-500/30 rounded px-2 py-1 text-[11px] text-slate-700 dark:text-slate-300 font-mono leading-relaxed"
                                        >
                                          {parts.map((p, pIdx) =>
                                            p.toLowerCase() === term ? (
                                              <mark key={pIdx} className="bg-amber-400 text-slate-950 font-bold px-0.5 rounded">
                                                {p}
                                              </mark>
                                            ) : (
                                              <span key={pIdx}>{p}</span>
                                            )
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            );
                          })()}
                        </>
                      );})()}

                    {/* Layout Optimizations Panel */}
                    {showLayoutOptimizations && (
                      <LayoutOptimizationsPanel
                        analysis={layoutAnalysis}
                        isAnalyzing={isAnalyzingLayout}
                        isApplying={isApplyingOptimization}
                        applyingSuggestionId={applyingOptimizationId}
                        lastAppliedNotice={layoutOptimizationNotice}
                        error={layoutAnalysisError}
                        onAnalyze={() => analyzePdfLayout()}
                        onApplySuggestion={applyLayoutOptimization}
                        onApplyAll={applyAllLayoutOptimizations}
                        onSelectPage={(pageNum) => setSelectedPageNumber(pageNum)}
                        onClose={() => setShowLayoutOptimizations(false)}
                      />
                    )}

                    <div className="flex-1 flex overflow-hidden bg-slate-100 dark:bg-slate-900">
                      {showThumbnails && (
                        <PdfThumbnailSidebar
                          fileName={lastResult.fileName}
                          totalPages={lastResult.pages}
                          selectedPageNumber={selectedPageNumber}
                          onSelectPage={(pageNum) => setSelectedPageNumber(pageNum)}
                          pageMetrics={lastResult.pageMetrics}
                          pageTexts={lastResult.pageTexts}
                          searchKeyword={searchKeyword}
                          onReorderPages={handleReorderPages}
                          isReordering={isReorderingPages}
                        />
                      )}
                      <div className={isSplitViewerOpen ? 'w-1/2 min-w-0 flex overflow-hidden' : 'flex-1 min-w-0 flex overflow-hidden'}>
                        <PdfAnnotatorViewer
                          fileName={lastResult.fileName}
                          totalPages={lastResult.pages}
                          selectedPageNumber={selectedPageNumber}
                          onSelectPage={(pageNum) => setSelectedPageNumber(pageNum)}
                          searchKeyword={searchKeyword}
                          onChangeSearchKeyword={(kw) => {
                            setSearchKeyword(kw);
                            setActiveSearchMatchIndex(0);
                          }}
                          activeSearchMatchIndex={activeSearchMatchIndex}
                          onChangeActiveSearchMatchIndex={setActiveSearchMatchIndex}
                          annotations={pdfAnnotations}
                          onChangeAnnotations={handleSetAnnotationsWithUndo}
                          overlays={pdfOverlays}
                          onChangeOverlays={handleSetOverlaysWithUndo}
                          onBakeAnnotations={handleBakeAnnotations}
                          isBaking={isBakingAnnotations}
                          bakedNotice={bakedPdfNotice}
                          onDismissBakedNotice={() => setBakedPdfNotice(null)}
                          defaultAuthor={options.metaAuthor || 'Reviewer'}
                          viewMode={pdfViewMode}
                          onChangeViewMode={setPdfViewMode}
                          onApplyCrop={handleApplyCrop}
                          isCropping={isCroppingPdf}
                          cropNotice={croppedPdfNotice}
                          onDismissCropNotice={() => setCroppedPdfNotice(null)}
                          documentHeadings={documentHeadings}
                          selectedHeadingIndex={selectedHeadingIndex}
                          onSelectHeadingIndex={(idx) => {
                            setSelectedHeadingIndex(idx);
                            const target = documentHeadings[idx];
                            if (target) setSmartHeadingTargetLevel(target.smartTargetLevel);
                          }}
                          smartHeadingTargetLevel={smartHeadingTargetLevel}
                          onChangeSmartHeadingTargetLevel={setSmartHeadingTargetLevel}
                          onSmartHeadingFix={handleSmartHeadingFix}
                          isFixingHeading={isFixingSingleHeading}
                          canEditHeadings={inputMode === 'code'}
                          headingFixNotice={smartHeadingFixNotice}
                          onDismissHeadingFixNotice={() => setSmartHeadingFixNotice(null)}
                          onOpenExtractModal={() => setShowExtractModal(true)}
                          canUndo={viewerUndoStack.length > 0}
                          canRedo={viewerRedoStack.length > 0}
                          onUndo={handleViewerUndo}
                          onRedo={handleViewerRedo}
                          spreadMode={viewerSpreadMode}
                          onChangeSpreadMode={setViewerSpreadMode}
                          zoomPreset={viewerZoomPreset}
                          onChangeZoomPreset={setViewerZoomPreset}
                          isSplitView={isSplitViewerOpen}
                          onToggleSplitView={() => {
                            if (!isSplitViewerOpen && !splitSecondaryFileName) {
                              const alt =
                                historyList.find((h) => h.fileName !== lastResult.fileName)?.fileName ||
                                lastResult.fileName;
                              setSplitSecondaryFileName(alt);
                            }
                            setIsSplitViewerOpen((v) => !v);
                          }}
                          onCopyPageContent={handleCopyPageContent}
                          onRefreshFromServerResult={handleOpenStudioResultInViewer}
                          onOpenOrganizerModal={() => setActiveStudioTool('organize')}
                          isZenMode={isZenMode}
                          onToggleZenMode={() => setIsZenMode((z) => !z)}
                          recentFiles={historyList.slice(0, 6)}
                          onSelectRecentFile={(fn) => openHistoryPdf(fn)}
                        />
                      </div>
                      {isSplitViewerOpen && (
                        <SplitPdfSecondaryPane
                          primaryFileName={lastResult.fileName}
                          primaryPageNumber={selectedPageNumber}
                          historyList={historyList}
                          secondaryFileName={splitSecondaryFileName || lastResult.fileName}
                          onChangeSecondaryFile={setSplitSecondaryFileName}
                          onCloseSplit={() => setIsSplitViewerOpen(false)}
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-8 max-w-sm">
                    <div className="w-12 h-12 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center mx-auto mb-3 text-slate-500 dark:text-slate-400 shadow-sm">
                      <FileText className="w-6 h-6" />
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-200">No PDF Generated Yet</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 mb-4">
                      Configure your document settings on the left and click "Convert to PDF" or "Print to PDF".
                    </p>
                    <button
                      onClick={() => executeConversion('convert')}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg shadow"
                    >
                      Convert Now
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Floating Quick-Action HUD on Live Preview (Screen / Print / Theater) */}
            {(previewTab !== 'pdf' || workspaceLayout === 'presentation-theater') && (
              <div
                data-testid="preview-floating-hud"
                className="absolute bottom-4 right-4 z-40 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 dark:bg-slate-900/95 text-white border border-slate-700/80 shadow-2xl backdrop-blur text-[11px]"
              >
                {!hudMinimized ? (
                  <>
                    <div className="flex items-center gap-0.5 bg-slate-800 rounded p-0.5">
                      {[75, 100, 125].map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setPreviewZoom(pct)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono tabular-nums ${
                            previewZoom === pct ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={cyclePaperStock}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-medium"
                      title="Cycle Simulated Paper Stock"
                    >
                      Paper: {paperStock}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowMarginGuides((v) => !v)}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        showMarginGuides ? 'bg-cyan-600 text-white' : 'bg-slate-800 hover:bg-slate-700'
                      }`}
                    >
                      Margins
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowFilmstripDock((v) => !v)}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        showFilmstripDock ? 'bg-sky-600 text-white' : 'bg-slate-800 hover:bg-slate-700'
                      }`}
                    >
                      Pages
                    </button>
                    <button
                      type="button"
                      data-testid="hud-quick-convert-btn"
                      disabled={isConverting}
                      onClick={() => executeConversion('convert')}
                      className="px-2.5 py-0.5 rounded bg-blue-600 hover:bg-blue-500 font-semibold text-[10px] flex items-center gap-1"
                    >
                      <Play className="w-2.5 h-2.5" />
                      <span>Quick Convert</span>
                    </button>
                    {(workspaceLayout === 'presentation-theater' || isZenMode) && (
                      <button
                        type="button"
                        data-testid="hud-exit-theater-btn"
                        onClick={() => {
                          setWorkspaceLayout('split-50-50');
                          setIsZenMode(false);
                        }}
                        className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 font-semibold text-[10px]"
                      >
                        Exit Theater
                      </button>
                    )}
                    <button
                      type="button"
                      data-testid="hud-minimize-btn"
                      onClick={() => setHudMinimized(true)}
                      className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-white"
                      title="Minimize HUD"
                    >
                      <Minimize2 className="w-3 h-3" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    data-testid="hud-minimize-btn"
                    onClick={() => setHudMinimized(false)}
                    className="flex items-center gap-1 text-[10px] font-semibold px-1"
                    title="Expand Floating HUD"
                  >
                    <Maximize2 className="w-3 h-3 text-blue-400" />
                    <span>HUD</span>
                  </button>
                )}
              </div>
            )}
            </>
            )}
          </div>

          {/* Interactive Page Thumbnail Filmstrip Dock */}
          {showFilmstripDock && (
            <div
              data-testid="page-thumbnail-filmstrip"
              className="studio-surface studio-border h-28 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 flex items-center gap-2.5 overflow-x-auto shrink-0"
            >
              {Array.from({
                length: Math.max(
                  1,
                  previewTab === 'pdf' && lastResult ? lastResult.pages : pageBreakStats?.estimatedPages ?? liveDocumentStats.estPages
                ),
              }).map((_, idx) => {
                const pageNum = idx + 1;
                const active = previewTab === 'pdf' && selectedPageNumber === pageNum;
                return (
                  <div
                    key={pageNum}
                    data-testid={`filmstrip-page-${pageNum}`}
                    onClick={() => {
                      if (previewTab === 'pdf' && lastResult) {
                        setSelectedPageNumber(pageNum);
                      } else {
                        const iframeEl = previewTab === 'print' ? printPreviewIframeRef.current : screenPreviewIframeRef.current;
                        const total = Math.max(1, pageBreakStats?.estimatedPages ?? liveDocumentStats.estPages);
                        const ratio = total > 1 ? idx / (total - 1) : 0;
                        setMinimapScrollRatio(ratio);
                        iframeEl?.contentWindow?.postMessage({ type: 'STUDIO_SCROLL_RATIO', ratio }, '*');
                      }
                    }}
                    className={`group relative w-20 h-22 shrink-0 rounded-md border p-1.5 cursor-pointer flex flex-col justify-between transition ${
                      active
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/50 ring-1 ring-blue-500'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-blue-400'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[9px] font-mono tabular-nums text-slate-500">
                      <span>P{pageNum}</span>
                      <span>{options.pageSize}</span>
                    </div>
                    <div className="flex-1 my-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden flex items-center justify-center">
                      {previewTab === 'pdf' && lastResult ? (
                        <img
                          src={`/api/render-page?fileName=${encodeURIComponent(lastResult.fileName)}&page=${pageNum}&width=120`}
                          alt={`Page ${pageNum}`}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <div className="w-full px-1.5 space-y-1 opacity-60">
                          <div className="h-1 bg-slate-400 rounded w-3/4" />
                          <div className="h-0.5 bg-slate-300 rounded w-full" />
                          <div className="h-0.5 bg-slate-300 rounded w-5/6" />
                        </div>
                      )}
                    </div>
                    {(inputMode === 'code' || inputMode === 'markdown') && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          insertTextAtCursor('\n<div class="page-break" style="page-break-before: always; break-before: page;"></div>\n');
                          setShowPageBreaks(true);
                        }}
                        className="opacity-0 group-hover:opacity-100 absolute -top-1.5 -right-1.5 px-1 py-0.2 rounded bg-amber-500 text-white text-[8px] font-bold shadow"
                        title="Insert Page Break"
                      >
                        +Brk
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Agent Ops Cockpit Rail (F2 layout 8) */}
        {workspaceLayout === 'agent-ops-cockpit' && (
          <aside
            data-testid="agent-ops-cockpit-rail"
            className="studio-surface studio-border w-64 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/95 p-3 flex flex-col gap-2.5 text-xs overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <span className="font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                <Bot className="w-3.5 h-3.5" />
                <span>Agent Ops Cockpit</span>
              </span>
              <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">127 Tools</span>
            </div>
            <button
              type="button"
              onClick={() => setShowMcpModal(true)}
              className="w-full py-1.5 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px] text-left"
            >
              Open Governance &amp; Playground
            </button>
            <button
              type="button"
              onClick={() => setActiveStudioTool('pdf-contract-assert')}
              className="w-full py-1.5 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-medium text-[11px] text-left"
            >
              Run PDF Contract Assertions
            </button>
            <button
              type="button"
              onClick={() => setActiveStudioTool('provenance-watermark')}
              className="w-full py-1.5 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-medium text-[11px] text-left"
            >
              HMAC Provenance Seal
            </button>
            <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-[10px] space-y-1">
              <div className="text-slate-400 uppercase text-[9px]">Active Context</div>
              <div>File: {lastResult?.fileName || 'unsaved-draft'}</div>
              <div>Vars: {detectedVariables.length} · Pages: {liveDocumentStats.estPages}</div>
              <div>Theme: {studioTheme}</div>
            </div>
          </aside>
        )}

        {/* Fedora Kernel NOC Rail (Phase 9 layout 9) */}
        {workspaceLayout === 'fedora-kernel-noc' && (
          <aside
            data-testid="fedora-kernel-noc-rail"
            className="studio-surface studio-border w-64 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/95 p-3 flex flex-col gap-2.5 text-xs overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <span className="font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Fedora Kernel NOC</span>
              </span>
              <span className="font-mono text-[10px] text-sky-600 dark:text-sky-400">F41 Linux</span>
            </div>
            <div className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-[10px] space-y-1">
              <div className="text-slate-400 uppercase text-[9px]">Active Subsystems</div>
              <div className="flex justify-between"><span>SELinux:</span><span className="text-emerald-500 font-bold">Enforcing</span></div>
              <div className="flex justify-between"><span>Memory Shield:</span><span className="text-sky-500">systemd-oomd</span></div>
              <div className="flex justify-between"><span>Swap Comp:</span><span className="text-indigo-500">zRAM zstd</span></div>
              <div className="flex justify-between"><span>Tuned Profile:</span><span className="text-amber-500">throughput-perf</span></div>
              <div className="flex justify-between"><span>Storage:</span><span className="text-emerald-500">Btrfs CoW</span></div>
            </div>
            <button
              type="button"
              onClick={() => {
                const drawerToggle = document.querySelector('[data-testid="linux-telemetry-toggle-btn"]') as HTMLButtonElement | null;
                if (drawerToggle) drawerToggle.click();
              }}
              className="w-full py-1.5 px-2.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold text-[11px] text-left"
            >
              Open Fedora Telemetry Drawer
            </button>
            <button
              type="button"
              onClick={() => setPhase9Modal('rfc3161-timestamp')}
              className="w-full py-1.5 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-medium text-[11px] text-left"
            >
              RFC-3161 Timestamp Seal
            </button>
          </aside>
        )}

        {/* Magazine Spread Facing Rail (Phase 9 layout 10) */}
        {workspaceLayout === 'magazine-spread-facing' && (
          <aside
            data-testid="magazine-spread-rail"
            className="studio-surface studio-border w-64 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/95 p-3 flex flex-col gap-2.5 text-xs overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <span className="font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                <Columns className="w-3.5 h-3.5" />
                <span>Editorial Studio</span>
              </span>
              <span className="font-mono text-[10px] text-amber-600 dark:text-amber-400">Facing Spread</span>
            </div>
            <div className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-[10px] space-y-1">
              <div className="text-slate-400 uppercase text-[9px]">Typesetting Profile</div>
              <div>Columns: 3-Column Balanced</div>
              <div>Gutter: {facingSpreadConfig.gutterMm}mm</div>
              <div>Binding: {facingSpreadConfig.bindingType}</div>
              <div>Hyphenation: Automated TeX</div>
            </div>
            <button
              type="button"
              onClick={() => setPhase9Modal('magazine-typesetter')}
              className="w-full py-1.5 px-2.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold text-[11px] text-left"
            >
              Multi-Column Typesetter
            </button>
            <button
              type="button"
              onClick={() => setShowFacingSpread((v) => !v)}
              className="w-full py-1.5 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-medium text-[11px] text-left"
            >
              Toggle Facing Spread Mode
            </button>
          </aside>
        )}

        {/* Data-Room Deal Binder Rail (Phase 9 layout 11) */}
        {workspaceLayout === 'dataroom-binder-desk' && (
          <aside
            data-testid="dataroom-binder-rail"
            className="studio-surface studio-border w-64 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/95 p-3 flex flex-col gap-2.5 text-xs overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <span className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <FolderLock className="w-3.5 h-3.5" />
                <span>Data-Room Desk</span>
              </span>
              <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">Deal Binder</span>
            </div>
            <div className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-[10px] space-y-1">
              <div className="text-slate-400 uppercase text-[9px]">Compliance Matrix</div>
              <div>Bates: APEX-00001</div>
              <div>Security: Redacted Confidential</div>
              <div>Exhibit Tabs: 8 Exhibits</div>
            </div>
            <button
              type="button"
              onClick={() => setPhase9Modal('dataroom-dealbinder')}
              className="w-full py-1.5 px-2.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] text-left"
            >
              Assemble Deal Binder
            </button>
            <button
              type="button"
              onClick={() => setPhase9Modal('calculated-acroform')}
              className="w-full py-1.5 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-medium text-[11px] text-left"
            >
              Calculated AcroForms
            </button>
          </aside>
        )}

        {/* Prepress Separation Bench Rail (Phase 9 layout 12) */}
        {workspaceLayout === 'prepress-separation-bench' && (
          <aside
            data-testid="prepress-separation-rail"
            className="studio-surface studio-border w-64 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/95 p-3 flex flex-col gap-2.5 text-xs overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
              <span className="font-bold text-fuchsia-700 dark:text-fuchsia-300 flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5" />
                <span>Prepress Separation</span>
              </span>
              <span className="font-mono text-[10px] text-fuchsia-600 dark:text-fuchsia-400">Plates &amp; Spot</span>
            </div>
            <div className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono text-[10px] space-y-1">
              <div className="text-slate-400 uppercase text-[9px]">Active Separation Plates</div>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-cyan-400 inline-block" />
                <span>Cyan (C) 100%</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-fuchsia-500 inline-block" />
                <span>Magenta (M) 100%</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-yellow-400 inline-block" />
                <span>Yellow (Y) 100%</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-black inline-block" />
                <span>Key (K) 100%</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-blue-700 inline-block" />
                <span>Pantone Reflex Blue</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 bg-amber-400 inline-block" />
                <span>Metallic Gold Foil</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPhase9Modal('graphics-phase9')}
              className="w-full py-1.5 px-2.5 rounded bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-semibold text-[11px] text-left"
            >
              Spot-Color Plates &amp; Rosettes
            </button>
            <button
              type="button"
              onClick={() => setShowCmykHeatmap((v) => !v)}
              className="w-full py-1.5 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-medium text-[11px] text-left"
            >
              Toggle CMYK Heatmap ({showCmykHeatmap ? 'ON' : 'OFF'})
            </button>
            <button
              type="button"
              data-testid="prepress-icc-gamut-btn"
              onClick={() => setPhase10Modal('icc-gamut-analyzer')}
              className="w-full py-1.5 px-2.5 rounded bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-semibold text-[11px] text-left"
            >
              ICC Gamut Warnings
            </button>
          </aside>
        )}

        {/* Contract Redline Bench Rail (Phase 10 Task E3 layout 13) */}
        {workspaceLayout === 'contract-redline-bench' && (() => {
          const activeSrc = inputMode === 'markdown' ? markdownCode : rawHtml;
          const clauseMatches = activeSrc.match(/<(section|h[23])\b|^#{2,3}\s+/gim) || [];
          const isSigned = Boolean(lastResult?.fileName && /signed|x509/i.test(lastResult.fileName));
          return (
            <aside
              data-testid="contract-redline-rail"
              className="studio-surface studio-border w-64 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/95 p-3 flex flex-col gap-2.5 text-xs overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                <span className="font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5" />
                  <span>Contract Redline</span>
                </span>
                <span className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400">Alt+[</span>
              </div>
              <div className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono tabular-nums text-[10px] space-y-1">
                <div className="text-slate-400 uppercase text-[9px]">Legal &amp; Provenance Readiness</div>
                <div className="flex justify-between">
                  <span>Active Clauses:</span>
                  <strong className="text-slate-800 dark:text-slate-200">{clauseMatches.length}</strong>
                </div>
                <div className="flex justify-between">
                  <span>X.509 Status:</span>
                  <strong className={isSigned ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>
                    {isSigned ? 'Signed' : 'Unsigned Draft'}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span>Merkle Root Ready:</span>
                  <strong className="text-emerald-600 dark:text-emerald-400">
                    Yes ({liveDocumentStats.estPages}p)
                  </strong>
                </div>
              </div>
              <button
                type="button"
                data-testid="contract-rail-clause-matrix-btn"
                onClick={() => setPhase10Modal('contract-clause-matrix')}
                className="w-full py-1.5 px-2.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px] text-left"
              >
                Contract Clause &amp; Risk Matrix
              </button>
              <button
                type="button"
                data-testid="contract-rail-x509-btn"
                onClick={() => setPhase10Modal('x509-signature')}
                className="w-full py-1.5 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-900 font-medium text-[11px] text-left"
              >
                X.509 Digital Signature &amp; Inspect
              </button>
              <button
                type="button"
                data-testid="contract-rail-merkle-btn"
                onClick={() => setPhase10Modal('merkle-page-verifier')}
                className="w-full py-1.5 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-900 font-medium text-[11px] text-left"
              >
                Merkle-Tree Page Verifier
              </button>
              <button
                type="button"
                data-testid="contract-rail-regex-btn"
                onClick={() => setPhase10Modal('bulk-regex-replace')}
                className="w-full py-1.5 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-900 font-medium text-[11px] text-left"
              >
                Bulk Regex Clause Replace
              </button>
              <button
                type="button"
                data-testid="contract-rail-redline-btn"
                onClick={() => setActiveStudioTool('redline-report')}
                className="w-full py-1.5 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-900 font-medium text-[11px] text-left"
              >
                Redline Diff Inspector
              </button>
              <button
                type="button"
                data-testid="contract-rail-load-template-btn"
                onClick={() => {
                  loadSample('contract');
                  setInputMode('code');
                  pushActionToast({
                    variant: 'success',
                    title: 'Legal Deal Template Loaded',
                    message: 'Loaded Master Services Agreement (MSA) into HTML editor.',
                  });
                }}
                className="w-full py-1.5 px-2.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] text-left mt-1"
              >
                Load Legal Deal Template
              </button>
            </aside>
          );
        })()}

        {/* Scientific STEM Workbench Rail (Phase 10 Task E3 layout 14) */}
        {workspaceLayout === 'scientific-stem-workbench' && (() => {
          const activeSrc = inputMode === 'markdown' ? markdownCode : rawHtml;
          const equationMatches = activeSrc.match(/\$\$[\s\S]*?\$\$|\\\([\s\S]*?\\\)|class=["'][^"']*katex/gi) || [];
          const plotMatches = activeSrc.match(/<(svg|canvas)\b/gi) || [];
          return (
            <aside
              data-testid="scientific-stem-rail"
              className="studio-surface studio-border w-64 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/95 p-3 flex flex-col gap-2.5 text-xs overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                <span className="font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Scientific STEM</span>
                </span>
                <span className="font-mono text-[10px] text-sky-600 dark:text-sky-400">Alt+]</span>
              </div>
              <div className="p-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono tabular-nums text-[10px] space-y-1">
                <div className="text-slate-400 uppercase text-[9px]">STEM &amp; Cartographic Telemetry</div>
                <div className="flex justify-between">
                  <span>Equations:</span>
                  <strong className="text-slate-800 dark:text-slate-200">{equationMatches.length}</strong>
                </div>
                <div className="flex justify-between">
                  <span>SVG Plots:</span>
                  <strong className="text-slate-800 dark:text-slate-200">{plotMatches.length}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Coordinate Datum:</span>
                  <strong className="text-sky-600 dark:text-sky-400">WGS84</strong>
                </div>
              </div>
              <button
                type="button"
                data-testid="stem-rail-formula-btn"
                onClick={() => setPhase10Modal('scientific-formula-sheet')}
                className="w-full py-1.5 px-2.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold text-[11px] text-left"
              >
                Scientific Formula &amp; Plot Compiler
              </button>
              <button
                type="button"
                data-testid="stem-rail-geospatial-btn"
                onClick={() => setPhase10Modal('geospatial-map-grid')}
                className="w-full py-1.5 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-900 font-medium text-[11px] text-left"
              >
                Geospatial Map Scale &amp; Grid
              </button>
              <button
                type="button"
                data-testid="stem-rail-multilingual-btn"
                onClick={() => setPhase10Modal('multilingual-typesetter')}
                className="w-full py-1.5 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-900 font-medium text-[11px] text-left"
              >
                Multilingual / CJK Typesetter
              </button>
              <button
                type="button"
                data-testid="stem-rail-table-extractor-btn"
                onClick={() => setPhase10Modal('pdf-table-extractor')}
                className="w-full py-1.5 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-900 font-medium text-[11px] text-left"
              >
                PDF Table-to-CSV/JSON Extractor
              </button>
              <button
                type="button"
                data-testid="stem-rail-icc-gamut-btn"
                onClick={() => setPhase10Modal('icc-gamut-analyzer')}
                className="w-full py-1.5 px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-900 font-medium text-[11px] text-left"
              >
                Print ICC Gamut Analyzer
              </button>
              <button
                type="button"
                data-testid="stem-rail-insert-theorem-btn"
                onClick={() => {
                  const theoremBlock =
                    inputMode === 'markdown'
                      ? '\n> **Theorem (Gauss-Stokes Divergence):**\n\n$$\\iiint_V (\\nabla \\cdot \\mathbf{F})\\,dV = \\iint_{\\partial V} (\\mathbf{F} \\cdot \\mathbf{n})\\,dS$$\n'
                      : '\n<section class="stem-theorem" style="border-left: 4px solid #0284c7; background: #f0f9ff; padding: 12px 16px; margin: 14px 0; break-inside: avoid;">\n  <strong>Theorem (Divergence Integral):</strong>\n  <div style="text-align: center; margin-top: 8px;">$$\\iiint_V (\\nabla \\cdot \\mathbf{F})\\,dV = \\iint_{\\partial V} (\\mathbf{F} \\cdot \\mathbf{n})\\,dS$$</div>\n</section>\n';
                  insertTextAtCursor(theoremBlock);
                  userEditedDraftRef.current = true;
                  setPreviewKey((k) => k + 1);
                  pushActionToast({
                    variant: 'success',
                    title: 'KaTeX Theorem Inserted',
                    message: 'Inserted Divergence Theorem equation block at cursor.',
                  });
                }}
                className="w-full py-1.5 px-2.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px] text-left mt-1"
              >
                Insert KaTeX Theorem Block
              </button>
            </aside>
          );
        })()}
      </div>
      )}

      {/* ── Customizable Studio Status & Telemetry Bar ───────────────── */}
      <div
        data-testid="studio-status-bar"
        className="studio-surface studio-border h-6 px-3 border-t border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 flex items-center justify-between gap-3 text-[11px] font-mono tabular-nums whitespace-nowrap overflow-x-auto shrink-0 relative"
      >
        <div className="flex items-center gap-3 min-w-0">
          {statusBarWidgets.metrics && (
            <span className="text-slate-600 dark:text-slate-300">
              Ln {editorCursorPos.line}, Col {editorCursorPos.column} · {liveDocumentStats.words}w · {liveDocumentStats.chars}c · Est {liveDocumentStats.estPages}p · {detectedVariables.length} vars
            </span>
          )}
          {statusBarWidgets.toggles && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowPageRuler((v) => !v)}
                className={`px-1.5 py-0.2 rounded border text-[10px] ${
                  showPageRuler ? 'bg-indigo-600 text-white border-indigo-600' : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Rulers {showPageRuler ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setShowMarginGuides((v) => !v)}
                className={`px-1.5 py-0.2 rounded border text-[10px] ${
                  showMarginGuides ? 'bg-cyan-600 text-white border-cyan-600' : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Margins {showMarginGuides ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setShowPageBreaks((v) => !v)}
                className={`px-1.5 py-0.2 rounded border text-[10px] ${
                  showPageBreaks ? 'bg-amber-600 text-white border-amber-600' : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Breaks {showPageBreaks ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                data-testid="toggle-sync-scroll-btn"
                onClick={() => setScrollSyncEnabled((v) => !v)}
                className={`px-1.5 py-0.2 rounded border text-[10px] ${
                  scrollSyncEnabled ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Sync {scrollSyncEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-0.5 border border-slate-300 dark:border-slate-700 rounded px-1 py-0.2 bg-white/70 dark:bg-slate-950/60">
            <span className="text-[9px] text-slate-500 mr-0.5">Split</span>
            {[30, 50, 70].map((pct) => (
              <button
                key={pct}
                type="button"
                data-testid={`split-ratio-preset-${pct}`}
                onClick={() => applySplitRatioPreset(pct)}
                className={`px-1 rounded text-[9px] font-semibold transition ${
                  Math.abs(editorSplitPercent - pct) <= 4
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
                title={`Set editor split width to ${pct}%`}
              >
                {pct}%
              </button>
            ))}
          </div>
          {statusBarWidgets.themeLayout && (
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              <span data-testid="status-bar-theme">{studioTheme}</span>
              {' · '}
              <span data-testid="status-bar-layout">{workspaceLayout}</span>
              {' · '}
              <span data-testid="status-bar-settings-profile">
                {studioSettings.renderEngineProfile.defaultDpi} DPI · {studioSettings.renderEngineProfile.pdfStandardDefault}
              </span>
              {options.printImageShader && options.printImageShader !== 'none' ? ` · ${options.printImageShader}` : ''}
            </span>
          )}
          <button
            type="button"
            data-testid="customize-status-bar-btn"
            onClick={() => setShowStatusBarCustomizer((v) => !v)}
            className="px-1.5 py-0.2 rounded border border-slate-300 dark:border-slate-700 text-[10px] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 flex items-center gap-1"
            title="Customize Status Bar Widgets"
          >
            <SlidersHorizontal className="w-2.5 h-2.5" />
            <span>Bar</span>
          </button>
        </div>
      </div>
      {showStatusBarCustomizer && (
        <div className="studio-surface studio-border px-3 py-1.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-end gap-4 text-[11px] shrink-0">
          <span className="font-semibold text-slate-600 dark:text-slate-300">Status Bar Widgets:</span>
          {[
            { key: 'metrics' as const, label: 'Cursor & Doc Metrics' },
            { key: 'toggles' as const, label: 'Quick Toggles' },
            { key: 'themeLayout' as const, label: 'Theme & Layout Chips' },
          ].map((w) => (
            <label key={w.key} className="flex items-center gap-1 cursor-pointer">
              <input
                type="checkbox"
                checked={statusBarWidgets[w.key]}
                onChange={(e) =>
                  setStatusBarWidgets((prev) => ({ ...prev, [w.key]: e.target.checked }))
                }
              />
              <span>{w.label}</span>
            </label>
          ))}
        </div>
      )}

      {/* ── Collapsible Linux Telemetry, fc-list Fonts & Job Console ───── */}
      <LinuxTelemetryDrawer
        latestFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        onInsertFontCss={(fontFamily) => {
          const rule = `\n/* Linux System Font: ${fontFamily} */\nbody { font-family: '${fontFamily}', sans-serif; }\n`;
          setOptions((prev) => ({ ...prev, customCss: `${prev.customCss || ''}${rule}` }));
          setPreviewKey((k) => k + 1);
          pushActionToast({
            variant: 'success',
            title: 'Inserted System Font CSS',
            message: `Applied '${fontFamily}' rule to Custom CSS.`,
          });
        }}
        onNotify={(msg) =>
          pushActionToast({
            variant: 'info',
            title: 'Linux Print Engine',
            message: msg,
          })
        }
      />

      {/* ── Progress Overlay Modal ─────────────────────────────────── */}
      {isConverting && (
        <div className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 max-w-md w-full shadow-2xl text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center mx-auto shadow-lg shadow-blue-500/30">
              <RefreshCw className="w-7 h-7 text-white animate-spin" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Rendering High-Fidelity PDF</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Playwright Chromium Headless Engine</p>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-mono text-blue-700 dark:text-blue-300">
              {convertStep || 'Processing document layout...'}
            </div>

            <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full w-2/3 animate-pulse" />
            </div>
          </div>
        </div>
      )}

      {/* ── Output History Drawer ─────────────────────────────────── */}
      {showHistoryDrawer && (
        <div className="fixed inset-0 bg-slate-950/50 dark:bg-slate-950/60 backdrop-blur-sm z-40 flex justify-end">
          <div
            data-testid="history-drawer"
            className="w-[440px] max-w-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shadow-2xl"
          >
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Generated PDFs</h3>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                  · {historyList.length}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-0.5 rounded-md border border-slate-200 dark:border-slate-800 text-[10px] font-semibold">
                  <button
                    type="button"
                    data-testid="history-view-list-btn"
                    onClick={() => setHistoryViewMode('list')}
                    className={`px-2 py-0.5 rounded transition ${
                      historyViewMode === 'list'
                        ? 'bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    List
                  </button>
                  <button
                    type="button"
                    data-testid="history-view-lineage-btn"
                    onClick={() => setHistoryViewMode('lineage')}
                    className={`px-2 py-0.5 rounded flex items-center gap-1 transition ${
                      historyViewMode === 'lineage'
                        ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <GitBranch className="w-3 h-3" />
                    <span>Lineage</span>
                  </button>
                </div>
                <button
                  type="button"
                  data-testid="close-history-drawer-btn"
                  onClick={() => setShowHistoryDrawer(false)}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Disk Storage Quota & Auto-Cleanup Panel */}
            {storageQuota && (
              <div
                data-testid="storage-quota-panel"
                className="px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <HardDrive className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                    <span className="font-mono tabular-nums">
                      {(storageQuota.totalBytes / (1024 * 1024)).toFixed(2)} / {storageQuota.quotaMb} MB ({storageQuota.pinnedFiles} pinned exempt)
                    </span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      data-testid="storage-cleanup-dryrun-btn"
                      disabled={isRunningCleanup}
                      onClick={() => handleRunStorageCleanup(true)}
                      className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-100"
                    >
                      Dry Run
                    </button>
                    <button
                      type="button"
                      data-testid="storage-cleanup-run-btn"
                      disabled={isRunningCleanup}
                      onClick={() => handleRunStorageCleanup(false)}
                      className="px-1.5 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold"
                    >
                      Clean Unpinned
                    </button>
                  </div>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, Math.max(2, storageQuota.usedPercent))}%` }}
                    className={`h-full transition-all ${
                      storageQuota.usedPercent > 80 ? 'bg-rose-500' : 'bg-cyan-500'
                    }`}
                  />
                </div>
                {cleanupNotice && (
                  <div
                    data-testid="storage-cleanup-notice"
                    className="text-[10px] text-emerald-700 dark:text-emerald-300 font-medium"
                  >
                    {cleanupNotice}
                  </div>
                )}
              </div>
            )}

            {/* History Actions: Upload Existing PDFs, Merge PDFs, Compare & Convert to Images */}
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  type="button"
                  disabled={isUploadingHistoryPdfs}
                  onClick={() => historyPdfInputRef.current?.click()}
                  className="px-2 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-[11px] font-medium flex items-center justify-center gap-1 transition whitespace-nowrap"
                >
                  {isUploadingHistoryPdfs ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600 dark:text-indigo-400" />
                  ) : (
                    <Upload className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                  )}
                  <span className="truncate">Upload</span>
                </button>
                <input
                  ref={historyPdfInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      uploadExistingPdfsToHistory(e.target.files).catch(() => {});
                      e.target.value = '';
                    }
                  }}
                />

                <button
                  type="button"
                  data-testid="history-merge-btn"
                  disabled={isMergingHistoryItems || historyList.length < 2}
                  onClick={() => {
                    if (selectedHistoryForMerge.length >= 2) {
                      handleQuickMergeSelectedHistory();
                    } else {
                      setShowMergeModal(true);
                    }
                  }}
                  className="px-2 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-[11px] font-semibold flex items-center justify-center gap-1 shadow-md shadow-blue-600/20 transition whitespace-nowrap"
                  title={
                    selectedHistoryForMerge.length >= 2
                      ? `Merge ${selectedHistoryForMerge.length} selected PDFs into a single document`
                      : 'Open Merge PDFs builder or select 2+ items below to merge directly'
                  }
                >
                  {isMergingHistoryItems ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Layers className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate tabular-nums">
                    {selectedHistoryForMerge.length > 0
                      ? `Merge (${selectedHistoryForMerge.length})`
                      : 'Merge'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="history-compare-btn"
                  disabled={historyList.length === 0}
                  onClick={() => setShowCompareModal(true)}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 border transition disabled:opacity-40 whitespace-nowrap ${
                    selectedHistoryForMerge.length === 2
                      ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 border-cyan-400 shadow-md shadow-cyan-500/20'
                      : 'bg-cyan-50 dark:bg-slate-800 hover:bg-cyan-100 dark:hover:bg-slate-700 text-cyan-800 dark:text-cyan-300 border-cyan-300 dark:border-cyan-500/40'
                  }`}
                  title="Visually compare two PDF versions using the image-diff engine"
                >
                  <GitCompare className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate tabular-nums">
                    {selectedHistoryForMerge.length === 2 ? 'Compare (2)' : 'Compare'}
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="history-pdf-to-images-btn"
                  disabled={historyList.length === 0}
                  onClick={() => {
                    const target =
                      selectedHistoryForMerge[0] ||
                      lastResult?.fileName ||
                      historyList[0]?.fileName ||
                      null;
                    setPdfToImagesTargetFile(target);
                    setShowPdfToImagesModal(true);
                  }}
                  className="px-2 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 text-[11px] font-semibold flex items-center justify-center gap-1 transition disabled:opacity-40 whitespace-nowrap"
                  title="Convert PDF pages to high-resolution PNG or JPG images"
                >
                  <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">To Images</span>
                </button>
              </div>

              {/* Batch ZIP Download Button */}
              {historyList.length > 0 && (
                <button
                  type="button"
                  data-testid="history-download-zip-btn"
                  disabled={isDownloadingZip || filteredHistoryList.length === 0}
                  onClick={handleBatchDownloadZip}
                  className="w-full py-1.5 px-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 disabled:opacity-40 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/60 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  {isDownloadingZip ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Archive className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {selectedHistoryForMerge.length > 0
                      ? `Download ${selectedHistoryForMerge.length} Selected as ZIP Archive`
                      : `Download Visible (${filteredHistoryList.length}) as ZIP Archive`}
                  </span>
                </button>
              )}

              {/* Search & Category Filter Bar */}
              <div className="space-y-1.5 pt-1">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    data-testid="history-search-input"
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Search PDF filenames, collections or tags..."
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                  />
                  {historySearch && (
                    <button
                      type="button"
                      onClick={() => setHistorySearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'pinned', label: `Pinned (${historyMeta.pinnedFiles.length})` },
                      { id: 'signed', label: 'Signed' },
                      { id: 'forms', label: 'Forms' },
                      { id: 'redlined', label: 'Redlined' },
                      { id: 'sealed', label: 'Sealed' },
                      { id: 'batch', label: 'Batch' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      data-testid={`history-filter-${tab.id}`}
                      onClick={() => setHistoryFilter(tab.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition ${
                        historyFilter === tab.id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Smart Output Collections & Multi-Tag Filter Bar */}
                <div
                  data-testid="history-collections-bar"
                  className="pt-1 border-t border-slate-200/70 dark:border-slate-800 space-y-1"
                >
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                    <span className="text-[9px] uppercase font-bold text-slate-400 shrink-0">Collection:</span>
                    <button
                      type="button"
                      onClick={() => setSelectedCollectionFilter('all')}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-medium border shrink-0 ${
                        selectedCollectionFilter === 'all'
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      All
                    </button>
                    {availableHistoryCollections.map((col) => {
                      const val = col === 'Agent Sandbox' ? 'agent-sandbox' : col;
                      return (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setSelectedCollectionFilter(val)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-medium border shrink-0 ${
                            selectedCollectionFilter === val
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {col}
                        </button>
                      );
                    })}
                  </div>
                  {availableHistoryTags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[9px] uppercase font-bold text-slate-400">Tags:</span>
                      {availableHistoryTags.map((tag) => {
                        const active = selectedTagFilters.includes(tag);
                        return (
                          <button
                            key={tag}
                            type="button"
                            onClick={() =>
                              setSelectedTagFilters((prev) =>
                                prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                              )
                            }
                            className={`px-1.5 py-0.2 rounded text-[9px] font-mono border ${
                              active
                                ? 'bg-teal-600 text-white border-teal-600'
                                : 'bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            #{tag}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {historyList.length > 0 && (
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                  <span>Check 2+ PDFs to merge in-drawer, or 2 versions to compare</span>
                  <button
                    type="button"
                    data-testid="history-select-all-btn"
                    onClick={() => {
                      setHistoryMergeError(null);
                      setSelectedHistoryForMerge((prev) =>
                        prev.length === historyList.length ? [] : historyList.map((h) => h.fileName)
                      );
                    }}
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 font-medium shrink-0 ml-2"
                  >
                    {selectedHistoryForMerge.length === historyList.length ? 'Clear' : 'Select All'}
                  </button>
                </div>
              )}
            </div>

            {/* Inline Merge Success Banner */}
            {historyMergeResult && (
              <div
                data-testid="history-merge-success-banner"
                className="mx-4 mt-3 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-500/40 text-xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Merged into Single PDF</span>
                    </div>
                    <div className="text-[11px] text-slate-800 dark:text-slate-200 font-mono truncate mt-0.5">
                      {historyMergeResult.fileName}
                    </div>
                    <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                      {historyMergeResult.pages} {historyMergeResult.pages === 1 ? 'page' : 'pages'} ·{' '}
                      {(historyMergeResult.fileSize / 1024).toFixed(1)} KB
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHistoryMergeResult(null)}
                    className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-0.5"
                    title="Dismiss"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="history-merge-view-btn"
                    onClick={() => {
                      setLastResult(historyMergeResult);
                      setPreviewTab('pdf');
                      setShowHistoryDrawer(false);
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold transition"
                  >
                    Open in PDF Viewer
                  </button>
                  <a
                    href={historyMergeResult.downloadUrl}
                    download={historyMergeResult.fileName}
                    data-testid="history-merge-download-link"
                    className="py-1.5 px-2.5 rounded bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-[11px] font-medium flex items-center gap-1 transition"
                  >
                    <Download className="w-3 h-3" />
                    <span>Download</span>
                  </a>
                </div>
              </div>
            )}

            {/* History Items List or Lineage Tree */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {historyViewMode === 'lineage' ? (
                <div data-testid="history-lineage-tree" className="space-y-2">
                  {isLoadingLineage ? (
                    <div className="text-center py-8 text-xs text-slate-500 flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Loading PDF lineage tree...</span>
                    </div>
                  ) : !lineageTree || !Array.isArray(lineageTree.roots) || lineageTree.roots.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-500">
                      No PDF lineage ancestry recorded yet. Generate or transform PDFs to build a derivation tree.
                    </div>
                  ) : (
                    (() => {
                      const renderNode = (node: any, depth: number): React.ReactNode => (
                        <div key={`${node.fileName}-${depth}`} style={{ marginLeft: `${depth * 14}px` }} className="space-y-1.5">
                          <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => node.existsOnDisk && openHistoryPdf(node.fileName)}
                              disabled={!node.existsOnDisk}
                              className="min-w-0 flex-1 text-left"
                            >
                              <div className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate hover:text-blue-600 dark:hover:text-blue-400">
                                {depth > 0 ? '↳ ' : ''}{node.fileName}
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono tabular-nums flex items-center gap-2 mt-0.5">
                                <span className="px-1.5 py-0.2 rounded bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-semibold">
                                  {node.operation}
                                </span>
                                {node.existsOnDisk ? `${(node.fileSizeBytes / 1024).toFixed(1)} KB` : 'deleted'}
                              </div>
                            </button>
                          </div>
                          {Array.isArray(node.children) && node.children.map((child: any) => renderNode(child, depth + 1))}
                        </div>
                      );
                      return lineageTree.roots.map((root: any) => renderNode(root, 0));
                    })()
                  )}
                </div>
              ) : filteredHistoryList.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">
                  {historyList.length === 0
                    ? 'No generated PDFs in ./output/ yet. Generate one or upload existing PDFs above.'
                    : 'No PDFs match the active search or category filter.'}
                </div>
              ) : (
                filteredHistoryList.map((item) => {
                  const mergeIndex = selectedHistoryForMerge.indexOf(item.fileName);
                  const isChecked = mergeIndex !== -1;
                  const isPinned = historyMeta.pinnedFiles.includes(item.fileName);
                  return (
                    <div
                      key={item.fileName}
                      data-testid={`history-item-${item.fileName}`}
                      className={`p-3 rounded-lg border transition ${
                        isChecked
                          ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-400 dark:border-blue-500/60'
                          : isPinned
                            ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300 dark:border-amber-600/40'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <label className="flex items-center gap-1.5 mt-0.5 cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            data-testid={`history-checkbox-${item.fileName}`}
                            checked={isChecked}
                            onChange={() => toggleHistorySelection(item.fileName)}
                            aria-label={`Select ${item.fileName} for merge`}
                            className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 accent-blue-600 dark:accent-blue-500 cursor-pointer shrink-0"
                          />
                          {isChecked && (
                            <span className="text-[10px] font-mono tabular-nums font-bold text-blue-700 dark:text-blue-300">
                              #{mergeIndex + 1}
                            </span>
                          )}
                        </label>
                        <button
                          type="button"
                          onClick={() => openHistoryPdf(item.fileName)}
                          disabled={loadingHistoryFile === item.fileName}
                          className="overflow-hidden text-left flex-1 group"
                          title="Click to inspect & view in PDF Studio"
                        >
                          <div className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate flex items-center gap-1.5">
                            {loadingHistoryFile === item.fileName && (
                              <Loader2 className="w-3 h-3 text-blue-600 dark:text-blue-400 animate-spin shrink-0" />
                            )}
                            <span className="truncate">{item.fileName}</span>
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span>{item.fileSizeFormatted} · {new Date(item.createdAt).toLocaleTimeString()}</span>
                            {(item.agentNamespace || historyMeta.agentNamespacesByFile[item.fileName]) && (
                              <span className="px-1 rounded bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300">
                                ns:{item.agentNamespace || historyMeta.agentNamespacesByFile[item.fileName]}
                              </span>
                            )}
                          </div>
                        </button>
                        <select
                          aria-label={`Collection for ${item.fileName}`}
                          value={item.collection || historyMeta.collectionsByFile[item.fileName] || ''}
                          onChange={(e) => handleAssignHistoryCollection(item.fileName, e.target.value)}
                          className="text-[10px] px-1 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 max-w-[78px] shrink-0"
                          title="Assign output collection"
                        >
                          <option value="">Folder</option>
                          <option value="Invoices">Invoices</option>
                          <option value="Contracts">Contracts</option>
                          <option value="Reports">Reports</option>
                          <option value="Legal Exhibits">Legal Exhibits</option>
                        </select>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            data-testid={`history-pin-btn-${item.fileName}`}
                            onClick={() => handleToggleHistoryPin(item.fileName)}
                            className={`p-1.5 border rounded transition ${
                              isPinned
                                ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-300 dark:border-amber-500/40'
                                : 'bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 hover:text-amber-500 border-slate-200 dark:border-slate-700'
                            }`}
                            title={isPinned ? 'Unpin PDF' : 'Pin PDF to top'}
                          >
                            <Star className={`w-3.5 h-3.5 ${isPinned ? 'fill-current' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPdfToImagesTargetFile(item.fileName);
                              setShowPdfToImagesModal(true);
                            }}
                            className="p-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-amber-600 dark:text-amber-400 border border-slate-200 dark:border-slate-700 rounded transition"
                            title="Convert PDF pages to high-resolution PNG or JPG images"
                            data-testid={`history-to-images-btn-${item.fileName}`}
                          >
                            <ImageIcon className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const pagesEst = lastResult && lastResult.fileName === item.fileName ? lastResult.pages : 1;
                              setSplitTargetFile({ fileName: item.fileName, pages: pagesEst });
                              setShowSplitModal(true);
                            }}
                            className="p-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-400 border border-slate-200 dark:border-slate-700 rounded transition"
                            title="Split this PDF"
                            data-testid={`history-split-btn-${item.fileName}`}
                          >
                            <Scissors className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href={item.downloadUrl}
                            download={item.fileName}
                            className="p-1.5 bg-blue-50 dark:bg-blue-600/20 hover:bg-blue-100 dark:hover:bg-blue-600/30 text-blue-600 dark:text-blue-400 rounded transition"
                            title="Download"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* In-Drawer Merge Selected History Items Panel */}
            {selectedHistoryForMerge.length > 0 && (
              <div
                data-testid="history-merge-panel"
                className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/90 space-y-2.5 text-xs shrink-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
                    <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span>Merge Selected PDFs</span>
                    <span className="text-[11px] font-mono tabular-nums text-blue-700 dark:text-blue-300">
                      ({selectedHistoryForMerge.length})
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="history-open-advanced-merge-btn"
                      onClick={() => setShowMergeModal(true)}
                      className="text-[10px] text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-300 transition whitespace-nowrap"
                      title="Open full Merge & Cover Page Builder modal"
                    >
                      Cover Options...
                    </button>
                    <button
                      type="button"
                      data-testid="history-clear-selection-btn"
                      onClick={() => {
                        setSelectedHistoryForMerge([]);
                        setHistoryMergeError(null);
                      }}
                      className="text-[10px] text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 transition whitespace-nowrap"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Ordered Selected Files Queue */}
                <div className="max-h-28 overflow-y-auto space-y-1 pr-1">
                  {selectedHistoryForMerge.map((fileName, idx) => (
                    <div
                      key={fileName}
                      className="px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-1.5 text-[11px]"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono tabular-nums text-[10px] text-blue-600 dark:text-blue-400 font-semibold shrink-0">
                          {idx + 1}.
                        </span>
                        <span className="text-slate-800 dark:text-slate-200 truncate font-mono text-[10px]">{fileName}</span>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          data-testid={`history-merge-move-up-${idx}`}
                          disabled={idx === 0}
                          onClick={() => moveHistoryMergeSelection(idx, -1)}
                          className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30"
                          title="Move earlier in merge order"
                        >
                          <ChevronUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          data-testid={`history-merge-move-down-${idx}`}
                          disabled={idx === selectedHistoryForMerge.length - 1}
                          onClick={() => moveHistoryMergeSelection(idx, 1)}
                          className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white disabled:opacity-30"
                          title="Move later in merge order"
                        >
                          <ChevronDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleHistorySelection(fileName)}
                          className="p-0.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                          title="Remove from merge list"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Output Filename & Cover Page Option */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <label className="text-[10px] text-slate-500 dark:text-slate-400 block mb-0.5">Merged File Name</label>
                    <input
                      type="text"
                      data-testid="history-merge-output-input"
                      value={historyMergeOutputName}
                      onChange={(e) => setHistoryMergeOutputName(e.target.value)}
                      placeholder="merged_history"
                      className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-[11px] text-slate-900 dark:text-slate-100 font-mono"
                    />
                  </div>
                  <label className="flex items-center gap-1.5 pt-4 cursor-pointer text-[11px] text-slate-700 dark:text-slate-300 shrink-0">
                    <input
                      type="checkbox"
                      data-testid="history-merge-cover-checkbox"
                      checked={historyMergeIncludeTitlePage}
                      onChange={(e) => setHistoryMergeIncludeTitlePage(e.target.checked)}
                      className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 accent-blue-600 dark:accent-blue-500"
                    />
                    <span>Cover Page</span>
                  </label>
                </div>

                {historyMergeError && (
                  <div
                    data-testid="history-merge-error"
                    className="p-2 rounded bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-500/40 text-[11px] text-rose-700 dark:text-rose-300 flex items-center gap-1.5"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{historyMergeError}</span>
                  </div>
                )}

                <button
                  type="button"
                  data-testid="history-quick-merge-btn"
                  disabled={selectedHistoryForMerge.length < 2 || isMergingHistoryItems}
                  onClick={handleQuickMergeSelectedHistory}
                  className="w-full py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/20 transition"
                >
                  {isMergingHistoryItems ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Merging {selectedHistoryForMerge.length} PDFs...</span>
                    </>
                  ) : selectedHistoryForMerge.length < 2 ? (
                    <span>Select at least 1 more PDF to merge</span>
                  ) : (
                    <>
                      <Layers className="w-3.5 h-3.5" />
                      <span>Merge {selectedHistoryForMerge.length} Selected into Single PDF</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Merge PDFs & Title Page Modal ─────────────────────────── */}
      <MergePdfModal
        isOpen={showMergeModal}
        onClose={() => setShowMergeModal(false)}
        historyList={historyList}
        initialSelectedFiles={selectedHistoryForMerge}
        onUploadPdfs={uploadExistingPdfsToHistory}
        onMerged={(mergedResult) => {
          setLastResult(mergedResult);
          setSelectedPageNumber(1);
          setPdfAnnotations([]);
          setPdfOverlays([]);
          setBakedPdfNotice(null);
          setPreviewTab('pdf');
          setShowMergeModal(false);
          setShowHistoryDrawer(false);
          setSelectedHistoryForMerge([]);
          fetchHistory();
        }}
      />

      {/* ── Visual PDF Diff & Version Compare Modal ───────────────── */}
      <PdfCompareModal
        isOpen={showCompareModal}
        onClose={() => setShowCompareModal(false)}
        historyList={historyList}
        initialSelectedFiles={selectedHistoryForMerge}
        onUploadPdfs={uploadExistingPdfsToHistory}
      />

      {/* ── Split PDF Document Modal ───────────────────────────────── */}
      {splitTargetFile && (
        <SplitPdfModal
          isOpen={showSplitModal}
          onClose={() => {
            setShowSplitModal(false);
            setSplitTargetFile(null);
          }}
          fileName={splitTargetFile.fileName}
          totalPages={splitTargetFile.pages}
          onSplitSuccess={() => {
            fetchHistory();
          }}
        />
      )}

      {/* ── Reorder Pages Modal ─────────────────────────────────────── */}
      {showReorderModal && lastResult && (
        <ReorderPagesModal
          isOpen={showReorderModal}
          onClose={() => setShowReorderModal(false)}
          fileName={lastResult.fileName}
          totalPages={lastResult.pages}
          pageMetrics={lastResult.pageMetrics}
          onApplyReorder={handleReorderPages}
          isApplying={isReorderingPages}
        />
      )}

      {/* ── Page Extraction Modal ──────────────────────────────────── */}
      {showExtractModal && lastResult && (
        <ExtractPagesModal
          isOpen={showExtractModal}
          onClose={() => setShowExtractModal(false)}
          fileName={lastResult.fileName}
          totalPages={lastResult.pages}
          initialPage={selectedPageNumber}
          pageMetrics={lastResult.pageMetrics}
          onExtracted={() => {
            fetchHistory();
          }}
          onOpenInViewer={(extractedResult) => {
            setLastResult(extractedResult);
            setSelectedPageNumber(1);
            setPdfAnnotations([]);
            setPdfOverlays([]);
            setBakedPdfNotice(null);
            setCroppedPdfNotice(null);
            setReorderedPdfNotice(null);
            setPreviewTab('pdf');
            fetchHistory();
          }}
        />
      )}

      {/* ── PDF Power-Tools Studio Modals ───────────────────────────── */}
      <SmartRedactionModal
        isOpen={activeStudioTool === 'redaction'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <OutlineTocModal
        isOpen={activeStudioTool === 'outline'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <RotateOptimizeModal
        isOpen={activeStudioTool === 'optimize'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <WatermarkScrubModal
        isOpen={activeStudioTool === 'watermark'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <NupImpositionModal
        isOpen={activeStudioTool === 'nup'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        initialPageCount={lastResult?.pages || 1}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <SignaturePadModal
        isOpen={activeStudioTool === 'signature'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <AcroFormBuilderModal
        isOpen={activeStudioTool === 'acroform'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <QrSealVerifyModal
        isOpen={activeStudioTool === 'qrseal'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <TextRedlineModal
        isOpen={activeStudioTool === 'redline'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <NormalizeBleedModal
        isOpen={activeStudioTool === 'normalize'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <BatchPipelineModal
        isOpen={activeStudioTool === 'pipeline'}
        onClose={() => setActiveStudioTool(null)}
        historyList={historyList}
        initialSelectedFiles={selectedHistoryForMerge}
        onJobStarted={(jobId) => {
          setTrackedJobId(jobId);
          setActiveStudioTool(null);
        }}
      />

      <MailMergeModal
        isOpen={activeStudioTool === 'mailmerge'}
        onClose={() => setActiveStudioTool(null)}
        activeHtmlCode={rawHtml}
        filenamePattern={filenamePattern}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
        onNotify={(msg, res) =>
          pushActionToast({
            variant: 'success',
            title: 'Mail-Merge Complete',
            message: msg,
            actionLabel: res ? 'Open PDF' : undefined,
            actionIcon: 'open',
            onAction: res ? () => handleOpenStudioResultInViewer(res) : undefined,
          })
        }
      />

      <TableExtractorModal
        isOpen={activeStudioTool === 'extract-tables'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onNotify={(msg) =>
          pushActionToast({
            variant: 'success',
            title: msg,
          })
        }
      />

      <EncryptPdfModal
        isOpen={activeStudioTool === 'encrypt'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
        onNotify={(msg, res) =>
          pushActionToast({
            variant: 'success',
            title: 'PDF Encrypted',
            message: msg,
            actionLabel: res ? 'Open PDF' : undefined,
            actionIcon: 'open',
            onAction: res ? () => handleOpenStudioResultInViewer(res) : undefined,
          })
        }
      />

      <PreflightInspectorModal
        isOpen={activeStudioTool === 'preflight'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
      />

      <PdfAttachmentsModal
        isOpen={activeStudioTool === 'attachments'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        activeHtmlCode={rawHtml}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
        onNotify={(msg, res) =>
          pushActionToast({
            variant: 'success',
            title: 'PDF Attachments Updated',
            message: msg,
            actionLabel: res ? 'Open PDF' : undefined,
            actionIcon: 'open',
            onAction: res ? () => handleOpenStudioResultInViewer(res) : undefined,
          })
        }
      />

      <BookletCoverModal
        isOpen={activeStudioTool === 'booklet'}
        onClose={() => setActiveStudioTool(null)}
        defaultPageCount={lastResult?.pages || 80}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
        onNotify={(msg, res) =>
          pushActionToast({
            variant: 'success',
            title: 'Booklet Cover Rendered',
            message: msg,
            actionLabel: res ? 'Open PDF' : undefined,
            actionIcon: 'open',
            onAction: res ? () => handleOpenStudioResultInViewer(res) : undefined,
          })
        }
      />

      <CommandPaletteModal
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
        actions={commandPaletteActions}
        historyList={historyList}
        onOpenHistoryFile={(fileName) => {
          setShowCommandPalette(false);
          openHistoryPdf(fileName);
        }}
      />

      <BackgroundJobQueueTray
        trackedJobId={trackedJobId}
        onJobCompleted={() => fetchHistory()}
        onOpenOutputInViewer={handleOpenStudioResultInViewer}
      />

      {/* ── WCAG & PDF/UA Compliance Audit Dashboard Modal ──────────── */}
      <ComplianceAuditModal
        isOpen={showComplianceAuditModal}
        onClose={() => setShowComplianceAuditModal(false)}
        audit={complianceAuditResult}
        isAuditing={isAuditingCompliance}
        onReAudit={() => runComplianceAudit()}
        onApplyQuickFix={handleApplyComplianceFix}
        onFixAll={handleFixAllComplianceIssues}
        isFixingAll={isFixingAllCompliance}
        fixAllSummary={fixAllComplianceSummary}
        onSelectPage={(pageNum) => {
          setSelectedPageNumber(pageNum);
          if (lastResult) setPreviewTab('pdf');
          setShowComplianceAuditModal(false);
        }}
        onExportSidecar={() => {
          setShowComplianceAuditModal(false);
          exportMetadataSidecar();
        }}
      />

      {/* ── Sidecar Metadata Structure Export Modal (JSON / XML) ─────── */}
      <SidecarExportModal
        isOpen={showSidecarModal}
        onClose={() => setShowSidecarModal(false)}
        data={sidecarData}
        isLoading={isExportingSidecar}
        onRefresh={() => exportMetadataSidecar()}
        onSelectPage={(pageNum) => {
          setSelectedPageNumber(pageNum);
          if (lastResult) setPreviewTab('pdf');
          setShowSidecarModal(false);
        }}
      />

      {/* ── Convert PDF to High-Resolution Images Modal ─────────────── */}
      <PdfToImagesModal
        isOpen={showPdfToImagesModal}
        onClose={() => setShowPdfToImagesModal(false)}
        initialFileName={pdfToImagesTargetFile}
        historyList={historyList}
      />

      {/* ── AI Agents, MCP & Scoped Key Governance Modal ────────────── */}
      <AgentGovernanceModal
        isOpen={showMcpModal}
        onClose={() => setShowMcpModal(false)}
        latestFileName={lastResult?.fileName || historyList[0]?.fileName}
        onNotify={(msg) =>
          pushActionToast({
            variant: 'info',
            title: msg,
          })
        }
      />

      {/* ── Phase 4 Studio Modals ───────────────────────────────────── */}
      <UnlockPdfModal
        isOpen={activeStudioTool === 'unlock'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <ColorConvertModal
        isOpen={activeStudioTool === 'colorconvert'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <OcrPdfModal
        isOpen={activeStudioTool === 'ocr'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <FacturXModal
        isOpen={activeStudioTool === 'facturx'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <BlankDuplicateModal
        isOpen={activeStudioTool === 'blankclean'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <ThumbnailOrganizerModal
        isOpen={activeStudioTool === 'organize'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      {/* ── Phase 5 Studio Modals ───────────────────────────────────── */}
      <PosterTilerModal
        isOpen={activeStudioTool === 'poster'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <CertificateSignModal
        isOpen={activeStudioTool === 'certsign'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <AccessibilityRemediatorModal
        isOpen={activeStudioTool === 'accessibility'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <VectorStampStudioModal
        isOpen={activeStudioTool === 'vectorstamp'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <PdfLinksModal
        isOpen={activeStudioTool === 'pdflinks'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <PdfReflowModal
        isOpen={activeStudioTool === 'pdfreflow'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onLoadIntoEditor={(content, mode) => {
          if (mode === 'markdown') {
            setMarkdownCode(content);
            setInputMode('markdown');
          } else {
            userEditedDraftRef.current = true;
            setRawHtml(content);
            setInputMode('code');
          }
          setPreviewTab('screen');
          setPreviewKey((k) => k + 1);
          pushActionToast({
            variant: 'success',
            title: `Loaded Reflowed ${mode === 'markdown' ? 'Markdown' : 'HTML5'}`,
            message: 'Opened reflowed document in Studio editor.',
          });
        }}
      />

      {/* ── Phase 6 Studio Modals ───────────────────────────────────── */}
      <BookletNupStudioModal
        isOpen={activeStudioTool === 'booklet-nup'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <PiiRedactionCertModal
        isOpen={activeStudioTool === 'pii-cert'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <MailMergeStudioModal
        isOpen={activeStudioTool === 'mail-merge-p6'}
        onClose={() => setActiveStudioTool(null)}
        currentHtml={rawHtml}
        currentMarkdown={markdownCode}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <PortfolioPackagerModal
        isOpen={activeStudioTool === 'portfolio'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <ExhibitTabsModal
        isOpen={activeStudioTool === 'exhibit-tabs'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <AcroFormDesignerModal
        isOpen={activeStudioTool === 'acroform-design'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <ClickableTocModal
        isOpen={activeStudioTool === 'clickable-toc'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      {/* ── Phase 7 Studio Modals ───────────────────────────────────── */}
      <BatesNumberingModal
        isOpen={activeStudioTool === 'bates-numbering'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <ExecutiveCoverSlipSheetModal
        isOpen={activeStudioTool === 'cover-slipsheet'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <PageGeometryNormalizerModal
        isOpen={activeStudioTool === 'geometry-normalizer'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <RedlineReportModal
        isOpen={activeStudioTool === 'redline-report'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <PdfContractAssertModal
        isOpen={activeStudioTool === 'pdf-contract-assert'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
      />

      <GraphicsEnhancementStudioModal
        isOpen={activeStudioTool === 'graphics-studio'}
        onClose={() => setActiveStudioTool(null)}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        historyList={historyList}
        activeHtml={rawHtml}
        activeCss={options.customCss}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
        activePrintShader={options.printImageShader || 'none'}
        onChangePrintShader={(mode) => {
          setOptions((prev) => ({ ...prev, printImageShader: mode }));
          setPreviewKey((k) => k + 1);
        }}
        onInsertMarkup={(snippet, label) => {
          if (inputMode !== 'code' && inputMode !== 'markdown') {
            setInputMode('code');
          }
          userEditedDraftRef.current = true;
          if (inputMode === 'markdown') {
            setMarkdownCode((prev) => `${prev}\n${snippet}\n`);
          } else {
            setRawHtml((prev) =>
              prev.includes('</body>') ? prev.replace('</body>', `\n${snippet}\n</body>`) : `${prev}\n${snippet}`
            );
          }
          setPreviewTab('screen');
          setPreviewKey((k) => k + 1);
          pushActionToast({
            variant: 'success',
            title: 'Inserted Vector Graphic',
            message: `Added ${label} into active document.`,
          });
        }}
      />

      {/* ── Phase 8 Core Modals (A1–A4) & Workspace Modals (B3, B4) ──── */}
      <ProvenanceWatermarkModal
        isOpen={activeStudioTool === 'provenance-watermark'}
        onClose={() => setActiveStudioTool(null)}
        historyList={historyList}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <ExecutiveBriefingModal
        isOpen={activeStudioTool === 'executive-briefing'}
        onClose={() => setActiveStudioTool(null)}
        historyList={historyList}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        activeHtml={rawHtml}
        activeMarkdown={markdownCode}
        activeMode={inputMode}
        onInsertBriefingHtml={(briefingHtml) => {
          if (inputMode !== 'code') setInputMode('code');
          userEditedDraftRef.current = true;
          setRawHtml((prev) =>
            prev.includes('<body')
              ? prev.replace(/(<body[^>]*>)/i, `$1\n${briefingHtml}\n`)
              : `${briefingHtml}\n${prev}`
          );
          setPreviewTab('screen');
          setPreviewKey((k) => k + 1);
          pushActionToast({
            variant: 'success',
            title: 'Inserted Executive Briefing',
            message: 'Prepended synthesized briefing page into editor.',
          });
        }}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <AcademicCitationsModal
        isOpen={activeStudioTool === 'academic-citations'}
        onClose={() => setActiveStudioTool(null)}
        historyList={historyList}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        onApplyCompiledHtml={(compiledHtml) => {
          setInputMode('code');
          userEditedDraftRef.current = true;
          setRawHtml(compiledHtml);
          setPreviewTab('screen');
          setPreviewKey((k) => k + 1);
          pushActionToast({
            variant: 'success',
            title: 'Applied Academic Manuscript',
            message: 'Updated active document with formatted citations & bibliography.',
          });
        }}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <PdfBookmarksBuilderModal
        isOpen={activeStudioTool === 'pdf-bookmarks'}
        onClose={() => setActiveStudioTool(null)}
        historyList={historyList}
        initialFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        onCompleted={() => fetchHistory()}
        onOpenInViewer={handleOpenStudioResultInViewer}
      />

      <VersionHistoryDiffModal
        isOpen={showVersionHistoryModal}
        onClose={() => setShowVersionHistoryModal(false)}
        versions={documentVersions}
        onCommitCurrent={(label) => {
          const mode: 'code' | 'markdown' = inputMode === 'markdown' ? 'markdown' : 'code';
          const content = mode === 'markdown' ? markdownCode : rawHtml;
          const entry = createRevisionEntry(label, mode, content, options.customCss || '');
          setDocumentVersions((prev) => {
            const nextList = [entry, ...prev].slice(0, 40);
            saveVersionTimeline(nextList);
            return nextList;
          });
          pushActionToast({
            variant: 'success',
            title: 'Committed Document Revision',
            message: `Saved "${entry.label}" (${entry.wordCount}w · ${entry.shaPreview}).`,
          });
        }}
        onRestoreVersion={(entry) => {
          if (entry.mode === 'markdown') {
            setInputMode('markdown');
            setMarkdownCode(entry.content);
          } else {
            setInputMode('code');
            userEditedDraftRef.current = true;
            setRawHtml(entry.content);
          }
          setOptions((prev) => ({ ...prev, customCss: entry.customCss }));
          setPreviewKey((k) => k + 1);
          pushActionToast({
            variant: 'success',
            title: 'Restored Document Revision',
            message: `Reverted editor to "${entry.label}".`,
          });
        }}
      />

      <SmartTableBuilderModal
        isOpen={showSmartTableModal}
        onClose={() => setShowSmartTableModal(false)}
        editorMode={inputMode}
        onInsertTable={(snippet, label) => {
          if (inputMode === 'markdown') {
            setMarkdownCode((prev) => `${prev}\n${snippet}\n`);
          } else {
            if (inputMode !== 'code') setInputMode('code');
            userEditedDraftRef.current = true;
            setRawHtml((prev) =>
              prev.includes('</body>') ? prev.replace('</body>', `\n${snippet}\n</body>`) : `${prev}\n${snippet}`
            );
          }
          setPreviewKey((k) => k + 1);
          setShowSmartTableModal(false);
          pushActionToast({
            variant: 'success',
            title: 'Inserted Semantic Table',
            message: `Added ${label} into active document.`,
          });
        }}
      />

      {/* ── Workspace Snapshots & Checkpoints Modal ─────────────────── */}
      {showSnapshotsModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            data-testid="workspace-snapshots-panel"
            className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Workspace Snapshots &amp; Checkpoints
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Capture HTML, Markdown, CSS, theme, layout &amp; print settings (Ctrl+Shift+S)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSnapshotsModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex items-center gap-2">
              <input
                type="text"
                data-testid="snapshot-name-input"
                value={snapshotNameInput}
                onChange={(e) => setSnapshotNameInput(e.target.value)}
                placeholder="Snapshot checkpoint label (e.g. Board Review v2)..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
              />
              <button
                type="button"
                data-testid="save-snapshot-btn"
                onClick={() => handleSaveWorkspaceSnapshot()}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold whitespace-nowrap"
              >
                Save Checkpoint
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {workspaceSnapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {snap.name}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 flex flex-wrap gap-2 mt-0.5 tabular-nums">
                      <span>{new Date(snap.createdAt).toLocaleString()}</span>
                      <span>·</span>
                      <span>{snap.wordCount}w</span>
                      <span>·</span>
                      <span>{snap.inputMode}</span>
                      <span>·</span>
                      <span>{snap.studioTheme}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      data-testid={`restore-snapshot-btn-${snap.id}`}
                      onClick={() => handleRestoreWorkspaceSnapshot(snap)}
                      className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold"
                    >
                      Restore
                    </button>
                    <button
                      type="button"
                      data-testid={`delete-snapshot-btn-${snap.id}`}
                      onClick={() => setWorkspaceSnapshots((prev) => prev.filter((s) => s.id !== snap.id))}
                      className="p-1.5 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      title="Delete snapshot"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Phase 9 Studio Modals (RFC-3161, Magazine, AcroForm, DataRoom, VDP, Graphics) ── */}
      <Phase9StudioModals
        activeModal={phase9Modal}
        onClose={() => setPhase9Modal(null)}
        onNotify={(msg) =>
          pushActionToast({
            variant: 'info',
            title: 'Phase 9 Studio',
            message: msg,
          })
        }
        latestFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        onFileCreated={(fn) => {
          fetchHistory();
          handleOpenStudioResultInViewer({
            fileName: fn,
            pdfPath: `/api/download/${fn}`,
            downloadUrl: `/api/download/${fn}`,
            fileSize: 0,
            pages: 1,
            durationMs: 25,
          });
        }}
        onApplyHtml={(appliedHtml, appliedCss) => {
          if (inputMode !== 'code') setInputMode('code');
          userEditedDraftRef.current = true;
          setRawHtml(appliedHtml);
          if (appliedCss) {
            setOptions((prev) => ({
              ...prev,
              customCss: `${prev.customCss || ''}\n\n${appliedCss}`.trim(),
            }));
          }
          setPreviewKey((k) => k + 1);
          setPreviewTab('screen');
        }}
      />

      {/* ── Phase 10 Studio Modals (X.509 Digital Signature & Inspector, Contract Clause Matrix) ── */}
      <Phase10StudioModals
        activeModal={phase10Modal}
        initialHtml={inputMode === 'markdown' ? markdownCode : rawHtml}
        onClose={() => setPhase10Modal(null)}
        onApplyHtml={(appliedHtml, appliedCss) => {
          if (inputMode !== 'code') setInputMode('code');
          userEditedDraftRef.current = true;
          setRawHtml(appliedHtml);
          if (appliedCss) {
            setOptions((prev) => ({
              ...prev,
              customCss: `${prev.customCss || ''}\n\n${appliedCss}`.trim(),
            }));
          }
          setPreviewKey((k) => k + 1);
          setPreviewTab('screen');
        }}
        onNotify={(msg) =>
          pushActionToast({
            variant: 'info',
            title: 'Phase 10 Studio',
            message: msg,
          })
        }
        latestFileName={lastResult?.fileName || historyList[0]?.fileName || ''}
        onFileCreated={(fn) => {
          fetchHistory();
          handleOpenStudioResultInViewer({
            fileName: fn,
            pdfPath: `/api/download/${fn}`,
            downloadUrl: `/api/download/${fn}`,
            fileSize: 0,
            pages: 1,
            durationMs: 25,
          });
        }}
        onOpenInViewer={({ fileName, downloadUrl }) => {
          fetchHistory();
          handleOpenStudioResultInViewer({
            fileName,
            pdfPath: downloadUrl,
            downloadUrl,
            fileSize: 0,
            pages: 1,
            durationMs: 25,
          });
        }}
      />

      <KeyboardShortcutsModal
        isOpen={showShortcutsModal}
        onClose={() => setShowShortcutsModal(false)}
        bindings={shortcutBindings}
        onChangeBindings={setShortcutBindings}
      />

      {/* ── Non-Blocking Action Toasts ──────────────────────────────── */}
      <ActionToastStack toasts={actionToasts} onDismiss={dismissActionToast} />
    </div>
  );
}
