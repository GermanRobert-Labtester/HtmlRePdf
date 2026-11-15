/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Table2,
  X,
  Loader2,
  Copy,
  Check,
  Download,
  Receipt,
  Search,
  AlertCircle,
} from 'lucide-react';
import { HistoryPdfOption, StudioSourceSelector } from './studioToolsShared';

interface ExtractedTable {
  id: string;
  pageNumber: number;
  columnCount: number;
  rowCount: number;
  headers: string[];
  rows: string[][];
  csv: string;
  markdown: string;
}

interface ExtractionResponse {
  fileName: string;
  pagesScanned: number;
  tables: ExtractedTable[];
  invoice: {
    detected: boolean;
    invoiceNumber?: string;
    poNumber?: string;
    issueDate?: string;
    dueDate?: string;
    currency?: string;
    subtotal?: string;
    tax?: string;
    total?: string;
    vendorOrRecipient?: string;
    keyValuePairs: Array<{ label: string; value: string; pageNumber: number }>;
  };
  durationMs: number;
}

interface TableExtractorModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onNotify?: (title: string) => void;
}

export const TableExtractorModal: React.FC<TableExtractorModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onNotify,
}) => {
  const [selectedFile, setSelectedFile] = useState<string>(initialFileName);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [result, setResult] = useState<ExtractionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const target = initialFileName || historyList[0]?.fileName || '';
      setSelectedFile(target);
      setError(null);
      if (target) {
        runExtraction(target);
      } else {
        setResult(null);
      }
    }
  }, [isOpen, initialFileName]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const runExtraction = async (targetFile: string) => {
    if (!targetFile) return;
    setIsScanning(true);
    setError(null);
    try {
      const res = await fetch('/api/extract-tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({ fileName: targetFile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Table extraction failed');
      setResult(data);
    } catch (err: any) {
      setError(err?.message || 'Table extraction failed');
      setResult(null);
    } finally {
      setIsScanning(false);
    }
  };

  if (!isOpen) return null;

  const handleCopy = async (text: string, id: string, label: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    onNotify?.(`Copied ${label} to clipboard`);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const downloadBlob = (content: string, ext: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(selectedFile || 'document').replace(/\.pdf$/i, '')}_extracted.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      data-testid="table-extractor-modal"
      className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <Table2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Structured Table &amp; Invoice Extractor
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Coordinate-aligned PDF row/column detection and invoice field extraction for CSV, JSON &amp; Markdown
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
                  runExtraction(f);
                }}
                disabled={isScanning}
              />
            </div>
            <button
              type="button"
              data-testid="table-extractor-scan-btn"
              disabled={!selectedFile || isScanning}
              onClick={() => runExtraction(selectedFile)}
              className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white flex items-center gap-1.5 shrink-0"
            >
              {isScanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              <span>{isScanning ? 'Scanning PDF...' : 'Re-Scan PDF'}</span>
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isScanning && !result && (
            <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400 flex flex-col items-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600 dark:text-emerald-400" />
              <span>Clustering coordinate columns &amp; invoice metadata...</span>
            </div>
          )}

          {result && (
            <div className="space-y-4">
              {/* Invoice Summary Card */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <Receipt className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>Invoice &amp; Financial Summary</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                        result.invoice.detected
                          ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {result.invoice.detected ? 'INVOICE DETECTED' : 'GENERAL DOCUMENT'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => downloadBlob(JSON.stringify(result, null, 2), 'json', 'application/json')}
                      className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Download Full JSON</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs tabular-nums">
                  {[
                    { label: 'Invoice #', val: result.invoice.invoiceNumber || '—' },
                    { label: 'Issue Date', val: result.invoice.issueDate || '—' },
                    { label: 'Due Date', val: result.invoice.dueDate || '—' },
                    { label: 'Currency', val: result.invoice.currency || '—' },
                    { label: 'Subtotal', val: result.invoice.subtotal || '—' },
                    { label: 'Tax / VAT', val: result.invoice.tax || '—' },
                    { label: 'Total Due', val: result.invoice.total || '—', strong: true },
                    { label: 'Bill To / Vendor', val: result.invoice.vendorOrRecipient || '—' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                    >
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">{item.label}</div>
                      <div
                        className={`font-mono truncate mt-0.5 ${
                          item.strong
                            ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                            : 'text-slate-900 dark:text-slate-100 font-medium'
                        }`}
                        title={item.val}
                      >
                        {item.val}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Extracted Tables */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <span>Detected Structured Tables ({result.tables.length})</span>
                  <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                    {result.pagesScanned} page(s) scanned in {result.durationMs}ms
                  </span>
                </div>

                {result.tables.length === 0 ? (
                  <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
                    No multi-column coordinate grids detected in this PDF. Try scanning an invoice, table report, or spreadsheet export.
                  </div>
                ) : (
                  result.tables.map((tbl, idx) => (
                    <div
                      key={tbl.id}
                      data-testid={`extracted-table-${idx}`}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-950/60"
                    >
                      <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                          Table {idx + 1} · Page {tbl.pageNumber} ({tbl.rowCount} rows × {tbl.columnCount} cols)
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopy(tbl.csv, `${tbl.id}-csv`, 'CSV')}
                            className="px-2 py-1 rounded text-[11px] font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1"
                          >
                            {copiedId === `${tbl.id}-csv` ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                            <span>Copy CSV</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(tbl.markdown, `${tbl.id}-md`, 'Markdown')}
                            className="px-2 py-1 rounded text-[11px] font-medium border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1"
                          >
                            {copiedId === `${tbl.id}-md` ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                            <span>Copy Markdown</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadBlob(tbl.csv, 'csv', 'text/csv')}
                            className="px-2 py-1 rounded text-[11px] font-medium border border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            <span>CSV</span>
                          </button>
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs tabular-nums">
                          <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50">
                              {tbl.headers.map((h, hIdx) => (
                                <th
                                  key={hIdx}
                                  className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                            {tbl.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="px-3 py-1.5 text-slate-800 dark:text-slate-200 font-mono text-[11px]">
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))
                )}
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
