/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ScanText, X, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  stripPdfToolSuffix,
  usePersistedToolState,
} from './studioToolsShared';

interface OcrPdfResult extends StudioToolResult {
  wordsRecognized: number;
  meanConfidence: number;
  pagesProcessed: number;
  language: string;
}

interface OcrPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export const OcrPdfModal: React.FC<OcrPdfModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [language, setLanguage] = usePersistedToolState<string>('ocr:language', 'eng');
  const [pageScope, setPageScope] = usePersistedToolState<'all' | 'custom'>('ocr:scope', 'all');
  const [customPages, setCustomPages] = useState<string>('1');
  const [outputFileName, setOutputFileName] = useState<string>('');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<OcrPdfResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const def = initialFileName || historyList[0]?.fileName || '';
    setSelectedFile(def);
    setOutputFileName(def ? `${stripPdfToolSuffix(def)}_ocr` : 'document_ocr');
    setErrorMsg(null);
    setResult(null);
  }, [isOpen, initialFileName, historyList]);

  const handleRunOcr = async () => {
    if (!selectedFile) return;
    setIsRunning(true);
    setErrorMsg(null);
    setResult(null);
    try {
      let pages: number[] | undefined;
      if (pageScope === 'custom' && customPages.trim()) {
        pages = customPages
          .split(',')
          .map((s) => parseInt(s.trim(), 10))
          .filter((n) => Number.isInteger(n) && n >= 1);
      }
      const resp = await fetch('/api/ocr-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({
          fileName: selectedFile,
          language,
          pages,
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'OCR recognition failed.');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'OCR processing failed.');
    } finally {
      setIsRunning(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="ocr-pdf-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-violet-50 dark:bg-violet-500/15 border border-violet-200 dark:border-violet-500/30 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <ScanText className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Searchable OCR Text Layer Generator
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Embeds an invisible searchable vector text layer over scanned/raster PDF pages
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

        <div className="p-5 space-y-4">
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={(file) => {
              setSelectedFile(file);
              setOutputFileName(`${stripPdfToolSuffix(file)}_ocr`);
            }}
            disabled={isRunning}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                OCR Recognition Language
              </label>
              <select
                data-testid="ocr-language-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                <option value="eng">English (eng)</option>
                <option value="deu">German (deu)</option>
                <option value="fra">French (fra)</option>
                <option value="spa">Spanish (spa)</option>
                <option value="ita">Italian (ita)</option>
                <option value="por">Portuguese (por)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Page Scope
              </label>
              <div className="flex gap-2">
                <select
                  value={pageScope}
                  onChange={(e) => setPageScope(e.target.value as 'all' | 'custom')}
                  className="px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  <option value="all">All Pages</option>
                  <option value="custom">Specific Pages</option>
                </select>
                {pageScope === 'custom' && (
                  <input
                    type="text"
                    value={customPages}
                    onChange={(e) => setCustomPages(e.target.value)}
                    placeholder="e.g. 1, 2, 3"
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 font-mono"
                  />
                )}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Output Base Filename
              </label>
              <input
                type="text"
                data-testid="ocr-output-name"
                value={outputFileName}
                onChange={(e) => setOutputFileName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {isRunning && (
            <div className="p-3 rounded-lg bg-violet-50 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-500/30 text-xs text-violet-800 dark:text-violet-200 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Rasterizing pages &amp; running local Tesseract OCR word alignment...</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  <div className="text-[10px] text-slate-500">Pages OCR&apos;d</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{result.pagesProcessed}</div>
                </div>
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  <div className="text-[10px] text-slate-500">Words Embedded</div>
                  <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">{result.wordsRecognized}</div>
                </div>
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  <div className="text-[10px] text-slate-500">Mean Confidence</div>
                  <div className="text-sm font-bold text-violet-700 dark:text-violet-300">{result.meanConfidence}%</div>
                </div>
              </div>
              <StudioResultBanner
                testIdPrefix="ocr"
                headline={`Embedded ${result.wordsRecognized} searchable words (${result.language})`}
                result={result}
                onOpenInViewer={onOpenInViewer}
              />
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-md text-xs font-medium bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="execute-ocr-btn"
            disabled={!selectedFile || isRunning}
            onClick={handleRunOcr}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white transition"
          >
            {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>{isRunning ? 'Running OCR...' : 'Generate Searchable PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
