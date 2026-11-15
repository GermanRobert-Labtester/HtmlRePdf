/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Columns2, Link2, Link2Off, ChevronLeft, ChevronRight, X, Loader2 } from 'lucide-react';
import { HistoryPdfOption } from './studioToolsShared';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface SplitPdfSecondaryPaneProps {
  primaryFileName: string;
  primaryPageNumber: number;
  historyList: HistoryPdfOption[];
  secondaryFileName: string;
  onChangeSecondaryFile: (fileName: string) => void;
  onCloseSplit: () => void;
}

export const SplitPdfSecondaryPane: React.FC<SplitPdfSecondaryPaneProps> = ({
  primaryFileName,
  primaryPageNumber,
  historyList,
  secondaryFileName,
  onChangeSecondaryFile,
  onCloseSplit,
}) => {
  const [syncPage, setSyncPage] = useState<boolean>(true);
  const [localPage, setLocalPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);

  const activeTarget = secondaryFileName || primaryFileName;
  const effectivePage = Math.max(1, Math.min(totalPages, syncPage ? primaryPageNumber : localPage));

  useEffect(() => {
    let cancelled = false;
    if (!activeTarget) return;
    setIsLoading(true);
    setError(null);
    const url = `/api/output/${encodeURIComponent(activeTarget)}?t=${Date.now()}`;
    const prevTask = loadingTaskRef.current;
    if (prevTask) {
      prevTask.destroy().catch(() => {});
    }
    const task = pdfjsLib.getDocument({ url });
    loadingTaskRef.current = task;
    task.promise
      .then((doc) => {
        if (cancelled) {
          task.destroy().catch(() => {});
          return;
        }
        pdfDocRef.current = doc;
        setTotalPages(doc.numPages);
        setLocalPage((p) => Math.min(doc.numPages, Math.max(1, p)));
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Failed to load PDF');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
      task.destroy().catch(() => {});
    };
  }, [activeTarget]);

  useEffect(() => {
    let cancelled = false;
    const doc = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!doc || !canvas || effectivePage < 1 || effectivePage > doc.numPages) return;

    let renderTask: any;
    doc
      .getPage(effectivePage)
      .then((page) => {
        if (cancelled) return;
        const viewport = page.getViewport({ scale: 1.25 });
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        renderTask = page.render({ canvasContext: ctx, viewport, canvas } as any);
        return renderTask.promise;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      renderTask?.cancel?.();
    };
  }, [effectivePage, totalPages, activeTarget]);

  return (
    <div
      data-testid="split-pdf-secondary-pane"
      className="w-1/2 border-l border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex flex-col overflow-hidden"
    >
      {/* Secondary Pane Header */}
      <div className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <Columns2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <select
            data-testid="split-pane-file-select"
            value={activeTarget}
            onChange={(e) => onChangeSecondaryFile(e.target.value)}
            className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px] font-mono text-slate-900 dark:text-slate-100"
          >
            {historyList.map((h) => (
              <option key={h.fileName} value={h.fileName}>
                {h.fileName}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 shrink-0 tabular-nums">
          <button
            type="button"
            onClick={() => setSyncPage((v) => !v)}
            className={`px-1.5 py-1 rounded border text-[10px] font-medium flex items-center gap-1 ${
              syncPage
                ? 'bg-indigo-50 dark:bg-indigo-500/20 border-indigo-300 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300'
                : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
            title={syncPage ? 'Page sync ON' : 'Page sync OFF'}
          >
            {syncPage ? <Link2 className="w-3 h-3" /> : <Link2Off className="w-3 h-3" />}
            <span>Sync</span>
          </button>

          {!syncPage && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                disabled={effectivePage <= 1}
                onClick={() => setLocalPage((p) => Math.max(1, p - 1))}
                className="p-1 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="w-3 h-3" />
              </button>
              <span className="px-1.5 text-[10px] font-mono">
                {effectivePage}/{totalPages}
              </span>
              <button
                type="button"
                disabled={effectivePage >= totalPages}
                onClick={() => setLocalPage((p) => Math.min(totalPages, p + 1))}
                className="p-1 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40"
              >
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onCloseSplit}
            className="p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Close split viewer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div className="flex-1 overflow-auto p-4 flex flex-col items-center justify-start">
        {isLoading ? (
          <div className="py-12 flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
            <span>Rendering comparison pane...</span>
          </div>
        ) : error ? (
          <div className="p-4 text-xs text-rose-600 dark:text-rose-400">{error}</div>
        ) : (
          <canvas
            ref={canvasRef}
            className="max-w-full h-auto shadow-lg rounded border border-slate-300 dark:border-slate-700 bg-white"
          />
        )}
      </div>
    </div>
  );
};
