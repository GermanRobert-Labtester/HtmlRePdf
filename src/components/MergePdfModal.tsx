/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Upload,
  ArrowUp,
  ArrowDown,
  FileText,
  Layers,
  Loader2,
  Sparkles,
  Plus,
  Trash2,
  AlertCircle,
  BookOpen,
} from 'lucide-react';

export interface MergeHistoryItem {
  fileName: string;
  pdfPath: string;
  fileSizeBytes: number;
  fileSizeFormatted: string;
  createdAt: string;
  downloadUrl: string;
}

export type TitlePageTheme = 'modern-blue' | 'executive-dark' | 'classic' | 'minimal';

interface MergePdfModalProps {
  isOpen: boolean;
  onClose: () => void;
  historyList: MergeHistoryItem[];
  initialSelectedFiles: string[];
  onUploadPdfs: (files: FileList | File[]) => Promise<string[]>;
  onMerged: (result: any) => void;
}

export const MergePdfModal: React.FC<MergePdfModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialSelectedFiles,
  onUploadPdfs,
  onMerged,
}) => {
  const [selectedOrder, setSelectedOrder] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [isMerging, setIsMerging] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Title page customization state
  const [includeTitlePage, setIncludeTitlePage] = useState<boolean>(true);
  const [title, setTitle] = useState<string>('Combined Document Package');
  const [subtitle, setSubtitle] = useState<string>('Compiled and formatted via HTML2PDF Studio');
  const [organization, setOrganization] = useState<string>('');
  const [author, setAuthor] = useState<string>('');
  const [dateStr, setDateStr] = useState<string>(() =>
    new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
  );
  const [theme, setTheme] = useState<TitlePageTheme>('modern-blue');
  const [accentColor, setAccentColor] = useState<string>('#2563eb');
  const [includeDocumentList, setIncludeDocumentList] = useState<boolean>(true);
  const [pageSize, setPageSize] = useState<'A4' | 'Letter' | 'Legal' | 'A3'>('A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [outputFileName, setOutputFileName] = useState<string>('merged_package');

  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      if (initialSelectedFiles.length > 0) {
        setSelectedOrder(initialSelectedFiles);
      } else {
        setSelectedOrder(historyList.slice(0, 2).map((h) => h.fileName));
      }
    }
  }, [isOpen, initialSelectedFiles]);

  if (!isOpen) return null;

  const moveItem = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= selectedOrder.length) return;
    const next = [...selectedOrder];
    const [removed] = next.splice(idx, 1);
    next.splice(target, 0, removed);
    setSelectedOrder(next);
  };

  const removeItem = (fileName: string) => {
    setSelectedOrder((prev) => prev.filter((f) => f !== fileName));
  };

  const addHistoryItem = (fileName: string) => {
    if (!selectedOrder.includes(fileName)) {
      setSelectedOrder((prev) => [...prev, fileName]);
    }
  };

  const handleUploadFiles = async (files: FileList | File[]) => {
    setErrorMsg(null);
    setIsUploading(true);
    try {
      const addedNames = await onUploadPdfs(files);
      if (addedNames.length > 0) {
        setSelectedOrder((prev) => {
          const merged = [...prev];
          for (const name of addedNames) {
            if (!merged.includes(name)) merged.push(name);
          }
          return merged;
        });
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to upload PDF files');
    } finally {
      setIsUploading(false);
    }
  };

  const handleMerge = async () => {
    if (selectedOrder.length < 2) {
      setErrorMsg('Please select or upload at least 2 PDF files to merge.');
      return;
    }

    setErrorMsg(null);
    setIsMerging(true);

    try {
      const res = await fetch('/api/merge-pdfs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileNames: selectedOrder,
          outputFileName: outputFileName.trim() || 'merged_package',
          titlePage: {
            enabled: includeTitlePage,
            title: title.trim() || 'Combined Document Package',
            subtitle: subtitle.trim(),
            organization: organization.trim(),
            author: author.trim(),
            date: dateStr.trim(),
            theme,
            accentColor,
            includeDocumentList,
            pageSize,
            orientation,
          },
        }),
      });

      const data = await res.json().catch(() => ({ error: 'Merge request failed' }));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to merge PDFs');
      }

      onMerged(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to merge PDFs');
    } finally {
      setIsMerging(false);
    }
  };

  const availableToAdd = historyList.filter((h) => !selectedOrder.includes(h.fileName));
  const isDarkTheme = theme === 'executive-dark';
  const isClassicTheme = theme === 'classic';
  const isMinimalTheme = theme === 'minimal';

  return (
    <div className="fixed inset-0 bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div
        data-testid="merge-pdf-modal"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 bg-slate-50 dark:bg-slate-900">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-600/20 text-blue-600 dark:text-blue-400 border border-blue-300 dark:border-blue-500/30 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Merge PDFs &amp; Title Page Builder</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Upload existing PDFs or select from History, arrange page order, and customize a cover page
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs bg-white dark:bg-slate-900">
          {/* Left Column: Input PDFs & Order */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px] tabular-nums">
                1. PDF Documents ({selectedOrder.length} selected)
              </span>
              <button
                type="button"
                disabled={isUploading}
                onClick={() => pdfInputRef.current?.click()}
                className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-600/20 dark:hover:bg-indigo-600/30 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-500/40 rounded-md text-[11px] font-medium flex items-center gap-1.5 transition"
              >
                {isUploading ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Upload className="w-3 h-3" />
                )}
                <span>Upload PDFs</span>
              </button>
              <input
                ref={pdfInputRef}
                type="file"
                accept=".pdf,application/pdf"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    handleUploadFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
            </div>

            {/* Drag & Drop existing PDFs zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  handleUploadFiles(e.dataTransfer.files);
                }
              }}
              onClick={() => pdfInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-3 text-center cursor-pointer transition ${
                isDragging
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/10'
                  : 'border-slate-300 dark:border-slate-700/80 hover:border-slate-400 dark:hover:border-slate-600 bg-slate-50 dark:bg-slate-950/60'
              }`}
            >
              <p className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
                {isUploading ? 'Validating & uploading PDFs...' : 'Drop existing .pdf files here or click to upload'}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Uploaded PDFs are added to History &amp; queued below
              </p>
            </div>

            {/* Ordered Queue */}
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {selectedOrder.length === 0 ? (
                <div className="p-4 text-center rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-500">
                  No PDFs queued. Upload `.pdf` files or pick from History below.
                </div>
              ) : (
                selectedOrder.map((fileName, idx) => {
                  const meta = historyList.find((h) => h.fileName === fileName);
                  return (
                    <div
                      key={fileName}
                      className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="w-5 h-5 rounded bg-blue-100 dark:bg-blue-600/20 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-500/30 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-slate-900 dark:text-slate-200 font-medium truncate text-[11px]" title={fileName}>
                            {fileName}
                          </div>
                          {meta && (
                            <div className="text-[9px] text-slate-500">{meta.fileSizeFormatted}</div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveItem(idx, -1)}
                          className="p-1 rounded bg-white hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 disabled:opacity-30 text-slate-700 dark:text-slate-300"
                          title="Move up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === selectedOrder.length - 1}
                          onClick={() => moveItem(idx, 1)}
                          className="p-1 rounded bg-white hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 disabled:opacity-30 text-slate-700 dark:text-slate-300"
                          title="Move down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(fileName)}
                          className="p-1 rounded bg-white hover:bg-rose-50 dark:bg-slate-900 dark:hover:bg-rose-950/60 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                          title="Remove from merge"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Add more from existing History */}
            {availableToAdd.length > 0 && (
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 block tabular-nums">
                  Add from History ({availableToAdd.length})
                </span>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {availableToAdd.map((item) => (
                    <button
                      key={item.fileName}
                      type="button"
                      onClick={() => addHistoryItem(item.fileName)}
                      className="w-full px-2.5 py-1.5 rounded bg-slate-50 hover:bg-slate-100 dark:bg-slate-950/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-left transition"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <FileText className="w-3 h-3 text-slate-500 dark:text-slate-400 shrink-0" />
                        <span className="truncate text-[11px] text-slate-700 dark:text-slate-300">{item.fileName}</span>
                      </span>
                      <Plus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Title Page Customization & Live Cover Preview */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800 dark:text-slate-200 uppercase tracking-wider text-[11px]">
                <input
                  type="checkbox"
                  checked={includeTitlePage}
                  onChange={(e) => setIncludeTitlePage(e.target.checked)}
                  className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 accent-blue-500"
                />
                <BookOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                <span>2. Customizable Title Page</span>
              </label>

              <div className="flex items-center gap-2">
                <span className="text-[10px] text-slate-600 dark:text-slate-400">Output name:</span>
                <input
                  type="text"
                  value={outputFileName}
                  onChange={(e) => setOutputFileName(e.target.value)}
                  placeholder="merged_package"
                  className="w-36 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded px-2 py-1 text-[11px] font-mono text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {includeTitlePage ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Form Controls */}
                <div className="md:col-span-7 space-y-2.5">
                  <div>
                    <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Cover Title</label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Combined Document Package"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Subtitle / Description</label>
                    <input
                      type="text"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="Quarterly invoices and summary"
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Organization</label>
                      <input
                        type="text"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="Acme Corp"
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1.5 text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Prepared By</label>
                      <input
                        type="text"
                        value={author}
                        onChange={(e) => setAuthor(e.target.value)}
                        placeholder="Author Name"
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1.5 text-slate-900 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Date</label>
                      <input
                        type="text"
                        value={dateStr}
                        onChange={(e) => setDateStr(e.target.value)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1 text-slate-900 dark:text-slate-200 text-[11px]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Cover Size</label>
                      <select
                        value={pageSize}
                        onChange={(e) => setPageSize(e.target.value as any)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1 text-slate-900 dark:text-slate-200 text-[11px]"
                      >
                        <option value="A4">A4</option>
                        <option value="Letter">Letter</option>
                        <option value="Legal">Legal</option>
                        <option value="A3">A3</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Orientation</label>
                      <select
                        value={orientation}
                        onChange={(e) => setOrientation(e.target.value as any)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1 text-slate-900 dark:text-slate-200 text-[11px]"
                      >
                        <option value="portrait">Portrait</option>
                        <option value="landscape">Landscape</option>
                      </select>
                    </div>
                  </div>

                  {/* Theme + Accent */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Cover Theme</label>
                      <select
                        value={theme}
                        onChange={(e) => setTheme(e.target.value as TitlePageTheme)}
                        className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1.5 text-slate-900 dark:text-slate-200 text-[11px]"
                      >
                        <option value="modern-blue">Modern Clean</option>
                        <option value="executive-dark">Executive Dark</option>
                        <option value="classic">Classic Serif</option>
                        <option value="minimal">Minimal Top Bar</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-1">Accent Color</label>
                      <div className="flex items-center gap-1.5 pt-1">
                        {['#2563eb', '#4f46e5', '#059669', '#dc2626', '#0f172a'].map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setAccentColor(c)}
                            style={{ backgroundColor: c }}
                            className={`w-4 h-4 rounded-full border-2 transition ${
                              accentColor === c
                                ? 'border-slate-900 dark:border-white ring-2 ring-slate-400/50 dark:ring-0 scale-110'
                                : 'border-slate-300 dark:border-slate-700'
                            }`}
                          />
                        ))}
                        <input
                          type="color"
                          value={accentColor}
                          onChange={(e) => setAccentColor(e.target.value)}
                          className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300 pt-1">
                    <input
                      type="checkbox"
                      checked={includeDocumentList}
                      onChange={(e) => setIncludeDocumentList(e.target.checked)}
                      className="rounded bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-blue-600 accent-blue-500"
                    />
                    <span className="text-[11px]">Include document index table on title page</span>
                  </label>
                </div>

                {/* Live Cover Preview Card */}
                <div className="md:col-span-5 flex flex-col">
                  <span className="text-[10px] text-slate-600 dark:text-slate-400 mb-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                    <span>Live Title Page Preview</span>
                  </span>
                  <div
                    className={`relative rounded-lg border shadow-xl p-4 flex flex-col justify-between overflow-hidden min-h-[245px] ${
                      isDarkTheme
                        ? 'bg-slate-950 border-slate-700 text-slate-100'
                        : isClassicTheme
                        ? 'bg-stone-50 border-stone-300 text-stone-900 font-serif'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    <div
                      style={{ backgroundColor: accentColor }}
                      className={
                        isMinimalTheme
                          ? 'absolute top-0 left-0 right-0 h-1.5'
                          : 'absolute top-0 bottom-0 left-0 w-2'
                      }
                    />
                    <div className="pl-2 space-y-2">
                      <div
                        style={{ color: isDarkTheme ? '#fff' : accentColor }}
                        className="text-[9px] font-bold uppercase tracking-widest"
                      >
                        {organization || 'Document Package'}
                      </div>
                      <div className="text-sm font-extrabold leading-snug break-words">
                        {title || 'Combined Document Package'}
                      </div>
                      {subtitle && (
                        <div className={`text-[10px] leading-relaxed ${isDarkTheme ? 'text-slate-400' : 'text-slate-500'}`}>
                          {subtitle}
                        </div>
                      )}
                      <div style={{ backgroundColor: accentColor }} className="w-8 h-0.5 rounded" />
                      {includeDocumentList && selectedOrder.length > 0 && (
                        <div
                          className={`mt-2 p-2 rounded border text-[9px] space-y-1 ${
                            isDarkTheme ? 'bg-slate-900/80 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'
                          }`}
                        >
                          <div className="font-semibold uppercase text-[8px] opacity-70">
                            Included ({selectedOrder.length})
                          </div>
                          {selectedOrder.slice(0, 3).map((name, i) => (
                            <div key={name} className="truncate">
                              {i + 1}. {name}
                            </div>
                          ))}
                          {selectedOrder.length > 3 && (
                            <div className="opacity-60">+{selectedOrder.length - 3} more...</div>
                          )}
                        </div>
                      )}
                    </div>
                    <div
                      className={`pl-2 pt-2 border-t flex justify-between text-[9px] ${
                        isDarkTheme ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'
                      }`}
                    >
                      <span className="truncate">{author || 'HTML2PDF Studio'}</span>
                      <span className="shrink-0">{dateStr}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-xs">
                Title page disabled. Selected PDFs will be joined directly in sequence without a cover page.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex-1 min-w-0">
            {errorMsg ? (
              <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">{errorMsg}</span>
              </div>
            ) : (
              <span className="text-[11px] text-slate-600 dark:text-slate-400">
                {selectedOrder.length < 2
                  ? 'Select or upload at least 2 PDF files to merge.'
                  : `Ready to join ${selectedOrder.length} PDFs${includeTitlePage ? ' + 1 custom title page' : ''}.`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-medium transition"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isMerging || isUploading || selectedOrder.length < 2}
              onClick={handleMerge}
              className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-blue-600/20 transition"
            >
              {isMerging ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Merging PDFs...</span>
                </>
              ) : (
                <>
                  <Layers className="w-3.5 h-3.5" />
                  <span>Merge &amp; View PDF</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
