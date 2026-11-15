/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  X,
  Bookmark,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  stripPdfToolSuffix,
} from './studioToolsShared';

export interface OutlineNodeDraft {
  id: string;
  title: string;
  level: 1 | 2 | 3;
  pageNumber: number;
  source?: 'outline' | 'detected' | 'manual';
}

interface OutlineToolResult extends StudioToolResult {
  bookmarkCount: number;
  tocInsertedPages: number;
}

interface OutlineTocModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export const OutlineTocModal: React.FC<OutlineTocModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [sourceFile, setSourceFile] = useState<string>(initialFileName);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [nodes, setNodes] = useState<OutlineNodeDraft[]>([]);
  const [existingOutlineCount, setExistingOutlineCount] = useState<number>(0);

  const [insertTocPage, setInsertTocPage] = useState<boolean>(true);
  const [tocTitle, setTocTitle] = useState<string>('Table of Contents');
  const [outputFileName, setOutputFileName] = useState<string>('');

  const [isLoadingOutline, setIsLoadingOutline] = useState<boolean>(false);
  const [isBuilding, setIsBuilding] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<OutlineToolResult | null>(null);

  const inspectOutline = async (targetFile: string) => {
    if (!targetFile) return;
    setIsLoadingOutline(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/inspect-outline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: targetFile }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to inspect outline');
      setTotalPages(data.totalPages || 1);
      setExistingOutlineCount(data.existingOutlineCount || 0);
      setNodes(
        (data.nodes || []).map((n: any, idx: number) => ({
          id: n.id || `node-${idx + 1}`,
          title: n.title || `Section ${idx + 1}`,
          level: ([1, 2, 3].includes(Number(n.level)) ? Number(n.level) : 1) as 1 | 2 | 3,
          pageNumber: Math.max(1, Number(n.pageNumber) || 1),
          source: n.source || 'detected',
        }))
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to inspect document headings.');
    } finally {
      setIsLoadingOutline(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const target = initialFileName || historyList[0]?.fileName || '';
    setSourceFile(target);
    setResult(null);
    setErrorMsg(null);
    setOutputFileName(target ? `${stripPdfToolSuffix(target)}_outlined` : 'document_outlined');
    if (target) {
      inspectOutline(target);
    } else {
      setNodes([]);
    }
  }, [isOpen, initialFileName]);

  const handleSourceChange = (nextFile: string) => {
    setSourceFile(nextFile);
    setResult(null);
    setErrorMsg(null);
    setOutputFileName(`${stripPdfToolSuffix(nextFile)}_outlined`);
    inspectOutline(nextFile);
  };

  const addBookmark = () => {
    setNodes((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}-${prev.length + 1}`,
        title: `New Section ${prev.length + 1}`,
        level: 1,
        pageNumber: Math.min(totalPages, prev.length > 0 ? prev[prev.length - 1].pageNumber : 1),
        source: 'manual',
      },
    ]);
  };

  const moveNode = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= nodes.length) return;
    setNodes((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const handleBuildOutline = async () => {
    if (!sourceFile || nodes.length === 0) return;
    setIsBuilding(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/build-outline-toc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: sourceFile,
          nodes: nodes.map((n) => ({
            id: n.id,
            title: n.title,
            level: n.level,
            pageNumber: n.pageNumber,
          })),
          insertTocPage,
          tocTitle: tocTitle.trim() || 'Table of Contents',
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to build bookmark outline');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Outline build failed.');
    } finally {
      setIsBuilding(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="outline-toc-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Bookmark className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Bookmark Outline & TOC Builder
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Inspect headings, edit native PDF navigation bookmarks, and prepend a clickable Table of Contents page
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-outline-modal-btn"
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
            disabled={isLoadingOutline || isBuilding}
          />

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="outline"
              headline={`Built ${result.bookmarkCount} PDF bookmark(s)${
                result.tocInsertedPages > 0 ? ` + ${result.tocInsertedPages} clickable TOC page(s)` : ''
              }`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}

          {sourceFile && (
            <>
              {/* Options Strip */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 items-end">
                <div className="md:col-span-5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100 cursor-pointer mb-1.5">
                    <input
                      type="checkbox"
                      data-testid="outline-insert-toc-checkbox"
                      checked={insertTocPage}
                      onChange={(e) => setInsertTocPage(e.target.checked)}
                      className="rounded border-slate-300 dark:border-slate-700 text-blue-600"
                    />
                    <span>Prepend clickable Table of Contents page</span>
                  </label>
                  <input
                    type="text"
                    data-testid="outline-toc-title-input"
                    value={tocTitle}
                    onChange={(e) => setTocTitle(e.target.value)}
                    disabled={!insertTocPage}
                    placeholder="Table of Contents"
                    className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100 disabled:opacity-50"
                  />
                </div>

                <div className="md:col-span-4">
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Output file base name
                  </label>
                  <input
                    type="text"
                    data-testid="outline-output-name-input"
                    value={outputFileName}
                    onChange={(e) => setOutputFileName(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="md:col-span-3 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => inspectOutline(sourceFile)}
                    disabled={isLoadingOutline}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingOutline ? 'animate-spin' : ''}`} />
                    <span>Re-detect</span>
                  </button>
                  <button
                    type="button"
                    data-testid="outline-add-node-btn"
                    onClick={addBookmark}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>
              </div>

              {/* Editable Outline Tree Table */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Outline Hierarchy ({nodes.length} items)
                  </span>
                  <span>
                    {existingOutlineCount > 0
                      ? `${existingOutlineCount} existing outline bookmark(s) loaded`
                      : `Auto-detected from ${totalPages} page(s)`}
                  </span>
                </div>

                {isLoadingOutline ? (
                  <div className="p-8 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Inspecting PDF bookmarks and headings...</span>
                  </div>
                ) : nodes.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                    No outline entries yet. Click "Add Item" to start building your bookmark tree.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
                    {nodes.map((node, idx) => (
                      <div
                        key={node.id}
                        data-testid={`outline-row-${idx}`}
                        className="px-3.5 py-2 flex items-center gap-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <div
                          style={{ paddingLeft: `${(node.level - 1) * 16}px` }}
                          className="flex-1 min-w-0 flex items-center gap-2"
                        >
                          <select
                            aria-label="Heading level"
                            value={node.level}
                            onChange={(e) => {
                              const nextLevel = Number(e.target.value) as 1 | 2 | 3;
                              setNodes((prev) =>
                                prev.map((item) => (item.id === node.id ? { ...item, level: nextLevel } : item))
                              );
                            }}
                            className="px-2 py-1 text-[11px] font-mono rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 shrink-0"
                          >
                            <option value={1}>H1</option>
                            <option value={2}>H2</option>
                            <option value={3}>H3</option>
                          </select>

                          <input
                            type="text"
                            value={node.title}
                            onChange={(e) => {
                              const val = e.target.value;
                              setNodes((prev) =>
                                prev.map((item) => (item.id === node.id ? { ...item, title: val } : item))
                              );
                            }}
                            className="flex-1 min-w-0 px-2.5 py-1 text-xs rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                          />
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <label className="text-[11px] text-slate-500 dark:text-slate-400">Page</label>
                          <input
                            type="number"
                            min={1}
                            max={totalPages}
                            value={node.pageNumber}
                            onChange={(e) => {
                              const pg = Math.min(totalPages, Math.max(1, parseInt(e.target.value, 10) || 1));
                              setNodes((prev) =>
                                prev.map((item) => (item.id === node.id ? { ...item, pageNumber: pg } : item))
                              );
                            }}
                            className="w-16 px-2 py-1 text-xs text-right tabular-nums rounded bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveNode(idx, -1)}
                            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 text-slate-600 dark:text-slate-300"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === nodes.length - 1}
                            onClick={() => moveNode(idx, 1)}
                            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30 text-slate-600 dark:text-slate-300"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setNodes((prev) => prev.filter((item) => item.id !== node.id))}
                            className="p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/60 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-slate-900/80">
          <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {nodes.length} bookmark(s) · {insertTocPage ? 'Includes clickable TOC cover page' : 'Outline sidebar only'}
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
              data-testid="execute-outline-btn"
              disabled={!sourceFile || nodes.length === 0 || isBuilding}
              onClick={handleBuildOutline}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition whitespace-nowrap shrink-0"
            >
              {isBuilding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bookmark className="w-3.5 h-3.5" />}
              <span>{isBuilding ? 'Building Outline...' : 'Build Outlined PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
