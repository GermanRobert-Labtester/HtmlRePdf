import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  Loader2,
  AlertCircle,
  Search,
  ArrowUpDown,
  GripVertical,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Check,
  LayoutGrid,
  Rows3,
} from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ThumbnailPageMetric {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  widthMm: number;
  heightMm: number;
  paperName: string;
  rotation: number;
  orientation: 'portrait' | 'landscape';
}

export interface ThumbnailPageText {
  pageNumber: number;
  text: string;
}

interface PdfThumbnailSidebarProps {
  fileName: string;
  totalPages: number;
  selectedPageNumber: number;
  onSelectPage: (pageNumber: number) => void;
  pageMetrics?: ThumbnailPageMetric[];
  pageTexts?: ThumbnailPageText[];
  searchKeyword?: string;
  onReorderPages?: (newPageOrder: number[]) => Promise<void>;
  isReordering?: boolean;
}

function countOccurrences(text: string, term: string): number {
  if (!term) return 0;
  const lowerText = text.toLowerCase();
  const lowerTerm = term.toLowerCase();
  let count = 0;
  let pos = 0;
  while ((pos = lowerText.indexOf(lowerTerm, pos)) !== -1) {
    count++;
    pos += lowerTerm.length || 1;
  }
  return count;
}

export const PdfThumbnailSidebar: React.FC<PdfThumbnailSidebarProps> = ({
  fileName,
  totalPages,
  selectedPageNumber,
  onSelectPage,
  pageMetrics,
  pageTexts,
  searchKeyword = '',
  onReorderPages,
  isReordering = false,
}) => {
  const [renderedCount, setRenderedCount] = useState<number>(0);
  const [pageCount, setPageCount] = useState<number>(totalPages);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Drag-and-drop Reordering state
  const [isReorderMode, setIsReorderMode] = useState<boolean>(false);
  const [layoutCols, setLayoutCols] = useState<1 | 2>(1);
  const [quickJumpInput, setQuickJumpInput] = useState<string>(String(selectedPageNumber));
  const [pageOrder, setPageOrder] = useState<number[]>(() =>
    Array.from({ length: totalPages || 1 }, (_, i) => i + 1)
  );
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  const [reorderStatusNotice, setReorderStatusNotice] = useState<string | null>(null);

  const canvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});
  const itemRefs = useRef<Record<number, HTMLButtonElement | HTMLDivElement | null>>({});

  useEffect(() => {
    setPageCount(totalPages);
    setPageOrder(Array.from({ length: totalPages || 1 }, (_, i) => i + 1));
  }, [totalPages, fileName]);

  // Render PDF thumbnails via pdfjs-dist when fileName changes
  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
    const activeRenderTasks: Array<{ cancel: () => void }> = [];

    const renderThumbnails = async () => {
      setLoading(true);
      setLoadError(null);
      setRenderedCount(0);

      try {
        loadingTask = pdfjsLib.getDocument({
          url: `/api/output/${encodeURIComponent(fileName)}`,
        });
        pdfDoc = await loadingTask.promise;
        if (cancelled) {
          await pdfDoc.cleanup().catch(() => {});
          return;
        }

        const numPages = pdfDoc.numPages;
        setPageCount(numPages);
        setLoading(false);

        const targetWidth = 148;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
          if (cancelled) break;

          try {
            const page = await pdfDoc.getPage(pageNum);
            if (cancelled) break;

            const unscaledViewport = page.getViewport({ scale: 1 });
            const cssScale = targetWidth / Math.max(unscaledViewport.width, 1);
            const renderViewport = page.getViewport({ scale: cssScale * dpr });
            const displayViewport = page.getViewport({ scale: cssScale });

            const canvas = canvasRefs.current[pageNum];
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

            const renderTask = page.render({
              canvas,
              viewport: renderViewport,
            });
            activeRenderTasks.push(renderTask);
            await renderTask.promise;

            page.cleanup();
            if (!cancelled) {
              setRenderedCount((prev) => Math.max(prev, pageNum));
            }
          } catch (pageErr: any) {
            if (pageErr?.name === 'RenderingCancelledException' || cancelled) {
              break;
            }
            console.warn(`[Thumbnails] Failed rendering page ${pageNum}:`, pageErr);
          }
        }
      } catch (err: any) {
        if (!cancelled) {
          console.error('[Thumbnails] Error loading PDF thumbnails:', err);
          setLoadError(err?.message || 'Unable to render page thumbnails');
          setLoading(false);
        }
      }
    };

    renderThumbnails();

    return () => {
      cancelled = true;
      for (const task of activeRenderTasks) {
        try {
          task.cancel();
        } catch {
          // ignore
        }
      }
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
      if (pdfDoc) {
        pdfDoc.cleanup().catch(() => {});
      }
    };
  }, [fileName, totalPages]);

  // Smoothly keep the selected page thumbnail visible in sidebar
  useEffect(() => {
    setQuickJumpInput(String(selectedPageNumber));
    const el = itemRefs.current[selectedPageNumber];
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [selectedPageNumber]);

  const isOrderChanged = pageOrder.some((p, i) => p !== i + 1);

  const movePage = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= pageOrder.length ||
      toIndex >= pageOrder.length
    ) {
      return;
    }
    const newOrder = [...pageOrder];
    const [moved] = newOrder.splice(fromIndex, 1);
    newOrder.splice(toIndex, 0, moved);
    setPageOrder(newOrder);
  };

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dropTargetIndex !== index) {
      setDropTargetIndex(index);
    }
  };

  const handleDragLeave = (index: number) => {
    if (dropTargetIndex === index) {
      setDropTargetIndex(null);
    }
  };

  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();
    if (draggedIndex !== null && draggedIndex !== targetIndex) {
      movePage(draggedIndex, targetIndex);
    }
    setDraggedIndex(null);
    setDropTargetIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDropTargetIndex(null);
  };

  const handleResetOrder = () => {
    setPageOrder(Array.from({ length: totalPages || pageCount }, (_, i) => i + 1));
    setReorderStatusNotice(null);
  };

  const handleApplyOrder = async () => {
    if (!onReorderPages) return;
    try {
      setReorderStatusNotice(null);
      await onReorderPages(pageOrder);
      setReorderStatusNotice('Page order updated successfully!');
      setTimeout(() => setReorderStatusNotice(null), 3000);
    } catch (err: any) {
      setReorderStatusNotice(`Failed: ${err.message || 'Error reordering'}`);
    }
  };

  const trimmedTerm = searchKeyword.trim();

  return (
    <aside
      aria-label="PDF Page Thumbnails"
      data-testid="page-thumbnails-sidebar"
      className={`${
        layoutCols === 2 ? 'w-64' : 'w-56'
      } shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col overflow-hidden select-none transition-all duration-150`}
    >
      <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800/90 bg-white dark:bg-slate-900/70 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="tabular-nums">Page Thumbnails ({pageCount})</span>
          {isReorderMode && (
            <span className="text-[9px] text-indigo-600 dark:text-indigo-300 font-mono lowercase font-bold">
              · reorder
            </span>
          )}
        </span>
        <div className="flex items-center gap-1">
          {/* 1-Col List vs 2-Col Grid Toggle */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-950 rounded p-0.5 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              data-testid="thumbnails-layout-list"
              onClick={() => setLayoutCols(1)}
              className={`p-0.5 rounded transition ${
                layoutCols === 1 ? 'bg-white shadow-xs text-blue-600 dark:bg-slate-800 dark:text-blue-400' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
              title="Single-column list view"
            >
              <Rows3 className="w-3 h-3" />
            </button>
            <button
              type="button"
              data-testid="thumbnails-layout-grid"
              onClick={() => setLayoutCols(2)}
              className={`p-0.5 rounded transition ${
                layoutCols === 2 ? 'bg-white shadow-xs text-blue-600 dark:bg-slate-800 dark:text-blue-400' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
              title="Two-column compact grid view"
            >
              <LayoutGrid className="w-3 h-3" />
            </button>
          </div>

          {totalPages > 1 && onReorderPages && (
            <button
              type="button"
              data-testid="toggle-reorder-sidebar-btn"
              onClick={() => setIsReorderMode(!isReorderMode)}
              className={`px-1.5 py-0.5 rounded text-[10px] flex items-center gap-1 font-sans transition ${
                isReorderMode
                  ? 'bg-indigo-600 text-white font-bold shadow-sm shadow-indigo-500/40'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:border-transparent dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300'
              }`}
              title={isReorderMode ? 'Close Reorder Mode' : 'Reorder Pages via Drag & Drop'}
            >
              <ArrowUpDown className={`w-3 h-3 ${isReorderMode ? 'text-indigo-200' : 'text-indigo-600 dark:text-indigo-300'}`} />
              <span>{isReorderMode ? 'Done' : 'Order'}</span>
            </button>
          )}
          {loading && <Loader2 className="w-3 h-3 text-blue-600 dark:text-blue-400 animate-spin" />}
        </div>
      </div>

      {/* Quick Jump-to-Page Navigation Bar */}
      <div className="px-2.5 py-1.5 border-b border-slate-200 dark:border-slate-800/80 bg-slate-100/70 dark:bg-slate-900/40 flex items-center justify-between gap-1.5 text-[11px]">
        <span className="text-slate-600 dark:text-slate-400 font-medium text-[10px]">Jump to page:</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid="thumbnail-prev-page-btn"
            disabled={selectedPageNumber <= 1}
            onClick={() => onSelectPage(Math.max(1, selectedPageNumber - 1))}
            className="p-1 rounded bg-white hover:bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-900 dark:hover:bg-slate-800 disabled:opacity-35 dark:text-slate-300 border dark:border-slate-800"
            title="Previous page"
          >
            <ChevronLeft className="w-3 h-3" />
          </button>
          <input
            type="number"
            min={1}
            max={Math.max(1, pageCount)}
            data-testid="thumbnail-jump-input"
            value={quickJumpInput}
            onChange={(e) => {
              setQuickJumpInput(e.target.value);
              const parsed = parseInt(e.target.value, 10);
              if (!isNaN(parsed) && parsed >= 1 && parsed <= pageCount) {
                onSelectPage(parsed);
              }
            }}
            className="w-11 text-center py-0.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded font-mono tabular-nums text-[11px] text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
          />
          <span className="text-[10px] font-mono tabular-nums text-slate-500">/ {pageCount}</span>
          <button
            type="button"
            data-testid="thumbnail-next-page-btn"
            disabled={selectedPageNumber >= pageCount}
            onClick={() => onSelectPage(Math.min(pageCount, selectedPageNumber + 1))}
            className="p-1 rounded bg-white hover:bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-900 dark:hover:bg-slate-800 disabled:opacity-35 dark:text-slate-300 border dark:border-slate-800"
            title="Next page"
          >
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Reorder Mode Guidance & Action Toolbar */}
      {isReorderMode && (
        <div className="p-2.5 border-b border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/70 dark:bg-indigo-950/30 text-xs space-y-2">
          <div className="flex items-center justify-between text-[11px] text-indigo-800 dark:text-indigo-200">
            <span className="font-semibold flex items-center gap-1 text-indigo-700 dark:text-indigo-300">
              <GripVertical className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Drag & Drop Pages
            </span>
            {isOrderChanged ? (
              <span className="text-[9px] bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 border dark:border-amber-500/40 px-1.5 py-0.2 rounded font-mono font-bold">
                Modified
              </span>
            ) : (
              <span className="text-[9px] text-slate-500 dark:text-slate-400 font-mono">Original</span>
            )}
          </div>
          <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-snug">
            Drag cards or use <span className="text-slate-800 dark:text-slate-300 font-semibold">↑ ↓</span> buttons to rearrange pages before final export.
          </p>

          <div className="flex items-center gap-1.5 pt-0.5">
            <button
              type="button"
              data-testid="apply-page-order-btn"
              disabled={!isOrderChanged || isReordering}
              onClick={handleApplyOrder}
              className={`flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded text-[11px] font-semibold transition ${
                isOrderChanged && !isReordering
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/40 ring-1 ring-indigo-400'
                  : 'bg-slate-200 text-slate-400 border-slate-300 dark:bg-slate-800/80 dark:text-slate-500 cursor-not-allowed border dark:border-slate-700/50'
              }`}
            >
              {isReordering ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin text-white" />
                  <span>Applying...</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Apply New Order</span>
                </>
              )}
            </button>
            <button
              type="button"
              data-testid="reset-page-order-btn"
              disabled={!isOrderChanged || isReordering}
              onClick={handleResetOrder}
              className="p-1.5 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 dark:border-transparent dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 disabled:opacity-40 transition"
              title="Reset to original order"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
          {reorderStatusNotice && (
            <div className="text-[10px] text-emerald-700 dark:text-emerald-300 font-medium text-center bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded py-0.5 px-1">
              {reorderStatusNotice}
            </div>
          )}
        </div>
      )}

      {loadError ? (
        <div className="p-3 text-[11px] text-rose-700 dark:text-rose-300 flex flex-col items-center text-center gap-1.5">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          <span>{loadError}</span>
        </div>
      ) : (
        <div
          className={`flex-1 overflow-y-auto p-2.5 ${
            layoutCols === 2 ? 'grid grid-cols-2 gap-2 content-start' : 'space-y-2.5'
          }`}
        >
          {pageOrder.map((pageNum, orderIdx) => {
            const isSelected = selectedPageNumber === pageNum;
            const metric = pageMetrics?.find((m) => m.pageNumber === pageNum);
            const pageText = pageTexts?.find((pt) => pt.pageNumber === pageNum)?.text || '';
            const firstLineSnippet = pageText
              .split('\n')
              .map((l) => l.trim())
              .find((l) => l.length > 2)
              ?.slice(0, 32);
            const matchCount = trimmedTerm ? countOccurrences(pageText, trimmedTerm) : 0;
            const isRendered = renderedCount >= pageNum;
            const isBeingDragged = draggedIndex === orderIdx;
            const isDropTarget = dropTargetIndex === orderIdx;
            const hasMoved = pageNum !== orderIdx + 1;

            return (
              <div
                key={pageNum}
                role="button"
                tabIndex={0}
                data-testid={`page-thumbnail-${pageNum}`}
                aria-label={`Jump to Page ${orderIdx + 1}`}
                aria-current={isSelected ? 'page' : undefined}
                ref={(el) => {
                  itemRefs.current[pageNum] = el;
                }}
                draggable={isReorderMode}
                onDragStart={(e) => handleDragStart(e, orderIdx)}
                onDragOver={(e) => handleDragOver(e, orderIdx)}
                onDragLeave={() => handleDragLeave(orderIdx)}
                onDrop={(e) => handleDrop(e, orderIdx)}
                onDragEnd={handleDragEnd}
                onClick={() => onSelectPage(pageNum)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPage(pageNum);
                  }
                }}
                className={`w-full group relative flex flex-col p-2 rounded-lg border transition text-left cursor-pointer ${
                  isBeingDragged
                    ? 'opacity-40 border-dashed border-indigo-400 bg-indigo-50 dark:bg-indigo-950/20'
                    : isDropTarget
                    ? 'ring-2 ring-indigo-500 dark:ring-indigo-400 border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 scale-[1.02]'
                    : isSelected
                    ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500/40 shadow-sm dark:bg-blue-950/50 dark:ring-blue-500/60 dark:shadow-lg dark:shadow-blue-950/40'
                    : matchCount > 0
                    ? 'bg-amber-50 border-amber-300 hover:border-amber-400 dark:bg-amber-950/20 dark:border-amber-500/50 dark:hover:border-amber-400 dark:hover:bg-amber-950/30'
                    : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:bg-slate-900/60 dark:border-slate-800 dark:hover:border-slate-600 dark:hover:bg-slate-900'
                }`}
                title={
                  metric
                    ? `Click to jump to Page ${orderIdx + 1} (${metric.paperName})`
                    : `Click to jump to Page ${orderIdx + 1}`
                }
              >
                {/* Reorder handle bar */}
                {isReorderMode && (
                  <div
                    className="w-full flex items-center justify-between pb-1.5 mb-1 border-b border-slate-200 dark:border-slate-800 text-[10px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-1 font-mono tabular-nums">
                      <GripVertical className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 cursor-grab active:cursor-grabbing" />
                      <span className="font-bold text-indigo-700 dark:text-indigo-300">Slot #{orderIdx + 1}</span>
                      {hasMoved && (
                        <span className="text-[9px] bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 px-1 py-0.2 rounded font-mono">
                          orig P{pageNum}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        data-testid={`move-page-up-${orderIdx + 1}`}
                        disabled={orderIdx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          movePage(orderIdx, orderIdx - 1);
                        }}
                        className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white disabled:opacity-20 disabled:hover:bg-transparent"
                        title="Move Up"
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        data-testid={`move-page-down-${orderIdx + 1}`}
                        disabled={orderIdx === pageOrder.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          movePage(orderIdx, orderIdx + 1);
                        }}
                        className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white disabled:opacity-20 disabled:hover:bg-transparent"
                        title="Move Down"
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="relative w-full flex items-center justify-center bg-white rounded overflow-hidden shadow-md border border-slate-300 dark:border-slate-700/60 min-h-[120px]">
                  <canvas
                    ref={(el) => {
                      canvasRefs.current[pageNum] = el;
                    }}
                    className="block max-w-full h-auto"
                  />
                  {!isRendered && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-100/80 dark:bg-slate-900/70">
                      <Loader2 className="w-4 h-4 text-slate-500 dark:text-slate-400 animate-spin" />
                    </div>
                  )}
                  {matchCount > 0 && (
                    <span className="absolute top-1 right-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-mono tabular-nums font-bold text-[9px] shadow">
                      <Search className="w-2.5 h-2.5" />
                      {matchCount}×
                    </span>
                  )}
                  {isReorderMode && (
                    <span className="absolute bottom-1 left-1 bg-slate-900/85 backdrop-blur-sm text-white font-mono tabular-nums text-[9px] px-1.5 py-0.5 rounded border border-slate-700 shadow">
                      Pos: {orderIdx + 1}
                    </span>
                  )}
                </div>

                <div className="w-full flex items-center justify-between mt-1.5 px-0.5">
                  <span
                    className={`text-[11px] font-mono tabular-nums font-semibold ${
                      isSelected ? 'text-blue-700 dark:text-blue-300' : 'text-slate-700 group-hover:text-slate-950 dark:text-slate-300 dark:group-hover:text-white'
                    }`}
                  >
                    Page {orderIdx + 1}
                    {!isReorderMode && hasMoved && (
                      <span className="ml-1 text-[9px] text-amber-700 dark:text-amber-400 font-normal">
                        (orig {pageNum})
                      </span>
                    )}
                  </span>
                  {metric && layoutCols === 1 && (
                    <span
                      className={`text-[9px] font-mono ${
                        isSelected ? 'text-blue-700 dark:text-blue-200' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {metric.paperName}
                    </span>
                  )}
                </div>
                {firstLineSnippet && layoutCols === 1 && (
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5 px-0.5">
                    {firstLineSnippet}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
};
