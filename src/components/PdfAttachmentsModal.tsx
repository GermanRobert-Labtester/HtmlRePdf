/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Paperclip,
  X,
  Upload,
  Download,
  Loader2,
  Trash2,
  AlertCircle,
  Code2,
  Plus,
} from 'lucide-react';
import {
  formatToolBytes,
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
} from './studioToolsShared';

interface AttachmentItem {
  name: string;
  mimeType: string;
  description: string;
  sizeBytes: number;
}

interface PendingUploadAttachment {
  id: string;
  name: string;
  mimeType: string;
  description: string;
  base64Content: string;
  sizeBytes: number;
}

interface PdfAttachmentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  activeHtmlCode: string;
  onCompleted: () => void;
  onOpenInViewer: (result: StudioToolResult) => void;
  onNotify?: (msg: string, result?: StudioToolResult) => void;
}

export const PdfAttachmentsModal: React.FC<PdfAttachmentsModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  activeHtmlCode,
  onCompleted,
  onOpenInViewer,
  onNotify,
}) => {
  const [selectedFile, setSelectedFile] = useState<string>(initialFileName);
  const [existingAttachments, setExistingAttachments] = useState<AttachmentItem[]>([]);
  const [pendingAttachments, setPendingAttachments] = useState<PendingUploadAttachment[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isEmbedding, setIsEmbedding] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(StudioToolResult & { attachedCount?: number }) | null>(null);

  const loadExisting = async (targetFile: string) => {
    if (!targetFile) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/pdf-attachments/${encodeURIComponent(targetFile)}`, {
        headers: { 'X-Studio-UI': '1' },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to read attachments');
      setExistingAttachments(Array.isArray(data.attachments) ? data.attachments : []);
    } catch (err: any) {
      setError(err?.message || 'Failed to read attachments');
      setExistingAttachments([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const target = initialFileName || historyList[0]?.fileName || '';
      setSelectedFile(target);
      setPendingAttachments([]);
      setResult(null);
      setError(null);
      if (target) loadExisting(target);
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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const added: PendingUploadAttachment[] = [];
    for (const f of files) {
      const buf = await f.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
      added.push({
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: f.name,
        mimeType: f.type || 'application/octet-stream',
        description: `Embedded asset (${f.name})`,
        base64Content: btoa(binary),
        sizeBytes: f.size,
      });
    }
    setPendingAttachments((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const handleAttachWorkspaceHtml = () => {
    const htmlStr = activeHtmlCode || '<html><body></body></html>';
    const encoded = btoa(unescape(encodeURIComponent(htmlStr)));
    setPendingAttachments((prev) => [
      ...prev,
      {
        id: `att-html-${Date.now()}`,
        name: 'source-template.html',
        mimeType: 'text/html',
        description: 'Workspace HTML source snapshot',
        base64Content: encoded,
        sizeBytes: new Blob([htmlStr]).size,
      },
    ]);
  };

  const handleEmbedAll = async () => {
    setIsEmbedding(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/pdf-attachments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({
          fileName: selectedFile,
          attachments: pendingAttachments.map((p) => ({
            name: p.name,
            mimeType: p.mimeType,
            description: p.description,
            base64Content: p.base64Content,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to attach files');
      setResult(data);
      setExistingAttachments(Array.isArray(data.attachments) ? data.attachments : []);
      setPendingAttachments([]);
      onCompleted();
      onNotify?.(`Embedded ${data.attachedCount} file(s) inside ${data.fileName}`, data);
    } catch (err: any) {
      setError(err?.message || 'Failed to attach files');
    } finally {
      setIsEmbedding(false);
    }
  };

  return (
    <div
      data-testid="pdf-attachments-modal"
      className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-500/20 border border-cyan-200 dark:border-cyan-500/30 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
              <Paperclip className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                PDF Embedded File Attachments (/EmbeddedFiles)
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Inspect bundled source payloads inside any PDF or attach CSV, JSON, HTML &amp; supporting receipts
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
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={(f) => {
              setSelectedFile(f);
              setResult(null);
              loadExisting(f);
            }}
            disabled={isEmbedding}
          />

          {/* Existing Embedded Files */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
              <span>Embedded Files Inside Selected PDF ({existingAttachments.length})</span>
              {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-500" />}
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {existingAttachments.length === 0 ? (
                <div className="p-4 text-center text-slate-500 dark:text-slate-400">
                  No /EmbeddedFiles payloads detected in this PDF yet.
                </div>
              ) : (
                existingAttachments.map((att) => (
                  <div key={att.name} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {att.name}
                      </div>
                      <div className="text-[10px] text-slate-500 tabular-nums">
                        {att.mimeType} · {formatToolBytes(att.sizeBytes)}
                        {att.description ? ` · ${att.description}` : ''}
                      </div>
                    </div>
                    <a
                      href={`/api/pdf-attachments/${encodeURIComponent(selectedFile)}/download/${encodeURIComponent(att.name)}`}
                      download={att.name}
                      className="px-2.5 py-1 rounded-md bg-cyan-50 hover:bg-cyan-100 dark:bg-cyan-500/15 dark:hover:bg-cyan-500/25 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-500/30 text-[11px] font-medium flex items-center gap-1 shrink-0"
                    >
                      <Download className="w-3 h-3" />
                      <span>Extract</span>
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Add New Attachments */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Queue Files to Bundle</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="attach-workspace-html-btn"
                  onClick={handleAttachWorkspaceHtml}
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-medium flex items-center gap-1"
                >
                  <Code2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Attach Editor HTML Source</span>
                </button>
                <label className="px-2.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold flex items-center gap-1 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Choose Files</span>
                  <input type="file" multiple className="hidden" onChange={handleFileUpload} />
                </label>
              </div>
            </div>

            {pendingAttachments.length === 0 ? (
              <div className="text-[11px] text-slate-500 text-center py-3">
                Select local CSV/JSON/XML/ZIP/PNG files or click "Attach Editor HTML Source" above.
              </div>
            ) : (
              <div className="space-y-1.5">
                {pendingAttachments.map((item) => (
                  <div
                    key={item.id}
                    className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-mono font-medium text-slate-900 dark:text-slate-100 truncate">{item.name}</div>
                      <div className="text-[10px] text-slate-500 tabular-nums">
                        {item.mimeType} · {formatToolBytes(item.sizeBytes)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingAttachments((prev) => prev.filter((p) => p.id !== item.id))}
                      className="p-1 text-slate-400 hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="pdf-attachments"
              headline={`Embedded ${result.attachedCount} attachment(s) inside PDF`}
              detailLine={`Saved version: ${result.fileName}`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="pdf-attachments-embed-btn"
            disabled={!selectedFile || pendingAttachments.length === 0 || isEmbedding}
            onClick={handleEmbedAll}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white flex items-center gap-1.5 shadow"
          >
            {isEmbedding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{isEmbedding ? 'Embedding...' : `Embed ${pendingAttachments.length} File(s) into PDF`}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
