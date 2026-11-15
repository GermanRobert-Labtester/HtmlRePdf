/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  X,
  RotateCw,
  RotateCcw,
  RefreshCw,
  Minimize2,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  formatToolBytes,
  stripPdfToolSuffix,
} from './studioToolsShared';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type OptimizationPreset = 'lossless' | 'balanced' | 'compact';

interface RotateOptimizeResultData extends StudioToolResult {
  rotatedPageCount: number;
  preset: OptimizationPreset;
  appliedStrategy: string;
  beforeBytes: number;
  afterBytes: number;
  savedBytes: number;
  savedPercent: number;
}

interface RotateOptimizeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export const RotateOptimizeModal: React.FC<RotateOptimizeModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [sourceFile, setSourceFile] = useState<string>(initialFileName);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [preset, setPreset] = useState<OptimizationPreset>('balanced');
  const [outputFileName, setOutputFileName] = useState<string>('');
  const [renderedCount, setRenderedCount] = useState<number>(0);

  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<RotateOptimizeResultData | null>(null);

  const canvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});

  useEffect(() => {
    if (!isOpen) return;
    const target = initialFileName || historyList[0]?.fileName || '';
    setSourceFile(target);
    setRotations({});
    setPreset('balanced');
    setErrorMsg(null);
    setResult(null);
    setOutputFileName(target ? `${stripPdfToolSuffix(target)}_optimized` : 'document_optimized');
  }, [isOpen, initialFileName]);

  // Render live page thumbnails using pdf.js
  useEffect(() => {
    if (!isOpen || !sourceFile) return;
    let cancelled = false;
    let docInstance: any = null;

    const renderAll = async () => {
      try {
        const resp = await fetch(`/api/output/${encodeURIComponent(sourceFile)}`);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const buf = await resp.arrayBuffer();
        docInstance = await pdfjsLib.getDocument({ data: buf }).promise;
        if (cancelled) return;
        setTotalPages(docInstance.numPages);
        setRenderedCount(0);

        const limit = Math.min(docInstance.numPages, 24);
        for (let p = 1; p <= limit; p++) {
          if (cancelled) break;
          const page = await docInstance.getPage(p);
          const baseVp = page.getViewport({ scale: 1 });
          const scale = 136 / baseVp.width;
          const vp = page.getViewport({ scale });
          const canvas = canvasRefs.current[p];
          if (!canvas) continue;
          canvas.width = Math.round(vp.width);
          canvas.height = Math.round(vp.height);
          const ctx = canvas.getContext('2d');
          if (!ctx) continue;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          if (!cancelled) setRenderedCount((c) => c + 1);
        }
      } catch (err: any) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Unable to load PDF pages.');
        }
      }
    };

    renderAll();

    return () => {
      cancelled = true;
      if (docInstance && typeof docInstance.destroy === 'function') {
        docInstance.destroy().catch(() => {});
      }
    };
  }, [isOpen, sourceFile]);

  const handleSourceChange = (nextFile: string) => {
    setSourceFile(nextFile);
    setRotations({});
    setResult(null);
    setErrorMsg(null);
    setOutputFileName(`${stripPdfToolSuffix(nextFile)}_optimized`);
  };

  const rotateSinglePage = (pageNum: number, delta: number) => {
    setRotations((prev) => {
      const nextAngle = (((prev[pageNum] || 0) + delta) % 360 + 360) % 360;
      const copy = { ...prev };
      if (nextAngle === 0) {
        delete copy[pageNum];
      } else {
        copy[pageNum] = nextAngle;
      }
      return copy;
    });
  };

  const rotateAllPages = (delta: number) => {
    setRotations((prev) => {
      const next: Record<number, number> = {};
      for (let p = 1; p <= totalPages; p++) {
        const angle = (((prev[p] || 0) + delta) % 360 + 360) % 360;
        if (angle !== 0) next[p] = angle;
      }
      return next;
    });
  };

  const rotatedCount = Object.keys(rotations).length;

  const handleApply = async () => {
    if (!sourceFile) return;
    setIsApplying(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/rotate-optimize-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: sourceFile,
          rotations,
          preset,
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Rotation and optimization failed');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Operation failed.');
    } finally {
      setIsApplying(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="rotate-optimize-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Minimize2 className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Page Rotation & Size Optimizer
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Rotate individual or all PDF pages and compress embedded media for fast sharing
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-optimize-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          <StudioSourceSelector
            selectedFile={sourceFile}
            historyList={historyList}
            onChangeFile={handleSourceChange}
            disabled={isApplying}
          />

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="optimize"
              headline={`${result.appliedStrategy} (${result.rotatedPageCount} page(s) rotated)`}
              detailLine={`${formatToolBytes(result.beforeBytes)} -> ${formatToolBytes(result.afterBytes)} (${
                result.savedBytes >= 0 ? `${result.savedPercent}% smaller` : '0% delta'
              })`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}

          {sourceFile && (
            <>
              {/* Optimization Profiles & Output Name */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
                <div className="lg:col-span-8 space-y-2">
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Compression & Size Profile
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {[
                      {
                        key: 'lossless' as const,
                        title: 'Lossless Cleanup',
                        detail: 'Vector streams intact · zero image loss',
                      },
                      {
                        key: 'balanced' as const,
                        title: 'Balanced Web (150 DPI)',
                        detail: 'Crisp screen readability · smaller media',
                      },
                      {
                        key: 'compact' as const,
                        title: 'Compact Email (96 DPI)',
                        detail: 'Maximum size reduction for attachments',
                      },
                    ].map((opt) => {
                      const active = preset === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          data-testid={`optimize-preset-${opt.key}`}
                          onClick={() => setPreset(opt.key)}
                          className={`p-2.5 rounded-lg border text-left transition ${
                            active
                              ? 'bg-white dark:bg-slate-900 border-blue-500 ring-1 ring-blue-500/40'
                              : 'bg-white/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {opt.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {opt.detail}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-4 flex flex-col justify-between gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Output file base name
                    </label>
                    <input
                      type="text"
                      data-testid="optimize-output-name-input"
                      value={outputFileName}
                      onChange={(e) => setOutputFileName(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="flex items-center justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      data-testid="rotate-all-left-btn"
                      onClick={() => rotateAllPages(-90)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>All -90°</span>
                    </button>
                    <button
                      type="button"
                      data-testid="rotate-all-right-btn"
                      onClick={() => rotateAllPages(90)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 whitespace-nowrap shrink-0"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>All +90°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRotations({})}
                      disabled={rotatedCount === 0}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Thumbnail Rotation Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {Array.from({ length: Math.min(totalPages, 24) }, (_, idx) => {
                  const pageNum = idx + 1;
                  const delta = rotations[pageNum] || 0;
                  return (
                    <div
                      key={pageNum}
                      data-testid={`rotate-page-card-${pageNum}`}
                      className={`p-2.5 rounded-xl border transition flex flex-col items-center gap-2 ${
                        delta !== 0
                          ? 'bg-blue-50/70 dark:bg-blue-950/30 border-blue-400 dark:border-blue-500/50'
                          : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="w-full aspect-[3/4] rounded-md bg-slate-200/70 dark:bg-slate-900 flex items-center justify-center overflow-hidden p-1.5">
                        <canvas
                          ref={(el) => {
                            canvasRefs.current[pageNum] = el;
                          }}
                          style={{ transform: `rotate(${delta}deg)` }}
                          className="max-w-full max-h-full bg-white shadow-sm transition-transform duration-150"
                        />
                      </div>

                      <div className="w-full flex items-center justify-between text-[11px] text-slate-700 dark:text-slate-300 tabular-nums">
                        <span className="font-medium">
                          Page {pageNum}
                          {delta !== 0 ? ` · ${delta}°` : ''}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            data-testid={`rotate-left-page-${pageNum}`}
                            onClick={() => rotateSinglePage(pageNum, -90)}
                            title="Rotate 90° counter-clockwise"
                            className="p-1 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            data-testid={`rotate-right-page-${pageNum}`}
                            onClick={() => rotateSinglePage(pageNum, 90)}
                            title="Rotate 90° clockwise"
                            className="p-1 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                          >
                            <RotateCw className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {totalPages > 24 && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Showing first 24 of {totalPages} pages in thumbnail preview; bulk rotation and optimization apply to all {totalPages} pages.
                </div>
              )}
              {renderedCount === 0 && totalPages > 0 && (
                <div className="text-xs text-slate-500 dark:text-slate-400">Rendering page previews...</div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-slate-900/80">
          <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {rotatedCount} page(s) rotated · Profile: {preset} · Saves new versioned PDF in History
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-md text-xs font-medium bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 whitespace-nowrap shrink-0"
            >
              Close
            </button>
            <button
              type="button"
              data-testid="execute-optimize-btn"
              disabled={!sourceFile || isApplying}
              onClick={handleApply}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition whitespace-nowrap shrink-0"
            >
              {isApplying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Minimize2 className="w-3.5 h-3.5" />}
              <span>{isApplying ? 'Applying...' : 'Apply Rotation & Optimize'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
