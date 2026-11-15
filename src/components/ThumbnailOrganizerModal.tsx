/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  LayoutGrid,
  X,
  RotateCw,
  CopyPlus,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Loader2,
  Save,
  AlertCircle,
} from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  stripPdfToolSuffix,
} from './studioToolsShared';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface GridTile {
  uid: string;
  sourcePage: number;
  rotationDelta: number;
  thumbDataUrl: string;
}

interface ThumbnailOrganizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export const ThumbnailOrganizerModal: React.FC<ThumbnailOrganizerModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [tiles, setTiles] = useState<GridTile[]>([]);
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>('');
  const [isLoadingThumbs, setIsLoadingThumbs] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<StudioToolResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const def = initialFileName || historyList[0]?.fileName || '';
    setSelectedFile(def);
    setOutputFileName(def ? `${stripPdfToolSuffix(def)}_organized` : 'document_organized');
    setErrorMsg(null);
    setResult(null);
  }, [isOpen, initialFileName, historyList]);

  useEffect(() => {
    if (!isOpen || !selectedFile) return;
    let cancelled = false;
    let task: pdfjsLib.PDFDocumentLoadingTask | null = null;

    const loadPages = async () => {
      setIsLoadingThumbs(true);
      setErrorMsg(null);
      setTiles([]);
      setSelectedUids([]);
      try {
        task = pdfjsLib.getDocument({ url: `/api/output/${encodeURIComponent(selectedFile)}` });
        const doc = await task.promise;
        if (cancelled) return;

        const nextTiles: GridTile[] = [];
        for (let p = 1; p <= doc.numPages; p++) {
          const page = await doc.getPage(p);
          const vp = page.getViewport({ scale: 0.34 });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(40, Math.floor(vp.width));
          canvas.height = Math.max(40, Math.floor(vp.height));
          const ctx = canvas.getContext('2d')!;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, canvas, viewport: vp }).promise;
          page.cleanup();
          nextTiles.push({
            uid: `tile-${p}-${Math.random().toString(36).slice(2, 7)}`,
            sourcePage: p,
            rotationDelta: 0,
            thumbDataUrl: canvas.toDataURL('image/png'),
          });
        }
        if (!cancelled) setTiles(nextTiles);
      } catch (err: any) {
        if (!cancelled) setErrorMsg(err?.message || 'Unable to render page thumbnails.');
      } finally {
        if (!cancelled) setIsLoadingThumbs(false);
      }
    };

    loadPages();
    return () => {
      cancelled = true;
      task?.destroy().catch(() => {});
    };
  }, [isOpen, selectedFile]);

  const toggleSelect = (uid: string) => {
    setSelectedUids((prev) => (prev.includes(uid) ? prev.filter((x) => x !== uid) : [...prev, uid]));
  };

  const rotateSelected = () => {
    if (selectedUids.length === 0) return;
    setTiles((prev) =>
      prev.map((t) =>
        selectedUids.includes(t.uid) ? { ...t, rotationDelta: (t.rotationDelta + 90) % 360 } : t
      )
    );
  };

  const duplicateSelected = () => {
    if (selectedUids.length === 0) return;
    setTiles((prev) => {
      const out: GridTile[] = [];
      for (const t of prev) {
        out.push(t);
        if (selectedUids.includes(t.uid)) {
          out.push({ ...t, uid: `dup-${t.sourcePage}-${Math.random().toString(36).slice(2, 7)}` });
        }
      }
      return out;
    });
  };

  const deleteSelected = () => {
    if (selectedUids.length === 0) return;
    setTiles((prev) => {
      const remaining = prev.filter((t) => !selectedUids.includes(t.uid));
      return remaining.length > 0 ? remaining : prev;
    });
    setSelectedUids([]);
  };

  const moveTile = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= tiles.length) return;
    setTiles((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleSave = async () => {
    if (!selectedFile || tiles.length === 0) return;
    setIsSaving(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/organize-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({
          fileName: selectedFile,
          items: tiles.map((t) => ({ sourcePage: t.sourcePage, rotationDelta: t.rotationDelta })),
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to save organized PDF.');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Organize PDF failed.');
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="thumbnail-organizer-modal"
      className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-50 flex items-center justify-center p-3"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-6xl h-[92vh] shadow-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <LayoutGrid className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Full-Screen Multi-Page Thumbnail Grid Organizer
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Multi-select pages, drag-to-reorder, rotate 90°, duplicate, or delete before saving a new PDF
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3 shrink-0 text-xs">
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={(file) => {
              setSelectedFile(file);
              setOutputFileName(`${stripPdfToolSuffix(file)}_organized`);
            }}
            disabled={isSaving}
          />

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setSelectedUids(selectedUids.length === tiles.length ? [] : tiles.map((t) => t.uid))
              }
              className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium"
            >
              {selectedUids.length === tiles.length ? 'Deselect All' : 'Select All'}
            </button>
            <button
              type="button"
              data-testid="organizer-rotate-selected-btn"
              disabled={selectedUids.length === 0}
              onClick={rotateSelected}
              className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium flex items-center gap-1 disabled:opacity-40"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rotate 90°</span>
            </button>
            <button
              type="button"
              data-testid="organizer-duplicate-selected-btn"
              disabled={selectedUids.length === 0}
              onClick={duplicateSelected}
              className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-medium flex items-center gap-1 disabled:opacity-40"
            >
              <CopyPlus className="w-3.5 h-3.5" />
              <span>Duplicate</span>
            </button>
            <button
              type="button"
              data-testid="organizer-delete-selected-btn"
              disabled={selectedUids.length === 0 || selectedUids.length >= tiles.length}
              onClick={deleteSelected}
              className="px-2.5 py-1.5 rounded-md border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 font-medium flex items-center gap-1 disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-100/70 dark:bg-slate-950">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="organizer"
              headline={`Organized PDF saved (${result.pages} pages)`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}

          {isLoadingThumbs ? (
            <div className="h-64 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
              <span>Rendering full-page grid thumbnails...</span>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {tiles.map((tile, idx) => {
                const isSel = selectedUids.includes(tile.uid);
                return (
                  <div
                    key={tile.uid}
                    draggable
                    onDragStart={() => setDraggedIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedIdx === null || draggedIdx === idx) return;
                      setTiles((prev) => {
                        const next = [...prev];
                        const [moved] = next.splice(draggedIdx, 1);
                        next.splice(idx, 0, moved);
                        return next;
                      });
                      setDraggedIdx(null);
                    }}
                    onClick={() => toggleSelect(tile.uid)}
                    className={`group rounded-xl border p-2.5 bg-white dark:bg-slate-900 cursor-pointer transition flex flex-col gap-2 ${
                      isSel
                        ? 'border-indigo-500 ring-2 ring-indigo-500/30 shadow-md'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="aspect-[3/4] bg-slate-50 dark:bg-slate-950 rounded-lg overflow-hidden flex items-center justify-center border border-slate-200 dark:border-slate-800">
                      <img
                        src={tile.thumbDataUrl}
                        alt={`Page ${tile.sourcePage}`}
                        style={{ transform: `rotate(${tile.rotationDelta}deg)` }}
                        className="max-w-full max-h-full object-contain transition-transform"
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        #{idx + 1}{' '}
                        <span className="text-slate-400 font-normal">(src P{tile.sourcePage})</span>
                      </span>
                      {tile.rotationDelta !== 0 && (
                        <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                          +{tile.rotationDelta}°
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveTile(idx, -1);
                        }}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                        title="Move Earlier"
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setTiles((prev) =>
                            prev.map((t) =>
                              t.uid === tile.uid ? { ...t, rotationDelta: (t.rotationDelta + 90) % 360 } : t
                            )
                          );
                        }}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Rotate +90°"
                      >
                        <RotateCw className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === tiles.length - 1}
                        onClick={(e) => {
                          e.stopPropagation();
                          moveTile(idx, 1);
                        }}
                        className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                        title="Move Later"
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/80 shrink-0">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
              Output pages: <strong className="text-slate-900 dark:text-white">{tiles.length}</strong>
            </span>
            <input
              type="text"
              value={outputFileName}
              onChange={(e) => setOutputFileName(e.target.value)}
              placeholder="Output filename"
              className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-md text-xs font-medium bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700"
            >
              Close
            </button>
            <button
              type="button"
              data-testid="execute-organize-pdf-btn"
              disabled={!selectedFile || tiles.length === 0 || isSaving}
              onClick={handleSave}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white transition"
            >
              {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{isSaving ? 'Saving...' : 'Save Organized PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
