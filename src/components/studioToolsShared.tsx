/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, ExternalLink, FileText, AlertCircle } from 'lucide-react';
import type { PdfPageMetric, PdfPageText } from '../../lib/converter';

const TOOL_PREF_PREFIX = 'html2pdf_tool_prefs_v1:';

export function usePersistedToolState<T>(key: string, defaultValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(`${TOOL_PREF_PREFIX}${key}`) : null;
      if (raw !== null) return JSON.parse(raw) as T;
    } catch {
      // ignore storage errors
    }
    return defaultValue;
  });

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(`${TOOL_PREF_PREFIX}${key}`, JSON.stringify(state));
      }
    } catch {
      // ignore storage quota errors
    }
  }, [key, state]);

  return [state, setState];
}

export interface HistoryPdfOption {
  fileName: string;
  fileSize?: number;
  fileSizeBytes?: number;
  fileSizeFormatted?: string;
  pages?: number;
  createdAt?: string;
}

export interface StudioToolResult {
  pdfPath: string;
  fileName: string;
  pages: number;
  fileSize: number;
  durationMs: number;
  downloadUrl: string;
  metadata?: {
    title?: string;
    author?: string;
    subject?: string;
    keywords?: string;
    creator?: string;
    producer?: string;
  };
  pageMetrics?: PdfPageMetric[];
  pageTexts?: PdfPageText[];
}

export function formatToolBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function stripPdfToolSuffix(fileName: string): string {
  return (fileName || 'document')
    .replace(/\.pdf$/i, '')
    .replace(
      /_(reordered|cropped|annotated|extracted(?:_p[0-9-]+)?|redacted|outlined|optimized|watermarked|scrubbed|nup)_[0-9T-]+Z_[a-f0-9]+$/i,
      ''
    )
    .replace(/[^a-zA-Z0-9_-]+/g, '_');
}

interface StudioSourceSelectorProps {
  selectedFile: string;
  historyList: HistoryPdfOption[];
  onChangeFile: (fileName: string) => void;
  disabled?: boolean;
}

export const StudioSourceSelector: React.FC<StudioSourceSelectorProps> = ({
  selectedFile,
  historyList,
  onChangeFile,
  disabled,
}) => {
  if (historyList.length === 0) {
    return (
      <div
        data-testid="studio-empty-source-notice"
        className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/30 text-xs text-amber-800 dark:text-amber-200"
      >
        <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <span>
          Convert HTML to PDF or upload a PDF in Output History first to unlock post-processing on that file.
        </span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 shrink-0">
        <FileText className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
        <span className="font-medium text-slate-700 dark:text-slate-300">Source PDF</span>
      </div>
      <select
        data-testid="studio-source-select"
        value={selectedFile}
        onChange={(e) => onChangeFile(e.target.value)}
        disabled={disabled}
        className="flex-1 min-w-[220px] max-w-md px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 tabular-nums"
      >
        {historyList.map((item) => {
          const sizeLabel = item.fileSizeFormatted || formatToolBytes(item.fileSizeBytes ?? item.fileSize ?? 0);
          return (
            <option key={item.fileName} value={item.fileName}>
              {item.fileName} ({sizeLabel})
            </option>
          );
        })}
      </select>
    </div>
  );
};

interface StudioResultBannerProps {
  testIdPrefix: string;
  headline: string;
  detailLine?: string;
  result: StudioToolResult;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export const StudioResultBanner: React.FC<StudioResultBannerProps> = ({
  testIdPrefix,
  headline,
  detailLine,
  result,
  onOpenInViewer,
}) => {
  return (
    <div
      data-testid={`${testIdPrefix}-success-banner`}
      className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-500/40 flex flex-wrap items-center justify-between gap-3"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">{headline}</div>
          <div className="text-[11px] text-emerald-800 dark:text-emerald-300/90 tabular-nums truncate">
            {result.fileName} · {result.pages} {result.pages === 1 ? 'page' : 'pages'} ·{' '}
            {formatToolBytes(result.fileSize)}
            {detailLine ? ` · ${detailLine}` : ''}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <a
          data-testid={`${testIdPrefix}-download-link`}
          href={result.downloadUrl}
          download={result.fileName}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-700 text-xs font-medium transition whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download PDF</span>
        </a>
        <button
          type="button"
          data-testid={`${testIdPrefix}-open-viewer-btn`}
          onClick={() => onOpenInViewer(result)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition whitespace-nowrap shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Open in PDF Viewer</span>
        </button>
      </div>
    </div>
  );
};
