/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Database,
  X,
  Upload,
  Sparkles,
  Loader2,
  Play,
  Eye,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Download,
} from 'lucide-react';
import { formatToolBytes, StudioToolResult } from './studioToolsShared';

interface MailMergeModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeHtmlCode: string;
  filenamePattern: string;
  onCompleted: () => void;
  onOpenInViewer: (result: StudioToolResult) => void;
  onNotify?: (msg: string, result?: StudioToolResult) => void;
}

const SAMPLE_MERGE_HTML = `<div style="font-family: system-ui, sans-serif; padding: 36px; max-width: 720px; margin: 0 auto; color: #0f172a;">
  <div style="display:flex; justify-content:space-between; border-bottom: 2px solid #2563eb; padding-bottom: 14px; margin-bottom: 24px;">
    <div>
      <h1 style="margin:0; font-size:24px; color:#1e293b;">Statement #{{invoice_id}}</h1>
      <p style="margin:4px 0 0; color:#64748b; font-size:13px;">Issued: {{date}} • Account Tier: {{plan}}</p>
    </div>
    <div style="text-align:right;">
      <strong style="font-size:16px; color:#2563eb;">{{company}}</strong>
      <div style="font-size:12px; color:#475569;">Attn: {{recipient}}</div>
    </div>
  </div>
  <p style="font-size:14px; line-height:1.6;">Dear {{recipient}}, thank you for partnering with us this quarter. Your billing total of <strong>{{amount}}</strong> is summarized below.</p>
  <table style="width:100%; border-collapse:collapse; margin-top:20px; font-size:13px;">
    <thead>
      <tr style="background:#f1f5f9; text-align:left;">
        <th style="padding:10px; border:1px solid #cbd5e1;">Description</th>
        <th style="padding:10px; border:1px solid #cbd5e1; text-align:right;">Seats</th>
        <th style="padding:10px; border:1px solid #cbd5e1; text-align:right;">Amount Due</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="padding:10px; border:1px solid #cbd5e1;">{{plan}} Enterprise License</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:right;">{{seats}}</td>
        <td style="padding:10px; border:1px solid #cbd5e1; text-align:right; font-weight:700;">{{amount}}</td>
      </tr>
    </tbody>
  </table>
</div>`;

const SAMPLE_MERGE_CSV = `invoice_id,recipient,company,plan,seats,amount,date
INV-1041,Maya Lin,Northwind Labs,Enterprise,24,$2,400.00,2026-11-14
INV-1042,David Kim,Meridian Systems,Growth,12,$960.00,2026-11-14
INV-1043,Elena Vance,Aperture Health,Enterprise,40,$3,800.00,2026-11-14`;

function parsePreviewCsv(raw: string): Array<Record<string, string>> {
  const lines = raw
    .trim()
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const splitLine = (line: string) => {
    const out: string[] = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') inQ = !inQ;
      else if (ch === ',' && !inQ) {
        out.push(cur.trim());
        cur = '';
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  const headers = splitLine(lines[0]);
  return lines.slice(1).map((ln) => {
    const vals = splitLine(ln);
    const rec: Record<string, string> = {};
    headers.forEach((h, i) => {
      rec[h] = vals[i] ?? '';
    });
    return rec;
  });
}

export const MailMergeModal: React.FC<MailMergeModalProps> = ({
  isOpen,
  onClose,
  activeHtmlCode,
  filenamePattern,
  onCompleted,
  onOpenInViewer,
  onNotify,
}) => {
  const [templateHtml, setTemplateHtml] = useState<string>(activeHtmlCode || SAMPLE_MERGE_HTML);
  const [rawDataset, setRawDataset] = useState<string>(SAMPLE_MERGE_CSV);
  const [dataFormat, setDataFormat] = useState<'auto' | 'csv' | 'json'>('auto');
  const [outputMode, setOutputMode] = useState<'combined' | 'individual'>('combined');
  const [pattern, setPattern] = useState<string>(filenamePattern || '{title}_{record_id}_{date}');
  const [titleSlug, setTitleSlug] = useState<string>('statement');
  const [previewIdx, setPreviewIdx] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [mergeResult, setMergeResult] = useState<{
    outputMode: 'combined' | 'individual';
    recordCount: number;
    combinedPdf?: StudioToolResult;
    generatedFiles: StudioToolResult[];
    durationMs: number;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setMergeResult(null);
    if (/\{\{\s*[a-zA-Z0-9_.-]+\s*\}\}/.test(activeHtmlCode || '')) {
      setTemplateHtml(activeHtmlCode);
    }
  }, [isOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const detectedPlaceholders = useMemo(() => {
    const set = new Set<string>();
    const re = /\{\{\{?\s*([a-zA-Z0-9_.-]+)\s*\}?\}\}/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(templateHtml || '')) !== null) {
      if (m[1]) set.add(m[1]);
    }
    return Array.from(set);
  }, [templateHtml]);

  const parsedPreviewRecords = useMemo(() => {
    try {
      const trimmed = rawDataset.trim();
      if (!trimmed) return [];
      const isJson =
        dataFormat === 'json' ||
        (dataFormat === 'auto' && (trimmed.startsWith('[') || trimmed.startsWith('{')));
      if (isJson) {
        const parsed = JSON.parse(trimmed);
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        return arr.map((r) => {
          const obj: Record<string, string> = {};
          if (r && typeof r === 'object') {
            for (const [k, v] of Object.entries(r)) obj[k] = String(v ?? '');
          }
          return obj;
        });
      }
      return parsePreviewCsv(trimmed);
    } catch {
      return [];
    }
  }, [rawDataset, dataFormat]);

  const activePreviewHtml = useMemo(() => {
    const rec = parsedPreviewRecords[Math.min(previewIdx, Math.max(0, parsedPreviewRecords.length - 1))] || {};
    return templateHtml.replace(/\{\{\{?\s*([a-zA-Z0-9_.-]+)\s*\}?\}\}/g, (_m, k) => rec[k] ?? `{{${k}}}`);
  }, [templateHtml, parsedPreviewRecords, previewIdx]);

  if (!isOpen) return null;

  const handleUploadDataset = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setRawDataset(text);
    setDataFormat(file.name.toLowerCase().endsWith('.json') ? 'json' : 'csv');
    setPreviewIdx(0);
    e.target.value = '';
  };

  const handleRunMerge = async () => {
    setIsRunning(true);
    setError(null);
    setMergeResult(null);
    try {
      const res = await fetch('/api/mail-merge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({
          htmlTemplate: templateHtml,
          dataset: rawDataset,
          format: dataFormat,
          outputMode,
          filenamePattern: pattern,
          title: titleSlug,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Mail-Merge failed');
      setMergeResult(data);
      onCompleted();
      const primary = data.combinedPdf || data.generatedFiles?.[0];
      onNotify?.(`Mail-Merge completed (${data.recordCount} records)`, primary);
    } catch (err: any) {
      setError(err?.message || 'Mail-Merge failed');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div
      data-testid="mail-merge-modal"
      className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/20 border border-blue-200 dark:border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Mail-Merge &amp; CSV/JSON Data Binder
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Bind structured CSV/JSON records to HTML &#123;&#123;placeholders&#125;&#125; and export combined or per-record PDFs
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                data-testid="mail-merge-load-sample"
                onClick={() => {
                  setTemplateHtml(SAMPLE_MERGE_HTML);
                  setRawDataset(SAMPLE_MERGE_CSV);
                  setDataFormat('csv');
                  setPreviewIdx(0);
                }}
                className="px-2.5 py-1 text-xs font-medium rounded-md bg-blue-50 hover:bg-blue-100 dark:bg-blue-500/15 dark:hover:bg-blue-500/25 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30 flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Load Sample Invoice Pack</span>
              </button>
              <button
                type="button"
                onClick={() => setTemplateHtml(activeHtmlCode)}
                className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700"
              >
                Use Active Editor HTML
              </button>
              <label className="px-2.5 py-1 text-xs font-medium rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 flex items-center gap-1 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload CSV/JSON</span>
                <input type="file" accept=".csv,.json,.txt" className="hidden" onChange={handleUploadDataset} />
              </label>
            </div>

            <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-400 tabular-nums">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{parsedPreviewRecords.length} record(s) parsed</span>
              <span>•</span>
              <span>{detectedPlaceholders.length} template field(s)</span>
            </div>
          </div>

          {/* Template placeholders strip */}
          {detectedPlaceholders.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Detected placeholders:</span>
              {detectedPlaceholders.map((ph) => {
                const matched = parsedPreviewRecords[0] && ph in parsedPreviewRecords[0];
                return (
                  <span
                    key={ph}
                    className={`px-1.5 py-0.5 rounded font-mono border ${
                      matched
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/30'
                        : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-500/30'
                    }`}
                  >
                    &#123;&#123;{ph}&#125;&#125;
                  </span>
                );
              })}
            </div>
          )}

          {/* 2-Column Data + Live Preview Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Dataset Records (CSV or JSON Array)
                  </label>
                  <select
                    value={dataFormat}
                    onChange={(e) => setDataFormat(e.target.value as any)}
                    className="text-[11px] bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-0.5 text-slate-700 dark:text-slate-300"
                  >
                    <option value="auto">Auto Detect</option>
                    <option value="csv">CSV</option>
                    <option value="json">JSON</option>
                  </select>
                </div>
                <textarea
                  data-testid="mail-merge-dataset-input"
                  rows={5}
                  value={rawDataset}
                  onChange={(e) => setRawDataset(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2.5 text-[11px] font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 block mb-1">
                  HTML Template (Use &#123;&#123;column_name&#125;&#125;)
                </label>
                <textarea
                  data-testid="mail-merge-template-input"
                  rows={6}
                  value={templateHtml}
                  onChange={(e) => setTemplateHtml(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2.5 text-[11px] font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                />
              </div>
            </div>

            {/* Live Record Preview + Output Options */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Live Bound Record Preview</span>
                </span>
                {parsedPreviewRecords.length > 0 && (
                  <div className="flex items-center gap-1 text-[11px] font-mono tabular-nums">
                    <button
                      type="button"
                      disabled={previewIdx <= 0}
                      onClick={() => setPreviewIdx((i) => Math.max(0, i - 1))}
                      className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <span>
                      {previewIdx + 1} / {parsedPreviewRecords.length}
                    </span>
                    <button
                      type="button"
                      disabled={previewIdx >= parsedPreviewRecords.length - 1}
                      onClick={() => setPreviewIdx((i) => Math.min(parsedPreviewRecords.length - 1, i + 1))}
                      className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white overflow-hidden h-52">
                <iframe
                  title="Mail Merge Preview"
                  sandbox="allow-same-origin"
                  srcDoc={activePreviewHtml}
                  className="w-full h-full border-0"
                />
              </div>

              {/* Output Configuration */}
              <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-600 dark:text-slate-400 block mb-1">Output Mode</label>
                    <select
                      data-testid="mail-merge-output-mode"
                      value={outputMode}
                      onChange={(e) => setOutputMode(e.target.value as any)}
                      className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    >
                      <option value="combined">Single Combined PDF</option>
                      <option value="individual">Individual PDF per Record</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-600 dark:text-slate-400 block mb-1">Base Title</label>
                    <input
                      type="text"
                      value={titleSlug}
                      onChange={(e) => setTitleSlug(e.target.value)}
                      className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] text-slate-600 dark:text-slate-400 block mb-1">
                    Filename Pattern (supports &#123;title&#125;, &#123;record_id&#125;, &#123;index&#125;, &#123;date&#125;, or &#123;column&#125;)
                  </label>
                  <input
                    type="text"
                    value={pattern}
                    onChange={(e) => setPattern(e.target.value)}
                    className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {mergeResult && (
            <div
              data-testid="mail-merge-result-banner"
              className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    Merged {mergeResult.recordCount} records in {mergeResult.durationMs}ms ({mergeResult.generatedFiles.length} PDF output
                    {mergeResult.generatedFiles.length === 1 ? '' : 's'})
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {mergeResult.generatedFiles.map((f) => (
                  <div
                    key={f.fileName}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-500/30 text-xs"
                  >
                    <span className="font-mono text-[11px] text-slate-800 dark:text-slate-200">{f.fileName}</span>
                    <span className="text-[10px] text-slate-500 tabular-nums">
                      {f.pages}p · {formatToolBytes(f.fileSize)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenInViewer(f)}
                      className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-semibold"
                    >
                      Open
                    </button>
                    <a
                      href={f.downloadUrl}
                      download={f.fileName}
                      className="p-1 text-slate-600 dark:text-slate-400 hover:text-emerald-600"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="mail-merge-run-btn"
            disabled={isRunning || parsedPreviewRecords.length === 0}
            onClick={handleRunMerge}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white flex items-center gap-1.5 shadow"
          >
            {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isRunning ? 'Rendering Records...' : `Generate Mail-Merge (${parsedPreviewRecords.length})`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
