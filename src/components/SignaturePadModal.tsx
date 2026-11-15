/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  X,
  PenTool,
  Type,
  Upload,
  Trash2,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Undo2,
  Redo2,
  BookmarkPlus,
  Check,
} from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  stripPdfToolSuffix,
} from './studioToolsShared';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const SIGNATURE_PRESETS_KEY = 'html2pdf_signature_presets_v1';

interface SavedSignaturePreset {
  id: string;
  label: string;
  dataUrl: string;
  createdAt: string;
}

interface SignaturePlacementDraft {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  imageDataUrl: string;
  signerName: string;
  dateLabel: string;
  label: string;
}

interface SignToolResult extends StudioToolResult {
  signatureCount: number;
  signedPages: number[];
}

interface SignaturePadModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

function loadSavedPresets(): SavedSignaturePreset[] {
  try {
    const raw = localStorage.getItem(SIGNATURE_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

export const SignaturePadModal: React.FC<SignaturePadModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [sourceFile, setSourceFile] = useState<string>(initialFileName);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [padMode, setPadMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [inkColor, setInkColor] = useState<string>('#0f172a');
  const [typedName, setTypedName] = useState<string>('Alex Rivera');
  const [typedFont, setTypedFont] = useState<'serif' | 'cursive' | 'sans'>('cursive');
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string>('');
  const [activeSignatureUrl, setActiveSignatureUrl] = useState<string>('');
  const [signerName, setSignerName] = useState<string>('Alex Rivera');
  const [includeDate, setIncludeDate] = useState<boolean>(true);
  const [outputFileName, setOutputFileName] = useState<string>('');

  const [savedPresets, setSavedPresets] = useState<SavedSignaturePreset[]>(() => loadSavedPresets());
  const [placements, setPlacements] = useState<SignaturePlacementDraft[]>([]);
  const [undoStack, setUndoStack] = useState<SignaturePlacementDraft[][]>([]);
  const [redoStack, setRedoStack] = useState<SignaturePlacementDraft[][]>([]);
  const [selectedPlacementId, setSelectedPlacementId] = useState<string | null>(null);

  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<SignToolResult | null>(null);

  const pageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageWrapRef = useRef<HTMLDivElement | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<any>(null);
  const isDrawingRef = useRef<boolean>(false);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const commitPlacements = (updater: (prev: SignaturePlacementDraft[]) => SignaturePlacementDraft[]) => {
    setPlacements((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-24), prev]);
      setRedoStack([]);
      return next;
    });
  };

  const handleUndo = () => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const previous = prevUndo[prevUndo.length - 1];
      setRedoStack((r) => [...r, placements]);
      setPlacements(previous);
      return prevUndo.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const next = prevRedo[prevRedo.length - 1];
      setUndoStack((u) => [...u, placements]);
      setPlacements(next);
      return prevRedo.slice(0, -1);
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    const target = initialFileName || historyList[0]?.fileName || '';
    setSourceFile(target);
    setCurrentPage(1);
    setPlacements([]);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedPlacementId(null);
    setErrorMsg(null);
    setResult(null);
    setOutputFileName(target ? `${stripPdfToolSuffix(target)}_signed` : 'document_signed');
  }, [isOpen, initialFileName]);

  // Render typed signature preview to PNG data URL when in type mode
  useEffect(() => {
    if (!isOpen || padMode !== 'type') return;
    const text = typedName.trim() || 'Signature';
    const canvas = document.createElement('canvas');
    canvas.width = 440;
    canvas.height = 140;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const fontExpr =
      typedFont === 'cursive'
        ? 'italic 54px Georgia, "Times New Roman", serif'
        : typedFont === 'serif'
        ? 'bold 46px Georgia, serif'
        : '600 42px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.font = fontExpr;
    ctx.fillStyle = inkColor;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 28);
    setActiveSignatureUrl(canvas.toDataURL('image/png'));
  }, [isOpen, padMode, typedName, typedFont, inkColor]);

  // Load PDF document in pdf.js
  useEffect(() => {
    if (!isOpen || !sourceFile) return;
    let cancelled = false;
    const loadDoc = async () => {
      try {
        const resp = await fetch(`/api/output/${encodeURIComponent(sourceFile)}`);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const buf = await resp.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: buf }).promise;
        if (cancelled) {
          if (typeof (doc as any)?.destroy === 'function') await (doc as any).destroy().catch(() => {});
          return;
        }
        if (pdfDocRef.current && typeof pdfDocRef.current.destroy === 'function') {
          await pdfDocRef.current.destroy().catch(() => {});
        }
        pdfDocRef.current = doc;
        setTotalPages(doc.numPages);
        setCurrentPage((p) => Math.min(Math.max(1, p), doc.numPages));
      } catch (err: any) {
        if (!cancelled) setErrorMsg(err?.message || 'Unable to load PDF preview.');
      }
    };
    loadDoc();
    return () => {
      cancelled = true;
    };
  }, [isOpen, sourceFile]);

  // Render active page preview canvas
  useEffect(() => {
    if (!isOpen || !pdfDocRef.current || !pageCanvasRef.current) return;
    let cancelled = false;
    const renderPage = async () => {
      try {
        const page = await pdfDocRef.current.getPage(currentPage);
        if (cancelled) return;
        const baseVp = page.getViewport({ scale: 1 });
        const scale = 460 / Math.max(baseVp.width, 1);
        const vp = page.getViewport({ scale });
        const canvas = pageCanvasRef.current;
        if (!canvas) return;
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
      } catch {
        // ignore cancel
      }
    };
    renderPage();
    return () => {
      cancelled = true;
    };
  }, [isOpen, sourceFile, currentPage, totalPages]);

  const clearDrawPad = () => {
    const c = drawCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, c.width, c.height);
    if (padMode === 'draw') setActiveSignatureUrl('');
  };

  const handleDrawPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = drawCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * c.width;
    const y = ((e.clientY - rect.top) / rect.height) * c.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    isDrawingRef.current = true;
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleDrawPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !drawCanvasRef.current) return;
    const c = drawCanvasRef.current;
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * c.width;
    const y = ((e.clientY - rect.top) / rect.height) * c.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleDrawPointerUp = () => {
    if (!isDrawingRef.current || !drawCanvasRef.current) return;
    isDrawingRef.current = false;
    setActiveSignatureUrl(drawCanvasRef.current.toDataURL('image/png'));
  };

  const handleStampPresetClick = (text: string, color: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 120;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
    ctx.font = 'bold 34px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    setActiveSignatureUrl(canvas.toDataURL('image/png'));
  };

  const handleSaveCurrentPreset = () => {
    if (!activeSignatureUrl) return;
    const next: SavedSignaturePreset = {
      id: `sig-preset-${Date.now()}`,
      label: padMode === 'type' ? typedName.trim() || 'Typed Sig' : signerName.trim() || 'Drawn Stamp',
      dataUrl: activeSignatureUrl,
      createdAt: new Date().toISOString(),
    };
    const updated = [next, ...savedPresets].slice(0, 12);
    setSavedPresets(updated);
    try {
      localStorage.setItem(SIGNATURE_PRESETS_KEY, JSON.stringify(updated));
    } catch {
      // ignore quota error
    }
  };

  const handleUploadImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedDataUrl(reader.result);
        setActiveSignatureUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePlaceAtClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pageWrapRef.current || !activeSignatureUrl) return;
    if ((e.target as HTMLElement).closest('[data-sig-box="true"]')) return;
    const rect = pageWrapRef.current.getBoundingClientRect();
    const clickX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const clickY = (e.clientY - rect.top) / Math.max(1, rect.height);
    const boxW = 0.24;
    const boxH = 0.085;
    const x = Math.max(0.02, Math.min(0.98 - boxW, clickX - boxW / 2));
    const y = Math.max(0.02, Math.min(0.98 - boxH, clickY - boxH / 2));
    const newId = `sig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const todayStr = includeDate ? new Date().toLocaleDateString() : '';

    commitPlacements((prev) => [
      ...prev,
      {
        id: newId,
        pageNumber: currentPage,
        x: Number(x.toFixed(4)),
        y: Number(y.toFixed(4)),
        width: boxW,
        height: boxH,
        imageDataUrl: activeSignatureUrl,
        signerName: signerName.trim(),
        dateLabel: todayStr,
        label: signerName.trim() || 'Signature',
      },
    ]);
    setSelectedPlacementId(newId);
  };

  const handleQuickPlaceCenterBottom = () => {
    if (!activeSignatureUrl) {
      handleStampPresetClick('APPROVED', '#059669');
    }
    const sigUrl = activeSignatureUrl || (() => {
      const canvas = document.createElement('canvas');
      canvas.width = 360;
      canvas.height = 120;
      const ctx = canvas.getContext('2d')!;
      ctx.font = 'italic 48px Georgia, serif';
      ctx.fillStyle = inkColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(signerName.trim() || 'Approved', 180, 60);
      const url = canvas.toDataURL('image/png');
      setActiveSignatureUrl(url);
      return url;
    })();

    const newId = `sig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    commitPlacements((prev) => [
      ...prev,
      {
        id: newId,
        pageNumber: currentPage,
        x: 0.62,
        y: 0.8,
        width: 0.26,
        height: 0.09,
        imageDataUrl: sigUrl,
        signerName: signerName.trim(),
        dateLabel: includeDate ? new Date().toLocaleDateString() : '',
        label: signerName.trim() || 'Signature',
      },
    ]);
    setSelectedPlacementId(newId);
  };

  const handleApplySignatures = async () => {
    if (!sourceFile || placements.length === 0) return;
    setIsApplying(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/sign-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: sourceFile,
          placements: placements.map((p) => ({
            pageNumber: p.pageNumber,
            x: p.x,
            y: p.y,
            width: p.width,
            height: p.height,
            imageDataUrl: p.imageDataUrl,
            signerName: p.signerName,
            dateLabel: p.dateLabel,
          })),
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to sign PDF.');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Signature embedding failed.');
    } finally {
      setIsApplying(false);
    }
  };

  if (!isOpen) return null;

  const pagePlacements = placements.filter((p) => p.pageNumber === currentPage);

  return (
    <div
      data-testid="signature-pad-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <PenTool className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Drawn Signature &amp; Stamp Pad
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Draw, type, or upload a signature or approval stamp and click anywhere on a page to place it
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-signature-modal-btn"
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
            onChangeFile={(nextFile) => {
              setSourceFile(nextFile);
              setCurrentPage(1);
              setPlacements([]);
              setUndoStack([]);
              setRedoStack([]);
              setResult(null);
              setOutputFileName(`${stripPdfToolSuffix(nextFile)}_signed`);
            }}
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
              testIdPrefix="sign"
              headline={`Embedded ${result.signatureCount} signature(s) across ${result.signedPages.length} page(s)`}
              detailLine={`Saved to ${result.fileName}`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}

          {sourceFile && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Page Placement Surface */}
              <div className="lg:col-span-6 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Click page to place active signature/stamp
                  </span>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <button
                      type="button"
                      data-testid="sign-undo-btn"
                      disabled={undoStack.length === 0}
                      onClick={handleUndo}
                      title="Undo placement"
                      className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      data-testid="sign-redo-btn"
                      disabled={redoStack.length === 0}
                      onClick={handleRedo}
                      title="Redo placement"
                      className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40"
                    >
                      <Redo2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-slate-700 dark:text-slate-300 px-1.5">
                      Page {currentPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-3 flex justify-center overflow-auto">
                  <div
                    ref={pageWrapRef}
                    data-testid="signature-page-canvas-wrap"
                    onClick={handlePlaceAtClick}
                    className={`relative inline-block select-none shadow-md bg-white ${
                      activeSignatureUrl ? 'cursor-crosshair' : 'cursor-default'
                    }`}
                  >
                    <canvas ref={pageCanvasRef} className="block max-w-full h-auto" />
                    {pagePlacements.map((pl) => {
                      const isSel = selectedPlacementId === pl.id;
                      return (
                        <div
                          key={pl.id}
                          data-sig-box="true"
                          data-testid={`signature-placement-${pl.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPlacementId(pl.id);
                          }}
                          style={{
                            left: `${pl.x * 100}%`,
                            top: `${pl.y * 100}%`,
                            width: `${pl.width * 100}%`,
                            height: `${pl.height * 100}%`,
                          }}
                          className={`absolute rounded-sm p-0.5 transition ${
                            isSel
                              ? 'ring-2 ring-blue-600 bg-blue-500/10'
                              : 'ring-1 ring-slate-400/70 hover:ring-blue-500'
                          }`}
                        >
                          <img
                            src={pl.imageDataUrl}
                            alt={pl.label}
                            className="w-full h-full object-contain pointer-events-none"
                          />
                          {(pl.signerName || pl.dateLabel) && (
                            <div className="text-[8px] leading-tight text-slate-700 bg-white/90 px-1 truncate text-center border-t border-slate-300">
                              {[pl.signerName, pl.dateLabel].filter(Boolean).join(' · ')}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Signature Authoring Pad */}
              <div className="lg:col-span-6 space-y-3.5">
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center bg-white dark:bg-slate-900 p-0.5 rounded-md border border-slate-200 dark:border-slate-800 text-xs">
                      <button
                        type="button"
                        data-testid="sig-tab-draw"
                        onClick={() => setPadMode('draw')}
                        className={`px-2.5 py-1 rounded flex items-center gap-1 font-medium transition ${
                          padMode === 'draw'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <PenTool className="w-3 h-3" />
                        <span>Draw</span>
                      </button>
                      <button
                        type="button"
                        data-testid="sig-tab-type"
                        onClick={() => setPadMode('type')}
                        className={`px-2.5 py-1 rounded flex items-center gap-1 font-medium transition ${
                          padMode === 'type'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <Type className="w-3 h-3" />
                        <span>Type</span>
                      </button>
                      <button
                        type="button"
                        data-testid="sig-tab-upload"
                        onClick={() => setPadMode('upload')}
                        className={`px-2.5 py-1 rounded flex items-center gap-1 font-medium transition ${
                          padMode === 'upload'
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                        }`}
                      >
                        <Upload className="w-3 h-3" />
                        <span>Upload</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {['#0f172a', '#1d4ed8', '#dc2626', '#059669'].map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setInkColor(col)}
                          style={{ backgroundColor: col }}
                          aria-label={`Ink ${col}`}
                          className={`w-4 h-4 rounded-sm transition ${
                            inkColor === col ? 'ring-2 ring-offset-1 ring-blue-500 scale-110' : 'opacity-75'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {padMode === 'draw' && (
                    <div className="space-y-2">
                      <canvas
                        ref={drawCanvasRef}
                        data-testid="sig-draw-canvas"
                        width={440}
                        height={130}
                        onPointerDown={handleDrawPointerDown}
                        onPointerMove={handleDrawPointerMove}
                        onPointerUp={handleDrawPointerUp}
                        onPointerLeave={handleDrawPointerUp}
                        className="w-full h-32 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white cursor-crosshair touch-none"
                      />
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400">Draw signature with mouse or touch</span>
                        <button
                          type="button"
                          onClick={clearDrawPad}
                          className="text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400"
                        >
                          Clear Pad
                        </button>
                      </div>
                    </div>
                  )}

                  {padMode === 'type' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          data-testid="sig-typed-input"
                          value={typedName}
                          onChange={(e) => setTypedName(e.target.value)}
                          placeholder="Full name..."
                          className="sm:col-span-2 px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                        />
                        <select
                          value={typedFont}
                          onChange={(e) => setTypedFont(e.target.value as any)}
                          className="px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                        >
                          <option value="cursive">Italic Serif</option>
                          <option value="serif">Formal Serif</option>
                          <option value="sans">Modern Sans</option>
                        </select>
                      </div>
                      {activeSignatureUrl && (
                        <div className="p-2 rounded-lg bg-white border border-slate-200 flex items-center justify-center h-20">
                          <img src={activeSignatureUrl} alt="Typed signature preview" className="max-h-16 object-contain" />
                        </div>
                      )}
                    </div>
                  )}

                  {padMode === 'upload' && (
                    <div className="space-y-2">
                      <input
                        ref={uploadInputRef}
                        type="file"
                        accept="image/png,image/jpeg"
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files?.[0]) handleUploadImage(e.target.files[0]);
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => uploadInputRef.current?.click()}
                        className="w-full py-4 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300 hover:border-blue-500 transition flex items-center justify-center gap-2"
                      >
                        <Upload className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <span>Upload PNG or JPEG signature image</span>
                      </button>
                      {uploadedDataUrl && (
                        <div className="p-2 rounded-lg bg-white border border-slate-200 flex items-center justify-center h-20">
                          <img src={uploadedDataUrl} alt="Uploaded signature" className="max-h-16 object-contain" />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Quick Approval Stamps + Save Preset */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        data-testid="sig-stamp-approved"
                        onClick={() => handleStampPresetClick('APPROVED', '#059669')}
                        className="px-2 py-1 rounded text-[11px] font-semibold border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0"
                      >
                        APPROVED Stamp
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStampPresetClick('REVIEWED', '#1d4ed8')}
                        className="px-2 py-1 rounded text-[11px] font-semibold border border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 whitespace-nowrap shrink-0"
                      >
                        REVIEWED Stamp
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStampPresetClick('CONFIDENTIAL', '#dc2626')}
                        className="px-2 py-1 rounded text-[11px] font-semibold border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 whitespace-nowrap shrink-0"
                      >
                        CONFIDENTIAL
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!activeSignatureUrl}
                        onClick={handleSaveCurrentPreset}
                        className="px-2 py-1 rounded text-[11px] font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <BookmarkPlus className="w-3 h-3" />
                        <span>Save Stamp</span>
                      </button>
                      <button
                        type="button"
                        data-testid="sig-quick-place-btn"
                        onClick={handleQuickPlaceCenterBottom}
                        className="px-2.5 py-1 rounded text-[11px] font-semibold bg-slate-900 dark:bg-blue-600 text-white hover:bg-slate-800 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
                      >
                        Place on Page {currentPage}
                      </button>
                    </div>
                  </div>

                  {savedPresets.length > 0 && (
                    <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        Saved Stamp Library
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {savedPresets.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setActiveSignatureUrl(preset.dataUrl)}
                            className={`px-2 py-1 rounded border text-[11px] bg-white dark:bg-slate-900 flex items-center gap-1.5 ${
                              activeSignatureUrl === preset.dataUrl
                                ? 'border-blue-500 ring-1 ring-blue-500/40'
                                : 'border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            <img src={preset.dataUrl} alt={preset.label} className="h-4 w-10 object-contain" />
                            <span className="truncate max-w-[80px] text-slate-700 dark:text-slate-300">{preset.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Signer Caption & Placed List */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Signer caption label
                      </label>
                      <input
                        type="text"
                        data-testid="sig-signer-name-input"
                        value={signerName}
                        onChange={(e) => setSignerName(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Output file base name
                      </label>
                      <input
                        type="text"
                        data-testid="sig-output-name-input"
                        value={outputFileName}
                        onChange={(e) => setOutputFileName(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeDate}
                      onChange={(e) => setIncludeDate(e.target.checked)}
                      className="rounded border-slate-300 dark:border-slate-700 text-blue-600"
                    />
                    <span>Include signing date caption below signature</span>
                  </label>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                  <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      Placed Signatures ({placements.length})
                    </span>
                    {placements.length > 0 && (
                      <button
                        type="button"
                        onClick={() => commitPlacements(() => [])}
                        className="text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                  <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {placements.length === 0 ? (
                      <div className="p-3 text-xs text-slate-500 dark:text-slate-400 text-center">
                        No signatures placed yet. Click on the page preview or click &ldquo;Place on Page {currentPage}&rdquo;.
                      </div>
                    ) : (
                      placements.map((pl) => (
                        <div
                          key={pl.id}
                          className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <img src={pl.imageDataUrl} alt={pl.label} className="h-5 w-12 object-contain bg-white border border-slate-200 rounded" />
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                {pl.signerName || 'Signature'}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                Page {pl.pageNumber} · {Math.round(pl.width * 100)}% width
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setCurrentPage(pl.pageNumber)}
                              className="px-2 py-1 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => commitPlacements((prev) => prev.filter((item) => item.id !== pl.id))}
                              className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-slate-900/80">
          <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {placements.length} placement(s) ready · Saves non-destructive `_signed` version in History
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
              data-testid="execute-sign-btn"
              disabled={!sourceFile || placements.length === 0 || isApplying}
              onClick={handleApplySignatures}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition whitespace-nowrap shrink-0"
            >
              {isApplying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              <span>{isApplying ? 'Embedding...' : 'Save Signed PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
