/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { X, Maximize2, Loader2, AlertCircle, Check } from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  stripPdfToolSuffix,
} from './studioToolsShared';

interface NormalizeBleedResult extends StudioToolResult {
  targetSize: 'A4' | 'Letter' | 'Legal';
  bleedPt: number;
  marginPt: number;
}

interface NormalizeBleedModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export const NormalizeBleedModal: React.FC<NormalizeBleedModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [sourceFile, setSourceFile] = useState<string>(initialFileName);
  const [targetSize, setTargetSize] = useState<'A4' | 'Letter' | 'Legal'>('A4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [marginPt, setMarginPt] = useState<number>(18);
  const [bleedPt, setBleedPt] = useState<number>(8.5);
  const [drawTrimMarks, setDrawTrimMarks] = useState<boolean>(true);
  const [outputFileName, setOutputFileName] = useState<string>('');

  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<NormalizeBleedResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const target = initialFileName || historyList[0]?.fileName || '';
    setSourceFile(target);
    setErrorMsg(null);
    setResult(null);
    setOutputFileName(target ? `${stripPdfToolSuffix(target)}_normalized` : 'document_normalized');
  }, [isOpen, initialFileName]);

  const handleNormalize = async () => {
    if (!sourceFile) return;
    setIsApplying(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/normalize-bleed-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: sourceFile,
          targetSize,
          orientation,
          marginPt,
          bleedPt,
          drawTrimMarks,
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to normalize PDF margins & bleed.');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Page normalization failed.');
    } finally {
      setIsApplying(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="normalize-bleed-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-200 dark:border-cyan-500/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Maximize2 className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Page Margin &amp; Bleed Normalizer
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Standardize mixed page dimensions into uniform print MediaBox, BleedBox, and TrimBox with crop ticks
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-normalize-modal-btn"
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
              setResult(null);
              setErrorMsg(null);
              setOutputFileName(`${stripPdfToolSuffix(nextFile)}_normalized`);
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
              testIdPrefix="normalize"
              headline={`Normalized ${result.pages} page(s) to ${result.targetSize} + ${result.bleedPt}pt bleed`}
              detailLine={`${result.marginPt}pt safe inset margin`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            {/* Schematic Print Box Diagram */}
            <div className="md:col-span-5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex flex-col items-center gap-2.5">
              <div className="w-44 h-60 bg-cyan-50 dark:bg-cyan-950/30 border border-dashed border-cyan-500 p-2 relative flex items-center justify-center">
                <span className="absolute top-0.5 left-1.5 text-[9px] font-mono text-cyan-700 dark:text-cyan-300">
                  Bleed {bleedPt}pt
                </span>
                <div className="w-full h-full bg-white dark:bg-slate-900 border border-slate-400 dark:border-slate-600 p-3 relative flex items-center justify-center">
                  <span className="absolute bottom-0.5 right-1.5 text-[9px] font-mono text-slate-500 dark:text-slate-400">
                    Trim: {targetSize}
                  </span>
                  <div className="w-full h-full border border-dotted border-indigo-400 bg-indigo-50/40 dark:bg-indigo-950/30 flex flex-col items-center justify-center text-center p-2">
                    <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">Safe Content</span>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {marginPt}pt inset
                    </span>
                  </div>
                </div>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {drawTrimMarks ? 'Corner trim ticks enabled' : 'No crop marks'} · {orientation}
              </div>
            </div>

            {/* Settings */}
            <div className="md:col-span-7 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Standard Paper Size
                  </label>
                  <select
                    data-testid="normalize-size-select"
                    value={targetSize}
                    onChange={(e) => setTargetSize(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    <option value="A4">A4 (210 × 297 mm)</option>
                    <option value="Letter">US Letter (8.5 × 11 in)</option>
                    <option value="Legal">US Legal (8.5 × 14 in)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Orientation Handling
                  </label>
                  <select
                    data-testid="normalize-orientation-select"
                    value={orientation}
                    onChange={(e) => setOrientation(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    <option value="auto">Auto (Match source page)</option>
                    <option value="portrait">Force Portrait</option>
                    <option value="landscape">Force Landscape</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1 tabular-nums">
                    Safe Inset Margin: {marginPt} pt
                  </label>
                  <input
                    type="range"
                    data-testid="normalize-margin-range"
                    min={0}
                    max={60}
                    step={2}
                    value={marginPt}
                    onChange={(e) => setMarginPt(Number(e.target.value))}
                    className="w-full accent-cyan-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1 tabular-nums">
                    Print Bleed Extension: {bleedPt} pt
                  </label>
                  <select
                    data-testid="normalize-bleed-select"
                    value={String(bleedPt)}
                    onChange={(e) => setBleedPt(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 tabular-nums"
                  >
                    <option value="0">0 pt (Trim only)</option>
                    <option value="8.5">8.5 pt (3 mm ISO Print Bleed)</option>
                    <option value="9">9 pt (0.125 in US Print Bleed)</option>
                    <option value="14">14 pt (5 mm Heavy Bleed)</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  data-testid="normalize-trim-marks-checkbox"
                  checked={drawTrimMarks}
                  onChange={(e) => setDrawTrimMarks(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-700 text-cyan-600"
                />
                <span>Draw corner TrimBox crop ticks inside bleed margin</span>
              </label>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Output file base name
                </label>
                <input
                  type="text"
                  data-testid="normalize-output-name-input"
                  value={outputFileName}
                  onChange={(e) => setOutputFileName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-slate-900/80">
          <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            Sets MediaBox, BleedBox &amp; TrimBox · Saves `_normalized` PDF in History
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
              data-testid="execute-normalize-btn"
              disabled={!sourceFile || isApplying}
              onClick={handleNormalize}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition whitespace-nowrap shrink-0"
            >
              {isApplying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              <span>{isApplying ? 'Normalizing Pages...' : 'Normalize Margins & Bleed'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
