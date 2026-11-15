/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Grid,
  Maximize2,
  Minimize2,
  RotateCcw,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Layers,
} from 'lucide-react';

export interface HeaderFooterPageLayoutPreviewProps {
  pageSize: string;
  customWidth?: string;
  customHeight?: string;
  orientation: 'portrait' | 'landscape';
  marginTop: string;
  marginBottom: string;
  marginLeft: string;
  marginRight: string;
  isMasterEnabled: boolean;
  viewMode: 'builder' | 'raw';
  headerEnabled: boolean;
  headerLeft: string;
  headerCenter: string;
  headerRight: string;
  headerBorder: boolean;
  footerEnabled: boolean;
  footerLeft: string;
  footerCenter: string;
  footerRight: string;
  footerBorder: boolean;
  fontSize: string;
  color: string;
  rawHeaderHtml: string;
  rawFooterHtml: string;
  documentTitle: string;
  documentUrl: string;
  hasUnappliedChanges: boolean;
  appliedNotice: string | null;
  onApplyTemplate: () => void;
  onRevertDraft: () => void;
  onSlotClick?: (section: 'header' | 'footer', slot: 'left' | 'center' | 'right') => void;
}

const STANDARD_PAPER_MM: Record<string, [number, number]> = {
  A4: [210, 297],
  A3: [297, 420],
  A5: [148, 210],
  Letter: [215.9, 279.4],
  Legal: [215.9, 355.6],
  Tabloid: [279.4, 431.8],
  Executive: [184.15, 266.7],
};

function parseMmValue(val: string | undefined, fallbackMm: number): number {
  if (!val) return fallbackMm;
  const trimmed = val.trim().toLowerCase();
  const match = /^(\d+(?:\.\d+)?)\s*(mm|cm|in|px|pt)?$/.exec(trimmed);
  if (!match) return fallbackMm;
  const num = parseFloat(match[1]);
  if (!Number.isFinite(num)) return fallbackMm;
  const unit = match[2] || 'mm';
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

function resolveTokenText(
  raw: string,
  ctx: {
    pageNumber: number;
    totalPages: number;
    title: string;
    date: string;
    url: string;
  }
): string {
  if (!raw) return '';
  return raw
    .replace(/<span\s+class=["']pageNumber["']\s*>\s*<\/span>/gi, String(ctx.pageNumber))
    .replace(/<span\s+class=["']totalPages["']\s*>\s*<\/span>/gi, String(ctx.totalPages))
    .replace(/<span\s+class=["']date["']\s*>\s*<\/span>/gi, ctx.date)
    .replace(/<span\s+class=["']title["']\s*>\s*<\/span>/gi, ctx.title)
    .replace(/<span\s+class=["']url["']\s*>\s*<\/span>/gi, ctx.url)
    .replace(/\{\{pageNumber\}\}/g, String(ctx.pageNumber))
    .replace(/\{\{totalPages\}\}/g, String(ctx.totalPages))
    .replace(/\{\{date\}\}/g, ctx.date)
    .replace(/\{\{title\}\}/g, ctx.title)
    .replace(/\{\{url\}\}/g, ctx.url)
    .replace(/<[^>]+>/g, '')
    .trim();
}

function sanitizeAndPopulateRawHtml(
  rawHtml: string,
  ctx: {
    pageNumber: number;
    totalPages: number;
    title: string;
    date: string;
    url: string;
  }
): string {
  if (!rawHtml || !rawHtml.trim()) return '';
  return rawHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\{\{pageNumber\}\}/g, String(ctx.pageNumber))
    .replace(/\{\{totalPages\}\}/g, String(ctx.totalPages))
    .replace(/\{\{date\}\}/g, ctx.date)
    .replace(/\{\{title\}\}/g, ctx.title)
    .replace(/\{\{url\}\}/g, ctx.url)
    .replace(/<span([^>]*)class=["']([^"']*\bpageNumber\b[^"']*)["']([^>]*)><\/span>/gi, `<span$1class="$2"$3>${ctx.pageNumber}</span>`)
    .replace(/<span([^>]*)class=["']([^"']*\btotalPages\b[^"']*)["']([^>]*)><\/span>/gi, `<span$1class="$2"$3>${ctx.totalPages}</span>`)
    .replace(/<span([^>]*)class=["']([^"']*\bdate\b[^"']*)["']([^>]*)><\/span>/gi, `<span$1class="$2"$3>${ctx.date}</span>`)
    .replace(/<span([^>]*)class=["']([^"']*\btitle\b[^"']*)["']([^>]*)><\/span>/gi, `<span$1class="$2"$3>${ctx.title}</span>`)
    .replace(/<span([^>]*)class=["']([^"']*\burl\b[^"']*)["']([^>]*)><\/span>/gi, `<span$1class="$2"$3>${ctx.url}</span>`);
}

export const HeaderFooterPageLayoutPreview: React.FC<HeaderFooterPageLayoutPreviewProps> = ({
  pageSize,
  customWidth,
  customHeight,
  orientation,
  marginTop,
  marginBottom,
  marginLeft,
  marginRight,
  isMasterEnabled,
  viewMode,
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
  fontSize,
  color,
  rawHeaderHtml,
  rawFooterHtml,
  documentTitle,
  documentUrl,
  hasUnappliedChanges,
  appliedNotice,
  onApplyTemplate,
  onRevertDraft,
  onSlotClick,
}) => {
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [expanded, setExpanded] = useState<boolean>(false);
  const [simulatedPage, setSimulatedPage] = useState<number>(1);
  const totalSimulatedPages = 3;

  const formattedDate = useMemo(() => {
    const now = new Date();
    return now.toLocaleDateString('en-US', {
      month: 'numeric',
      day: 'numeric',
      year: '2-digit',
    });
  }, []);

  const paperMm = useMemo(() => {
    let baseW = 210;
    let baseH = 297;
    if (pageSize === 'Custom') {
      baseW = Math.max(60, parseMmValue(customWidth, 210));
      baseH = Math.max(60, parseMmValue(customHeight, 297));
    } else if (STANDARD_PAPER_MM[pageSize]) {
      [baseW, baseH] = STANDARD_PAPER_MM[pageSize];
    }
    return orientation === 'landscape'
      ? { widthMm: baseH, heightMm: baseW }
      : { widthMm: baseW, heightMm: baseH };
  }, [pageSize, customWidth, customHeight, orientation]);

  // Playwright reserves >= 15mm top/bottom when top/bottom is 0 and headers/footers are active
  const marginsMm = useMemo(() => {
    const rawTop = parseMmValue(marginTop, 10);
    const rawBottom = parseMmValue(marginBottom, 10);
    const rawLeft = parseMmValue(marginLeft, 10);
    const rawRight = parseMmValue(marginRight, 10);

    const effectiveTop = isMasterEnabled && rawTop === 0 ? 15 : rawTop;
    const effectiveBottom = isMasterEnabled && rawBottom === 0 ? 15 : rawBottom;
    const clampedByPlaywright =
      isMasterEnabled && (rawTop === 0 || rawBottom === 0);
    const tightMarginWarning =
      isMasterEnabled &&
      ((rawTop > 0 && rawTop < 12) || (rawBottom > 0 && rawBottom < 12));

    return {
      top: effectiveTop,
      bottom: effectiveBottom,
      left: rawLeft,
      right: rawRight,
      clampedByPlaywright,
      tightMarginWarning,
    };
  }, [marginTop, marginBottom, marginLeft, marginRight, isMasterEnabled]);

  const sheetDims = useMemo(() => {
    const maxW = expanded ? 330 : 212;
    const maxH = expanded ? 320 : 210;
    const ratio = paperMm.widthMm / paperMm.heightMm;
    let widthPx = maxW;
    let heightPx = widthPx / ratio;
    if (heightPx > maxH) {
      heightPx = maxH;
      widthPx = heightPx * ratio;
    }
    const pxPerMm = widthPx / paperMm.widthMm;
    return {
      widthPx: Math.round(widthPx),
      heightPx: Math.round(heightPx),
      pxPerMm,
      topPx: Math.max(18, Math.round(marginsMm.top * pxPerMm)),
      bottomPx: Math.max(18, Math.round(marginsMm.bottom * pxPerMm)),
      leftPx: Math.max(8, Math.round(marginsMm.left * pxPerMm)),
      rightPx: Math.max(8, Math.round(marginsMm.right * pxPerMm)),
      headerPaddingPx: Math.max(8, Math.round(15 * pxPerMm)),
    };
  }, [paperMm, marginsMm, expanded]);

  const tokenContext = useMemo(
    () => ({
      pageNumber: simulatedPage,
      totalPages: totalSimulatedPages,
      title: documentTitle || 'Document Title',
      date: formattedDate,
      url: documentUrl || 'https://studio.local/document',
    }),
    [simulatedPage, documentTitle, formattedDate, documentUrl]
  );

  const previewFontPx = useMemo(() => {
    const basePx = parseFloat(fontSize) || 9;
    const scaleFactor = expanded ? 0.78 : 0.62;
    return Math.max(6, Math.round(basePx * scaleFactor * 10) / 10);
  }, [fontSize, expanded]);

  const resolvedHeader = useMemo(
    () => ({
      left: resolveTokenText(headerLeft, tokenContext),
      center: resolveTokenText(headerCenter, tokenContext),
      right: resolveTokenText(headerRight, tokenContext),
    }),
    [headerLeft, headerCenter, headerRight, tokenContext]
  );

  const resolvedFooter = useMemo(
    () => ({
      left: resolveTokenText(footerLeft, tokenContext),
      center: resolveTokenText(footerCenter, tokenContext),
      right: resolveTokenText(footerRight, tokenContext),
    }),
    [footerLeft, footerCenter, footerRight, tokenContext]
  );

  const resolvedRawHeader = useMemo(
    () => sanitizeAndPopulateRawHtml(rawHeaderHtml, tokenContext),
    [rawHeaderHtml, tokenContext]
  );

  const resolvedRawFooter = useMemo(
    () => sanitizeAndPopulateRawHtml(rawFooterHtml, tokenContext),
    [rawFooterHtml, tokenContext]
  );

  const showHeaderContent =
    isMasterEnabled &&
    (viewMode === 'raw' ? Boolean(resolvedRawHeader.trim()) : headerEnabled);
  const showFooterContent =
    isMasterEnabled &&
    (viewMode === 'raw' ? Boolean(resolvedRawFooter.trim()) : footerEnabled);

  return (
    <div
      data-testid="hf-page-layout-preview"
      className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden shadow-xs dark:shadow-none"
    >
      {/* Preview Toolbar */}
      <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50 dark:bg-slate-950/60">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
              Page Layout Preview
            </span>
          </div>
          <div className="text-[10px] text-slate-600 dark:text-slate-400 font-mono tabular-nums truncate mt-0.5">
            {pageSize} · {orientation === 'landscape' ? 'Landscape' : 'Portrait'} ·{' '}
            <span
              data-testid="hf-draft-status"
              className={
                hasUnappliedChanges ? 'text-amber-700 dark:text-amber-300 font-medium' : 'text-emerald-700 dark:text-emerald-400 font-medium'
              }
            >
              {hasUnappliedChanges ? 'Draft (unapplied)' : 'Synced with template'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Page Simulator Control */}
          <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded p-0.5">
            <button
              type="button"
              data-testid="hf-preview-prev-page"
              onClick={() => setSimulatedPage((p) => Math.max(1, p - 1))}
              disabled={simulatedPage <= 1}
              className="p-0.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 disabled:opacity-35 transition-colors"
              title="Preview previous simulated page"
            >
              <ChevronLeft className="w-3 h-3" />
            </button>
            <span
              data-testid="hf-preview-page-indicator"
              className="px-1.5 text-[10px] font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap"
            >
              P{simulatedPage}/{totalSimulatedPages}
            </span>
            <button
              type="button"
              data-testid="hf-preview-next-page"
              onClick={() => setSimulatedPage((p) => Math.min(totalSimulatedPages, p + 1))}
              disabled={simulatedPage >= totalSimulatedPages}
              className="p-0.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 disabled:opacity-35 transition-colors"
              title="Preview next simulated page"
            >
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            data-testid="hf-preview-guides-btn"
            onClick={() => setShowGuides((v) => !v)}
            className={`px-1.5 py-1 rounded text-[10px] font-medium border flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
              showGuides
                ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-600/20 dark:text-blue-300 dark:border-blue-500/40'
                : 'bg-white text-slate-600 border-slate-300 hover:text-slate-900 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800 dark:hover:text-slate-200'
            }`}
            title="Toggle margin and zone positioning guides"
          >
            <Grid className="w-3 h-3" />
            <span>Guides</span>
          </button>

          <button
            type="button"
            data-testid="hf-preview-expand-btn"
            onClick={() => setExpanded((v) => !v)}
            className="p-1 rounded bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border-slate-300 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200 border dark:border-slate-800 transition-colors shrink-0"
            title={expanded ? 'Compact sheet view' : 'Expand sheet view'}
          >
            {expanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Miniaturized Sheet Canvas */}
      <div className="p-4 bg-slate-100 dark:bg-slate-950/75 flex flex-col items-center justify-center relative">
        <div
          data-testid="hf-layout-sheet"
          style={{
            width: `${sheetDims.widthPx}px`,
            height: `${sheetDims.heightPx}px`,
          }}
          className="relative bg-white text-slate-900 shadow-lg border border-slate-300 overflow-hidden select-none transition-all duration-150"
        >
          {/* Optional Margin Guides Grid Overlay */}
          {showGuides && (
            <>
              {/* Top Margin Boundary Line */}
              <div
                style={{ top: `${sheetDims.topPx}px` }}
                className="absolute inset-x-0 border-t border-dashed border-sky-400/70 pointer-events-none z-10"
              />
              {/* Bottom Margin Boundary Line */}
              <div
                style={{ bottom: `${sheetDims.bottomPx}px` }}
                className="absolute inset-x-0 border-t border-dashed border-sky-400/70 pointer-events-none z-10"
              />
              {/* Left Margin Boundary Line */}
              <div
                style={{ left: `${sheetDims.leftPx}px` }}
                className="absolute inset-y-0 border-l border-dashed border-slate-300/80 pointer-events-none z-10"
              />
              {/* Right Margin Boundary Line */}
              <div
                style={{ right: `${sheetDims.rightPx}px` }}
                className="absolute inset-y-0 border-r border-dashed border-slate-300/80 pointer-events-none z-10"
              />
            </>
          )}

          {/* TOP HEADER MARGIN BAND */}
          <div
            data-testid="hf-preview-header-zone"
            style={{
              height: `${sheetDims.topPx}px`,
              paddingLeft: `${sheetDims.headerPaddingPx}px`,
              paddingRight: `${sheetDims.headerPaddingPx}px`,
              fontSize: `${previewFontPx}px`,
              color,
            }}
            className={`absolute top-0 inset-x-0 flex items-center justify-between transition-colors ${
              showGuides && showHeaderContent ? 'bg-sky-50/60' : ''
            }`}
          >
            {showHeaderContent ? (
              viewMode === 'raw' ? (
                <div
                  data-testid="hf-preview-header-raw"
                  className="w-full overflow-hidden truncate"
                  style={{ fontSize: `${previewFontPx}px`, color }}
                  dangerouslySetInnerHTML={{ __html: resolvedRawHeader }}
                />
              ) : (
                <div
                  style={{
                    borderBottom: headerBorder ? '1px solid rgba(148, 163, 184, 0.5)' : 'none',
                    paddingBottom: headerBorder ? '2px' : '0',
                  }}
                  className="w-full grid grid-cols-3 items-center gap-1"
                >
                  <button
                    type="button"
                    data-testid="hf-preview-header-left"
                    onClick={() => onSlotClick?.('header', 'left')}
                    className={`text-left truncate leading-tight hover:bg-blue-500/10 rounded-xs px-0.5 transition-colors ${
                      showGuides ? 'border border-dashed border-sky-300/60' : ''
                    }`}
                    title="Click to edit Header Left slot"
                  >
                    {resolvedHeader.left || (showGuides ? <span className="opacity-25">Left</span> : null)}
                  </button>
                  <button
                    type="button"
                    data-testid="hf-preview-header-center"
                    onClick={() => onSlotClick?.('header', 'center')}
                    className={`text-center truncate leading-tight hover:bg-blue-500/10 rounded-xs px-0.5 transition-colors ${
                      showGuides ? 'border border-dashed border-sky-300/60' : ''
                    }`}
                    title="Click to edit Header Center slot"
                  >
                    {resolvedHeader.center || (showGuides ? <span className="opacity-25">Center</span> : null)}
                  </button>
                  <button
                    type="button"
                    data-testid="hf-preview-header-right"
                    onClick={() => onSlotClick?.('header', 'right')}
                    className={`text-right truncate leading-tight hover:bg-blue-500/10 rounded-xs px-0.5 transition-colors ${
                      showGuides ? 'border border-dashed border-sky-300/60' : ''
                    }`}
                    title="Click to edit Header Right slot"
                  >
                    {resolvedHeader.right || (showGuides ? <span className="opacity-25">Right</span> : null)}
                  </button>
                </div>
              )
            ) : (
              showGuides && (
                <div className="w-full text-center text-[7px] font-mono text-slate-400">
                  {isMasterEnabled ? 'Header disabled' : 'Header & footer off'}
                </div>
              )
            )}
          </div>

          {/* MINIATURIZED DOCUMENT BODY CONTENT */}
          <div
            style={{
              top: `${sheetDims.topPx}px`,
              bottom: `${sheetDims.bottomPx}px`,
              left: `${sheetDims.leftPx}px`,
              right: `${sheetDims.rightPx}px`,
            }}
            className="absolute overflow-hidden py-2 px-1 flex flex-col justify-between pointer-events-none"
          >
            <div className="space-y-1.5">
              {/* Simulated Document Title Heading */}
              <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-200">
                <div className="text-[7px] font-bold text-slate-700 truncate">
                  {documentTitle || 'Executive Summary'}
                </div>
                <div className="text-[6px] font-mono tabular-nums text-slate-400 shrink-0">
                  Page {simulatedPage}
                </div>
              </div>

              {/* Simulated Body Wireframe Paragraphs */}
              <div className="space-y-1 pt-0.5">
                <div className="h-1 bg-slate-200 rounded-xs w-11/12" />
                <div className="h-1 bg-slate-200 rounded-xs w-full" />
                <div className="h-1 bg-slate-200 rounded-xs w-4/5" />
              </div>

              {/* Simulated Chart / Table Block */}
              <div className="mt-1.5 p-1.5 bg-slate-50 border border-slate-200/80 rounded-xs space-y-1">
                <div className="flex items-center justify-between">
                  <div className="h-1 bg-slate-300 rounded-xs w-1/3" />
                  <div className="h-1 bg-blue-200 rounded-xs w-1/5" />
                </div>
                <div className="grid grid-cols-3 gap-1 pt-0.5">
                  <div className="h-3 bg-slate-200/70 rounded-xs" />
                  <div className="h-3 bg-slate-200/70 rounded-xs" />
                  <div className="h-3 bg-slate-200/70 rounded-xs" />
                </div>
              </div>

              <div className="space-y-1 pt-1">
                <div className="h-1 bg-slate-200 rounded-xs w-full" />
                <div className="h-1 bg-slate-200 rounded-xs w-10/12" />
                <div className="h-1 bg-slate-200 rounded-xs w-3/4" />
              </div>
            </div>

            {showGuides && (
              <div className="text-[6px] font-mono tabular-nums text-slate-300 text-center">
                Body area · {Math.round(paperMm.widthMm - marginsMm.left - marginsMm.right)}×
                {Math.round(paperMm.heightMm - marginsMm.top - marginsMm.bottom)}mm
              </div>
            )}
          </div>

          {/* BOTTOM FOOTER MARGIN BAND */}
          <div
            data-testid="hf-preview-footer-zone"
            style={{
              height: `${sheetDims.bottomPx}px`,
              paddingLeft: `${sheetDims.headerPaddingPx}px`,
              paddingRight: `${sheetDims.headerPaddingPx}px`,
              fontSize: `${previewFontPx}px`,
              color,
            }}
            className={`absolute bottom-0 inset-x-0 flex items-center justify-between transition-colors ${
              showGuides && showFooterContent ? 'bg-sky-50/60' : ''
            }`}
          >
            {showFooterContent ? (
              viewMode === 'raw' ? (
                <div
                  data-testid="hf-preview-footer-raw"
                  className="w-full overflow-hidden truncate"
                  style={{ fontSize: `${previewFontPx}px`, color }}
                  dangerouslySetInnerHTML={{ __html: resolvedRawFooter }}
                />
              ) : (
                <div
                  style={{
                    borderTop: footerBorder ? '1px solid rgba(148, 163, 184, 0.5)' : 'none',
                    paddingTop: footerBorder ? '2px' : '0',
                  }}
                  className="w-full grid grid-cols-3 items-center gap-1"
                >
                  <button
                    type="button"
                    data-testid="hf-preview-footer-left"
                    onClick={() => onSlotClick?.('footer', 'left')}
                    className={`text-left truncate leading-tight hover:bg-blue-500/10 rounded-xs px-0.5 transition-colors ${
                      showGuides ? 'border border-dashed border-sky-300/60' : ''
                    }`}
                    title="Click to edit Footer Left slot"
                  >
                    {resolvedFooter.left || (showGuides ? <span className="opacity-25">Left</span> : null)}
                  </button>
                  <button
                    type="button"
                    data-testid="hf-preview-footer-center"
                    onClick={() => onSlotClick?.('footer', 'center')}
                    className={`text-center truncate leading-tight hover:bg-blue-500/10 rounded-xs px-0.5 transition-colors ${
                      showGuides ? 'border border-dashed border-sky-300/60' : ''
                    }`}
                    title="Click to edit Footer Center slot"
                  >
                    {resolvedFooter.center || (showGuides ? <span className="opacity-25">Center</span> : null)}
                  </button>
                  <button
                    type="button"
                    data-testid="hf-preview-footer-right"
                    onClick={() => onSlotClick?.('footer', 'right')}
                    className={`text-right truncate leading-tight hover:bg-blue-500/10 rounded-xs px-0.5 transition-colors ${
                      showGuides ? 'border border-dashed border-sky-300/60' : ''
                    }`}
                    title="Click to edit Footer Right slot"
                  >
                    {resolvedFooter.right || (showGuides ? <span className="opacity-25">Right</span> : null)}
                  </button>
                </div>
              )
            ) : (
              showGuides && (
                <div className="w-full text-center text-[7px] font-mono text-slate-400">
                  {isMasterEnabled ? 'Footer disabled' : 'Header & footer off'}
                </div>
              )
            )}
          </div>
        </div>

        {/* Margin Readout Strip */}
        <div className="mt-2.5 flex items-center justify-center gap-2 text-[10px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
          <span>Top {marginsMm.top}mm</span>
          <span aria-hidden="true">·</span>
          <span>Bottom {marginsMm.bottom}mm</span>
          <span aria-hidden="true">·</span>
          <span>L/R {marginsMm.left}/{marginsMm.right}mm</span>
          <span aria-hidden="true">·</span>
          <span>{fontSize}</span>
        </div>

        {(marginsMm.clampedByPlaywright || marginsMm.tightMarginWarning) && (
          <div className="mt-2 w-full px-2.5 py-1.5 rounded bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 text-[10px] text-amber-800 dark:text-amber-200 flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>
              {marginsMm.clampedByPlaywright
                ? '0mm top/bottom margin automatically expands to 15mm when headers/footers are active.'
                : 'Top or bottom margin is under 12mm; consider 15mm+ to prevent header/footer overlap.'}
            </span>
          </div>
        )}
      </div>

      {/* Apply to Full Document Template Action Bar */}
      <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between gap-2">
        <div className="text-[10px] min-w-0 truncate">
          {appliedNotice ? (
            <span
              data-testid="hf-applied-notice"
              className="text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1"
            >
              <Check className="w-3 h-3 shrink-0" />
              <span className="truncate">{appliedNotice}</span>
            </span>
          ) : hasUnappliedChanges ? (
            <span className="text-amber-700 dark:text-amber-300 font-medium">
              Previewing pending changes
            </span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              Document template up to date
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasUnappliedChanges && (
            <button
              type="button"
              data-testid="revert-hf-template-btn"
              onClick={onRevertDraft}
              className="px-2 py-1 rounded bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 dark:text-slate-300 text-[10px] font-medium flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
              title="Discard unapplied Header & Footer changes"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Discard</span>
            </button>
          )}
          <button
            type="button"
            data-testid="apply-hf-template-btn"
            onClick={onApplyTemplate}
            disabled={!hasUnappliedChanges && isMasterEnabled}
            className={`px-2.5 py-1 rounded text-[10px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
              hasUnappliedChanges || !isMasterEnabled
                ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm'
                : 'bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed'
            }`}
          >
            <Layers className="w-3 h-3" />
            <span>{hasUnappliedChanges ? 'Apply to Template' : 'Applied'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
