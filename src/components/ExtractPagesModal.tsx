/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  X,
  FileOutput,
  Check,
  Loader2,
  Download,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { ThumbnailPageMetric } from './PdfThumbnailSidebar';
import type { PdfPageMetric } from '../../lib/converter';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ExtractPagesResultData {
  sourceFileName: string;
  sourceTotalPages: number;
  extractedPages: number[];
  rangeLabel: string;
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
    creator?: string;
    producer?: string;
  };
  pageMetrics?: PdfPageMetric[];
  pageTexts?: Array<{ pageNumber: number; text: string }>;
}

interface ExtractPagesModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileName: string;
  totalPages: number;
  initialPage?: number;
  pageMetrics?: (ThumbnailPageMetric | PdfPageMetric)[];
  onExtracted?: (result: ExtractPagesResultData) => void;
  onOpenInViewer?: (result: ExtractPagesResultData) => void;
}

function parseRangeExpr(expr: string, maxPages: number): number[] {
  const result: number[] = [];
  const seen = new Set<number>();
  for (const raw of String(expr || '').split(',')) {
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

function formatPagesToRange(pages: number[]): string {
  if (!pages.length) return '';
  const sorted = Array.from(new Set(pages)).sort((a, b) => a - b);
  const parts: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === prev + 1) {
      prev = sorted[i];
    } else {
      parts.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = sorted[i];
      prev = sorted[i];
    }
  }
  parts.push(start === prev ? `${start}` : `${start}-${prev}`);
  return parts.join(', ');
}

export const ExtractPagesModal: React.FC<ExtractPagesModalProps> = ({
  isOpen,
  onClose,
  fileName,
  totalPages,
  initialPage = 1,
  pageMetrics,
  onExtracted,
  onOpenInViewer,
}) => {
  const safeTotal = Math.max(1, totalPages || 1);
  const clampedInitialPage = Math.min(Math.max(1, initialPage), safeTotal);

  const [selectedPages, setSelectedPages] = useState<number[]>([clampedInitialPage]);
  const [rangeInput, setRangeInput] = useState<string>(String(clampedInitialPage));
  const [rangeStart, setRangeStart] = useState<number>(1);
  const [rangeEnd, setRangeEnd] = useState<number>(safeTotal > 1 ? Math.min(2, safeTotal) : 1);
  const [outputFileName, setOutputFileName] = useState<string>('');
  const [lastClickedPage, setLastClickedPage] = useState<number | null>(null);

  const [renderedCount, setRenderedCount] = useState<number>(0);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [extractResult, setExtractResult] = useState<ExtractPagesResultData | null>(null);

  const canvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});

  // Reset state whenever modal opens or target PDF changes
  useEffect(() => {
    if (!isOpen) return;
    const defaultPages =
      safeTotal > 1
        ? [1, Math.min(2, safeTotal)].filter((v, i, arr) => arr.indexOf(v) === i)
        : [1];
    const defaultStart = 1;
    const defaultEnd = safeTotal > 1 ? Math.min(2, safeTotal) : 1;

    setSelectedPages(defaultPages);
    setRangeInput(formatPagesToRange(defaultPages));
    setRangeStart(defaultStart);
    setRangeEnd(defaultEnd);
    setLastClickedPage(clampedInitialPage);
    setErrorMsg(null);
    setExtractResult(null);

    const baseSlug = fileName
      .replace(/\.pdf$/i, '')
      .replace(/_(reordered|cropped|annotated|extracted(?:_p[0-9-]+)?)_[0-9T-]+Z_[a-f0-9]+$/i, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_');
    setOutputFileName(`${baseSlug}_extracted`);
  }, [isOpen, fileName, safeTotal, clampedInitialPage]);

  // Render live page thumbnails using pdfjs-dist
  useEffect(() => {
    if (!isOpen || !fileName) return;

    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;

    const renderThumbnails = async () => {
      setRenderedCount(0);
      try {
        loadingTask = pdfjsLib.getDocument({
          url: `/api/output/${encodeURIComponent(fileName)}`,
        });
        pdfDoc = await loadingTask.promise;
        if (cancelled) return;

        const numPages = pdfDoc.numPages;
        const targetWidth = 150;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        for (let p = 1; p <= numPages; p++) {
          if (cancelled) break;
          try {
            const page = await pdfDoc.getPage(p);
            if (cancelled) break;

            const unscaled = page.getViewport({ scale: 1 });
            const cssScale = targetWidth / Math.max(unscaled.width, 1);
            const renderViewport = page.getViewport({ scale: cssScale * dpr });
            const displayViewport = page.getViewport({ scale: cssScale });

            const canvas = canvasRefs.current[p];
            if (!canvas) continue;

            canvas.width = Math.max(1, Math.floor(renderViewport.width));
            canvas.height = Math.max(1, Math.floor(renderViewport.height));
            canvas.style.width = `${Math.floor(displayViewport.width)}px`;
            canvas.style.height = `${Math.floor(displayViewport.height)}px`;

            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
            }

            await page.render({ canvas, viewport: renderViewport }).promise;
            page.cleanup();

            if (!cancelled) {
              setRenderedCount((prev) => Math.max(prev, p));
            }
          } catch {
            // Skip page thumbnail error cleanly
          }
        }
      } catch {
        // Ignore document load errors; fallback labels remain visible
      }
    };

    renderThumbnails();

    return () => {
      cancelled = true;
      if (loadingTask) loadingTask.destroy().catch(() => {});
      if (pdfDoc) pdfDoc.cleanup().catch(() => {});
    };
  }, [isOpen, fileName]);

  const selectedSet = useMemo(() => new Set(selectedPages), [selectedPages]);
  const formattedSelection = useMemo(() => formatPagesToRange(selectedPages), [selectedPages]);

  if (!isOpen) return null;

  const updateSelection = (pages: number[], syncInput = true) => {
    const clean = Array.from(new Set(pages))
      .filter((n) => n >= 1 && n <= safeTotal)
      .sort((a, b) => a - b);
    setSelectedPages(clean);
    if (syncInput) {
      setRangeInput(formatPagesToRange(clean));
    }
    setErrorMsg(null);
  };

  const handleRangeInputChange = (val: string) => {
    setRangeInput(val);
    const parsed = parseRangeExpr(val, safeTotal);
    setSelectedPages(parsed);
    setErrorMsg(null);
  };

  const handleApplyStartEndRange = () => {
    const s = Math.min(Math.max(1, Math.floor(Number(rangeStart) || 1)), safeTotal);
    const e = Math.min(Math.max(1, Math.floor(Number(rangeEnd) || 1)), safeTotal);
    const lo = Math.min(s, e);
    const hi = Math.max(s, e);
    setRangeStart(lo);
    setRangeEnd(hi);
    const nextPages: number[] = [];
    for (let p = lo; p <= hi; p++) nextPages.push(p);
    updateSelection(nextPages, true);
  };

  const handlePageCardClick = (pageNum: number, shiftKey: boolean) => {
    if (shiftKey && lastClickedPage !== null) {
      const lo = Math.min(lastClickedPage, pageNum);
      const hi = Math.max(lastClickedPage, pageNum);
      const merged = new Set(selectedPages);
      for (let p = lo; p <= hi; p++) {
        merged.add(p);
      }
      updateSelection(Array.from(merged), true);
    } else {
      const exists = selectedSet.has(pageNum);
      const next = exists
        ? selectedPages.filter((p) => p !== pageNum)
        : [...selectedPages, pageNum];
      updateSelection(next, true);
    }
    setLastClickedPage(pageNum);
  };

  const handleExecuteExtract = async () => {
    setErrorMsg(null);
    if (selectedPages.length === 0) {
      setErrorMsg(`Please select at least one page (1–${safeTotal}) to extract.`);
      return;
    }

    setIsExtracting(true);
    try {
      const res = await fetch('/api/extract-pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName,
          pageNumbers: selectedPages,
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to extract pages to new PDF');
      }
      setExtractResult(data);
      if (onExtracted) {
        onExtracted(data);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to extract pages');
    } finally {
      setIsExtracting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="extract-pages-modal-title"
      data-testid="extract-pages-modal"
      className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 dark:bg-blue-600/20 dark:border-blue-500/40 dark:text-blue-400 flex items-center justify-center shrink-0">
              <FileOutput className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="extract-pages-modal-title"
                className="text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Page Extraction
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate tabular-nums">
                <span className="font-mono">{fileName}</span>
                <span aria-hidden="true"> · </span>
                <span>
                  {safeTotal} {safeTotal === 1 ? 'page' : 'pages'} total
                </span>
                <span aria-hidden="true"> · </span>
                <span>Select a page range or individual pages to create a new PDF</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-extract-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition shrink-0"
            aria-label="Close page extraction modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Page Range & Output Controls */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            {/* Start / End Range Picker */}
            <div className="md:col-span-4">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                From / To Range
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={safeTotal}
                  data-testid="extract-start-page-input"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(Number(e.target.value))}
                  aria-label="Start page number"
                  className="w-16 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
                <span className="text-slate-400 text-xs">to</span>
                <input
                  type="number"
                  min={1}
                  max={safeTotal}
                  data-testid="extract-end-page-input"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(Number(e.target.value))}
                  aria-label="End page number"
                  className="w-16 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  data-testid="extract-apply-range-btn"
                  onClick={handleApplyStartEndRange}
                  className="px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-medium whitespace-nowrap shrink-0 transition"
                >
                  Apply Range
                </button>
              </div>
            </div>

            {/* Custom Range Expression Input */}
            <div className="md:col-span-4">
              <label
                htmlFor="extract-range-expr"
                className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                Pages or Ranges (e.g. 1-3, 5)
              </label>
              <input
                id="extract-range-expr"
                type="text"
                data-testid="extract-range-input"
                value={rangeInput}
                onChange={(e) => handleRangeInputChange(e.target.value)}
                placeholder={`1-${safeTotal}`}
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Output PDF Filename */}
            <div className="md:col-span-4">
              <label
                htmlFor="extract-output-name"
                className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1"
              >
                New PDF File Name
              </label>
              <div className="flex items-center">
                <input
                  id="extract-output-name"
                  type="text"
                  data-testid="extract-output-name-input"
                  value={outputFileName}
                  onChange={(e) => setOutputFileName(e.target.value)}
                  placeholder="extracted_document"
                  className="flex-1 min-w-0 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-l-md px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
                <span className="px-2 py-1.5 bg-slate-100 dark:bg-slate-800 border border-l-0 border-slate-300 dark:border-slate-700 rounded-r-md text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  .pdf
                </span>
              </div>
            </div>
          </div>

          {/* Quick Selection Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">Quick select:</span>
              <button
                type="button"
                data-testid="extract-preset-all"
                onClick={() => updateSelection(Array.from({ length: safeTotal }, (_, i) => i + 1))}
                className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-medium whitespace-nowrap shrink-0 transition"
              >
                All ({safeTotal})
              </button>
              <button
                type="button"
                data-testid="extract-preset-current"
                onClick={() => updateSelection([clampedInitialPage])}
                className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-medium whitespace-nowrap shrink-0 tabular-nums transition"
              >
                Current (P{clampedInitialPage})
              </button>
              {safeTotal > 1 && (
                <>
                  <button
                    type="button"
                    data-testid="extract-preset-first-half"
                    onClick={() => {
                      const mid = Math.ceil(safeTotal / 2);
                      updateSelection(Array.from({ length: mid }, (_, i) => i + 1));
                    }}
                    className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-medium whitespace-nowrap shrink-0 tabular-nums transition"
                  >
                    First Half (1-{Math.ceil(safeTotal / 2)})
                  </button>
                  <button
                    type="button"
                    data-testid="extract-preset-second-half"
                    onClick={() => {
                      const start = Math.ceil(safeTotal / 2) + 1;
                      const count = Math.max(0, safeTotal - start + 1);
                      updateSelection(Array.from({ length: count }, (_, i) => start + i));
                    }}
                    className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-medium whitespace-nowrap shrink-0 tabular-nums transition"
                  >
                    Second Half ({Math.ceil(safeTotal / 2) + 1}-{safeTotal})
                  </button>
                  <button
                    type="button"
                    data-testid="extract-preset-odd"
                    onClick={() =>
                      updateSelection(
                        Array.from({ length: safeTotal }, (_, i) => i + 1).filter((n) => n % 2 === 1)
                      )
                    }
                    className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-medium whitespace-nowrap shrink-0 transition"
                  >
                    Odd Pages
                  </button>
                  <button
                    type="button"
                    data-testid="extract-preset-even"
                    onClick={() =>
                      updateSelection(
                        Array.from({ length: safeTotal }, (_, i) => i + 1).filter((n) => n % 2 === 0)
                      )
                    }
                    className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-medium whitespace-nowrap shrink-0 transition"
                  >
                    Even Pages
                  </button>
                </>
              )}
              <button
                type="button"
                data-testid="extract-preset-clear"
                disabled={selectedPages.length === 0}
                onClick={() => updateSelection([])}
                className="px-2 py-1 rounded bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-800 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-40 transition"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Click thumbnails or Shift+Click to select a range
            </span>
          </div>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div
            data-testid="extract-error-banner"
            className="px-5 py-2.5 bg-rose-50 dark:bg-rose-950/50 border-b border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Success Result Banner */}
        {extractResult && (
          <div
            data-testid="extract-success-banner"
            className="px-5 py-3 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-700/50 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-start gap-2.5 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="font-semibold text-emerald-900 dark:text-emerald-200">
                  Created new PDF from pages {extractResult.rangeLabel}
                </div>
                <div className="text-[11px] text-emerald-800 dark:text-emerald-300/90 font-mono tabular-nums truncate mt-0.5">
                  {extractResult.fileName} · {extractResult.pages}{' '}
                  {extractResult.pages === 1 ? 'page' : 'pages'} ·{' '}
                  {(extractResult.fileSize / 1024).toFixed(1)} KB
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={extractResult.downloadUrl}
                download={extractResult.fileName}
                data-testid="extract-download-link"
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 font-medium flex items-center gap-1.5 whitespace-nowrap transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </a>
              {onOpenInViewer && (
                <button
                  type="button"
                  data-testid="extract-open-viewer-btn"
                  onClick={() => {
                    onOpenInViewer(extractResult);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 shadow-sm whitespace-nowrap transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open in PDF Viewer</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Interactive Thumbnail Selection Grid */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-100 dark:bg-slate-950">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {Array.from({ length: safeTotal }, (_, i) => i + 1).map((pageNum) => {
              const isSelected = selectedSet.has(pageNum);
              const metric = pageMetrics?.find((m) => m.pageNumber === pageNum);

              return (
                <button
                  key={pageNum}
                  type="button"
                  data-testid={`extract-page-card-${pageNum}`}
                  aria-pressed={isSelected}
                  onClick={(e) => handlePageCardClick(pageNum, e.shiftKey)}
                  className={`group text-left flex flex-col p-2.5 rounded-xl border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/35 border-blue-500 ring-2 ring-blue-500/40 dark:ring-blue-400/30 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500/60 opacity-85 hover:opacity-100'
                  }`}
                >
                  {/* Card Top Bar */}
                  <div className="flex items-center justify-between w-full mb-2 text-xs">
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        isSelected
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      Page {pageNum}
                    </span>
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border transition ${
                        isSelected
                          ? 'bg-blue-600 border-blue-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-transparent group-hover:border-blue-400'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                  </div>

                  {/* Page Thumbnail Preview Canvas (always white paper) */}
                  <div className="relative w-full flex items-center justify-center bg-white rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700/70 min-h-[140px] shadow-xs">
                    <canvas
                      ref={(el) => {
                        canvasRefs.current[pageNum] = el;
                      }}
                      className="block max-w-full h-auto"
                    />
                    {renderedCount < pageNum && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-100/80 dark:bg-slate-900/60">
                        <Loader2 className="w-4 h-4 text-slate-500 dark:text-slate-400 animate-spin" />
                      </div>
                    )}
                  </div>

                  {/* Card Footer Metadata */}
                  <div className="mt-2 flex items-center justify-between w-full text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    <span>{metric ? metric.paperName : 'Page'}</span>
                    {metric && (
                      <span>
                        {metric.widthMm}×{metric.heightMm}mm
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-slate-600 dark:text-slate-400 tabular-nums">
            {selectedPages.length > 0 ? (
              <span>
                <strong className="text-slate-900 dark:text-slate-100">
                  {selectedPages.length} of {safeTotal}
                </strong>{' '}
                {selectedPages.length === 1 ? 'page' : 'pages'} selected
                <span aria-hidden="true"> · </span>
                <span className="font-mono text-blue-700 dark:text-blue-300 font-medium">
                  Pages {formattedSelection}
                </span>
              </span>
            ) : (
              <span className="text-amber-700 dark:text-amber-400">
                No pages selected — enter a range or click thumbnails above
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium whitespace-nowrap transition"
            >
              {extractResult ? 'Done' : 'Cancel'}
            </button>
            <button
              type="button"
              data-testid="execute-extract-pages-btn"
              disabled={selectedPages.length === 0 || isExtracting}
              onClick={handleExecuteExtract}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-semibold whitespace-nowrap transition ${
                selectedPages.length > 0 && !isExtracting
                  ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/20'
                  : 'bg-slate-200 text-slate-400 border border-slate-300 dark:bg-slate-800 dark:text-slate-500 dark:border-slate-700 cursor-not-allowed'
              }`}
            >
              {isExtracting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Extracting Pages...</span>
                </>
              ) : (
                <>
                  <FileOutput className="w-3.5 h-3.5" />
                  <span className="tabular-nums">
                    Create Extracted PDF ({selectedPages.length})
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
