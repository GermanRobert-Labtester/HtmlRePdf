import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  X,
  ArrowUpDown,
  GripVertical,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Check,
  Loader2,
  FileText,
  ArrowLeftRight,
} from 'lucide-react';
import { ThumbnailPageMetric } from './PdfThumbnailSidebar';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface ReorderPagesModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileName: string;
  totalPages: number;
  pageMetrics?: ThumbnailPageMetric[];
  onApplyReorder: (newPageOrder: number[]) => Promise<void>;
  isApplying?: boolean;
}

export const ReorderPagesModal: React.FC<ReorderPagesModalProps> = ({
  isOpen,
  onClose,
  fileName,
  totalPages,
  pageMetrics,
  onApplyReorder,
  isApplying = false,
}) => {
  const [pageOrder, setPageOrder] = useState<number[]>(() =>
    Array.from({ length: totalPages || 1 }, (_, i) => i + 1)
  );
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [renderedCount, setRenderedCount] = useState<number>(0);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  const canvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});

  useEffect(() => {
    if (isOpen) {
      setPageOrder(Array.from({ length: totalPages || 1 }, (_, i) => i + 1));
      setErrorNotice(null);
    }
  }, [isOpen, totalPages, fileName]);

  // Render thumbnails
  useEffect(() => {
    if (!isOpen || !fileName) return;

    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;

    const render = async () => {
      setLoading(true);
      setRenderedCount(0);
      try {
        loadingTask = pdfjsLib.getDocument({
          url: `/api/output/${encodeURIComponent(fileName)}`,
        });
        pdfDoc = await loadingTask.promise;
        if (cancelled) return;

        const numPages = pdfDoc.numPages;
        const targetWidth = 160;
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
            // ignore
          }
        }
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    render();

    return () => {
      cancelled = true;
      if (loadingTask) loadingTask.destroy().catch(() => {});
      if (pdfDoc) pdfDoc.cleanup().catch(() => {});
    };
  }, [isOpen, fileName]);

  if (!isOpen) return null;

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

  const handleReverseOrder = () => {
    setPageOrder([...pageOrder].reverse());
  };

  const handleReset = () => {
    setPageOrder(Array.from({ length: totalPages }, (_, i) => i + 1));
  };

  const handleApply = async () => {
    try {
      setErrorNotice(null);
      await onApplyReorder(pageOrder);
      onClose();
    } catch (err: any) {
      setErrorNotice(err.message || 'Failed to reorder PDF pages');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reorder-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/40">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-600/20 border dark:border-indigo-500/40 flex items-center justify-center dark:text-indigo-400">
              <ArrowUpDown className="w-5 h-5" />
            </div>
            <div>
              <h2 id="reorder-modal-title" className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <span>Page Re-arranger</span>
                <span className="text-[10px] font-mono tabular-nums px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 border dark:border-slate-700">
                  {totalPages} pages
                </span>
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Drag and drop thumbnails to rearrange page order before final export
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-5 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
            <span>Current sequence:</span>
            <span className="text-indigo-700 bg-indigo-50 border-indigo-200 dark:text-indigo-300 font-bold dark:bg-indigo-950/50 border dark:border-indigo-800/60 px-2 py-0.5 rounded tabular-nums">
              {pageOrder.join(' → ')}
            </span>
            {isOrderChanged && (
              <span className="text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 text-[10px] font-semibold dark:bg-amber-500/10 px-1.5 py-0.5 rounded border dark:border-amber-500/30">
                Changed
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleReverseOrder}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 rounded text-xs flex items-center gap-1 border dark:border-slate-700 transition"
              title="Reverse the entire page order"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Invert Order</span>
            </button>
            <button
              type="button"
              disabled={!isOrderChanged}
              onClick={handleReset}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 rounded text-xs flex items-center gap-1 border dark:border-slate-700 transition disabled:opacity-40"
              title="Reset to original order"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {errorNotice && (
          <div className="px-5 py-2 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 dark:border-rose-900/60 text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
            <span>{errorNotice}</span>
          </div>
        )}

        {/* Grid of Pages */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-100 dark:bg-slate-950">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {pageOrder.map((pageNum, orderIdx) => {
              const isBeingDragged = draggedIndex === orderIdx;
              const isDropTarget = dropTargetIndex === orderIdx;
              const hasMoved = pageNum !== orderIdx + 1;
              const metric = pageMetrics?.find((m) => m.pageNumber === pageNum);

              return (
                <div
                  key={pageNum}
                  draggable
                  onDragStart={(e) => handleDragStart(e, orderIdx)}
                  onDragOver={(e) => handleDragOver(e, orderIdx)}
                  onDragLeave={() => handleDragLeave(orderIdx)}
                  onDrop={(e) => handleDrop(e, orderIdx)}
                  onDragEnd={handleDragEnd}
                  className={`group relative flex flex-col p-2.5 rounded-xl border transition cursor-grab active:cursor-grabbing select-none ${
                    isBeingDragged
                      ? 'opacity-30 border-dashed border-indigo-400 bg-indigo-50 dark:bg-indigo-950/20'
                      : isDropTarget
                      ? 'ring-2 ring-indigo-500 dark:ring-indigo-400 border-indigo-500 bg-indigo-50 dark:bg-indigo-950/70 scale-[1.03]'
                      : 'bg-white border-slate-200 hover:border-indigo-400 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:hover:border-indigo-500/60 dark:hover:bg-slate-800/80 shadow-xs dark:shadow-none'
                  }`}
                >
                  {/* Top card bar with Position + Drag grip + Move buttons */}
                  <div className="flex items-center justify-between mb-2 text-xs">
                    <div className="flex items-center gap-1.5 font-mono tabular-nums">
                      <GripVertical className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400" />
                      <span className="font-bold bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-600/30 dark:text-indigo-300 px-1.5 py-0.5 rounded text-[11px] border dark:border-indigo-500/30">
                        Page {orderIdx + 1}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        disabled={orderIdx === 0}
                        onClick={() => movePage(orderIdx, orderIdx - 1)}
                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white disabled:opacity-20"
                        title="Move Left"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={orderIdx === pageOrder.length - 1}
                        onClick={() => movePage(orderIdx, orderIdx + 1)}
                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white disabled:opacity-20"
                        title="Move Right"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Thumbnail viewport */}
                  <div className="relative w-full flex items-center justify-center bg-white rounded-lg overflow-hidden shadow-md border border-slate-300 dark:border-slate-700/60 min-h-[140px]">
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

                  {/* Footer metadata */}
                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-0.5">
                    <span className="font-mono tabular-nums">
                      {hasMoved ? (
                        <span className="text-amber-700 dark:text-amber-400 font-semibold">
                          Orig Page {pageNum}
                        </span>
                      ) : (
                        <span>Original P{pageNum}</span>
                      )}
                    </span>
                    {metric && (
                      <span className="text-[10px] text-slate-500 font-mono">
                        {metric.paperName}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-between text-xs">
          <div className="text-slate-600 dark:text-slate-400">
            {isOrderChanged ? (
              <span className="text-indigo-700 dark:text-indigo-300 font-medium">
                Changes pending: New page sequence ready to apply
              </span>
            ) : (
              <span>Drag pages to arrange order</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium transition"
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="modal-apply-page-order-btn"
              disabled={!isOrderChanged || isApplying}
              onClick={handleApply}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-semibold transition ${
                isOrderChanged && !isApplying
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                  : 'bg-slate-200 text-slate-400 border-slate-300 dark:bg-slate-800 dark:text-slate-500 cursor-not-allowed border dark:border-slate-700/60'
              }`}
            >
              {isApplying ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>Applying...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Apply New Order</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
