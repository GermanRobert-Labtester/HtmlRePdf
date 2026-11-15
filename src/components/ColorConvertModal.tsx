/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Palette, X, Loader2, AlertCircle } from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  stripPdfToolSuffix,
  usePersistedToolState,
} from './studioToolsShared';

interface ColorConvertModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export const ColorConvertModal: React.FC<ColorConvertModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [colorProfile, setColorProfile] = usePersistedToolState<'cmyk' | 'gray'>('colorConvert:profile', 'cmyk');
  const [outputFileName, setOutputFileName] = useState<string>('');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<StudioToolResult | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const def = initialFileName || historyList[0]?.fileName || '';
    setSelectedFile(def);
    setOutputFileName(def ? `${stripPdfToolSuffix(def)}_${colorProfile}` : `document_${colorProfile}`);
    setErrorMsg(null);
    setResult(null);
  }, [isOpen, initialFileName, historyList, colorProfile]);

  const handleConvert = async () => {
    if (!selectedFile) return;
    setIsRunning(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/convert-color-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({
          fileName: selectedFile,
          colorProfile,
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Color conversion failed.');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to convert PDF color space.');
    } finally {
      setIsRunning(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="color-convert-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-cyan-50 dark:bg-cyan-500/15 border border-cyan-200 dark:border-cyan-500/30 text-cyan-600 dark:text-cyan-400 flex items-center justify-center">
              <Palette className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                CMYK &amp; Grayscale Print Color Converter
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Remap RGB vectors &amp; raster streams into press-ready DeviceCMYK or DeviceGray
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
              setOutputFileName(`${stripPdfToolSuffix(file)}_${colorProfile}`);
            }}
            disabled={isRunning}
          />

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              data-testid="color-profile-cmyk"
              onClick={() => setColorProfile('cmyk')}
              className={`p-3.5 rounded-xl border text-left transition ${
                colorProfile === 'cmyk'
                  ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-500/10 ring-1 ring-cyan-500/40'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-fuchsia-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-900 dark:bg-slate-200" />
                <span className="text-xs font-bold text-slate-900 dark:text-white ml-1">DeviceCMYK</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Commercial offset printing &amp; prepress RIP separation
              </p>
            </button>

            <button
              type="button"
              data-testid="color-profile-gray"
              onClick={() => setColorProfile('gray')}
              className={`p-3.5 rounded-xl border text-left transition ${
                colorProfile === 'gray'
                  ? 'border-slate-600 bg-slate-100 dark:bg-slate-800/80 ring-1 ring-slate-500/40'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-900 dark:bg-slate-100" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
                <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                <span className="text-xs font-bold text-slate-900 dark:text-white ml-1">DeviceGray</span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Monochrome laser proof &amp; crisp grayscale output
              </p>
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              Output Base Filename
            </label>
            <input
              type="text"
              data-testid="color-output-name"
              value={outputFileName}
              onChange={(e) => setOutputFileName(e.target.value)}
              className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            />
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="color"
              headline={`Converted to ${colorProfile.toUpperCase()} print color space`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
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
            data-testid="execute-color-convert-btn"
            disabled={!selectedFile || isRunning}
            onClick={handleConvert}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white transition"
          >
            {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Palette className="w-3.5 h-3.5" />}
            <span>{isRunning ? 'Converting...' : `Convert to ${colorProfile.toUpperCase()}`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
