/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { X, FileDiff, Loader2, AlertCircle, GitCompareArrows } from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioToolResult,
  stripPdfToolSuffix,
} from './studioToolsShared';

interface WordDiffToken {
  type: 'equal' | 'added' | 'removed';
  text: string;
}

interface PageRedlineDiff {
  pageNumber: number;
  addedWords: number;
  removedWords: number;
  hasChanges: boolean;
  tokens: WordDiffToken[];
}

interface TextRedlineResult extends StudioToolResult {
  baselineFileName: string;
  revisedFileName: string;
  totalAddedWords: number;
  totalRemovedWords: number;
  changedPages: number[];
  pageDiffs: PageRedlineDiff[];
}

interface TextRedlineModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export const TextRedlineModal: React.FC<TextRedlineModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [baselineFile, setBaselineFile] = useState<string>('');
  const [revisedFile, setRevisedFile] = useState<string>('');
  const [outputFileName, setOutputFileName] = useState<string>('');

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<TextRedlineResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const second = historyList[1]?.fileName || historyList[0]?.fileName || '';
    const first = initialFileName || historyList[0]?.fileName || '';
    setBaselineFile(second);
    setRevisedFile(first);
    setOutputFileName(first ? `${stripPdfToolSuffix(first)}_redline` : 'document_redline');
    setErrorMsg(null);
    setResult(null);
  }, [isOpen, initialFileName, historyList]);

  const handleGenerateDiff = async () => {
    if (!baselineFile || !revisedFile) return;
    setIsRunning(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/redline-diff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          baselineFileName: baselineFile,
          revisedFileName: revisedFile,
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to compute redline text diff.');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Redline comparison failed.');
    } finally {
      setIsRunning(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="text-redline-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <FileDiff className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Text Redline &amp; Version Diff
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Compare extracted text across two PDF versions and export a highlighted `_redline` report PDF
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-redline-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {historyList.length === 0 ? (
            <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
              Generate or upload at least one PDF in Output History to run a text redline comparison.
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Baseline PDF (Older Version)
                </label>
                <select
                  data-testid="redline-baseline-select"
                  value={baselineFile}
                  onChange={(e) => setBaselineFile(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {historyList.map((item) => (
                    <option key={item.fileName} value={item.fileName}>
                      {item.fileName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Revised PDF (Newer Version)
                </label>
                <select
                  data-testid="redline-revised-select"
                  value={revisedFile}
                  onChange={(e) => {
                    setRevisedFile(e.target.value);
                    setOutputFileName(`${stripPdfToolSuffix(e.target.value)}_redline`);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {historyList.map((item) => (
                    <option key={item.fileName} value={item.fileName}>
                      {item.fileName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Redline report base name
                </label>
                <input
                  type="text"
                  data-testid="redline-output-name-input"
                  value={outputFileName}
                  onChange={(e) => setOutputFileName(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                />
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
            <div className="space-y-3.5">
              <StudioResultBanner
                testIdPrefix="redline"
                headline={`+${result.totalAddedWords} added · -${result.totalRemovedWords} removed across ${result.changedPages.length} page(s)`}
                detailLine="Inline Redline PDF Report"
                result={result}
                onOpenInViewer={onOpenInViewer}
              />

              <div data-testid="redline-diff-preview" className="space-y-2.5">
                {result.pageDiffs.map((pd) => (
                  <div
                    key={pd.pageNumber}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs border-b border-slate-200 dark:border-slate-800 pb-1.5">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        Page {pd.pageNumber}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums">
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">+{pd.addedWords} added</span>
                        {' · '}
                        <span className="text-rose-700 dark:text-rose-400 font-semibold">-{pd.removedWords} removed</span>
                      </span>
                    </div>
                    <div className="text-xs leading-relaxed font-sans text-slate-800 dark:text-slate-200">
                      {pd.tokens.length === 0 ? (
                        <span className="text-slate-400 italic">(No text on this page)</span>
                      ) : (
                        pd.tokens.map((tok, tIdx) => {
                          if (tok.type === 'added') {
                            return (
                              <span
                                key={tIdx}
                                className="bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-200 px-1 py-0.5 rounded mx-0.5 font-medium underline decoration-emerald-500"
                              >
                                {tok.text}
                              </span>
                            );
                          }
                          if (tok.type === 'removed') {
                            return (
                              <span
                                key={tIdx}
                                className="bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 px-1 py-0.5 rounded mx-0.5 line-through"
                              >
                                {tok.text}
                              </span>
                            );
                          }
                          return <span key={tIdx}> {tok.text} </span>;
                        })
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-slate-900/80">
          <div className="text-xs text-slate-600 dark:text-slate-400">
            Word-level LCS diff · Saves `_redline` comparison PDF in History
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
              data-testid="execute-redline-btn"
              disabled={!baselineFile || !revisedFile || isRunning}
              onClick={handleGenerateDiff}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-amber-600 hover:bg-amber-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition whitespace-nowrap shrink-0"
            >
              {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GitCompareArrows className="w-3.5 h-3.5" />}
              <span>{isRunning ? 'Comparing Text...' : 'Run Text Redline Diff'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
