/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  X,
  Scale,
  BookMarked,
  Maximize,
  FileDiff,
  ShieldCheck,
  Palette,
  Loader2,
  Download,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Sparkles,
  BarChart3,
  Crosshair,
  Contrast,
  Frame,
  Grid,
  QrCode,
  Minus,
} from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  usePersistedToolState,
} from './studioToolsShared';

interface Phase7BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  historyList: HistoryPdfOption[];
  initialFileName?: string;
  onSuccess?: (result: StudioToolResult) => void;
  onCompleted?: () => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export type PrintImageShaderMode =
  | 'none'
  | 'duotone-navy-gold'
  | 'duotone-charcoal-crimson'
  | 'archival-sepia'
  | 'monochrome-high-contrast'
  | 'cmyk-halftone-sim';

// ============================================================================
// A1. BATES NUMBERING & LEGAL DISCOVERY PAGINATOR
// ============================================================================

export const BatesNumberingModal: React.FC<Phase7BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [prefix, setPrefix] = usePersistedToolState<string>('p7.bates.prefix', 'ACME-DISC-');
  const [suffix, setSuffix] = usePersistedToolState<string>('p7.bates.suffix', '');
  const [startNumber, setStartNumber] = usePersistedToolState<number>('p7.bates.start', 101);
  const [digits, setDigits] = usePersistedToolState<number>('p7.bates.digits', 6);
  const [position, setPosition] = usePersistedToolState<'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'>(
    'p7.bates.pos',
    'bottom-right'
  );
  const [confidentialityLabel, setConfidentialityLabel] = usePersistedToolState<string>(
    'p7.bates.conf',
    'CONFIDENTIAL — PROTECTIVE ORDER'
  );
  const [includeDate, setIncludeDate] = usePersistedToolState<boolean>('p7.bates.date', true);
  const [colorHex, setColorHex] = usePersistedToolState<string>('p7.bates.color', '#0f2557');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<
    | (StudioToolResult & {
        startBates?: string;
        endBates?: string;
        totalStampedPages?: number;
        batesManifest?: Array<{ outputPage: number; batesCode: string; sourceFile: string; sourcePage: number; sha256: string }>;
        csvManifest?: string;
      })
    | null
  >(null);

  useEffect(() => {
    if (isOpen) {
      const def = initialFileName || historyList[0]?.fileName;
      setSelectedFiles(def ? [def] : []);
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const formattedStart = `${prefix}${String(Math.max(1, startNumber)).padStart(digits, '0')}${suffix}`;
  const formattedEnd = `${prefix}${String(Math.max(1, startNumber) + 19).padStart(digits, '0')}${suffix}`;

  const handleRun = async () => {
    if (selectedFiles.length === 0) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/bates-number-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileNames: selectedFiles,
          prefix,
          suffix,
          startNumber,
          digits,
          position,
          confidentialityLabel,
          includeDate,
          colorHex,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Bates numbering failed');
      setResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Bates numbering failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadCsv = () => {
    if (!result?.csvManifest) return;
    const blob = new Blob([result.csvManifest], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.fileName.replace(/\.pdf$/i, '')}_bates_index.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      data-testid="bates-numbering-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Scale className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Bates Numbering &amp; Legal Discovery Paginator
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Consolidate multi-PDF productions with zero-padded Bates codes, embedded manifest JSON &amp; CSV index
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Multi-PDF checklist */}
          <div>
            <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Select Source PDF(s) in Production Order ({selectedFiles.length} selected)
            </div>
            <div className="max-h-28 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800 bg-slate-50 dark:bg-slate-950">
              {historyList.length === 0 ? (
                <div className="p-3 text-slate-500">Convert or upload at least one PDF first.</div>
              ) : (
                historyList.map((item) => {
                  const checked = selectedFiles.includes(item.fileName);
                  return (
                    <label
                      key={item.fileName}
                      className="px-3 py-1.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900"
                    >
                      <span className="flex items-center gap-2 truncate font-mono text-[11px]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSelectedFiles((prev) =>
                              e.target.checked ? [...prev, item.fileName] : prev.filter((x) => x !== item.fileName)
                            )
                          }
                          className="rounded accent-blue-600"
                        />
                        <span className="truncate">{item.fileName}</span>
                      </span>
                      <span className="text-[10px] text-slate-500 shrink-0">{item.fileSizeFormatted || ''}</span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          {/* Live Bates Range Preview */}
          <div className="p-2.5 rounded-lg border border-blue-200 dark:border-blue-500/30 bg-blue-50/70 dark:bg-blue-950/30 flex flex-wrap items-center justify-between gap-2 font-mono tabular-nums">
            <span className="text-[11px] font-semibold text-blue-900 dark:text-blue-200">Live Stamp Format Preview:</span>
            <span className="px-2.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-500/40 text-blue-800 dark:text-blue-200 font-bold text-[11px]">
              {formattedStart} → {formattedEnd}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Prefix</label>
              <input
                type="text"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Suffix</label>
              <input
                type="text"
                value={suffix}
                onChange={(e) => setSuffix(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Start #</label>
              <input
                type="number"
                min={1}
                value={startNumber}
                onChange={(e) => setStartNumber(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Zero-Pad Digits</label>
              <select
                value={digits}
                onChange={(e) => setDigits(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              >
                {[4, 5, 6, 7, 8, 9, 10].map((d) => (
                  <option key={d} value={d}>{d} digits</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Corner Position</label>
              <select
                value={position}
                onChange={(e) => setPosition(e.target.value as any)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="top-right">Top Right</option>
                <option value="top-left">Top Left</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Confidentiality Banner</label>
              <input
                type="text"
                value={confidentialityLabel}
                onChange={(e) => setConfidentialityLabel(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div className="flex items-end gap-3">
              <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">
                <input type="checkbox" checked={includeDate} onChange={(e) => setIncludeDate(e.target.checked)} className="rounded accent-blue-600" />
                <span>Include ISO Date</span>
              </label>
              <input type="color" value={colorHex} onChange={(e) => setColorHex(e.target.value)} className="w-9 h-8 rounded cursor-pointer" title="Stamp Ink Color" />
            </div>
          </div>

          {error && <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 dark:text-rose-300">{error}</div>}

          {result && (
            <div className="space-y-3">
              <StudioResultBanner
                testIdPrefix="bates-numbering"
                headline={`Stamped ${result.totalStampedPages} Page(s): ${result.startBates} → ${result.endBates}`}
                detailLine="Embedded bates-manifest.json"
                result={result}
                onOpenInViewer={onOpenInViewer}
              />
              {result.batesManifest && result.batesManifest.length > 0 && (
                <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                  <div className="px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="font-semibold">Bates Discovery Index ({result.batesManifest.length} rows)</span>
                    <button
                      type="button"
                      data-testid="download-bates-csv-btn"
                      onClick={handleDownloadCsv}
                      className="px-2.5 py-1 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[10px] font-semibold flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download CSV Index</span>
                    </button>
                  </div>
                  <div className="max-h-32 overflow-y-auto font-mono tabular-nums text-[10px] divide-y divide-slate-100 dark:divide-slate-800">
                    {result.batesManifest.slice(0, 30).map((row) => (
                      <div key={row.outputPage} className="px-3 py-1 flex items-center justify-between gap-2">
                        <span className="font-bold text-blue-700 dark:text-blue-300">{row.batesCode}</span>
                        <span className="text-slate-500 truncate">
                          {row.sourceFile} (src p.{row.sourcePage} → out p.{row.outputPage})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end gap-2">
          <button onClick={onClose} className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">Close</button>
          <button
            type="button"
            data-testid="run-bates-stamp-btn"
            disabled={isProcessing || selectedFiles.length === 0}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Stamp Bates Sequence</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// A2. EXECUTIVE COVER PAGE & DOCUMENT SLIP-SHEET STUDIO
// ============================================================================

export const ExecutiveCoverSlipSheetModal: React.FC<Phase7BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [coverEnabled, setCoverEnabled] = useState(true);
  const [title, setTitle] = usePersistedToolState<string>('p7.cover.title', 'Q4 Board Compliance Dossier');
  const [subtitle, setSubtitle] = usePersistedToolState<string>('p7.cover.subtitle', 'Audited Financial & Governance Package');
  const [classification, setClassification] = usePersistedToolState<string>('p7.cover.class', 'CONFIDENTIAL');
  const [author, setAuthor] = usePersistedToolState<string>('p7.cover.author', 'Office of General Counsel');
  const [organization, setOrganization] = usePersistedToolState<string>('p7.cover.org', 'Horizon Enterprise Group');
  const [documentId, setDocumentId] = usePersistedToolState<string>('p7.cover.docId', 'DOC-2026-041');
  const [version, setVersion] = usePersistedToolState<string>('p7.cover.ver', 'v2.4');
  const [accentColor, setAccentColor] = usePersistedToolState<string>('p7.cover.color', '#1e3a8a');
  const [slipSheets, setSlipSheets] = useState<Array<{ beforePage: number; sectionCode: string; title: string; accentColor: string }>>([
    { beforePage: 1, sectionCode: 'SEC-01', title: 'Primary Exhibits & Financial Schedules', accentColor: '#0f766e' },
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(StudioToolResult & { coverPrepended?: boolean; slipSheetsInserted?: number }) | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleRun = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/cover-slipsheet-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          cover: coverEnabled ? { enabled: true, title, subtitle, classification, author, organization, documentId, version, accentColor } : { enabled: false },
          slipSheets,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cover/Slip-sheet build failed');
      setResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Cover/Slip-sheet build failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="cover-slipsheet-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookMarked className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Executive Cover Page &amp; Document Slip-Sheet Studio
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Prepend branded metadata cover sheet + insert full-bleed section divider slip-sheets before target pages
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <StudioSourceSelector selectedFile={selectedFile} historyList={historyList} onChangeFile={setSelectedFile} disabled={isProcessing} />

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 font-bold text-slate-900 dark:text-white cursor-pointer">
                <input type="checkbox" checked={coverEnabled} onChange={(e) => setCoverEnabled(e.target.checked)} className="rounded accent-indigo-600" />
                <span>Prepend Executive Cover Page</span>
              </label>
              <div className="flex items-center gap-2">
                <select value={classification} onChange={(e) => setClassification(e.target.value)} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]">
                  <option value="PUBLIC">PUBLIC</option>
                  <option value="INTERNAL">INTERNAL</option>
                  <option value="CONFIDENTIAL">CONFIDENTIAL</option>
                  <option value="BOARD ONLY">BOARD ONLY</option>
                </select>
                <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="w-8 h-7 rounded cursor-pointer" />
              </div>
            </div>

            {coverEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Cover Title" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                <input value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Subtitle" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                <input value={organization} onChange={(e) => setOrganization(e.target.value)} placeholder="Organization" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900" />
                <input value={documentId} onChange={(e) => setDocumentId(e.target.value)} placeholder="Document ID" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono" />
                <input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="Version" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono" />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-900 dark:text-white">Section Divider Slip-Sheets ({slipSheets.length})</span>
              <button
                type="button"
                onClick={() =>
                  setSlipSheets((p) => [
                    ...p,
                    { beforePage: p.length + 1, sectionCode: `SEC-0${p.length + 1}`, title: `Appendix ${p.length + 1}`, accentColor: '#1e3a8a' },
                  ])
                }
                className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-[11px] flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Add Slip-Sheet</span>
              </button>
            </div>
            {slipSheets.map((s, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                <input
                  type="number"
                  min={1}
                  value={s.beforePage}
                  onChange={(e) => setSlipSheets((p) => p.map((x, i) => (i === idx ? { ...x, beforePage: Number(e.target.value) || 1 } : x)))}
                  className="col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  title="Before Page #"
                />
                <input
                  value={s.sectionCode}
                  onChange={(e) => setSlipSheets((p) => p.map((x, i) => (i === idx ? { ...x, sectionCode: e.target.value } : x)))}
                  className="col-span-3 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  placeholder="SEC-01"
                />
                <input
                  value={s.title}
                  onChange={(e) => setSlipSheets((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))}
                  className="col-span-5 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  placeholder="Divider Title"
                />
                <input
                  type="color"
                  value={s.accentColor}
                  onChange={(e) => setSlipSheets((p) => p.map((x, i) => (i === idx ? { ...x, accentColor: e.target.value } : x)))}
                  className="col-span-1 w-full h-7 rounded cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setSlipSheets((p) => p.filter((_, i) => i !== idx))}
                  className="col-span-1 text-slate-400 hover:text-rose-500 flex justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {error && <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700">{error}</div>}
          {result && (
            <StudioResultBanner
              testIdPrefix="cover-slipsheet"
              headline={`Built Document Package (${result.coverPrepended ? 'Cover + ' : ''}${result.slipSheetsInserted || 0} Slip-Sheet(s))`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end gap-2">
          <button onClick={onClose} className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">Close</button>
          <button
            type="button"
            data-testid="run-cover-slipsheet-btn"
            disabled={isProcessing || !selectedFile}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Generate Cover &amp; Slip-Sheets</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// A3. PDF PAGE GEOMETRY NORMALIZER, CROP & BLEED TRIMMER
// ============================================================================

export const PageGeometryNormalizerModal: React.FC<Phase7BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [targetSize, setTargetSize] = usePersistedToolState<'A4' | 'Letter' | 'Legal' | 'A3'>('p7.geom.size', 'A4');
  const [orientation, setOrientation] = usePersistedToolState<'portrait' | 'landscape' | 'auto'>('p7.geom.orient', 'portrait');
  const [fitMode, setFitMode] = usePersistedToolState<'contain' | 'cover' | 'center-100'>('p7.geom.fit', 'contain');
  const [cropTop, setCropTop] = usePersistedToolState<number>('p7.geom.ct', 0);
  const [cropRight, setCropRight] = usePersistedToolState<number>('p7.geom.cr', 0);
  const [cropBottom, setCropBottom] = usePersistedToolState<number>('p7.geom.cb', 0);
  const [cropLeft, setCropLeft] = usePersistedToolState<number>('p7.geom.cl', 0);
  const [bleedPt, setBleedPt] = usePersistedToolState<number>('p7.geom.bleed', 9);
  const [drawTrimBoxMarks, setDrawTrimBoxMarks] = usePersistedToolState<boolean>('p7.geom.marks', true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(StudioToolResult & { normalizedPages?: number; targetWidthPt?: number; targetHeightPt?: number }) | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleRun = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/normalize-geometry-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          targetSize,
          orientation,
          fitMode,
          cropMarginPt: { top: cropTop, right: cropRight, bottom: cropBottom, left: cropLeft },
          bleedPt,
          drawTrimBoxMarks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Geometry normalization failed');
      setResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Geometry normalization failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="geometry-normalizer-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Maximize className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                PDF Page Geometry Normalizer &amp; Bleed Trimmer
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Standardize heterogeneous page sizes onto exact ISO/ANSI TrimBox, CropBox &amp; BleedBox sheets
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <StudioSourceSelector selectedFile={selectedFile} historyList={historyList} onChangeFile={setSelectedFile} disabled={isProcessing} />

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Sheet</label>
              <select value={targetSize} onChange={(e) => setTargetSize(e.target.value as any)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono">
                <option value="A4">A4 (595×842 pt)</option>
                <option value="Letter">Letter (612×792 pt)</option>
                <option value="Legal">Legal (612×1008 pt)</option>
                <option value="A3">A3 (842×1191 pt)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Orientation</label>
              <select value={orientation} onChange={(e) => setOrientation(e.target.value as any)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
                <option value="auto">Auto (Preserve Per Page)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Fit Mode</label>
              <select value={fitMode} onChange={(e) => setFitMode(e.target.value as any)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                <option value="contain">Contain (Fit Inside)</option>
                <option value="cover">Cover (Fill Bleed)</option>
                <option value="center-100">Center 100% (1:1)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Crop Top (pt)</label>
              <input type="number" min={0} value={cropTop} onChange={(e) => setCropTop(Number(e.target.value) || 0)} className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Crop Right (pt)</label>
              <input type="number" min={0} value={cropRight} onChange={(e) => setCropRight(Number(e.target.value) || 0)} className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Crop Bottom (pt)</label>
              <input type="number" min={0} value={cropBottom} onChange={(e) => setCropBottom(Number(e.target.value) || 0)} className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Crop Left (pt)</label>
              <input type="number" min={0} value={cropLeft} onChange={(e) => setCropLeft(Number(e.target.value) || 0)} className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Bleed (pt)</label>
              <input type="number" min={0} max={36} value={bleedPt} onChange={(e) => setBleedPt(Number(e.target.value) || 0)} className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            </div>
          </div>

          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-16 border-2 border-dashed border-rose-400 p-1 flex items-center justify-center bg-white dark:bg-slate-900">
                <div className="w-full h-full border border-blue-500 bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center text-[8px] font-mono">
                  {targetSize}
                </div>
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400">
                MediaBox includes +{bleedPt}pt bleed margin; TrimBox locks exact {targetSize} ({orientation}) sheet boundary.
              </div>
            </div>
            <label className="flex items-center gap-1.5 cursor-pointer shrink-0">
              <input type="checkbox" checked={drawTrimBoxMarks} onChange={(e) => setDrawTrimBoxMarks(e.target.checked)} className="rounded accent-emerald-600" />
              <span>Draw Trim Marks</span>
            </label>
          </div>

          {error && <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700">{error}</div>}
          {result && (
            <StudioResultBanner
              testIdPrefix="geometry-normalizer"
              headline={`Normalized ${result.normalizedPages} Page(s) to ${targetSize} (${result.targetWidthPt}×${result.targetHeightPt} pt)`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end gap-2">
          <button onClick={onClose} className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">Close</button>
          <button
            type="button"
            data-testid="run-geometry-normalizer-btn"
            disabled={isProcessing || !selectedFile}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Normalize &amp; Trim PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// A4. DOCUMENT CHANGE-SUMMARY & VISUAL REDLINE REPORT PDF
// ============================================================================

export const RedlineReportModal: React.FC<Phase7BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [baseFileName, setBaseFileName] = useState(initialFileName || '');
  const [revisedFileName, setRevisedFileName] = useState('');
  const [reportTitle, setReportTitle] = useState('Document Change-Summary & Redline Audit Report');
  const [granularity, setGranularity] = useState<'line' | 'word'>('word');
  const [includeUnchangedPages, setIncludeUnchangedPages] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<
    (StudioToolResult & { similarityPercent?: number; totalAdditions?: number; totalDeletions?: number; changedPagesCount?: number }) | null
  >(null);

  useEffect(() => {
    if (isOpen) {
      setBaseFileName(initialFileName || historyList[0]?.fileName || '');
      setRevisedFileName(historyList[1]?.fileName || initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleRun = async () => {
    if (!baseFileName || !revisedFileName) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/generate-redline-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseFileName, revisedFileName, reportTitle, granularity, includeUnchangedPages }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Redline report failed');
      setResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Redline report failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="redline-report-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileDiff className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Document Change-Summary &amp; Visual Redline Report PDF
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Compare two PDFs page-by-page and export an executive KPI &amp; inline redline dossier PDF
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Base (Original) PDF</label>
              <select value={baseFileName} onChange={(e) => setBaseFileName(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]">
                {historyList.map((h) => <option key={h.fileName} value={h.fileName}>{h.fileName}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Revised PDF</label>
              <select value={revisedFileName} onChange={(e) => setRevisedFileName(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]">
                {historyList.map((h) => <option key={h.fileName} value={h.fileName}>{h.fileName}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Report Title</label>
              <input value={reportTitle} onChange={(e) => setReportTitle(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Diff Granularity</label>
              <select value={granularity} onChange={(e) => setGranularity(e.target.value as any)} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                <option value="word">Word Diff</option>
                <option value="line">Line Diff</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={includeUnchangedPages} onChange={(e) => setIncludeUnchangedPages(e.target.checked)} className="rounded accent-rose-600" />
            <span>Include Unchanged Pages in Audit Dossier</span>
          </label>

          {error && <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700">{error}</div>}
          {result && (
            <div className="space-y-3">
              <div className="grid grid-cols-4 gap-2 font-mono tabular-nums text-center">
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  <div className="text-[10px] text-slate-500">SIMILARITY</div>
                  <div className="text-sm font-bold">{result.similarityPercent ?? 100}%</div>
                </div>
                <div className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                  <div className="text-[10px] text-slate-500">CHANGED PGS</div>
                  <div className="text-sm font-bold">{result.changedPagesCount ?? 0}</div>
                </div>
                <div className="p-2 rounded-lg border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-300">
                  <div className="text-[10px]">ADDITIONS</div>
                  <div className="text-sm font-bold">+{result.totalAdditions ?? 0}</div>
                </div>
                <div className="p-2 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300">
                  <div className="text-[10px]">DELETIONS</div>
                  <div className="text-sm font-bold">-{result.totalDeletions ?? 0}</div>
                </div>
              </div>
              <StudioResultBanner
                testIdPrefix="redline-report"
                headline="Redline Comparison Report PDF Ready"
                result={result}
                onOpenInViewer={onOpenInViewer}
              />
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end gap-2">
          <button onClick={onClose} className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">Close</button>
          <button
            type="button"
            data-testid="run-redline-report-btn"
            disabled={isProcessing || !baseFileName || !revisedFileName}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Generate Redline Report PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// E5. DETERMINISTIC PDF CONTRACT ASSERTION MODAL
// ============================================================================

export const PdfContractAssertModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  historyList: HistoryPdfOption[];
  initialFileName?: string;
}> = ({ isOpen, onClose, historyList, initialFileName }) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [minPages, setMinPages] = useState<string>('1');
  const [maxPages, setMaxPages] = useState<string>('');
  const [maxFileSizeKb, setMaxFileSizeKb] = useState<string>('5000');
  const [mustContainText, setMustContainText] = useState<string>('');
  const [mustNotContainText, setMustNotContainText] = useState<string>('TODO, LOREM IPSUM');
  const [mustMatchRegex, setMustMatchRegex] = useState<string>('');
  const [requireZeroPii, setRequireZeroPii] = useState<boolean>(true);
  const [requireDigitalSignature, setRequireDigitalSignature] = useState<boolean>(false);
  const [isRunning, setIsRunning] = useState(false);
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleRun = async () => {
    if (!selectedFile) return;
    setIsRunning(true);
    setError(null);
    try {
      const splitCsv = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
      const res = await fetch('/api/assert-pdf-contract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          ...(minPages.trim() ? { minPages: Number(minPages) } : {}),
          ...(maxPages.trim() ? { maxPages: Number(maxPages) } : {}),
          ...(maxFileSizeKb.trim() ? { maxFileSizeKb: Number(maxFileSizeKb) } : {}),
          mustContainText: splitCsv(mustContainText),
          mustNotContainText: splitCsv(mustNotContainText),
          mustMatchRegex: splitCsv(mustMatchRegex),
          requireZeroPii,
          requireDigitalSignature,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Assertion failed');
      setReport(data);
    } catch (err: any) {
      setError(err?.message || 'Assertion failed');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div
      data-testid="pdf-contract-assert-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Deterministic PDF Contract Assertion QA Runner
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Evaluate page bounds, required/forbidden phrases, regex patterns, zero-PII &amp; X.509 signature rules
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3 text-xs">
          <StudioSourceSelector selectedFile={selectedFile} historyList={historyList} onChangeFile={setSelectedFile} disabled={isRunning} />

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Min Pages</label>
              <input value={minPages} onChange={(e) => setMinPages(e.target.value)} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Max Pages</label>
              <input value={maxPages} onChange={(e) => setMaxPages(e.target.value)} placeholder="Optional" className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Max Size (KB)</label>
              <input value={maxFileSizeKb} onChange={(e) => setMaxFileSizeKb(e.target.value)} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Must Contain Text (comma-separated)</label>
              <input value={mustContainText} onChange={(e) => setMustContainText(e.target.value)} placeholder="Invoice, Total" className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Must NOT Contain Text</label>
              <input value={mustNotContainText} onChange={(e) => setMustNotContainText(e.target.value)} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={requireZeroPii} onChange={(e) => setRequireZeroPii(e.target.checked)} className="rounded accent-emerald-600" />
              <span>Require Zero PII Leaks</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={requireDigitalSignature} onChange={(e) => setRequireDigitalSignature(e.target.checked)} className="rounded accent-emerald-600" />
              <span>Require Digital Signature</span>
            </label>
          </div>

          {error && <div className="p-2.5 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700">{error}</div>}

          {report && (
            <div className="space-y-2 border border-slate-200 dark:border-slate-800 rounded-xl p-3 bg-slate-50 dark:bg-slate-950">
              <div className="flex items-center justify-between">
                <span className={`font-bold flex items-center gap-1.5 ${report.passed ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {report.passed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  <span>
                    Contract {report.passed ? 'PASSED' : 'FAILED'} ({report.passedChecks}/{report.totalChecks} checks)
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${selectedFile.replace(/\.pdf$/i, '')}_contract_report.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-[10px] font-semibold"
                >
                  Export CI JSON
                </button>
              </div>
              <div className="space-y-1 font-mono tabular-nums text-[10px]">
                {(report.assertions || []).map((a: any, idx: number) => (
                  <div key={idx} className="px-2.5 py-1.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span><strong>{a.rule}:</strong> {a.message}</span>
                    <span className={`px-1.5 py-0.5 rounded font-bold ${a.passed ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                      {a.passed ? 'PASS' : 'FAIL'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end gap-2">
          <button onClick={onClose} className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">Close</button>
          <button
            type="button"
            disabled={isRunning || !selectedFile}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold"
          >
            {isRunning ? 'Evaluating...' : 'Run Contract Assertions'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// F1–F5. GRAPHICS ENHANCEMENT STUDIO MODAL
// ============================================================================

export const GraphicsEnhancementStudioModal: React.FC<
  Phase7BaseModalProps & {
    activePrintShader: PrintImageShaderMode;
    onChangePrintShader: (mode: PrintImageShaderMode) => void;
    onInsertMarkup: (snippet: string, label: string) => void;
    activeHtml?: string;
    activeCss?: string;
  }
> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
  activePrintShader,
  onChangePrintShader,
  onInsertMarkup,
  activeHtml,
  activeCss,
}) => {
  const [tab, setTab] = useState<
    'guilloche' | 'charts' | 'callouts' | 'shader' | 'borders' | 'blueprint' | 'badge' | 'dividers'
  >('guilloche');
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pdfResult, setPdfResult] = useState<StudioToolResult | null>(null);

  // F1: Guilloche state
  const [gStyle, setGStyle] = useState<'rosette' | 'wave-lattice' | 'diploma-seal'>('rosette');
  const [gLineCount, setGLineCount] = useState<number>(24);
  const [gFrequency, setGFrequency] = useState<number>(7);
  const [gAmplitude, setGAmplitude] = useState<number>(18);
  const [gPrimary, setGPrimary] = useState<string>('#1e3a8a');
  const [gSecondary, setGSecondary] = useState<string>('#0f766e');
  const [gOpacity, setGOpacity] = useState<number>(0.55);
  const [gMicrotext, setGMicrotext] = useState<string>('HTML2PDF STUDIO VERIFIED SECURITY · ');
  const [gPlacement, setGPlacement] = useState<'center-rosette' | 'header-footer-band' | 'full-page-lattice'>('center-rosette');
  const [gPreviewSvg, setGPreviewSvg] = useState<string>('');

  // F2 + E2: Charts state
  const [chartType, setChartType] = useState<
    'donut' | 'stacked-bar' | 'multi-line' | 'kpi-strip' | 'sankey' | 'funnel' | 'waterfall'
  >('donut');
  const [chartPalette, setChartPalette] = useState<'executive-blue' | 'emerald-slate' | 'crimson-editorial' | 'monochrome-ink'>('executive-blue');
  const [chartTitle, setChartTitle] = useState<string>('Quarterly SaaS ARR Breakdown ($K)');
  const [chartCsv, setChartCsv] = useState<string>(
    'Enterprise,420,180,+18%\nMid-Market,310,140,+12%\nSelf-Serve,195,90,+24%\nPartner,140,65,+9%'
  );
  const [chartPreviewSvg, setChartPreviewSvg] = useState<string>('');
  const [chartHtmlFigure, setChartHtmlFigure] = useState<string>('');

  // F3: Callouts state
  const [callouts, setCallouts] = useState<
    Array<{ pageNumber: number; badgeNumber: string; badgeX: number; badgeY: number; targetX: number; targetY: number; label: string; colorHex: string; style: 'elbow-arrow' | 'straight-pin' | 'dimension-bracket' }>
  >([
    { pageNumber: 1, badgeNumber: '1', badgeX: 90, badgeY: 120, targetX: 250, targetY: 170, label: 'Primary Signature Zone', colorHex: '#dc2626', style: 'elbow-arrow' },
    { pageNumber: 1, badgeNumber: '2', badgeX: 110, badgeY: 230, targetX: 340, targetY: 210, label: 'Audit Checksum Seal', colorHex: '#2563eb', style: 'straight-pin' },
  ]);

  // F4 + E4: Canvas Shader & CMYK Audit
  const [bakedImagePreview, setBakedImagePreview] = useState<string>('');
  const [cmykAuditReport, setCmykAuditReport] = useState<any | null>(null);

  // F5: Page Border state
  const [frameStyle, setFrameStyle] = useState<'double-legal-rule' | 'architectural-title-block' | 'diploma-ornate-corner' | 'swiss-grid-frame'>('double-legal-rule');
  const [frameColor, setFrameColor] = useState<string>('#1e293b');
  const [frameInsetPt, setFrameInsetPt] = useState<number>(22);
  const [tbProject, setTbProject] = useState<string>('Studio Spec A-101');
  const [tbDrawingNo, setTbDrawingNo] = useState<string>('DWG-2026-01');
  const [tbScale, setTbScale] = useState<string>('1:1 VECTOR');
  const [tbApprovedBy, setTbApprovedBy] = useState<string>('Chief Architect');

  // E1: Isometric & Blueprint Grid state
  const [bpGridType, setBpGridType] = useState<'isometric-30' | 'orthographic-blueprint' | 'engineering-dot-matrix'>('isometric-30');
  const [bpCellSize, setBpCellSize] = useState<number>(24);
  const [bpStrokeColor, setBpStrokeColor] = useState<string>('#38bdf8');
  const [bpBgColor, setBpBgColor] = useState<string>('#0c2340');
  const [bpOpacity, setBpOpacity] = useState<number>(0.42);
  const [bpPreviewSvg, setBpPreviewSvg] = useState<string>('');

  // E3: Branded QR & DataMatrix Badge state
  const [badgePayload, setBadgePayload] = useState<string>('https://verify.html2pdf.studio/doc/2026-PROV-001');
  const [badgeType, setBadgeType] = useState<'qr-vector' | 'datamatrix-2d'>('qr-vector');
  const [badgeLabel, setBadgeLabel] = useState<string>('VERIFIED DOCUMENT');
  const [badgeAccent, setBadgeAccent] = useState<string>('#1d4ed8');
  const [badgeBorderStyle, setBadgeBorderStyle] = useState<'pill-seal' | 'tech-bracket' | 'notary-stamp'>('tech-bracket');
  const [badgePreviewSvg, setBadgePreviewSvg] = useState<string>('');

  // E5: Parametric Vector Dividers state
  const [divStyle, setDivStyle] = useState<'editorial-diamond' | 'swiss-hairline-ticks' | 'classic-fleuron' | 'ribbon-banner' | 'circuit-trace'>('editorial-diamond');
  const [divLabel, setDivLabel] = useState<string>('SECTION II');
  const [divColor, setDivColor] = useState<string>('#0f172a');
  const [divAccent, setDivAccent] = useState<string>('#2563eb');
  const [divPreviewSvg, setDivPreviewSvg] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  useEffect(() => {
    if (!isOpen || tab !== 'guilloche') return;
    let active = true;
    fetch('/api/graphics/guilloche-svg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        style: gStyle,
        lineCount: gLineCount,
        frequency: gFrequency,
        amplitude: gAmplitude,
        primaryColor: gPrimary,
        secondaryColor: gSecondary,
        opacity: gOpacity,
        microtext: gMicrotext,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (active && d.svg) setGPreviewSvg(d.svg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, tab, gStyle, gLineCount, gFrequency, gAmplitude, gPrimary, gSecondary, gOpacity, gMicrotext]);

  useEffect(() => {
    if (!isOpen || tab !== 'charts') return;
    let active = true;
    fetch('/api/graphics/chart-svg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chartType,
        palette: chartPalette,
        title: chartTitle,
        csvText: chartCsv,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (active && d.svg) {
          setChartPreviewSvg(d.svg);
          setChartHtmlFigure(d.htmlFigure || d.svg);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, tab, chartType, chartPalette, chartTitle, chartCsv]);

  useEffect(() => {
    if (!isOpen || tab !== 'blueprint') return;
    let active = true;
    fetch('/api/graphics/blueprint-grid-svg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gridType: bpGridType,
        cellSize: bpCellSize,
        strokeColor: bpStrokeColor,
        bgColor: bpBgColor,
        opacity: bpOpacity,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (active && d.svg) setBpPreviewSvg(d.svg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, tab, bpGridType, bpCellSize, bpStrokeColor, bpBgColor, bpOpacity]);

  useEffect(() => {
    if (!isOpen || tab !== 'badge') return;
    let active = true;
    fetch('/api/graphics/branded-badge-svg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payload: badgePayload,
        badgeType,
        brandLabel: badgeLabel,
        accentColor: badgeAccent,
        borderStyle: badgeBorderStyle,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (active && d.svg) setBadgePreviewSvg(d.svg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, tab, badgePayload, badgeType, badgeLabel, badgeAccent, badgeBorderStyle]);

  useEffect(() => {
    if (!isOpen || tab !== 'dividers') return;
    let active = true;
    fetch('/api/graphics/vector-divider-svg', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        style: divStyle,
        label: divLabel,
        colorHex: divColor,
        accentHex: divAccent,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (active && d.svg) setDivPreviewSvg(d.svg);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, tab, divStyle, divLabel, divColor, divAccent]);

  if (!isOpen) return null;

  const bakeCanvasShader = async (file?: File) => {
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (file) {
      const img = new Image();
      const url = URL.createObjectURL(file);
      await new Promise<void>((resolve) => {
        img.onload = () => {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          URL.revokeObjectURL(url);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = url;
      });
    } else {
      const grad = ctx.createLinearGradient(0, 0, 480, 240);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(0.5, '#3b82f6');
      grad.addColorStop(1, '#f8fafc');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 480, 240);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('HTML2PDF PRINT SHADER SAMPLE', 52, 126);
    }

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    const mode = activePrintShader === 'none' ? 'duotone-navy-gold' : activePrintShader;
    for (let i = 0; i < d.length; i += 4) {
      const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
      if (mode === 'duotone-navy-gold') {
        d[i] = Math.round(15 + lum * (245 - 15));
        d[i + 1] = Math.round(23 + lum * (198 - 23));
        d[i + 2] = Math.round(42 + lum * (65 - 42));
      } else if (mode === 'duotone-charcoal-crimson') {
        d[i] = Math.round(24 + lum * (235 - 24));
        d[i + 1] = Math.round(24 + lum * (70 - 24));
        d[i + 2] = Math.round(27 + lum * (70 - 27));
      } else if (mode === 'archival-sepia') {
        d[i] = Math.round(39 + lum * (245 - 39));
        d[i + 1] = Math.round(32 + lum * (232 - 32));
        d[i + 2] = Math.round(28 + lum * (205 - 28));
      } else {
        const bw = lum > 0.48 ? 255 : 14;
        d[i] = bw;
        d[i + 1] = bw;
        d[i + 2] = bw;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    setBakedImagePreview(canvas.toDataURL('image/png'));
  };

  return (
    <div
      data-testid="graphics-studio-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Palette className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Vector Graphics, Charts, Print Shaders &amp; Frame Studio
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Mathematical guilloche patterns, SVG data charts, leader-line callouts, duotone/halftone shaders &amp; page borders
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 8 Graphics Subtabs */}
        <div className="px-5 pt-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap gap-1.5">
          {[
            { id: 'guilloche', label: '1. Guilloche Security', icon: Sparkles, testId: 'graphics-tab-guilloche' },
            { id: 'charts', label: '2. SVG Chart & KPI', icon: BarChart3, testId: 'graphics-tab-charts' },
            { id: 'callouts', label: '3. Vector Callouts', icon: Crosshair, testId: 'graphics-tab-callouts' },
            { id: 'shader', label: '4. Shaders & CMYK TAC', icon: Contrast, testId: 'graphics-tab-shader' },
            { id: 'borders', label: '5. Page Borders', icon: Frame, testId: 'graphics-tab-borders' },
            { id: 'blueprint', label: '6. Blueprint Grids', icon: Grid, testId: 'graphics-tab-blueprint' },
            { id: 'badge', label: '7. Branded Badges', icon: QrCode, testId: 'graphics-tab-badge' },
            { id: 'dividers', label: '8. Vector Dividers', icon: Minus, testId: 'graphics-tab-dividers' },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={t.testId}
                onClick={() => setTab(t.id as any)}
                className={`px-2.5 py-2 text-[11px] font-semibold border-b-2 flex items-center gap-1.5 transition ${
                  tab === t.id
                    ? 'border-purple-600 text-purple-700 dark:text-purple-300'
                    : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {(tab === 'guilloche' || tab === 'callouts' || tab === 'borders' || tab === 'blueprint' || tab === 'badge') && (
            <StudioSourceSelector selectedFile={selectedFile} historyList={historyList} onChangeFile={setSelectedFile} disabled={isBusy} />
          )}

          {/* TAB 1: VECTOR GUILLOCHE */}
          {tab === 'guilloche' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Pattern Style</label>
                    <select value={gStyle} onChange={(e) => setGStyle(e.target.value as any)} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                      <option value="rosette">Rosette Seal</option>
                      <option value="wave-lattice">Wave Lattice</option>
                      <option value="diploma-seal">Diploma Band</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">PDF Placement</label>
                    <select value={gPlacement} onChange={(e) => setGPlacement(e.target.value as any)} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                      <option value="center-rosette">Center Rosette</option>
                      <option value="header-footer-band">Header/Footer Band</option>
                      <option value="full-page-lattice">Full-Page Lattice</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="font-semibold">Harmonics ({gLineCount})</span>
                    <input type="range" min={12} max={64} value={gLineCount} onChange={(e) => setGLineCount(Number(e.target.value))} className="w-full accent-purple-600" />
                  </label>
                  <label className="block">
                    <span className="font-semibold">Frequency ({gFrequency})</span>
                    <input type="range" min={2} max={16} value={gFrequency} onChange={(e) => setGFrequency(Number(e.target.value))} className="w-full accent-purple-600" />
                  </label>
                  <label className="block">
                    <span className="font-semibold">Amplitude ({gAmplitude})</span>
                    <input type="range" min={4} max={40} value={gAmplitude} onChange={(e) => setGAmplitude(Number(e.target.value))} className="w-full accent-purple-600" />
                  </label>
                  <label className="block">
                    <span className="font-semibold">Opacity ({gOpacity})</span>
                    <input type="range" min={0.1} max={1} step={0.05} value={gOpacity} onChange={(e) => setGOpacity(Number(e.target.value))} className="w-full accent-purple-600" />
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input type="color" value={gPrimary} onChange={(e) => setGPrimary(e.target.value)} className="w-9 h-8 rounded cursor-pointer" />
                  <input type="color" value={gSecondary} onChange={(e) => setGSecondary(e.target.value)} className="w-9 h-8 rounded cursor-pointer" />
                  <input value={gMicrotext} onChange={(e) => setGMicrotext(e.target.value)} placeholder="Security Microtext" className="flex-1 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="insert-guilloche-svg-btn"
                    disabled={!gPreviewSvg}
                    onClick={() => {
                      onInsertMarkup(`\n<div style="text-align:center;margin:12px 0;break-inside:avoid;">${gPreviewSvg}</div>\n`, 'Vector Guilloche SVG');
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg border border-purple-300 dark:border-purple-500/40 bg-purple-50 dark:bg-purple-950/30 text-purple-800 dark:text-purple-200 font-semibold"
                  >
                    Insert Vector SVG into Editor
                  </button>
                  <button
                    type="button"
                    data-testid="stamp-guilloche-pdf-btn"
                    disabled={isBusy || !selectedFile}
                    onClick={async () => {
                      setIsBusy(true);
                      setError(null);
                      try {
                        const r = await fetch('/api/graphics/stamp-guilloche-pdf', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ fileName: selectedFile, style: gStyle, placement: gPlacement, lineCount: gLineCount, frequency: gFrequency, amplitude: gAmplitude, primaryColor: gPrimary, secondaryColor: gSecondary, opacity: gOpacity, microtext: gMicrotext }),
                        });
                        const d = await r.json();
                        if (!r.ok) throw new Error(d.error || 'Stamp failed');
                        setPdfResult(d);
                        onSuccess?.(d);
                        onCompleted?.();
                      } catch (err: any) {
                        setError(err?.message);
                      } finally {
                        setIsBusy(false);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold"
                  >
                    Stamp onto Active PDF
                  </button>
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white flex items-center justify-center min-h-[220px]">
                {gPreviewSvg ? <div dangerouslySetInnerHTML={{ __html: gPreviewSvg }} className="max-w-full" /> : <span className="text-slate-400">Rendering SVG...</span>}
              </div>
            </div>
          )}

          {/* TAB 2: SVG CHART & KPI STUDIO */}
          {tab === 'charts' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  data-testid="graphics-chart-type-select"
                  value={chartType}
                  onChange={(e) => {
                    const nextType = e.target.value as any;
                    setChartType(nextType);
                    if (nextType === 'sankey') {
                      setChartTitle('Revenue Flow Allocation ($M)');
                      setChartCsv('Enterprise -> Cloud Ops,48\nEnterprise -> R&D,32\nSelf-Serve -> Cloud Ops,22\nSelf-Serve -> Marketing,18');
                    } else if (nextType === 'funnel') {
                      setChartTitle('Enterprise Deal Conversion Funnel');
                      setChartCsv('Inbound Leads,12000\nQualified SQLs,4200\nSecurity Review,1650\nClosed Won,740');
                    } else if (nextType === 'waterfall') {
                      setChartTitle('Quarterly Net ARR Bridge ($K)');
                      setChartCsv('Starting ARR,1200\nNew Logos,340\nExpansion,210\nChurn,-95\nEnding ARR,1655');
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="donut">Donut Ring</option>
                  <option value="stacked-bar">Stacked Bar</option>
                  <option value="multi-line">Multi-Line Trend</option>
                  <option value="kpi-strip">4-Card KPI Strip</option>
                  <option value="sankey">Sankey Flow Diagram</option>
                  <option value="funnel">Conversion Funnel Chart</option>
                  <option value="waterfall">Financial Waterfall Bridge</option>
                </select>
                <select value={chartPalette} onChange={(e) => setChartPalette(e.target.value as any)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                  <option value="executive-blue">Executive Blue</option>
                  <option value="emerald-slate">Emerald Slate</option>
                  <option value="crimson-editorial">Crimson Editorial</option>
                  <option value="monochrome-ink">Monochrome Ink</option>
                </select>
                <input value={chartTitle} onChange={(e) => setChartTitle(e.target.value)} placeholder="Chart Title" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => { setChartType('donut'); setChartTitle('SaaS ARR Breakdown ($K)'); setChartCsv('Enterprise,420,180,+18%\nMid-Market,310,140,+12%\nSelf-Serve,195,90,+24%\nPartner,140,65,+9%'); }} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[10px]">Preset: SaaS ARR</button>
                <button type="button" onClick={() => { setChartType('sankey'); setChartTitle('Budget Flow ($M)'); setChartCsv('Gross Revenue -> Engineering,52\nGross Revenue -> Infrastructure,24\nGross Revenue -> Operating Margin,38'); }} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[10px]">Preset: Sankey</button>
                <button type="button" onClick={() => { setChartType('funnel'); setChartTitle('Sales Pipeline Funnel'); setChartCsv('Visitors,24000\nSignups,5400\nActive Teams,1850\nEnterprise Paid,620'); }} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[10px]">Preset: Funnel</button>
                <button type="button" onClick={() => { setChartType('waterfall'); setChartTitle('EBITDA Waterfall Bridge ($M)'); setChartCsv('Base EBITDA,42\nPrice Lift,14\nVolume Growth,11\nCOGS Inflation,-7\nFinal EBITDA,60'); }} className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 text-[10px]">Preset: Waterfall</button>
              </div>
              <textarea value={chartCsv} onChange={(e) => setChartCsv(e.target.value)} rows={4} className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]" placeholder="Label,Value,SecondaryValue,Delta" />
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white flex justify-center">
                {chartPreviewSvg && <div dangerouslySetInnerHTML={{ __html: chartPreviewSvg }} className="w-full max-w-[600px]" />}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  data-testid="insert-svg-chart-btn"
                  disabled={!chartHtmlFigure}
                  onClick={() => {
                    onInsertMarkup(`\n${chartHtmlFigure}\n`, `${chartType} SVG Chart`);
                    onClose();
                  }}
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold"
                >
                  Insert Chart into Document
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: VECTOR CALLOUTS & LEADER LINES */}
          {tab === 'callouts' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Callout Pins (Click canvas below to move Pin #1 target)</span>
                <button
                  type="button"
                  onClick={() =>
                    setCallouts((p) => [
                      ...p,
                      { pageNumber: 1, badgeNumber: String(p.length + 1), badgeX: 120, badgeY: 100 + p.length * 40, targetX: 300, targetY: 140 + p.length * 40, label: `Note ${p.length + 1}`, colorHex: '#0f766e', style: 'elbow-arrow' },
                    ])
                  }
                  className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Pin</span>
                </button>
              </div>
              <div
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const tx = Math.round(((e.clientX - rect.left) / rect.width) * 580);
                  const ty = Math.round(((e.clientY - rect.top) / rect.height) * 280);
                  setCallouts((p) => p.map((c, idx) => (idx === 0 ? { ...c, targetX: tx, targetY: ty } : c)));
                }}
                className="relative h-40 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 cursor-crosshair overflow-hidden"
              >
                <svg viewBox="0 0 580 280" className="w-full h-full">
                  {callouts.map((c, idx) => (
                    <g key={idx}>
                      <line x1={c.badgeX} y1={c.badgeY} x2={c.targetX} y2={c.targetY} stroke={c.colorHex} strokeWidth="2" />
                      <circle cx={c.targetX} cy={c.targetY} r="4" fill={c.colorHex} />
                      <circle cx={c.badgeX} cy={c.badgeY} r="11" fill={c.colorHex} />
                      <text x={c.badgeX} y={c.badgeY + 4} textAnchor="middle" fill="#fff" fontSize="11" fontWeight="bold">{c.badgeNumber}</text>
                      <text x={c.badgeX + 16} y={c.badgeY + 4} fill="currentColor" fontSize="11" fontWeight="bold">{c.label}</text>
                    </g>
                  ))}
                </svg>
              </div>
              {callouts.map((c, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                  <input value={c.badgeNumber} onChange={(e) => setCallouts((p) => p.map((x, i) => (i === idx ? { ...x, badgeNumber: e.target.value } : x)))} className="col-span-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                  <input value={c.label} onChange={(e) => setCallouts((p) => p.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))} className="col-span-4 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                  <select value={c.style} onChange={(e) => setCallouts((p) => p.map((x, i) => (i === idx ? { ...x, style: e.target.value as any } : x)))} className="col-span-3 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                    <option value="elbow-arrow">Elbow Arrow</option>
                    <option value="straight-pin">Straight Pin</option>
                    <option value="dimension-bracket">Dimension Bracket</option>
                  </select>
                  <input type="number" value={c.targetX} onChange={(e) => setCallouts((p) => p.map((x, i) => (i === idx ? { ...x, targetX: Number(e.target.value) } : x)))} className="col-span-1 px-1 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" title="Target X" />
                  <input type="number" value={c.targetY} onChange={(e) => setCallouts((p) => p.map((x, i) => (i === idx ? { ...x, targetY: Number(e.target.value) } : x)))} className="col-span-1 px-1 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" title="Target Y" />
                  <input type="color" value={c.colorHex} onChange={(e) => setCallouts((p) => p.map((x, i) => (i === idx ? { ...x, colorHex: e.target.value } : x)))} className="col-span-1 w-full h-7 rounded cursor-pointer" />
                  <button type="button" onClick={() => setCallouts((p) => p.filter((_, i) => i !== idx))} className="col-span-1 text-slate-400 hover:text-rose-500 flex justify-center"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))}
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const r = await fetch('/api/graphics/stamp-callouts-pdf', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ mode: 'svg-only', callouts }),
                    });
                    const d = await r.json();
                    if (d.svg) {
                      onInsertMarkup(`\n<figure style="break-inside:avoid;margin:12px 0;">${d.svg}</figure>\n`, 'SVG Callout Diagram');
                      onClose();
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                >
                  Insert SVG Callout Diagram into Editor
                </button>
                <button
                  type="button"
                  data-testid="stamp-vector-callouts-btn"
                  disabled={isBusy || !selectedFile}
                  onClick={async () => {
                    setIsBusy(true);
                    setError(null);
                    try {
                      const r = await fetch('/api/graphics/stamp-callouts-pdf', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ fileName: selectedFile, callouts, appendLegendTable: true }),
                      });
                      const d = await r.json();
                      if (!r.ok) throw new Error(d.error || 'Callout stamp failed');
                      setPdfResult(d);
                      onSuccess?.(d);
                      onCompleted?.();
                    } catch (err: any) {
                      setError(err?.message);
                    } finally {
                      setIsBusy(false);
                    }
                  }}
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold"
                >
                  Stamp Callouts onto PDF
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: DUOTONE & HALFTONE PRINT SHADER */}
          {tab === 'shader' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 'none', name: 'Natural Color (Off)', colors: ['#3b82f6', '#f8fafc'] },
                    { id: 'duotone-navy-gold', name: 'Duotone Navy / Gold', colors: ['#0f172a', '#f59e0b'] },
                    { id: 'duotone-charcoal-crimson', name: 'Duotone Charcoal / Crimson', colors: ['#18181b', '#dc2626'] },
                    { id: 'archival-sepia', name: 'Archival Museum Sepia', colors: ['#27201c', '#f5efe2'] },
                    { id: 'monochrome-high-contrast', name: 'Monochrome High-Contrast', colors: ['#09090b', '#ffffff'] },
                    { id: 'cmyk-halftone-sim', name: 'CMYK Halftone Print Sim', colors: ['#1e293b', '#e2e8f0'] },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onChangePrintShader(s.id)}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      activePrintShader === s.id
                        ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950'
                    }`}
                  >
                    <div className="h-5 w-full rounded mb-1.5 border border-slate-300/40" style={{ background: `linear-gradient(90deg, ${s.colors[0]}, ${s.colors[1]})` }} />
                    <div className="font-semibold text-[11px]">{s.name}</div>
                  </button>
                ))}
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">Canvas Pixel LUT Baker (Permanently Bake Shader into Bitmap)</span>
                  <div className="flex items-center gap-2">
                    <label className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer">
                      <span>Upload Image to Bake</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) bakeCanvasShader(f); }} />
                    </label>
                    <button type="button" onClick={() => bakeCanvasShader()} className="px-3 py-1 rounded bg-purple-600 text-white font-semibold">
                      Bake Sample Swatch
                    </button>
                  </div>
                </div>
                {bakedImagePreview && (
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <img src={bakedImagePreview} alt="Baked shader" className="h-24 rounded border border-slate-300" />
                    <button
                      type="button"
                      onClick={() => {
                        onInsertMarkup(`\n<figure style="break-inside:avoid;margin:12px 0;text-align:center;"><img src="${bakedImagePreview}" alt="Print Shaded Figure" style="max-width:100%;height:auto;border-radius:4px;" /></figure>\n`, 'Baked Print Shader Image');
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                    >
                      Insert Baked PNG into Editor
                    </button>
                  </div>
                )}
              </div>

              {/* E4. Server-Verified CMYK Ink-Density TAC% Audit */}
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      CMYK Total Area Coverage (TAC%) Prepress Audit
                    </span>
                    <div className="text-[10px] text-slate-500">
                      Detects heavy ink saturation (&gt;280–300% TAC) that smudges on coated offset presses
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="audit-cmyk-density-btn"
                    onClick={async () => {
                      const r = await fetch('/api/graphics/audit-cmyk-ink-density', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          html: activeHtml || '',
                          css: activeCss || '',
                          tacLimitPercent: 280,
                        }),
                      });
                      const d = await r.json();
                      if (r.ok) setCmykAuditReport(d);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                  >
                    Run CMYK TAC% Audit
                  </button>
                </div>
                {cmykAuditReport && (
                  <div className="space-y-1.5 font-mono text-[10px]">
                    <div className="text-slate-700 dark:text-slate-300">
                      Swatches: {cmykAuditReport.swatchesAnalyzed} · Max TAC: {cmykAuditReport.maxTacPercent}% · Over Limit:{' '}
                      <span className={cmykAuditReport.overLimitCount > 0 ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'}>
                        {cmykAuditReport.overLimitCount}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(cmykAuditReport.swatches || []).slice(0, 8).map((sw: any, i: number) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center gap-1"
                        >
                          <span className="w-2.5 h-2.5 rounded-sm border border-slate-400" style={{ backgroundColor: sw.hex }} />
                          <span>{sw.hex} ({sw.tacPercent}%)</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: VECTOR PAGE BORDERS & CERTIFICATE FRAMES */}
          {tab === 'borders' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Frame Style</label>
                    <select value={frameStyle} onChange={(e) => setFrameStyle(e.target.value as any)} className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950">
                      <option value="double-legal-rule">Double Legal Rule</option>
                      <option value="architectural-title-block">Architectural Title Block</option>
                      <option value="diploma-ornate-corner">Diploma Ornate Corner</option>
                      <option value="swiss-grid-frame">Swiss Grid Frame</option>
                    </select>
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block font-semibold mb-1">Inset ({frameInsetPt} pt)</label>
                      <input type="range" min={12} max={48} value={frameInsetPt} onChange={(e) => setFrameInsetPt(Number(e.target.value))} className="w-full accent-purple-600" />
                    </div>
                    <input type="color" value={frameColor} onChange={(e) => setFrameColor(e.target.value)} className="w-9 h-8 rounded cursor-pointer" />
                  </div>
                </div>
                {frameStyle === 'architectural-title-block' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input value={tbProject} onChange={(e) => setTbProject(e.target.value)} placeholder="Project" className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                    <input value={tbDrawingNo} onChange={(e) => setTbDrawingNo(e.target.value)} placeholder="Drawing No" className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                    <input value={tbScale} onChange={(e) => setTbScale(e.target.value)} placeholder="Scale" className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
                    <input value={tbApprovedBy} onChange={(e) => setTbApprovedBy(e.target.value)} placeholder="Approved By" className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
                  </div>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="inject-border-css-btn"
                    onClick={async () => {
                      const r = await fetch('/api/graphics/stamp-border-pdf', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ mode: 'css-only', frameStyle, colorHex: frameColor }),
                      });
                      const d = await r.json();
                      if (d.css) {
                        onInsertMarkup(`\n${d.css}\n`, `Border CSS (${frameStyle})`);
                        onClose();
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-semibold"
                  >
                    Inject Border CSS into Template
                  </button>
                  <button
                    type="button"
                    data-testid="stamp-vector-border-btn"
                    disabled={isBusy || !selectedFile}
                    onClick={async () => {
                      setIsBusy(true);
                      setError(null);
                      try {
                        const r = await fetch('/api/graphics/stamp-border-pdf', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            fileName: selectedFile,
                            frameStyle,
                            colorHex: frameColor,
                            insetPt: frameInsetPt,
                            titleBlockMeta: { project: tbProject, drawingNo: tbDrawingNo, scale: tbScale, approvedBy: tbApprovedBy, date: new Date().toISOString().slice(0, 10) },
                          }),
                        });
                        const d = await r.json();
                        if (!r.ok) throw new Error(d.error || 'Border stamp failed');
                        setPdfResult(d);
                        onSuccess?.(d);
                        onCompleted?.();
                      } catch (err: any) {
                        setError(err?.message);
                      } finally {
                        setIsBusy(false);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold"
                  >
                    Stamp Frame onto PDF
                  </button>
                </div>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white flex items-center justify-center">
                <div
                  className="w-44 h-56 bg-white relative flex flex-col justify-end p-2"
                  style={{
                    border: frameStyle === 'double-legal-rule' ? `4px double ${frameColor}` : `2px solid ${frameColor}`,
                    outline: frameStyle === 'diploma-ornate-corner' ? `1px solid ${frameColor}` : undefined,
                    outlineOffset: frameStyle === 'diploma-ornate-corner' ? '-6px' : undefined,
                  }}
                >
                  {frameStyle === 'architectural-title-block' && (
                    <div className="border p-1 text-[8px] font-mono text-slate-800" style={{ borderColor: frameColor }}>
                      <div>{tbProject}</div>
                      <div>{tbDrawingNo} · {tbScale}</div>
                    </div>
                  )}
                  <div className="text-center text-[9px] font-mono text-slate-500 my-auto">{frameStyle}</div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6 (E1): ISOMETRIC & BLUEPRINT GRID GENERATOR */}
          {tab === 'blueprint' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">Grid Projection</label>
                    <select
                      value={bpGridType}
                      onChange={(e) => setBpGridType(e.target.value as any)}
                      className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="isometric-30">30° Isometric Engineering</option>
                      <option value="orthographic-blueprint">Orthographic Blueprint</option>
                      <option value="engineering-dot-matrix">Precision Dot Matrix</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Cell Pitch ({bpCellSize}px)</label>
                    <input
                      type="range"
                      min={12}
                      max={48}
                      value={bpCellSize}
                      onChange={(e) => setBpCellSize(Number(e.target.value))}
                      className="w-full accent-sky-600 mt-2"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5">
                    <span>Stroke</span>
                    <input type="color" value={bpStrokeColor} onChange={(e) => setBpStrokeColor(e.target.value)} className="w-8 h-7 rounded cursor-pointer" />
                  </label>
                  <label className="flex items-center gap-1.5">
                    <span>Paper Bg</span>
                    <input type="color" value={bpBgColor} onChange={(e) => setBpBgColor(e.target.value)} className="w-8 h-7 rounded cursor-pointer" />
                  </label>
                  <label className="flex-1 flex items-center gap-1.5">
                    <span>Opacity {bpOpacity}</span>
                    <input type="range" min={0.1} max={1} step={0.05} value={bpOpacity} onChange={(e) => setBpOpacity(Number(e.target.value))} className="w-full accent-sky-600" />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="insert-blueprint-svg-btn"
                    disabled={!bpPreviewSvg}
                    onClick={() => {
                      onInsertMarkup(`\n<div style="margin:12px 0;break-inside:avoid;">${bpPreviewSvg}</div>\n`, 'Blueprint Engineering Grid SVG');
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg border border-sky-400 text-sky-700 dark:text-sky-300 font-semibold"
                  >
                    Insert Blueprint SVG into Editor
                  </button>
                  <button
                    type="button"
                    data-testid="stamp-blueprint-pdf-btn"
                    disabled={isBusy || !selectedFile}
                    onClick={async () => {
                      setIsBusy(true);
                      setError(null);
                      try {
                        const r = await fetch('/api/graphics/stamp-blueprint-grid-pdf', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            fileName: selectedFile,
                            gridType: bpGridType,
                            cellSize: bpCellSize,
                            strokeColor: bpStrokeColor,
                            bgColor: bpBgColor,
                            opacity: bpOpacity,
                          }),
                        });
                        const d = await r.json();
                        if (!r.ok) throw new Error(d.error || 'Blueprint stamp failed');
                        setPdfResult(d);
                        onSuccess?.(d);
                        onCompleted?.();
                      } catch (err: any) {
                        setError(err?.message);
                      } finally {
                        setIsBusy(false);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold"
                  >
                    Stamp Blueprint Underlay onto PDF
                  </button>
                </div>
              </div>
              <div className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 flex items-center justify-center min-h-[200px] overflow-hidden">
                {bpPreviewSvg ? <div dangerouslySetInnerHTML={{ __html: bpPreviewSvg }} className="w-full" /> : <span className="text-slate-400">Rendering Blueprint...</span>}
              </div>
            </div>
          )}

          {/* TAB 7 (E3): BRANDED QR & ECC-200 DATAMATRIX BADGE STUDIO */}
          {tab === 'badge' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">2D Matrix Format</label>
                    <select
                      value={badgeType}
                      onChange={(e) => setBadgeType(e.target.value as any)}
                      className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="qr-vector">Branded QR Seal (Vector)</option>
                      <option value="datamatrix-2d">ECC-200 DataMatrix 2D</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Frame Style</label>
                    <select
                      value={badgeBorderStyle}
                      onChange={(e) => setBadgeBorderStyle(e.target.value as any)}
                      className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    >
                      <option value="tech-bracket">Corner Tech Brackets</option>
                      <option value="pill-seal">Corporate Pill Seal</option>
                      <option value="notary-stamp">Official Notary Frame</option>
                    </select>
                  </div>
                </div>
                <input
                  value={badgePayload}
                  onChange={(e) => setBadgePayload(e.target.value)}
                  placeholder="Verification URI or Provenance Payload"
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                />
                <div className="flex items-center gap-2">
                  <input
                    value={badgeLabel}
                    onChange={(e) => setBadgeLabel(e.target.value)}
                    placeholder="Badge Callout Label"
                    className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="color"
                    value={badgeAccent}
                    onChange={(e) => setBadgeAccent(e.target.value)}
                    className="w-9 h-8 rounded cursor-pointer"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid="insert-branded-badge-svg-btn"
                    disabled={!badgePreviewSvg}
                    onClick={() => {
                      onInsertMarkup(`\n<figure style="break-inside:avoid;margin:12px 0;text-align:center;">${badgePreviewSvg}</figure>\n`, 'Branded Verification Badge SVG');
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-lg border border-blue-400 text-blue-700 dark:text-blue-300 font-semibold"
                  >
                    Insert Branded Badge SVG
                  </button>
                  <button
                    type="button"
                    data-testid="stamp-branded-badge-pdf-btn"
                    disabled={isBusy || !selectedFile}
                    onClick={async () => {
                      setIsBusy(true);
                      setError(null);
                      try {
                        const r = await fetch('/api/graphics/stamp-branded-badge-pdf', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            fileName: selectedFile,
                            payload: badgePayload,
                            badgeType,
                            brandLabel: badgeLabel,
                            accentColor: badgeAccent,
                            borderStyle: badgeBorderStyle,
                          }),
                        });
                        const d = await r.json();
                        if (!r.ok) throw new Error(d.error || 'Badge stamp failed');
                        setPdfResult(d);
                        onSuccess?.(d);
                        onCompleted?.();
                      } catch (err: any) {
                        setError(err?.message);
                      } finally {
                        setIsBusy(false);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold"
                  >
                    Stamp Badge onto PDF
                  </button>
                </div>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white flex items-center justify-center min-h-[200px]">
                {badgePreviewSvg ? <div dangerouslySetInnerHTML={{ __html: badgePreviewSvg }} /> : <span className="text-slate-400">Rendering Badge...</span>}
              </div>
            </div>
          )}

          {/* TAB 8 (E5): PARAMETRIC VECTOR DIVIDERS & ORNAMENTS */}
          {tab === 'dividers' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <select
                  value={divStyle}
                  onChange={(e) => setDivStyle(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="editorial-diamond">Editorial Diamond</option>
                  <option value="swiss-hairline-ticks">Swiss Hairline Ticks</option>
                  <option value="classic-fleuron">Classic Fleuron Seal</option>
                  <option value="ribbon-banner">Executive Ribbon Banner</option>
                  <option value="circuit-trace">Technical Circuit Trace</option>
                </select>
                <input
                  value={divLabel}
                  onChange={(e) => setDivLabel(e.target.value)}
                  placeholder="Optional Center Label"
                  className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <div className="flex items-center gap-2">
                  <input type="color" value={divColor} onChange={(e) => setDivColor(e.target.value)} className="w-9 h-8 rounded cursor-pointer" title="Rule Color" />
                  <input type="color" value={divAccent} onChange={(e) => setDivAccent(e.target.value)} className="w-9 h-8 rounded cursor-pointer" title="Accent Color" />
                </div>
              </div>
              <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white flex items-center justify-center min-h-[120px]">
                {divPreviewSvg ? <div dangerouslySetInnerHTML={{ __html: divPreviewSvg }} className="w-full max-w-xl" /> : <span className="text-slate-400">Rendering Divider...</span>}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  data-testid="insert-vector-divider-btn"
                  disabled={!divPreviewSvg}
                  onClick={() => {
                    onInsertMarkup(`\n<div style="margin:14px 0;text-align:center;break-inside:avoid;">${divPreviewSvg}</div>\n`, `Vector Divider (${divStyle})`);
                    onClose();
                  }}
                  className="px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold"
                >
                  Insert Vector Divider into Document
                </button>
              </div>
            </div>
          )}

          {error && <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700">{error}</div>}
          {pdfResult && (
            <StudioResultBanner
              testIdPrefix="graphics-studio"
              headline="Vector Graphics Applied to PDF"
              result={pdfResult}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end">
          <button onClick={onClose} className="px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">Close</button>
        </div>
      </div>
    </div>
  );
};
