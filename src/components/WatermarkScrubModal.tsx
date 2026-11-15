/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { X, Stamp, Loader2, AlertCircle, Eraser } from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  stripPdfToolSuffix,
} from './studioToolsShared';

type ScrubbableField =
  | 'title'
  | 'author'
  | 'subject'
  | 'keywords'
  | 'creator'
  | 'producer'
  | 'creationDate'
  | 'modificationDate'
  | 'xmp'
  | 'annotations';

interface InspectedPrivacyInfo {
  pages: number;
  metadata: {
    title?: string;
    author?: string;
    subject?: string;
    keywords?: string | string[];
    creator?: string;
    producer?: string;
    creationDate?: string;
    modificationDate?: string;
    hasXmpStream: boolean;
    annotationCount: number;
  };
}

interface WatermarkScrubResultData extends StudioToolResult {
  watermarkedPages: number[];
  scrubbedFields: ScrubbableField[];
}

interface WatermarkScrubModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

const SCRUB_FIELD_LABELS: Array<{ key: ScrubbableField; label: string }> = [
  { key: 'author', label: 'Author' },
  { key: 'title', label: 'Document Title' },
  { key: 'subject', label: 'Subject' },
  { key: 'keywords', label: 'Keywords' },
  { key: 'creator', label: 'Creator App' },
  { key: 'producer', label: 'PDF Producer' },
  { key: 'creationDate', label: 'Creation Timestamp' },
  { key: 'modificationDate', label: 'Modification Timestamp' },
  { key: 'xmp', label: 'Embedded XMP Stream' },
  { key: 'annotations', label: 'PDF Annotations' },
];

export const WatermarkScrubModal: React.FC<WatermarkScrubModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [sourceFile, setSourceFile] = useState<string>(initialFileName);
  const [inspected, setInspected] = useState<InspectedPrivacyInfo | null>(null);
  const [isInspecting, setIsInspecting] = useState<boolean>(false);

  const [wmEnabled, setWmEnabled] = useState<boolean>(true);
  const [wmText, setWmText] = useState<string>('CONFIDENTIAL');
  const [wmMode, setWmMode] = useState<'diagonal' | 'tiled' | 'banner'>('diagonal');
  const [wmOpacity, setWmOpacity] = useState<number>(0.22);
  const [wmFontSize, setWmFontSize] = useState<number>(44);
  const [wmColor, setWmColor] = useState<string>('#dc2626');
  const [wmPageRange, setWmPageRange] = useState<string>('all');

  const [scrubFields, setScrubFields] = useState<ScrubbableField[]>(['creator', 'producer', 'xmp']);
  const [outputFileName, setOutputFileName] = useState<string>('');

  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<WatermarkScrubResultData | null>(null);

  const loadPrivacyMetadata = async (targetFile: string) => {
    if (!targetFile) return;
    setIsInspecting(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/inspect-privacy-metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: targetFile }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Metadata inspection failed');
      setInspected(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to inspect metadata.');
    } finally {
      setIsInspecting(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const target = initialFileName || historyList[0]?.fileName || '';
    setSourceFile(target);
    setResult(null);
    setErrorMsg(null);
    setOutputFileName(target ? `${stripPdfToolSuffix(target)}_watermarked` : 'document_watermarked');
    if (target) {
      loadPrivacyMetadata(target);
    } else {
      setInspected(null);
    }
  }, [isOpen, initialFileName]);

  const handleSourceChange = (nextFile: string) => {
    setSourceFile(nextFile);
    setResult(null);
    setErrorMsg(null);
    setOutputFileName(`${stripPdfToolSuffix(nextFile)}_watermarked`);
    loadPrivacyMetadata(nextFile);
  };

  const toggleScrubField = (field: ScrubbableField) => {
    setScrubFields((prev) =>
      prev.includes(field) ? prev.filter((f) => f !== field) : [...prev, field]
    );
  };

  const getFieldValuePreview = (key: ScrubbableField): string => {
    if (!inspected) return '—';
    const m = inspected.metadata;
    if (key === 'xmp') return m.hasXmpStream ? 'Present' : 'None';
    if (key === 'annotations') return `${m.annotationCount} item(s)`;
    const raw = (m as any)[key];
    if (Array.isArray(raw)) return raw.join(', ') || 'Empty';
    return raw ? String(raw) : 'Empty';
  };

  const handleApply = async () => {
    if (!sourceFile) return;
    setIsApplying(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/watermark-scrub-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: sourceFile,
          watermark: {
            enabled: wmEnabled,
            text: wmText,
            mode: wmMode,
            opacity: wmOpacity,
            fontSize: wmFontSize,
            color: wmColor,
            pageRange: wmPageRange,
          },
          scrubFields,
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to stamp or scrub PDF');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Operation failed.');
    } finally {
      setIsApplying(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="watermark-scrub-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Stamp className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Watermark & Metadata Scrubber
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Stamp diagonal, tiled, or banner watermarks and strip identifying metadata before sharing
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-watermark-modal-btn"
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
              testIdPrefix="watermark"
              headline={`Applied ${
                result.watermarkedPages.length > 0
                  ? `watermark on ${result.watermarkedPages.length} page(s)`
                  : 'metadata scrub'
              }${result.scrubbedFields.length > 0 ? ` · Scrubbed ${result.scrubbedFields.length} field(s)` : ''}`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}

          {sourceFile && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Watermark Settings + Mini Sheet Preview */}
              <div className="lg:col-span-6 space-y-4">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer">
                      <input
                        type="checkbox"
                        data-testid="watermark-enabled-checkbox"
                        checked={wmEnabled}
                        onChange={(e) => setWmEnabled(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-700 text-amber-600"
                      />
                      <span>Stamp Text Watermark</span>
                    </label>
                    <div className="flex items-center gap-1">
                      {['CONFIDENTIAL', 'DRAFT', 'INTERNAL'].map((presetText) => (
                        <button
                          key={presetText}
                          type="button"
                          onClick={() => {
                            setWmEnabled(true);
                            setWmText(presetText);
                          }}
                          className="px-2 py-0.5 text-[10px] font-medium rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {presetText}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Watermark text
                      </label>
                      <input
                        type="text"
                        data-testid="watermark-text-input"
                        value={wmText}
                        disabled={!wmEnabled}
                        onChange={(e) => setWmText(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 disabled:opacity-50"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Layout pattern
                      </label>
                      <select
                        data-testid="watermark-mode-select"
                        value={wmMode}
                        disabled={!wmEnabled}
                        onChange={(e) => setWmMode(e.target.value as any)}
                        className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 disabled:opacity-50"
                      >
                        <option value="diagonal">Diagonal Center</option>
                        <option value="tiled">Tiled Repeating Grid</option>
                        <option value="banner">Top Header Banner</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 items-center">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1 tabular-nums">
                        Opacity ({Math.round(wmOpacity * 100)}%)
                      </label>
                      <input
                        type="range"
                        min={0.05}
                        max={0.8}
                        step={0.05}
                        disabled={!wmEnabled}
                        value={wmOpacity}
                        onChange={(e) => setWmOpacity(parseFloat(e.target.value))}
                        className="w-full accent-amber-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1 tabular-nums">
                        Size ({wmFontSize}pt)
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={120}
                        disabled={!wmEnabled}
                        value={wmFontSize}
                        onChange={(e) => setWmFontSize(Math.max(10, Math.min(120, parseInt(e.target.value, 10) || 40)))}
                        className="w-full px-2.5 py-1 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Color
                      </label>
                      <input
                        type="color"
                        disabled={!wmEnabled}
                        value={wmColor}
                        onChange={(e) => setWmColor(e.target.value)}
                        className="w-full h-8 rounded cursor-pointer border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Target pages (all or e.g. 1-3, 5)
                      </label>
                      <input
                        type="text"
                        value={wmPageRange}
                        disabled={!wmEnabled}
                        onChange={(e) => setWmPageRange(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Output file base name
                      </label>
                      <input
                        type="text"
                        data-testid="watermark-output-name-input"
                        value={outputFileName}
                        onChange={(e) => setOutputFileName(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                  </div>
                </div>

                {/* Live Mini Sheet Preview */}
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex justify-center">
                  <div className="w-44 h-60 bg-white rounded shadow-md border border-slate-200 relative overflow-hidden p-4 flex flex-col gap-2">
                    <div className="h-2.5 w-2/3 bg-slate-200 rounded" />
                    <div className="h-1.5 w-full bg-slate-100 rounded" />
                    <div className="h-1.5 w-5/6 bg-slate-100 rounded" />
                    <div className="h-1.5 w-4/5 bg-slate-100 rounded" />
                    <div className="h-12 w-full bg-slate-50 border border-slate-100 rounded mt-2" />
                    <div className="h-1.5 w-full bg-slate-100 rounded mt-1" />
                    <div className="h-1.5 w-3/4 bg-slate-100 rounded" />

                    {wmEnabled && wmText.trim() && wmMode === 'diagonal' && (
                      <div
                        style={{ color: wmColor, opacity: wmOpacity }}
                        className="absolute inset-0 flex items-center justify-center pointer-events-none select-none"
                      >
                        <span className="font-bold tracking-wider -rotate-45 text-base whitespace-nowrap">
                          {wmText}
                        </span>
                      </div>
                    )}
                    {wmEnabled && wmText.trim() && wmMode === 'tiled' && (
                      <div
                        style={{ color: wmColor, opacity: wmOpacity }}
                        className="absolute inset-0 grid grid-cols-2 grid-rows-3 place-items-center pointer-events-none select-none"
                      >
                        {Array.from({ length: 6 }, (_, i) => (
                          <span key={i} className="font-bold -rotate-30 text-[9px] whitespace-nowrap">
                            {wmText}
                          </span>
                        ))}
                      </div>
                    )}
                    {wmEnabled && wmText.trim() && wmMode === 'banner' && (
                      <div
                        style={{ color: wmColor, opacity: Math.max(wmOpacity, 0.45) }}
                        className="absolute top-2 inset-x-0 text-center font-bold text-[10px] pointer-events-none select-none"
                      >
                        {wmText}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Privacy & Metadata Scrubber Checklist */}
              <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                    <Eraser className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>Metadata & Privacy Scrubber</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setScrubFields(SCRUB_FIELD_LABELS.map((f) => f.key))}
                      className="text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Scrub all
                    </button>
                    <button
                      type="button"
                      onClick={() => setScrubFields([])}
                      className="text-slate-500 dark:text-slate-400 hover:underline"
                    >
                      None
                    </button>
                  </div>
                </div>

                {isInspecting ? (
                  <div className="p-6 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Inspecting embedded PDF info & XMP streams...</span>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[380px] overflow-y-auto">
                    {SCRUB_FIELD_LABELS.map((item) => {
                      const checked = scrubFields.includes(item.key);
                      const valPreview = getFieldValuePreview(item.key);
                      return (
                        <label
                          key={item.key}
                          data-testid={`scrub-field-${item.key}`}
                          className="px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleScrubField(item.key)}
                              className="rounded border-slate-300 dark:border-slate-700 text-amber-600"
                            />
                            <span className="font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                              {item.label}
                            </span>
                          </div>
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate max-w-[230px]">
                            {valPreview}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-slate-900/80">
          <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {wmEnabled && wmText.trim() ? `Watermark "${wmText.trim()}"` : 'No watermark'} ·{' '}
            {scrubFields.length} field(s) marked for scrub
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
              data-testid="execute-watermark-btn"
              disabled={!sourceFile || isApplying || ((!wmEnabled || !wmText.trim()) && scrubFields.length === 0)}
              onClick={handleApply}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-amber-600 hover:bg-amber-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition whitespace-nowrap shrink-0"
            >
              {isApplying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Stamp className="w-3.5 h-3.5" />}
              <span>{isApplying ? 'Processing...' : 'Apply Stamp & Scrub'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
