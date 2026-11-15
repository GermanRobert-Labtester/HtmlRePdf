/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  X,
  ShieldAlert,
  ScanSearch,
  Trash2,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Lock,
  Undo2,
  Redo2,
} from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  stripPdfToolSuffix,
} from './studioToolsShared';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type PiiCategory = 'email' | 'phone' | 'ssn' | 'card' | 'ip' | 'custom' | 'manual';

interface RedactionBoxItem {
  id: string;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  category: PiiCategory;
  matchedText: string;
  maskedPreview: string;
  selected: boolean;
}

interface RedactToolResult extends StudioToolResult {
  redactedCount: number;
  redactedPages: number[];
  permanentBurnIn: boolean;
}

interface SmartRedactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

const PII_CATEGORY_OPTIONS: Array<{ key: Exclude<PiiCategory, 'custom' | 'manual'>; label: string }> = [
  { key: 'email', label: 'Email Addresses' },
  { key: 'phone', label: 'Phone Numbers' },
  { key: 'ssn', label: 'SSN / Tax IDs' },
  { key: 'card', label: 'Credit Cards' },
  { key: 'ip', label: 'IPv4 Addresses' },
];

export const SmartRedactionModal: React.FC<SmartRedactionModalProps> = ({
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
  const [selectedCategories, setSelectedCategories] = useState<Array<Exclude<PiiCategory, 'custom' | 'manual'>>>([
    'email',
    'phone',
    'ssn',
    'card',
    'ip',
  ]);
  const [customPattern, setCustomPattern] = useState<string>('');
  const [permanentBurnIn, setPermanentBurnIn] = useState<boolean>(true);
  const [outputFileName, setOutputFileName] = useState<string>('');

  const [boxes, setBoxes] = useState<RedactionBoxItem[]>([]);
  const [undoStack, setUndoStack] = useState<RedactionBoxItem[][]>([]);
  const [redoStack, setRedoStack] = useState<RedactionBoxItem[][]>([]);
  const [hasScanned, setHasScanned] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<RedactToolResult | null>(null);

  const commitBoxes = (updater: (prev: RedactionBoxItem[]) => RedactionBoxItem[]) => {
    setBoxes((prev) => {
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
      setRedoStack((r) => [...r, boxes]);
      setBoxes(previous);
      return prevUndo.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const next = prevRedo[prevRedo.length - 1];
      setUndoStack((u) => [...u, boxes]);
      setBoxes(next);
      return prevRedo.slice(0, -1);
    });
  };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<any>(null);
  const [dragRect, setDragRect] = useState<{ startX: number; startY: number; curX: number; curY: number } | null>(
    null
  );

  useEffect(() => {
    if (!isOpen) return;
    const target = initialFileName || historyList[0]?.fileName || '';
    setSourceFile(target);
    setCurrentPage(1);
    setBoxes([]);
    setUndoStack([]);
    setRedoStack([]);
    setHasScanned(false);
    setErrorMsg(null);
    setResult(null);
    setOutputFileName(target ? `${stripPdfToolSuffix(target)}_redacted` : 'document_redacted');
  }, [isOpen, initialFileName]);

  // Load PDF document in pdf.js when sourceFile changes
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
          await (doc as any).destroy?.();
          return;
        }
        if (pdfDocRef.current) {
          await (pdfDocRef.current as any).destroy?.().catch(() => {});
        }
        pdfDocRef.current = doc;
        setTotalPages(doc.numPages);
        setCurrentPage((prev) => Math.min(Math.max(1, prev), doc.numPages));
      } catch (err: any) {
        if (!cancelled) {
          setErrorMsg(err?.message || 'Unable to load PDF preview.');
        }
      }
    };

    loadDoc();

    return () => {
      cancelled = true;
    };
  }, [isOpen, sourceFile]);

  // Render active page preview canvas
  useEffect(() => {
    if (!isOpen || !pdfDocRef.current || !canvasRef.current) return;
    let cancelled = false;

    const renderPage = async () => {
      try {
        const page = await pdfDocRef.current.getPage(currentPage);
        if (cancelled) return;
        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = 460;
        const scale = targetWidth / baseViewport.width;
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
      } catch {
        // ignore intermediate cancel
      }
    };

    renderPage();
    return () => {
      cancelled = true;
    };
  }, [isOpen, sourceFile, currentPage, totalPages]);

  const handleSourceChange = (nextFile: string) => {
    setSourceFile(nextFile);
    setCurrentPage(1);
    setBoxes([]);
    setHasScanned(false);
    setResult(null);
    setErrorMsg(null);
    setOutputFileName(`${stripPdfToolSuffix(nextFile)}_redacted`);
  };

  const toggleCategory = (cat: Exclude<PiiCategory, 'custom' | 'manual'>) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleScanPii = async () => {
    if (!sourceFile) return;
    setIsScanning(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/redact-scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: sourceFile,
          categories: selectedCategories,
          customPattern: customPattern.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to scan PDF');

      const manualBoxes = boxes.filter((b) => b.category === 'manual');
      const scannedBoxes: RedactionBoxItem[] = (data.matches || []).map((m: any) => ({
        ...m,
        selected: true,
      }));
      commitBoxes(() => [...scannedBoxes, ...manualBoxes]);
      setHasScanned(true);
      if (scannedBoxes.length > 0) {
        setCurrentPage(scannedBoxes[0].pageNumber);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Scan failed.');
    } finally {
      setIsScanning(false);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!overlayRef.current || !sourceFile) return;
    const rect = overlayRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setDragRect({ startX: x, startY: y, curX: x, curY: y });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRect || !overlayRef.current) return;
    const rect = overlayRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setDragRect({ ...dragRect, curX: x, curY: y });
  };

  const handlePointerUp = () => {
    if (!dragRect) return;
    const x = Math.min(dragRect.startX, dragRect.curX);
    const y = Math.min(dragRect.startY, dragRect.curY);
    const width = Math.abs(dragRect.curX - dragRect.startX);
    const height = Math.abs(dragRect.curY - dragRect.startY);
    setDragRect(null);

    if (width >= 0.015 && height >= 0.012) {
      const id = `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      commitBoxes((prev) => [
        ...prev,
        {
          id,
          pageNumber: currentPage,
          x: Number(x.toFixed(4)),
          y: Number(y.toFixed(4)),
          width: Number(width.toFixed(4)),
          height: Number(height.toFixed(4)),
          category: 'manual',
          matchedText: 'Manual region',
          maskedPreview: `Manual box (p.${currentPage})`,
          selected: true,
        },
      ]);
    }
  };

  const selectedBoxes = boxes.filter((b) => b.selected);
  const pageBoxes = boxes.filter((b) => b.pageNumber === currentPage);

  const handleApplyRedaction = async () => {
    if (!sourceFile || selectedBoxes.length === 0) return;
    setIsApplying(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/redact-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: sourceFile,
          boxes: selectedBoxes.map((b) => ({
            pageNumber: b.pageNumber,
            x: b.x,
            y: b.y,
            width: b.width,
            height: b.height,
            category: b.category,
            matchedText: b.matchedText,
          })),
          permanentBurnIn,
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to redact PDF.');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Redaction failed.');
    } finally {
      setIsApplying(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="smart-redaction-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Smart Redaction & PII Scrubber
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Scan sensitive patterns or draw custom redaction boxes with permanent burn-in protection
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-redaction-modal-btn"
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
            disabled={isScanning || isApplying}
          />

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="redact"
              headline={`Redacted ${result.redactedCount} region(s) across ${result.redactedPages.length} page(s)`}
              detailLine={result.permanentBurnIn ? 'Permanent rasterized burn-in' : 'Vector mask'}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}

          {sourceFile && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Interactive Page Canvas + Drag Redaction */}
              <div className="lg:col-span-6 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Click & drag on page to add manual mask
                  </span>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <button
                      type="button"
                      data-testid="redact-undo-btn"
                      disabled={undoStack.length === 0}
                      onClick={handleUndo}
                      title="Undo redaction change"
                      className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      data-testid="redact-redo-btn"
                      disabled={redoStack.length === 0}
                      onClick={handleRedo}
                      title="Redo redaction change"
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
                    ref={overlayRef}
                    data-testid="redaction-page-canvas-wrap"
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className="relative inline-block cursor-crosshair select-none shadow-md bg-white"
                  >
                    <canvas ref={canvasRef} className="block max-w-full h-auto" />
                    {pageBoxes.map((b) => (
                      <div
                        key={b.id}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() =>
                          setBoxes((prev) =>
                            prev.map((item) => (item.id === b.id ? { ...item, selected: !item.selected } : item))
                          )
                        }
                        title={`${b.maskedPreview} (${b.category})`}
                        style={{
                          left: `${b.x * 100}%`,
                          top: `${b.y * 100}%`,
                          width: `${b.width * 100}%`,
                          height: `${b.height * 100}%`,
                        }}
                        className={`absolute transition cursor-pointer ${
                          b.selected
                            ? 'bg-slate-950/90 border-2 border-rose-500'
                            : 'bg-rose-500/15 border border-dashed border-rose-500'
                        }`}
                      />
                    ))}
                    {dragRect && (
                      <div
                        style={{
                          left: `${Math.min(dragRect.startX, dragRect.curX) * 100}%`,
                          top: `${Math.min(dragRect.startY, dragRect.curY) * 100}%`,
                          width: `${Math.abs(dragRect.curX - dragRect.startX) * 100}%`,
                          height: `${Math.abs(dragRect.curY - dragRect.startY) * 100}%`,
                        }}
                        className="absolute bg-rose-600/35 border-2 border-rose-600 pointer-events-none"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Right Controls & Detected Match List */}
              <div className="lg:col-span-6 space-y-4">
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Automated PII Pattern Scanner
                    </span>
                    <button
                      type="button"
                      data-testid="redact-scan-btn"
                      onClick={handleScanPii}
                      disabled={isScanning || (selectedCategories.length === 0 && !customPattern.trim())}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-medium transition whitespace-nowrap shrink-0"
                    >
                      {isScanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ScanSearch className="w-3.5 h-3.5" />}
                      <span>{isScanning ? 'Scanning...' : 'Scan Document'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {PII_CATEGORY_OPTIONS.map((opt) => {
                      const active = selectedCategories.includes(opt.key);
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => toggleCategory(opt.key)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium border transition whitespace-nowrap shrink-0 ${
                            active
                              ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-500/40'
                              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Custom keyword or phrase to redact (optional)
                    </label>
                    <input
                      type="text"
                      data-testid="redact-custom-pattern-input"
                      value={customPattern}
                      onChange={(e) => setCustomPattern(e.target.value)}
                      placeholder="e.g. Project Falcon, ACME-2026"
                      className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>
                </div>

                {/* Detected & Manual Queue */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      Redaction Queue ({selectedBoxes.length} / {boxes.length} selected)
                    </span>
                    {boxes.length > 0 && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setBoxes((prev) => prev.map((b) => ({ ...b, selected: true })))}
                          className="text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Select all
                        </button>
                        <button
                          type="button"
                          onClick={() => setBoxes([])}
                          className="text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                        >
                          Clear
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {boxes.length === 0 ? (
                      <div className="p-4 text-xs text-slate-500 dark:text-slate-400 text-center">
                        {hasScanned
                          ? 'No matching PII patterns detected. Drag a rectangle on the page preview to redact manually.'
                          : 'Click "Scan Document" to detect emails, phones, SSNs, cards, or IPs, or drag directly on the page.'}
                      </div>
                    ) : (
                      boxes.map((box) => (
                        <div
                          key={box.id}
                          data-testid={`redact-match-row-${box.id}`}
                          className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        >
                          <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              checked={box.selected}
                              onChange={() =>
                                setBoxes((prev) =>
                                  prev.map((item) =>
                                    item.id === box.id ? { ...item, selected: !item.selected } : item
                                  )
                                )
                              }
                              className="rounded border-slate-300 dark:border-slate-700 text-rose-600 focus:ring-rose-500"
                            />
                            <div className="min-w-0">
                              <div className="font-mono text-slate-900 dark:text-slate-100 truncate">
                                {box.maskedPreview}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                {box.category.toUpperCase()} · Page {box.pageNumber}
                              </div>
                            </div>
                          </label>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setCurrentPage(box.pageNumber)}
                              className="px-2 py-1 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => commitBoxes((prev) => prev.filter((item) => item.id !== box.id))}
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

                {/* Security Mode & Output Filename */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      data-testid="redact-burn-in-checkbox"
                      checked={permanentBurnIn}
                      onChange={(e) => setPermanentBurnIn(e.target.checked)}
                      className="mt-0.5 rounded border-slate-300 dark:border-slate-700 text-rose-600"
                    />
                    <div className="text-xs">
                      <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                        <span>Permanent burn-in (destroy underlying text)</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                        Rasterizes redacted pages at 180 DPI with solid masks so underlying text cannot be copied or searched.
                      </p>
                    </div>
                  </label>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Output file base name
                    </label>
                    <input
                      type="text"
                      data-testid="redact-output-name-input"
                      value={outputFileName}
                      onChange={(e) => setOutputFileName(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-slate-900/80">
          <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {selectedBoxes.length} redaction region(s) armed · Saves new versioned PDF in History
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
              data-testid="execute-redact-btn"
              disabled={!sourceFile || selectedBoxes.length === 0 || isApplying}
              onClick={handleApplyRedaction}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-rose-600 hover:bg-rose-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition whitespace-nowrap shrink-0"
            >
              {isApplying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldAlert className="w-3.5 h-3.5" />}
              <span>{isApplying ? 'Redacting PDF...' : 'Apply Permanent Redaction'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
