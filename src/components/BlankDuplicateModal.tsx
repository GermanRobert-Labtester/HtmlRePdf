/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { FileX2, X, Loader2, AlertCircle, Search, Sparkles } from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  stripPdfToolSuffix,
  usePersistedToolState,
} from './studioToolsShared';

interface PageFinding {
  pageNumber: number;
  textChars: number;
  inkRatioPct: number;
  duplicateOfPage: number | null;
  similarityPct: number;
  classification: 'normal' | 'blank' | 'duplicate';
  reason: string;
}

interface BlankDuplicateModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export const BlankDuplicateModal: React.FC<BlankDuplicateModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [blankThresh, setBlankThresh] = usePersistedToolState<number>('blankDup:inkThresh', 0.35);
  const [dupThresh, setDupThresh] = usePersistedToolState<number>('blankDup:simThresh', 97);
  const [findings, setFindings] = useState<PageFinding[] | null>(null);
  const [selectedToRemove, setSelectedToRemove] = useState<number[]>([]);
  const [outputFileName, setOutputFileName] = useState<string>('');
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [isCleaning, setIsCleaning] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<StudioToolResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const def = initialFileName || historyList[0]?.fileName || '';
    setSelectedFile(def);
    setOutputFileName(def ? `${stripPdfToolSuffix(def)}_cleaned` : 'document_cleaned');
    setFindings(null);
    setSelectedToRemove([]);
    setErrorMsg(null);
    setResult(null);
  }, [isOpen, initialFileName, historyList]);

  const handleScan = async () => {
    if (!selectedFile) return;
    setIsScanning(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/detect-clean-pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({
          fileName: selectedFile,
          action: 'detect',
          blankInkThresholdPct: blankThresh,
          duplicateSimilarityPct: dupThresh,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Page inspection failed.');
      setFindings(data.findings || []);
      const flagged = [...(data.blankPages || []), ...(data.duplicatePages || [])];
      setSelectedToRemove(Array.from(new Set(flagged)));
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to detect blank/duplicate pages.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleClean = async () => {
    if (!selectedFile || selectedToRemove.length === 0) return;
    setIsCleaning(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/detect-clean-pages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({
          fileName: selectedFile,
          action: 'clean',
          pagesToRemove: selectedToRemove,
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to remove flagged pages.');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Cleanup failed.');
    } finally {
      setIsCleaning(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="blank-duplicate-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] shadow-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <FileX2 className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Blank &amp; Duplicate Page Auto-Detector
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Scores canvas ink coverage &amp; 16×16 luma similarity to prune blank or repeated pages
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

        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={(file) => {
              setSelectedFile(file);
              setFindings(null);
              setSelectedToRemove([]);
              setOutputFileName(`${stripPdfToolSuffix(file)}_cleaned`);
            }}
            disabled={isScanning || isCleaning}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Max Blank Ink %</label>
              <input
                type="number"
                step="0.05"
                min="0"
                max="10"
                value={blankThresh}
                onChange={(e) => setBlankThresh(Number(e.target.value) || 0.35)}
                className="w-full px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Duplicate Match %</label>
              <input
                type="number"
                step="0.5"
                min="75"
                max="100"
                value={dupThresh}
                onChange={(e) => setDupThresh(Number(e.target.value) || 97)}
                className="w-full px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono"
              />
            </div>
            <div className="flex items-end">
              <button
                type="button"
                data-testid="scan-blank-dup-btn"
                disabled={!selectedFile || isScanning}
                onClick={handleScan}
                className="w-full px-3 py-1.5 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 disabled:opacity-50"
              >
                {isScanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                <span>{isScanning ? 'Scanning...' : 'Analyze Pages'}</span>
              </button>
            </div>
          </div>

          {findings && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                <span>
                  Found{' '}
                  <strong className="text-slate-900 dark:text-white font-mono">
                    {findings.filter((f) => f.classification !== 'normal').length}
                  </strong>{' '}
                  flagged page(s) out of {findings.length}
                </span>
                <span>Check pages to remove in cleaned output</span>
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                {findings.map((f) => {
                  const checked = selectedToRemove.includes(f.pageNumber);
                  return (
                    <label
                      key={f.pageNumber}
                      className={`px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer ${
                        f.classification !== 'normal'
                          ? 'bg-amber-50/70 dark:bg-amber-950/20'
                          : 'bg-white dark:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedToRemove((p) => [...p, f.pageNumber]);
                            else setSelectedToRemove((p) => p.filter((x) => x !== f.pageNumber));
                          }}
                          className="rounded accent-amber-600"
                        />
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                            Page {f.pageNumber}
                            <span
                              className={`ml-2 text-[10px] font-sans uppercase px-1.5 py-0.5 rounded ${
                                f.classification === 'blank'
                                  ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                  : f.classification === 'duplicate'
                                  ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                  : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              {f.classification}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-400">{f.reason}</div>
                        </div>
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0 text-right">
                        <div>{f.inkRatioPct}% ink</div>
                        <div>{f.textChars} chars</div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="blank-dup"
              headline={`Removed ${selectedToRemove.length} flagged page(s)`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-900/80 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-md text-xs font-medium bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="execute-clean-pages-btn"
            disabled={!selectedFile || selectedToRemove.length === 0 || isCleaning}
            onClick={handleClean}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white transition"
          >
            {isCleaning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>Remove {selectedToRemove.length} Selected Page(s)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
