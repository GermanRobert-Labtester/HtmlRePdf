/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  X,
  GitCompare,
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Download,
  AlertCircle,
  CheckCircle2,
  Layers,
  Columns2,
  SlidersHorizontal,
  Eye,
  Upload,
} from 'lucide-react';
import { MergeHistoryItem } from './MergePdfModal';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type DiffViewMode = 'overlay' | 'heatmap' | 'side-by-side' | 'split' | 'onion';

export interface PageDiffMetrics {
  pageNumber: number;
  widthPx: number;
  heightPx: number;
  widthAPt: number;
  heightAPt: number;
  widthBPt: number;
  heightBPt: number;
  sizeChanged: boolean;
  missingInA: boolean;
  missingInB: boolean;
  totalPixels: number;
  changedPixels: number;
  addedPixels: number;
  removedPixels: number;
  modifiedPixels: number;
  diffPercent: number;
  changedRegions: number;
}

interface PdfCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  historyList: MergeHistoryItem[];
  initialSelectedFiles: string[];
  onUploadPdfs?: (files: FileList | File[]) => Promise<string[]>;
}

/**
 * Pure pixel-level image-diff engine over RGBA ImageData buffers.
 * Classifies changed pixels into Removed (darker in A), Added (darker in B),
 * or Modified (color/hue shift), counts 24px grid diff clusters, and builds
 * both a standalone diff heatmap buffer and an RGB onion-skin buffer.
 */
function runImageDiffEngine(
  dataA: Uint8ClampedArray,
  dataB: Uint8ClampedArray,
  width: number,
  height: number,
  threshold: number,
  baseOpacity: number
): {
  overlayImage: ImageData;
  heatmapImage: ImageData;
  onionImage: ImageData;
  totalPixels: number;
  changedPixels: number;
  addedPixels: number;
  removedPixels: number;
  modifiedPixels: number;
  changedRegions: number;
} {
  const totalPixels = width * height;
  const overlayOut = new Uint8ClampedArray(totalPixels * 4);
  const heatmapOut = new Uint8ClampedArray(totalPixels * 4);
  const onionOut = new Uint8ClampedArray(totalPixels * 4);

  const cellSize = 24;
  const gridCols = Math.max(1, Math.ceil(width / cellSize));
  const gridRows = Math.max(1, Math.ceil(height / cellSize));
  const dirtyCells = new Uint8Array(gridCols * gridRows);

  let changedPixels = 0;
  let addedPixels = 0;
  let removedPixels = 0;
  let modifiedPixels = 0;

  // Threshold scales from 0..100 sensitivity slider to per-channel / Euclidean color distance
  const effectiveDistSq = Math.pow(Math.max(4, threshold * 2.2), 2);
  const bgBlend = Math.max(0.05, Math.min(0.85, baseOpacity));

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    const cellY = Math.floor(y / cellSize);

    for (let x = 0; x < width; x++) {
      const idx = (rowOffset + x) * 4;
      const rA = dataA[idx];
      const gA = dataA[idx + 1];
      const bA = dataA[idx + 2];

      const rB = dataB[idx];
      const gB = dataB[idx + 1];
      const bB = dataB[idx + 2];

      const dr = rA - rB;
      const dg = gA - gB;
      const db = bA - bB;
      const distSq = dr * dr + dg * dg + db * db;

      const lumA = 0.299 * rA + 0.587 * gA + 0.114 * bA;
      const lumB = 0.299 * rB + 0.587 * gB + 0.114 * bB;

      if (distSq > effectiveDistSq) {
        changedPixels++;
        const cellX = Math.floor(x / cellSize);
        dirtyCells[cellY * gridCols + cellX] = 1;

        if (lumA < lumB - 14) {
          // Darker in A -> Content removed or lighter in B (Rose Red)
          removedPixels++;
          overlayOut[idx] = 239;
          overlayOut[idx + 1] = 68;
          overlayOut[idx + 2] = 68;
          overlayOut[idx + 3] = 235;
        } else if (lumB < lumA - 14) {
          // Darker in B -> Content added in B (Emerald Green)
          addedPixels++;
          overlayOut[idx] = 16;
          overlayOut[idx + 1] = 185;
          overlayOut[idx + 2] = 129;
          overlayOut[idx + 3] = 235;
        } else {
          // Chromatic / hue shift (Amber)
          modifiedPixels++;
          overlayOut[idx] = 245;
          overlayOut[idx + 1] = 158;
          overlayOut[idx + 2] = 11;
          overlayOut[idx + 3] = 235;
        }
      } else {
        // Unchanged context pixel: washed-out grayscale over white for readability
        const gray = Math.round((lumA + lumB) * 0.5);
        const faded = Math.round(255 - (255 - gray) * bgBlend);
        overlayOut[idx] = faded;
        overlayOut[idx + 1] = faded;
        overlayOut[idx + 2] = faded;
        overlayOut[idx + 3] = 255;
      }

      // Thermal Pixel Heatmap magnitude (Euclidean color delta mapped cold blue -> amber -> hot crimson)
      const normDist = Math.min(1, Math.sqrt(distSq) / 380);
      if (distSq > effectiveDistSq) {
        if (normDist < 0.4) {
          const t = normDist / 0.4;
          heatmapOut[idx] = Math.round(56 + t * 195);
          heatmapOut[idx + 1] = Math.round(189 + t * 50);
          heatmapOut[idx + 2] = Math.round(248 * (1 - t));
        } else {
          const t = (normDist - 0.4) / 0.6;
          heatmapOut[idx] = 248;
          heatmapOut[idx + 1] = Math.round(200 * (1 - t));
          heatmapOut[idx + 2] = Math.round(35 * (1 - t));
        }
        heatmapOut[idx + 3] = 240;
      } else {
        const lumBase = Math.round(255 - (255 - Math.round((lumA + lumB) * 0.5)) * 0.16);
        heatmapOut[idx] = Math.round(lumBase * 0.92);
        heatmapOut[idx + 1] = Math.round(lumBase * 0.94);
        heatmapOut[idx + 2] = lumBase;
        heatmapOut[idx + 3] = 255;
      }

      // Red-Cyan RGB Onion-Skin composite:
      // Identical white -> white; identical black -> dark gray;
      // Only-in-A ink -> Red (high R, low G/B); Only-in-B ink -> Cyan (low R, high G/B)
      const inkA = 255 - lumA;
      const inkB = 255 - lumB;
      onionOut[idx] = Math.max(0, Math.min(255, Math.round(255 - inkB * 0.92 - inkA * 0.12)));
      onionOut[idx + 1] = Math.max(0, Math.min(255, Math.round(255 - inkA * 0.92 - inkB * 0.12)));
      onionOut[idx + 2] = Math.max(0, Math.min(255, Math.round(255 - inkA * 0.92 - inkB * 0.12)));
      onionOut[idx + 3] = 255;
    }
  }

  // Count contiguous dirty grid clusters (4-connected BFS) for approximate "changed regions" count
  let changedRegions = 0;
  const visited = new Uint8Array(dirtyCells.length);
  for (let i = 0; i < dirtyCells.length; i++) {
    if (dirtyCells[i] === 1 && visited[i] === 0) {
      changedRegions++;
      const queue = [i];
      visited[i] = 1;
      while (queue.length > 0) {
        const cur = queue.pop()!;
        const cx = cur % gridCols;
        const cy = Math.floor(cur / gridCols);
        const neighbors = [
          cx > 0 ? cur - 1 : -1,
          cx + 1 < gridCols ? cur + 1 : -1,
          cy > 0 ? cur - gridCols : -1,
          cy + 1 < gridRows ? cur + gridCols : -1,
        ];
        for (const n of neighbors) {
          if (n >= 0 && dirtyCells[n] === 1 && visited[n] === 0) {
            visited[n] = 1;
            queue.push(n);
          }
        }
      }
    }
  }

  return {
    overlayImage: new ImageData(overlayOut, width, height),
    heatmapImage: new ImageData(heatmapOut, width, height),
    onionImage: new ImageData(onionOut, width, height),
    totalPixels,
    changedPixels,
    addedPixels,
    removedPixels,
    modifiedPixels,
    changedRegions,
  };
}

export const PdfCompareModal: React.FC<PdfCompareModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialSelectedFiles,
  onUploadPdfs,
}) => {
  const [fileA, setFileA] = useState<string>('');
  const [fileB, setFileB] = useState<string>('');
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [pagesA, setPagesA] = useState<number>(1);
  const [pagesB, setPagesB] = useState<number>(1);
  const [viewMode, setViewMode] = useState<DiffViewMode>('overlay');
  const [threshold, setThreshold] = useState<number>(18);
  const [baseOpacity, setBaseOpacity] = useState<number>(0.28);
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [isComparing, setIsComparing] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<PageDiffMetrics | null>(null);
  const [pageDiffBadges, setPageDiffBadges] = useState<Record<number, number>>({});
  const [renderTick, setRenderTick] = useState<number>(0);

  const canvasARef = useRef<HTMLCanvasElement | null>(null);
  const canvasBRef = useRef<HTMLCanvasElement | null>(null);
  const diffCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heatmapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const onionCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const draggingSplitRef = useRef<boolean>(false);

  // Initialize A/B selection whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setPageNumber(1);
    setPageDiffBadges({});

    if (initialSelectedFiles.length >= 2) {
      setFileA(initialSelectedFiles[0]);
      setFileB(initialSelectedFiles[1]);
    } else if (initialSelectedFiles.length === 1) {
      const first = initialSelectedFiles[0];
      const other = historyList.find((h) => h.fileName !== first)?.fileName || first;
      setFileA(first);
      setFileB(other);
    } else if (historyList.length >= 2) {
      // Older vs newer (historyList is typically newest-first)
      setFileA(historyList[1].fileName);
      setFileB(historyList[0].fileName);
    } else if (historyList.length === 1) {
      setFileA(historyList[0].fileName);
      setFileB(historyList[0].fileName);
    } else {
      setFileA('');
      setFileB('');
    }
  }, [isOpen, initialSelectedFiles, historyList]);

  // Split curtain drag listeners
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingSplitRef.current || !splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = Math.max(2, Math.min(98, ((e.clientX - rect.left) / rect.width) * 100));
      setSplitPercent(Math.round(pct * 10) / 10);
    };
    const onUp = () => {
      draggingSplitRef.current = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  // Load both PDFs & execute image-diff engine on the selected page
  useEffect(() => {
    if (!isOpen || !fileA || !fileB) return;

    let cancelled = false;
    let taskA: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let taskB: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let docA: pdfjsLib.PDFDocumentProxy | null = null;
    let docB: pdfjsLib.PDFDocumentProxy | null = null;

    const runCompare = async () => {
      setIsComparing(true);
      setErrorMsg(null);
      try {
        taskA = pdfjsLib.getDocument({ url: `/api/output/${encodeURIComponent(fileA)}` });
        taskB = pdfjsLib.getDocument({ url: `/api/output/${encodeURIComponent(fileB)}` });

        const [loadedA, loadedB] = await Promise.all([taskA.promise, taskB.promise]);
        docA = loadedA;
        docB = loadedB;
        if (cancelled) return;

        const maxPages = Math.max(loadedA.numPages, loadedB.numPages, 1);
        setPagesA(loadedA.numPages);
        setPagesB(loadedB.numPages);
        setTotalPages(maxPages);

        const targetPage = Math.max(1, Math.min(pageNumber, maxPages));
        if (targetPage !== pageNumber) {
          setPageNumber(targetPage);
        }

        const missingInA = targetPage > loadedA.numPages;
        const missingInB = targetPage > loadedB.numPages;

        const pdfPageA = !missingInA ? await loadedA.getPage(targetPage) : null;
        const pdfPageB = !missingInB ? await loadedB.getPage(targetPage) : null;
        if (cancelled) return;

        const rawVpA = pdfPageA ? pdfPageA.getViewport({ scale: 1 }) : null;
        const rawVpB = pdfPageB ? pdfPageB.getViewport({ scale: 1 }) : null;
        const ptW_A = rawVpA ? Math.round(rawVpA.width * 100) / 100 : 0;
        const ptH_A = rawVpA ? Math.round(rawVpA.height * 100) / 100 : 0;
        const ptW_B = rawVpB ? Math.round(rawVpB.width * 100) / 100 : 0;
        const ptH_B = rawVpB ? Math.round(rawVpB.height * 100) / 100 : 0;

        // Render at high crisp resolution (~920px wide baseline)
        const baseScale = 1.45;
        const vpA = pdfPageA ? pdfPageA.getViewport({ scale: baseScale }) : null;
        const vpB = pdfPageB ? pdfPageB.getViewport({ scale: baseScale }) : null;

        const width = Math.max(1, Math.floor(Math.max(vpA?.width || 0, vpB?.width || 0)));
        const height = Math.max(1, Math.floor(Math.max(vpA?.height || 0, vpB?.height || 0)));

        const offA = document.createElement('canvas');
        offA.width = width;
        offA.height = height;
        const ctxA = offA.getContext('2d', { willReadFrequently: true })!;
        ctxA.fillStyle = '#ffffff';
        ctxA.fillRect(0, 0, width, height);

        const offB = document.createElement('canvas');
        offB.width = width;
        offB.height = height;
        const ctxB = offB.getContext('2d', { willReadFrequently: true })!;
        ctxB.fillStyle = '#ffffff';
        ctxB.fillRect(0, 0, width, height);

        if (pdfPageA && vpA) {
          const tmpA = document.createElement('canvas');
          tmpA.width = Math.max(1, Math.floor(vpA.width));
          tmpA.height = Math.max(1, Math.floor(vpA.height));
          const tCtxA = tmpA.getContext('2d')!;
          tCtxA.fillStyle = '#ffffff';
          tCtxA.fillRect(0, 0, tmpA.width, tmpA.height);
          await pdfPageA.render({ canvas: tmpA, viewport: vpA }).promise;
          ctxA.drawImage(tmpA, 0, 0);
          pdfPageA.cleanup();
        }

        if (pdfPageB && vpB) {
          const tmpB = document.createElement('canvas');
          tmpB.width = Math.max(1, Math.floor(vpB.width));
          tmpB.height = Math.max(1, Math.floor(vpB.height));
          const tCtxB = tmpB.getContext('2d')!;
          tCtxB.fillStyle = '#ffffff';
          tCtxB.fillRect(0, 0, tmpB.width, tmpB.height);
          await pdfPageB.render({ canvas: tmpB, viewport: vpB }).promise;
          ctxB.drawImage(tmpB, 0, 0);
          pdfPageB.cleanup();
        }

        if (cancelled) return;

        const imgDataA = ctxA.getImageData(0, 0, width, height);
        const imgDataB = ctxB.getImageData(0, 0, width, height);
        const diffRes = runImageDiffEngine(
          imgDataA.data,
          imgDataB.data,
          width,
          height,
          threshold,
          baseOpacity
        );

        const diffPercent = Math.round((diffRes.changedPixels / Math.max(1, diffRes.totalPixels)) * 10000) / 100;
        const sizeChanged =
          !missingInA &&
          !missingInB &&
          (Math.abs(ptW_A - ptW_B) > 0.5 || Math.abs(ptH_A - ptH_B) > 0.5);

        const pageMetrics: PageDiffMetrics = {
          pageNumber: targetPage,
          widthPx: width,
          heightPx: height,
          widthAPt: ptW_A,
          heightAPt: ptH_A,
          widthBPt: ptW_B,
          heightBPt: ptH_B,
          sizeChanged,
          missingInA,
          missingInB,
          totalPixels: diffRes.totalPixels,
          changedPixels: diffRes.changedPixels,
          addedPixels: diffRes.addedPixels,
          removedPixels: diffRes.removedPixels,
          modifiedPixels: diffRes.modifiedPixels,
          diffPercent,
          changedRegions: diffRes.changedRegions,
        };

        setMetrics(pageMetrics);
        setPageDiffBadges((prev) => ({ ...prev, [targetPage]: diffPercent }));
        setIsComparing(false);

        // Paint visible canvases cleanly after React renders them
        await new Promise((r) => setTimeout(r, 0));
        if (cancelled) return;

        if (canvasARef.current) {
          canvasARef.current.width = width;
          canvasARef.current.height = height;
          canvasARef.current.getContext('2d')?.drawImage(offA, 0, 0);
        }
        if (canvasBRef.current) {
          canvasBRef.current.width = width;
          canvasBRef.current.height = height;
          canvasBRef.current.getContext('2d')?.drawImage(offB, 0, 0);
        }
        if (diffCanvasRef.current) {
          diffCanvasRef.current.width = width;
          diffCanvasRef.current.height = height;
          diffCanvasRef.current.getContext('2d')?.putImageData(diffRes.overlayImage, 0, 0);
        }
        if (heatmapCanvasRef.current) {
          heatmapCanvasRef.current.width = width;
          heatmapCanvasRef.current.height = height;
          heatmapCanvasRef.current.getContext('2d')?.putImageData(diffRes.heatmapImage, 0, 0);
        }
        if (onionCanvasRef.current) {
          onionCanvasRef.current.width = width;
          onionCanvasRef.current.height = height;
          onionCanvasRef.current.getContext('2d')?.putImageData(diffRes.onionImage, 0, 0);
        }
        setRenderTick((t) => t + 1);
      } catch (err: any) {
        if (!cancelled) {
          console.error('[PdfCompareModal] Diff failed:', err);
          setErrorMsg(err?.message || 'Unable to compare selected PDFs.');
          setIsComparing(false);
        }
      }
    };

    runCompare();

    return () => {
      cancelled = true;
      taskA?.destroy().catch(() => {});
      taskB?.destroy().catch(() => {});
      docA?.cleanup().catch(() => {});
      docB?.cleanup().catch(() => {});
    };
  }, [isOpen, fileA, fileB, pageNumber, threshold, baseOpacity, viewMode]);

  const handleSwap = () => {
    const prevA = fileA;
    setFileA(fileB);
    setFileB(prevA);
    setPageDiffBadges({});
  };

  const handleDownloadDiffImage = () => {
    const sourceCanvas =
      viewMode === 'onion'
        ? onionCanvasRef.current
        : viewMode === 'heatmap'
        ? heatmapCanvasRef.current
        : diffCanvasRef.current || canvasBRef.current;
    if (!sourceCanvas) return;
    const url = sourceCanvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `diff_page-${pageNumber}_${fileA.replace(/\.pdf$/i, '')}_vs_${fileB.replace(/\.pdf$/i, '')}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleUploadNew = async (files: FileList | null) => {
    if (!files || files.length === 0 || !onUploadPdfs) return;
    setIsUploading(true);
    setErrorMsg(null);
    try {
      const added = await onUploadPdfs(files);
      if (added.length >= 2) {
        setFileA(added[0]);
        setFileB(added[1]);
      } else if (added.length === 1) {
        setFileB(added[0]);
      }
      setPageDiffBadges({});
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to upload PDF for comparison.');
    } finally {
      setIsUploading(false);
    }
  };

  const isIdentical = useMemo(() => metrics && metrics.changedPixels === 0 && !metrics.sizeChanged, [metrics]);

  if (!isOpen) return null;

  return (
    <div
      data-testid="pdf-compare-modal"
      className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/90 rounded-2xl w-full max-w-6xl h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/95 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-100 dark:bg-cyan-500/15 border border-cyan-300 dark:border-cyan-500/30 flex items-center justify-center text-cyan-700 dark:text-cyan-400">
              <GitCompare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Visual PDF Diff &amp; Version Compare</span>
                {metrics && (
                  <span
                    data-testid="compare-diff-badge"
                    className={`px-2 py-0.5 rounded text-[11px] font-mono tabular-nums font-semibold border ${
                      isIdentical
                        ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/60'
                        : 'bg-rose-50 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700/60'
                    }`}
                  >
                    {isIdentical
                      ? '0.00% Identical'
                      : `${metrics.diffPercent.toFixed(2)}% Diff (${metrics.changedPixels.toLocaleString()} px)`}
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Pixel-by-pixel visual overlay comparing baseline Version A against modified Version B
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onUploadPdfs && (
              <>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => uploadInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
                >
                  {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />}
                  <span>Upload PDF</span>
                </button>
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept=".pdf,application/pdf"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    handleUploadNew(e.target.files);
                    e.target.value = '';
                  }}
                />
              </>
            )}

            <button
              type="button"
              data-testid="download-diff-png-btn"
              disabled={!metrics || isComparing}
              onClick={handleDownloadDiffImage}
              className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 transition"
              title="Download current diff overlay as PNG"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Diff PNG</span>
            </button>

            <button
              type="button"
              data-testid="close-compare-modal-btn"
              onClick={onClose}
              className="p-1.5 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Version Selection & Engine Controls Bar */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-950/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* File A / Swap / File B */}
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[300px]">
            <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
              <span className="px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-500/40 font-mono text-[10px] font-bold shrink-0">
                A
              </span>
              <select
                data-testid="compare-select-a"
                value={fileA}
                onChange={(e) => {
                  setFileA(e.target.value);
                  setPageDiffBadges({});
                }}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 truncate"
              >
                {historyList.length === 0 && <option value="">No PDFs available</option>}
                {historyList.map((item) => (
                  <option key={`a-${item.fileName}`} value={item.fileName}>
                    {item.fileName} ({item.fileSizeFormatted})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              data-testid="compare-swap-btn"
              onClick={handleSwap}
              className="p-1.5 rounded-lg bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition shrink-0"
              title="Swap Baseline A and Target B"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5 flex-1 min-w-[180px]">
              <span className="px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40 font-mono text-[10px] font-bold shrink-0">
                B
              </span>
              <select
                data-testid="compare-select-b"
                value={fileB}
                onChange={(e) => {
                  setFileB(e.target.value);
                  setPageDiffBadges({});
                }}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 truncate"
              >
                {historyList.length === 0 && <option value="">No PDFs available</option>}
                {historyList.map((item) => (
                  <option key={`b-${item.fileName}`} value={item.fileName}>
                    {item.fileName} ({item.fileSizeFormatted})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center bg-slate-200/80 dark:bg-slate-900 p-0.5 rounded-lg border border-slate-300 dark:border-slate-800 text-[11px]">
              {(
                [
                  { id: 'overlay', label: 'Diff Overlay', icon: Layers },
                  { id: 'heatmap', label: 'Pixel Heatmap', icon: Eye },
                  { id: 'split', label: 'Slider Diff', icon: SlidersHorizontal },
                  { id: 'side-by-side', label: 'Side-by-Side', icon: Columns2 },
                  { id: 'onion', label: 'Red/Cyan Onion', icon: Eye },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = viewMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`compare-mode-${m.id}`}
                    onClick={() => setViewMode(m.id)}
                    className={`px-2.5 py-1 rounded-md flex items-center gap-1.5 transition ${
                      active
                        ? 'bg-cyan-500 text-slate-950 font-semibold shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Sensitivity Threshold */}
            <label className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg px-2.5 py-1 text-[11px] text-slate-700 dark:text-slate-300">
              <span className="text-slate-600 dark:text-slate-400">Tolerance:</span>
              <input
                type="range"
                min={2}
                max={60}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-16 accent-cyan-500 dark:accent-cyan-400 cursor-pointer"
              />
              <span className="font-mono tabular-nums text-cyan-700 dark:text-cyan-300 w-6 text-right font-semibold">{threshold}</span>
            </label>

            {viewMode === 'overlay' && (
              <label className="flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg px-2.5 py-1 text-[11px] text-slate-700 dark:text-slate-300">
                <span className="text-slate-600 dark:text-slate-400">Context:</span>
                <input
                  type="range"
                  min={10}
                  max={75}
                  value={Math.round(baseOpacity * 100)}
                  onChange={(e) => setBaseOpacity(Number(e.target.value) / 100)}
                  className="w-14 accent-cyan-500 dark:accent-cyan-400 cursor-pointer"
                />
                <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300 w-8 text-right">
                  {Math.round(baseOpacity * 100)}%
                </span>
              </label>
            )}
          </div>
        </div>

        {/* Metrics & Legend Strip */}
        <div className="px-5 py-2 border-b border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            {viewMode === 'onion' ? (
              <>
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" />
                  <span>Version A Only (Red)</span>
                </span>
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400 inline-block" />
                  <span>Version B Only (Cyan)</span>
                </span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" />
                  <span>
                    Removed / A-only
                    {metrics ? ` (${metrics.removedPixels.toLocaleString()} px)` : ''}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 inline-block" />
                  <span>
                    Added / B-only
                    {metrics ? ` (${metrics.addedPixels.toLocaleString()} px)` : ''}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
                  <span>
                    Color Shift
                    {metrics ? ` (${metrics.modifiedPixels.toLocaleString()} px)` : ''}
                  </span>
                </span>
              </>
            )}

            {metrics && (
              <span className="text-slate-600 dark:text-slate-400 font-mono tabular-nums border-l border-slate-300 dark:border-slate-800 pl-3">
                {metrics.changedRegions} region{metrics.changedRegions === 1 ? '' : 's'}
                {metrics.sizeChanged && (
                  <span className="ml-2 text-amber-700 dark:text-amber-300 font-semibold">
                    • Size changed: {metrics.widthAPt}×{metrics.heightAPt}pt → {metrics.widthBPt}×
                    {metrics.heightBPt}pt
                  </span>
                )}
                {(metrics.missingInA || metrics.missingInB) && (
                  <span className="ml-2 text-rose-700 dark:text-rose-300 font-semibold">
                    • Page count differs (A: {pagesA}p, B: {pagesB}p)
                  </span>
                )}
              </span>
            )}
          </div>

          {/* Page Navigation */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pageNumber <= 1 || isComparing}
              onClick={() => setPageNumber((p) => Math.max(1, p - 1))}
              className="p-1 rounded bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200"
              title="Previous page"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }).map((_, idx) => {
                const p = idx + 1;
                const badge = pageDiffBadges[p];
                const isCur = p === pageNumber;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPageNumber(p)}
                    className={`px-2 py-0.5 rounded font-mono text-[10px] flex items-center gap-1 transition ${
                      isCur
                        ? 'bg-blue-600 text-white font-bold'
                        : 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span>P{p}</span>
                    {typeof badge === 'number' && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          badge === 0 ? 'bg-emerald-500 dark:bg-emerald-400' : 'bg-rose-500 dark:bg-rose-400'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              disabled={pageNumber >= totalPages || isComparing}
              onClick={() => setPageNumber((p) => Math.min(totalPages, p + 1))}
              className="p-1 rounded bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200"
              title="Next page"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Main Visual Diff Viewport */}
        <div className="flex-1 overflow-auto bg-slate-100 dark:bg-slate-950 p-5 flex flex-col items-center justify-start relative">
          {errorMsg && (
            <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700/60 rounded-lg text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!fileA || !fileB ? (
            <div className="my-auto text-center max-w-sm space-y-2 text-slate-600 dark:text-slate-400 text-xs">
              <GitCompare className="w-8 h-8 mx-auto text-slate-400 dark:text-slate-600" />
              <p className="font-semibold text-slate-800 dark:text-slate-200">Select Two PDF Versions to Compare</p>
              <p>Generate or upload at least two PDFs in Output History to run the image-diff engine.</p>
            </div>
          ) : (
            <div className="relative w-full flex flex-col items-center gap-4">
              {isComparing && (
                <div className="sticky top-2 z-20 px-3 py-1.5 rounded-full bg-white/95 dark:bg-slate-900/95 border border-cyan-400 dark:border-cyan-500/40 text-xs text-cyan-800 dark:text-cyan-200 flex items-center gap-2 shadow-xl">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-600 dark:text-cyan-400" />
                  <span>Running pixel-diff engine on Page {pageNumber}...</span>
                </div>
              )}

              {isIdentical && !isComparing && (
                <div className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700/50 text-emerald-800 dark:text-emerald-200 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    Page {pageNumber} renders identically across both PDF versions (0 changed pixels).
                  </span>
                </div>
              )}

              {/* View 1: Diff Overlay */}
              <div className={viewMode === 'overlay' ? 'flex flex-col items-center' : 'hidden'}>
                <div className="bg-white rounded shadow-2xl border border-slate-300 dark:border-slate-700 overflow-hidden max-w-full">
                  <canvas
                    ref={diffCanvasRef}
                    data-testid="compare-diff-canvas"
                    className="block max-w-full h-auto"
                    style={{ maxHeight: '72vh', width: 'auto' }}
                  />
                </div>
              </div>

              {/* View 1b: Thermal Pixel Heatmap */}
              <div className={viewMode === 'heatmap' ? 'flex flex-col items-center gap-2' : 'hidden'}>
                <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 flex items-center gap-3">
                  <span>Thermal Delta Intensity:</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-sky-400 inline-block" /> Subtle</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-amber-400 inline-block" /> Moderate</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-rose-500 inline-block" /> Severe</span>
                </div>
                <div className="bg-white rounded shadow-2xl border border-slate-300 dark:border-slate-700 overflow-hidden max-w-full">
                  <canvas
                    ref={heatmapCanvasRef}
                    data-testid="compare-heatmap-canvas"
                    className="block max-w-full h-auto"
                    style={{ maxHeight: '70vh', width: 'auto' }}
                  />
                </div>
              </div>

              {/* View 2: Onion Skin */}
              <div className={viewMode === 'onion' ? 'flex flex-col items-center' : 'hidden'}>
                <div className="bg-white rounded shadow-2xl border border-slate-300 dark:border-slate-700 overflow-hidden max-w-full">
                  <canvas
                    ref={onionCanvasRef}
                    data-testid="compare-onion-canvas"
                    className="block max-w-full h-auto"
                    style={{ maxHeight: '72vh', width: 'auto' }}
                  />
                </div>
              </div>

              {/* View 3: Side-by-Side (A vs B) */}
              <div
                className={
                  viewMode === 'side-by-side'
                    ? 'w-full grid grid-cols-1 md:grid-cols-2 gap-4 items-start'
                    : 'hidden'
                }
              >
                <div className="flex flex-col items-center gap-1.5">
                  <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-700 dark:text-slate-300 px-1">
                    <span className="truncate">
                      <span className="text-rose-600 dark:text-rose-400 font-bold mr-1.5">A:</span>
                      {fileA}
                    </span>
                    {metrics && (
                      <span className="text-slate-500 shrink-0 ml-2">
                        {metrics.widthAPt}×{metrics.heightAPt}pt
                      </span>
                    )}
                  </div>
                  <div className="bg-white rounded shadow-xl border border-slate-300 dark:border-slate-700 overflow-hidden">
                    <canvas
                      ref={canvasARef}
                      data-testid="compare-canvas-a"
                      className="block max-w-full h-auto"
                    />
                  </div>
                </div>

                <div className="flex flex-col items-center gap-1.5">
                  <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-700 dark:text-slate-300 px-1">
                    <span className="truncate">
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold mr-1.5">B:</span>
                      {fileB}
                    </span>
                    {metrics && (
                      <span className="text-slate-500 shrink-0 ml-2">
                        {metrics.widthBPt}×{metrics.heightBPt}pt
                      </span>
                    )}
                  </div>
                  <div className="bg-white rounded shadow-xl border border-slate-300 dark:border-slate-700 overflow-hidden">
                    <canvas
                      ref={canvasBRef}
                      data-testid="compare-canvas-b"
                      className="block max-w-full h-auto"
                    />
                  </div>
                </div>
              </div>

              {/* View 4: Split Curtain (A on Left vs Diff/B on Right) */}
              {viewMode === 'split' && (
                <div className="flex flex-col items-center gap-2 w-full">
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-3">
                    <span>
                      <strong className="text-rose-700 dark:text-rose-300">Left ({Math.round(splitPercent)}%):</strong>{' '}
                      Baseline A
                    </span>
                    <span>• Drag handle to wipe •</span>
                    <span>
                      <strong className="text-emerald-700 dark:text-emerald-300">
                        Right ({Math.round(100 - splitPercent)}%):
                      </strong>{' '}
                      Diff Overlay
                    </span>
                  </div>
                  <SplitCurtainView
                    containerRef={splitContainerRef}
                    sourceA={canvasARef.current}
                    sourceDiff={diffCanvasRef.current}
                    splitPercent={splitPercent}
                    widthPx={metrics?.widthPx || 800}
                    heightPx={metrics?.heightPx || 1000}
                    renderTick={renderTick}
                    onStartDrag={() => {
                      draggingSplitRef.current = true;
                    }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface SplitCurtainViewProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  sourceA: HTMLCanvasElement | null;
  sourceDiff: HTMLCanvasElement | null;
  splitPercent: number;
  widthPx: number;
  heightPx: number;
  renderTick: number;
  onStartDrag: () => void;
}

const SplitCurtainView: React.FC<SplitCurtainViewProps> = ({
  containerRef,
  sourceA,
  sourceDiff,
  splitPercent,
  widthPx,
  heightPx,
  renderTick,
  onStartDrag,
}) => {
  const leftCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rightCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (leftCanvasRef.current && sourceA && sourceA.width > 0) {
      leftCanvasRef.current.width = sourceA.width;
      leftCanvasRef.current.height = sourceA.height;
      leftCanvasRef.current.getContext('2d')?.drawImage(sourceA, 0, 0);
    }
    if (rightCanvasRef.current && sourceDiff && sourceDiff.width > 0) {
      rightCanvasRef.current.width = sourceDiff.width;
      rightCanvasRef.current.height = sourceDiff.height;
      rightCanvasRef.current.getContext('2d')?.drawImage(sourceDiff, 0, 0);
    }
  }, [sourceA, sourceDiff, widthPx, heightPx, renderTick]);

  return (
    <div
      ref={containerRef}
      data-testid="compare-split-curtain"
      className="relative bg-white rounded shadow-2xl border border-slate-300 dark:border-slate-700 overflow-hidden select-none"
      style={{
        width: 'min(100%, 760px)',
        aspectRatio: `${Math.max(1, widthPx)} / ${Math.max(1, heightPx)}`,
      }}
    >
      <canvas ref={rightCanvasRef} className="absolute inset-0 w-full h-full block" />
      <div
        style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
        className="absolute inset-0 pointer-events-none"
      >
        <canvas ref={leftCanvasRef} className="w-full h-full block" />
      </div>
      <div
        onMouseDown={(e) => {
          e.preventDefault();
          onStartDrag();
        }}
        style={{ left: `${splitPercent}%` }}
        className="absolute inset-y-0 -translate-x-1/2 w-5 flex items-center justify-center cursor-ew-resize z-10"
      >
        <div className="w-0.5 h-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
        <div className="absolute w-6 h-8 rounded-full bg-cyan-500 border-2 border-slate-950 text-slate-950 flex items-center justify-center shadow-lg">
          <ArrowLeftRight className="w-3 h-3" />
        </div>
      </div>
    </div>
  );
};
