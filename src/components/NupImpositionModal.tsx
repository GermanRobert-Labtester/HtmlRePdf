/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { X, LayoutGrid, Loader2, AlertCircle } from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  stripPdfToolSuffix,
} from './studioToolsShared';

interface ImposeNupResultData extends StudioToolResult {
  sourcePages: number;
  sheetCount: number;
  pagesPerSheet: number;
  layoutMode: 'grid' | 'booklet';
}

interface NupImpositionModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  initialPageCount?: number;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export const NupImpositionModal: React.FC<NupImpositionModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  initialPageCount = 1,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [sourceFile, setSourceFile] = useState<string>(initialFileName);
  const [sourcePages, setSourcePages] = useState<number>(Math.max(1, initialPageCount));
  const [layoutMode, setLayoutMode] = useState<'grid' | 'booklet'>('grid');
  const [pagesPerSheet, setPagesPerSheet] = useState<2 | 4 | 6>(2);
  const [sheetSize, setSheetSize] = useState<'A4' | 'Letter' | 'Legal'>('A4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [marginPt, setMarginPt] = useState<number>(24);
  const [gutterPt, setGutterPt] = useState<number>(14);
  const [drawCutMarks, setDrawCutMarks] = useState<boolean>(true);
  const [outputFileName, setOutputFileName] = useState<string>('');

  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ImposeNupResultData | null>(null);

  const refreshPageCount = async (targetFile: string) => {
    if (!targetFile) return;
    try {
      const resp = await fetch(`/api/pdf-info/${encodeURIComponent(targetFile)}`);
      if (!resp.ok) return;
      const data = await resp.json();
      if (data.pages) setSourcePages(data.pages);
    } catch {
      // keep fallback count
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const target = initialFileName || historyList[0]?.fileName || '';
    setSourceFile(target);
    setResult(null);
    setErrorMsg(null);
    setOutputFileName(target ? `${stripPdfToolSuffix(target)}_nup` : 'document_nup');
    if (target) refreshPageCount(target);
  }, [isOpen, initialFileName]);

  const handleSourceChange = (nextFile: string) => {
    setSourceFile(nextFile);
    setResult(null);
    setErrorMsg(null);
    setOutputFileName(`${stripPdfToolSuffix(nextFile)}_nup`);
    refreshPageCount(nextFile);
  };

  const effectivePerSheet = layoutMode === 'booklet' ? 2 : pagesPerSheet;
  const effectiveLandscape =
    orientation === 'landscape'
      ? true
      : orientation === 'portrait'
      ? false
      : effectivePerSheet === 2 || effectivePerSheet === 6;

  const previewSheetCount = useMemo(() => {
    if (layoutMode === 'booklet') {
      const padded = Math.max(4, Math.ceil(sourcePages / 4) * 4);
      return padded / 2;
    }
    return Math.max(1, Math.ceil(sourcePages / effectivePerSheet));
  }, [layoutMode, sourcePages, effectivePerSheet]);

  const previewSlots = useMemo(() => {
    if (layoutMode === 'booklet') {
      const padded = Math.max(4, Math.ceil(sourcePages / 4) * 4);
      return [padded <= sourcePages ? padded : null, 1 <= sourcePages ? 1 : null];
    }
    return Array.from({ length: effectivePerSheet }, (_, i) => (i + 1 <= sourcePages ? i + 1 : null));
  }, [layoutMode, sourcePages, effectivePerSheet]);

  const cols =
    effectivePerSheet === 2
      ? effectiveLandscape
        ? 2
        : 1
      : effectivePerSheet === 4
      ? 2
      : effectiveLandscape
      ? 3
      : 2;

  const handleApply = async () => {
    if (!sourceFile) return;
    setIsApplying(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/impose-nup-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: sourceFile,
          pagesPerSheet: effectivePerSheet,
          layoutMode,
          sheetSize,
          orientation,
          gutterPt,
          marginPt,
          drawCutMarks,
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'N-Up imposition failed');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Imposition failed.');
    } finally {
      setIsApplying(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="nup-imposition-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <LayoutGrid className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Multi-Page N-Up Print Imposition
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Combine multiple PDF pages per print sheet or saddle-stitch booklet signature with cut marks
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-nup-modal-btn"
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
              testIdPrefix="nup"
              headline={`Imposed ${result.sourcePages} source page(s) onto ${result.sheetCount} ${
                result.layoutMode === 'booklet' ? 'booklet' : `${result.pagesPerSheet}-up`
              } sheet(s)`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}

          {sourceFile && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Settings */}
              <div className="lg:col-span-7 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3.5">
                <div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                    Imposition Layout
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: '2up', label: '2-Up Grid', mode: 'grid' as const, per: 2 as const },
                      { id: '4up', label: '4-Up Grid', mode: 'grid' as const, per: 4 as const },
                      { id: '6up', label: '6-Up Grid', mode: 'grid' as const, per: 6 as const },
                      { id: 'booklet', label: '2-Up Booklet', mode: 'booklet' as const, per: 2 as const },
                    ].map((opt) => {
                      const active =
                        opt.mode === 'booklet'
                          ? layoutMode === 'booklet'
                          : layoutMode === 'grid' && pagesPerSheet === opt.per;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`nup-layout-${opt.id}`}
                          onClick={() => {
                            setLayoutMode(opt.mode);
                            setPagesPerSheet(opt.per);
                          }}
                          className={`px-3 py-2 rounded-lg border text-xs font-medium transition whitespace-nowrap ${
                            active
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Target sheet paper
                    </label>
                    <select
                      data-testid="nup-sheet-size-select"
                      value={sheetSize}
                      onChange={(e) => setSheetSize(e.target.value as any)}
                      className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    >
                      <option value="A4">A4 (210 × 297 mm)</option>
                      <option value="Letter">US Letter (8.5 × 11 in)</option>
                      <option value="Legal">US Legal (8.5 × 14 in)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Sheet orientation
                    </label>
                    <select
                      value={orientation}
                      onChange={(e) => setOrientation(e.target.value as any)}
                      className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    >
                      <option value="auto">Auto (Optimal Fit)</option>
                      <option value="landscape">Landscape</option>
                      <option value="portrait">Portrait</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1 tabular-nums">
                      Outer margin (pt)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={72}
                      value={marginPt}
                      onChange={(e) => setMarginPt(Math.max(0, Math.min(72, parseInt(e.target.value, 10) || 0)))}
                      className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1 tabular-nums">
                      Cell gutter spacing (pt)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={48}
                      value={gutterPt}
                      onChange={(e) => setGutterPt(Math.max(0, Math.min(48, parseInt(e.target.value, 10) || 0)))}
                      className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      data-testid="nup-cut-marks-checkbox"
                      checked={drawCutMarks}
                      onChange={(e) => setDrawCutMarks(e.target.checked)}
                      className="rounded border-slate-300 dark:border-slate-700 text-indigo-600"
                    />
                    <span>Draw hairline cell borders & fold marks</span>
                  </label>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Output file base name
                  </label>
                  <input
                    type="text"
                    data-testid="nup-output-name-input"
                    value={outputFileName}
                    onChange={(e) => setOutputFileName(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {/* Right: Live Sheet Schematic Diagram */}
              <div className="lg:col-span-5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex flex-col items-center gap-3">
                <div className="w-full flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Sheet 1 Schematic
                  </span>
                  <span>
                    {sourcePages} source -&gt; {previewSheetCount} sheet(s)
                  </span>
                </div>

                <div
                  data-testid="nup-schematic-preview"
                  style={{
                    gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                    padding: `${Math.max(8, Math.round(marginPt * 0.45))}px`,
                    gap: `${Math.max(4, Math.round(gutterPt * 0.5))}px`,
                  }}
                  className={`bg-white rounded shadow-md border border-slate-300 grid transition-all ${
                    effectiveLandscape ? 'w-72 h-52' : 'w-52 h-72'
                  }`}
                >
                  {previewSlots.map((pg, idx) => (
                    <div
                      key={idx}
                      className={`rounded-sm flex flex-col items-center justify-center text-xs font-mono tabular-nums ${
                        drawCutMarks
                          ? 'border border-dashed border-slate-400 bg-slate-50 text-slate-700'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {pg ? (
                        <>
                          <span className="font-bold text-slate-800">P.{pg}</span>
                          <span className="text-[10px] text-slate-500">Slot {idx + 1}</span>
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-400">Blank</span>
                      )}
                    </div>
                  ))}
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                  {layoutMode === 'booklet'
                    ? 'Booklet saddle-stitch pairs outer & inner pages for duplex folding.'
                    : `${effectivePerSheet}-up grid scales vector source pages proportionally into ${sheetSize} cells.`}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-slate-900/80">
          <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {sourcePages} source page(s) · Output: {previewSheetCount} {sheetSize} sheet(s)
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
              data-testid="execute-nup-btn"
              disabled={!sourceFile || isApplying}
              onClick={handleApply}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition whitespace-nowrap shrink-0"
            >
              {isApplying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <LayoutGrid className="w-3.5 h-3.5" />}
              <span>{isApplying ? 'Imposing Sheets...' : 'Generate N-Up PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
