/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  PrinterCheck,
  X,
  Loader2,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  Gauge,
  Type,
  Image as ImageIcon,
  Ruler,
  Search,
} from 'lucide-react';
import { formatToolBytes, HistoryPdfOption, StudioSourceSelector } from './studioToolsShared';

interface PreflightReport {
  fileName: string;
  pages: number;
  fileSizeBytes: number;
  summary: {
    status: 'pass' | 'warn' | 'fail';
    totalFonts: number;
    unembeddedFonts: number;
    totalImages: number;
    lowDpiImages: number;
    criticalDpiImages: number;
    rgbObjectsDetected: boolean;
    hasTrimBleedBoxes: boolean;
  };
  fonts: Array<{
    name: string;
    subtype: string;
    embedded: boolean;
    isStandard14: boolean;
    pages: number[];
  }>;
  images: Array<{
    pageNumber: number;
    name: string;
    widthPx: number;
    heightPx: number;
    effectiveDpi: number | null;
    colorSpace: string;
    streamBytes: number;
    severity: 'ok' | 'warning' | 'critical';
  }>;
  boxes: Array<{
    pageNumber: number;
    widthMm: number;
    heightMm: number;
    hasBleedBox: boolean;
    hasTrimBox: boolean;
    bleedMarginMm: number;
  }>;
  colorSpaces: string[];
  compressionEstimates: Array<{
    level: 'high' | 'balanced' | 'small';
    label: string;
    estimatedBytes: number;
    savedBytes: number;
    savedPercent: number;
    note: string;
  }>;
  durationMs: number;
}

interface PreflightInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
}

export const PreflightInspectorModal: React.FC<PreflightInspectorModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
}) => {
  const [selectedFile, setSelectedFile] = useState<string>(initialFileName);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [report, setReport] = useState<PreflightReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runPreflight = async (targetFile: string) => {
    if (!targetFile) return;
    setIsScanning(true);
    setError(null);
    try {
      const res = await fetch('/api/preflight-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({ fileName: targetFile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Preflight scan failed');
      setReport(data);
    } catch (err: any) {
      setError(err?.message || 'Preflight scan failed');
      setReport(null);
    } finally {
      setIsScanning(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const target = initialFileName || historyList[0]?.fileName || '';
      setSelectedFile(target);
      setError(null);
      if (target) runPreflight(target);
      else setReport(null);
    }
  }, [isOpen, initialFileName]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      data-testid="preflight-inspector-modal"
      className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-500/20 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <PrinterCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Print Preflight &amp; Font / DPI Inspector
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Verify font embedding, effective raster image DPI, trim/bleed geometry, color spaces &amp; compression savings
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-[260px]">
              <StudioSourceSelector
                selectedFile={selectedFile}
                historyList={historyList}
                onChangeFile={(f) => {
                  setSelectedFile(f);
                  runPreflight(f);
                }}
                disabled={isScanning}
              />
            </div>
            <button
              type="button"
              data-testid="preflight-rescan-btn"
              disabled={!selectedFile || isScanning}
              onClick={() => runPreflight(selectedFile)}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white flex items-center gap-1.5"
            >
              {isScanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              <span>{isScanning ? 'Inspecting...' : 'Run Preflight'}</span>
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {report && (
            <div className="space-y-4">
              {/* Top Summary Banner */}
              <div
                data-testid="preflight-status-banner"
                className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                  report.summary.status === 'pass'
                    ? 'bg-emerald-50 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-500/30'
                    : report.summary.status === 'warn'
                    ? 'bg-amber-50 dark:bg-amber-950/25 border-amber-200 dark:border-amber-500/30'
                    : 'bg-rose-50 dark:bg-rose-950/25 border-rose-200 dark:border-rose-500/30'
                }`}
              >
                <div className="flex items-center gap-2.5 text-xs">
                  {report.summary.status === 'pass' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  ) : report.summary.status === 'warn' ? (
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                  )}
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white uppercase tracking-wide">
                      Preflight {report.summary.status === 'pass' ? 'Passed' : report.summary.status === 'warn' ? 'Passed with Warnings' : 'Attention Required'}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
                      {report.pages} page(s) · {formatToolBytes(report.fileSizeBytes)} · {report.summary.totalFonts} font(s) ·{' '}
                      {report.summary.totalImages} image(s) · Scanned in {report.durationMs}ms
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                    Spaces: {report.colorSpaces.join(', ') || 'Vector Only'}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border ${
                      report.summary.hasTrimBleedBoxes
                        ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {report.summary.hasTrimBleedBoxes ? 'Trim+Bleed Present' : 'Standard MediaBox'}
                  </span>
                </div>
              </div>

              {/* Compression Estimator Grid */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2.5">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Projected Compression Size Estimator</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {report.compressionEstimates.map((est) => (
                    <div
                      key={est.level}
                      className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1 tabular-nums"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100">
                        <span>{est.label}</span>
                        {est.savedPercent > 0 && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                            -{est.savedPercent}%
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-bold font-mono text-blue-600 dark:text-blue-400">
                        {formatToolBytes(est.estimatedBytes)}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">{est.note}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Fonts & Images Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Fonts */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Type className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Font Embedding Matrix ({report.fonts.length})</span>
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {report.summary.unembeddedFonts} unembedded
                    </span>
                  </div>
                  <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {report.fonts.length === 0 ? (
                      <div className="p-4 text-center text-slate-500">No font dictionaries found (vector outlines only).</div>
                    ) : (
                      report.fonts.map((f, idx) => (
                        <div key={`${f.name}-${idx}`} className="px-3.5 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {f.name}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {f.subtype} · Pages {f.pages.join(', ')}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold shrink-0 ${
                              f.embedded
                                ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : f.isStandard14
                                ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300'
                                : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {f.embedded ? 'EMBEDDED' : f.isStandard14 ? 'STD-14' : 'MISSING SUBSET'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Image DPI */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Raster Images &amp; DPI ({report.images.length})</span>
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {report.summary.lowDpiImages + report.summary.criticalDpiImages} low DPI
                    </span>
                  </div>
                  <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs tabular-nums">
                    {report.images.length === 0 ? (
                      <div className="p-4 text-center text-slate-500">100% Vector PDF — zero raster image XObjects.</div>
                    ) : (
                      report.images.map((img, idx) => (
                        <div key={`${img.name}-${idx}`} className="px-3.5 py-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                              Page {img.pageNumber} · {img.name} ({img.widthPx}×{img.heightPx}px)
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {img.colorSpace} · {formatToolBytes(img.streamBytes)}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold shrink-0 ${
                              img.severity === 'ok'
                                ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : img.severity === 'warning'
                                ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                : 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                            }`}
                          >
                            {img.effectiveDpi ? `~${img.effectiveDpi} DPI` : 'RAW'}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Page Trim / Bleed Boxes */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Ruler className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  <span>Page Geometry &amp; Trim/Bleed Boxes</span>
                </div>
                <div className="flex flex-wrap gap-2 p-3 text-[11px] font-mono tabular-nums">
                  {report.boxes.map((b) => (
                    <div
                      key={b.pageNumber}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                    >
                      P{b.pageNumber}: {b.widthMm}×{b.heightMm}mm
                      {b.hasBleedBox ? ` · Bleed ${b.bleedMarginMm}mm` : ''}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
