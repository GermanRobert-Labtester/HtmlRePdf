/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  X,
  Scissors,
  BookOpen,
  FileText,
  Plus,
  Trash2,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Archive,
  Sparkles,
  Layers,
  ArrowRight,
} from 'lucide-react';

export interface SplitPartDraft {
  id: string;
  name: string;
  rangeExpression: string; // e.g. "1-3", "4", "5-8"
  detectedChapter?: string;
}

export interface SplitResultItem {
  fileName: string;
  downloadUrl: string;
  pages: number;
  fileSizeFormatted: string;
  label: string;
  pageRangeLabel: string;
}

export interface SplitResponseData {
  sourceFileName: string;
  sourceTotalPages: number;
  parts: SplitResultItem[];
  zipFileName?: string;
  zipDownloadUrl?: string;
}

export interface ChapterMatch {
  title: string;
  pageNumber: number;
  level: number;
  snippet?: string;
}

interface SplitPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileName: string;
  totalPages: number;
  onSplitSuccess?: (result: SplitResponseData) => void;
}

function parsePageRange(expr: string, maxPages: number): number[] {
  const result: number[] = [];
  const parts = expr.split(',');
  for (const raw of parts) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (trimmed.includes('-')) {
      const [startStr, endStr] = trimmed.split('-');
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);
      if (!isNaN(start) && !isNaN(end) && start <= end) {
        for (let i = Math.max(1, start); i <= Math.min(maxPages, end); i++) {
          result.push(i);
        }
      }
    } else {
      const val = parseInt(trimmed, 10);
      if (!isNaN(val) && val >= 1 && val <= maxPages) {
        result.push(val);
      }
    }
  }
  return Array.from(new Set(result)).sort((a, b) => a - b);
}

export const SplitPdfModal: React.FC<SplitPdfModalProps> = ({
  isOpen,
  onClose,
  fileName,
  totalPages,
  onSplitSuccess,
}) => {
  const [splitMode, setSplitMode] = useState<'custom' | 'chapters' | 'every-page'>('custom');
  const [parts, setParts] = useState<SplitPartDraft[]>([]);
  const [baseName, setBaseName] = useState<string>('');
  const [createZip, setCreateZip] = useState<boolean>(true);

  // Chapter detection state
  const [isDetectingChapters, setIsDetectingChapters] = useState<boolean>(false);
  const [detectedChapters, setDetectedChapters] = useState<ChapterMatch[]>([]);
  const [detectionError, setDetectionError] = useState<string | null>(null);

  // Execution state
  const [isSplitting, setIsSplitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [splitResult, setSplitResult] = useState<SplitResponseData | null>(null);

  // Initialize parts when modal opens or totalPages changes
  useEffect(() => {
    if (!isOpen) return;

    setErrorMsg(null);
    setSplitResult(null);
    setDetectionError(null);

    const safeBase = fileName.replace(/\.pdf$/i, '').replace(/[^a-zA-Z0-9_-]+/g, '_');
    setBaseName(safeBase);

    // Initial default: 2 halves or single pages
    if (totalPages > 1) {
      const mid = Math.ceil(totalPages / 2);
      setParts([
        { id: 'p-1', name: 'Part_1', rangeExpression: `1-${mid}` },
        { id: 'p-2', name: 'Part_2', rangeExpression: `${mid + 1}-${totalPages}` },
      ]);
    } else {
      setParts([{ id: 'p-1', name: 'Page_1', rangeExpression: '1' }]);
    }

    // Auto-detect chapters in background
    detectChapters(fileName);
  }, [isOpen, fileName, totalPages]);

  const detectChapters = async (targetFile: string) => {
    setIsDetectingChapters(true);
    setDetectionError(null);
    try {
      const res = await fetch('/api/detect-chapters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: targetFile }),
      });
      if (res.ok) {
        const data = await res.json();
        setDetectedChapters(data.chapters || []);
      } else {
        setDetectedChapters([]);
      }
    } catch (err: any) {
      console.warn('[SplitModal] Chapter detection error:', err);
      setDetectedChapters([]);
    } finally {
      setIsDetectingChapters(false);
    }
  };

  const applyChapterSplits = (chaptersToApply: ChapterMatch[]) => {
    if (chaptersToApply.length === 0) return;

    const sorted = [...chaptersToApply].sort((a, b) => a.pageNumber - b.pageNumber);
    const newParts: SplitPartDraft[] = [];

    // If first chapter doesn't start at page 1, create a Prelude / Introduction
    if (sorted[0].pageNumber > 1) {
      newParts.push({
        id: `chap-prelude-${Date.now()}`,
        name: 'Introduction',
        rangeExpression: `1-${sorted[0].pageNumber - 1}`,
      });
    }

    for (let i = 0; i < sorted.length; i++) {
      const cur = sorted[i];
      const startPage = cur.pageNumber;
      const endPage = i < sorted.length - 1 ? sorted[i + 1].pageNumber - 1 : totalPages;
      const range = startPage === endPage ? `${startPage}` : `${startPage}-${endPage}`;
      const safeLabel = cur.title.slice(0, 40).replace(/[^a-zA-Z0-9_\- ]+/g, '').trim() || `Chapter_${i + 1}`;

      newParts.push({
        id: `chap-${i}-${Date.now()}`,
        name: safeLabel,
        rangeExpression: range,
        detectedChapter: cur.title,
      });
    }

    setParts(newParts);
    setSplitMode('chapters');
  };

  const applyEveryPageSplit = () => {
    const newParts: SplitPartDraft[] = [];
    for (let i = 1; i <= totalPages; i++) {
      newParts.push({
        id: `single-p-${i}`,
        name: `Page_${i}`,
        rangeExpression: `${i}`,
      });
    }
    setParts(newParts);
    setSplitMode('every-page');
  };

  const addPart = () => {
    const nextIdx = parts.length + 1;
    setParts((prev) => [
      ...prev,
      {
        id: `custom-p-${Date.now()}`,
        name: `Part_${nextIdx}`,
        rangeExpression: '',
      },
    ]);
  };

  const removePart = (id: string) => {
    setParts((prev) => prev.filter((p) => p.id !== id));
  };

  const updatePart = (id: string, updates: Partial<SplitPartDraft>) => {
    setParts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  };

  const handleExecuteSplit = async () => {
    setErrorMsg(null);
    setIsSplitting(true);
    try {
      // Validate all parts
      const payloadParts = parts.map((p) => {
        const pages = parsePageRange(p.rangeExpression, totalPages);
        return {
          name: p.name.trim() || 'Split_Part',
          pageNumbers: pages,
        };
      });

      const invalidPartIdx = payloadParts.findIndex((p) => p.pageNumbers.length === 0);
      if (invalidPartIdx >= 0) {
        throw new Error(`Part #${invalidPartIdx + 1} ("${parts[invalidPartIdx].name}") has no valid pages specified.`);
      }

      const res = await fetch('/api/split-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName,
          parts: payloadParts,
          baseName: baseName.trim() || undefined,
          createZip,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Split failed' }));
        throw new Error(err.error || 'Failed to split PDF');
      }

      const data: SplitResponseData = await res.json();
      setSplitResult(data);
      if (onSplitSuccess) {
        onSplitSuccess(data);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred during splitting.');
    } finally {
      setIsSplitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="split-pdf-modal"
      className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-5"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/90 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/95 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 border-indigo-200 text-indigo-600 dark:bg-indigo-500/15 border dark:border-indigo-500/30 flex items-center justify-center dark:text-indigo-400">
              <Scissors className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Split PDF Document</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono tabular-nums font-medium bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 border dark:border-slate-700">
                  {totalPages} {totalPages === 1 ? 'page' : 'pages'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate max-w-md">
                Split <span className="font-mono text-slate-800 dark:text-slate-300">{fileName}</span> into individual PDF files
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-split-modal-btn"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-700/60 rounded-lg text-xs text-rose-800 dark:text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Result view if already completed */}
          {splitResult ? (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/50 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 font-semibold text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    Successfully split into {splitResult.parts.length} individual PDF{' '}
                    {splitResult.parts.length === 1 ? 'file' : 'files'}!
                  </span>
                </div>
                <p className="text-[11px] text-slate-700 dark:text-slate-300">
                  Each split document is saved in your generated output library and immediately ready to download.
                </p>

                {splitResult.zipDownloadUrl && (
                  <div className="pt-2 flex items-center gap-3">
                    <a
                      href={splitResult.zipDownloadUrl}
                      download={splitResult.zipFileName}
                      data-testid="download-split-zip-btn"
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>Download All as ZIP Archive</span>
                    </a>
                    <span className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                      {splitResult.zipFileName}
                    </span>
                  </div>
                )}
              </div>

              {/* Individual Split Output Cards */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200">Generated Split Files</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {splitResult.parts.map((p, idx) => (
                    <div
                      key={p.fileName}
                      className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-200 truncate">
                          <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                          <span className="truncate">{p.label}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                          {p.pageRangeLabel} • {p.pages} {p.pages === 1 ? 'page' : 'pages'} • {p.fileSizeFormatted}
                        </div>
                      </div>
                      <a
                        href={p.downloadUrl}
                        download={p.fileName}
                        data-testid={`download-split-part-${idx}`}
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 text-blue-700 border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-blue-400 rounded-md text-[11px] font-medium flex items-center gap-1 border dark:border-slate-700 shrink-0 transition"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </a>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSplitResult(null)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 rounded-lg text-xs font-medium"
                >
                  Configure Another Split
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Presets & Quick Modes Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl">
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-slate-600 dark:text-slate-400 font-medium mr-1">Split Strategy:</span>
                  <button
                    type="button"
                    data-testid="split-mode-custom-btn"
                    onClick={() => setSplitMode('custom')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      splitMode === 'custom'
                        ? 'bg-blue-600 text-white font-semibold shadow-sm'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 dark:border-transparent dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    Custom Ranges
                  </button>
                  <button
                    type="button"
                    data-testid="split-mode-every-page-btn"
                    onClick={applyEveryPageSplit}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition ${
                      splitMode === 'every-page'
                        ? 'bg-blue-600 text-white font-semibold shadow-sm'
                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 dark:border-transparent dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    Every Page ({totalPages})
                  </button>
                </div>

                {/* Chapter detection banner / quick apply */}
                <div className="flex items-center gap-2">
                  {isDetectingChapters ? (
                    <span className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
                      <Loader2 className="w-3 h-3 animate-spin text-indigo-600 dark:text-indigo-400" />
                      <span>Scanning chapter headings...</span>
                    </span>
                  ) : detectedChapters.length > 0 ? (
                    <button
                      type="button"
                      data-testid="apply-chapter-splits-btn"
                      onClick={() => applyChapterSplits(detectedChapters)}
                      className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-600/20 dark:hover:bg-indigo-600/30 dark:text-indigo-300 border dark:border-indigo-500/40 rounded-md text-xs font-medium flex items-center gap-1.5 transition"
                      title="Split by detected chapter headings in text"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Split by Chapters ({detectedChapters.length} detected)</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500 italic">
                      No chapter headings detected automatically
                    </span>
                  )}
                </div>
              </div>

              {/* Detected Chapter Pill List */}
              {detectedChapters.length > 0 && (
                <div className="p-2.5 bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900/40 rounded-xl space-y-1.5">
                  <div className="text-[10px] uppercase font-semibold text-indigo-700 dark:text-indigo-400 tracking-wider flex items-center gap-1.5">
                    <BookOpen className="w-3 h-3" />
                    <span>Detected Chapter Boundaries</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {detectedChapters.map((chap, idx) => (
                      <button
                        key={`${chap.title}-${chap.pageNumber}-${idx}`}
                        type="button"
                        onClick={() => {
                          // Quick add a part starting at this chapter
                          const nextChap = detectedChapters[idx + 1];
                          const end = nextChap ? nextChap.pageNumber - 1 : totalPages;
                          const range = chap.pageNumber === end ? `${chap.pageNumber}` : `${chap.pageNumber}-${end}`;
                          setParts((prev) => [
                            ...prev,
                            {
                              id: `quick-chap-${Date.now()}-${idx}`,
                              name: chap.title.slice(0, 32),
                              rangeExpression: range,
                              detectedChapter: chap.title,
                            },
                          ]);
                        }}
                        className="px-2 py-0.5 bg-white hover:bg-indigo-100 border-indigo-200 text-indigo-800 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 border dark:border-indigo-800/60 rounded text-[11px] dark:text-indigo-200 flex items-center gap-1 font-mono transition"
                        title="Click to add as split part"
                      >
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">P{chap.pageNumber}:</span>
                        <span className="truncate max-w-[200px]">{chap.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Split Parts Editor Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 tabular-nums">
                    <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>Split Part Definitions ({parts.length})</span>
                  </span>
                  <button
                    type="button"
                    data-testid="add-split-part-btn"
                    onClick={addPart}
                    className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-blue-700 border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-blue-400 border dark:border-slate-700 rounded-md text-xs font-medium flex items-center gap-1 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Part</span>
                  </button>
                </div>

                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-950/50">
                  <div className="grid grid-cols-12 gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-900/80 text-[11px] font-semibold text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <div className="col-span-1 text-center">#</div>
                    <div className="col-span-5">Part Label / Name</div>
                    <div className="col-span-4">Page Range (e.g. 1-3, 5)</div>
                    <div className="col-span-2 text-right">Pages / Actions</div>
                  </div>

                  <div className="divide-y divide-slate-200 dark:divide-slate-800/60 max-h-64 overflow-y-auto">
                    {parts.map((p, idx) => {
                      const matchedPages = parsePageRange(p.rangeExpression, totalPages);
                      const isValid = matchedPages.length > 0;
                      return (
                        <div
                          key={p.id}
                          data-testid={`split-part-row-${idx}`}
                          className="grid grid-cols-12 gap-2 px-3 py-2 items-center text-xs hover:bg-slate-50 dark:hover:bg-slate-900/40"
                        >
                          <div className="col-span-1 text-center font-mono tabular-nums text-slate-500 text-[11px]">
                            {idx + 1}
                          </div>
                          <div className="col-span-5">
                            <input
                              type="text"
                              value={p.name}
                              onChange={(e) => updatePart(p.id, { name: e.target.value })}
                              placeholder={`Part_${idx + 1}`}
                              data-testid={`split-part-name-${idx}`}
                              className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded px-2 py-1 text-xs text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500"
                            />
                            {p.detectedChapter && (
                              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 truncate block mt-0.5">
                                Linked: {p.detectedChapter}
                              </span>
                            )}
                          </div>
                          <div className="col-span-4">
                            <input
                              type="text"
                              value={p.rangeExpression}
                              onChange={(e) => updatePart(p.id, { rangeExpression: e.target.value })}
                              placeholder={`1-${totalPages}`}
                              data-testid={`split-part-range-${idx}`}
                              className={`w-full bg-white dark:bg-slate-900 border rounded px-2 py-1 text-xs font-mono text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none ${
                                !isValid && p.rangeExpression
                                  ? 'border-rose-500/70 focus:border-rose-500'
                                  : 'border-slate-300 dark:border-slate-700/80 focus:border-blue-500'
                              }`}
                            />
                          </div>
                          <div className="col-span-2 flex items-center justify-end gap-2">
                            <span
                              className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded ${
                                isValid
                                  ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 border dark:border-blue-800/60'
                                  : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 border dark:border-rose-800/60'
                              }`}
                            >
                              {matchedPages.length} {matchedPages.length === 1 ? 'p' : 'pp'}
                            </span>
                            {parts.length > 1 && (
                              <button
                                type="button"
                                onClick={() => removePart(p.id)}
                                data-testid={`split-part-delete-${idx}`}
                                className="p-1 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 rounded transition"
                                title="Remove part"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Options & Output naming */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Output Base Prefix
                  </label>
                  <input
                    type="text"
                    value={baseName}
                    onChange={(e) => setBaseName(e.target.value)}
                    placeholder="document_split"
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="flex items-center gap-2 pt-5">
                  <input
                    type="checkbox"
                    id="createZipCheckbox"
                    checked={createZip}
                    onChange={(e) => setCreateZip(e.target.checked)}
                    className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 accent-blue-600 focus:ring-0"
                  />
                  <label
                    htmlFor="createZipCheckbox"
                    className="text-xs text-slate-700 dark:text-slate-300 select-none cursor-pointer flex items-center gap-1.5"
                  >
                    <Archive className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Bundle all split files into a downloadable .zip archive</span>
                  </label>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Modal Footer */}
        {!splitResult && (
          <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-between shrink-0">
            <span className="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
              Valid pages:{' '}
              <strong className="text-slate-900 dark:text-slate-200">
                {parts.reduce(
                  (acc, p) => acc + parsePageRange(p.rangeExpression, totalPages).length,
                  0
                )}
              </strong>{' '}
              total pages across {parts.length} files
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 text-xs font-medium transition"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="execute-split-btn"
                disabled={isSplitting || parts.length === 0}
                onClick={handleExecuteSplit}
                className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition"
              >
                {isSplitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Scissors className="w-3.5 h-3.5" />
                )}
                <span>Split PDF ({parts.length} files)</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
