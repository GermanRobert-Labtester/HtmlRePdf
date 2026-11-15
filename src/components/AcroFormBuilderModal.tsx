/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  X,
  FormInput,
  CheckSquare,
  ListFilter,
  CircleDot,
  Trash2,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Undo2,
  Redo2,
  Plus,
} from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  stripPdfToolSuffix,
} from './studioToolsShared';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type AcroFieldType = 'text' | 'checkbox' | 'dropdown' | 'radio';

interface AcroFieldDraft {
  id: string;
  name: string;
  type: AcroFieldType;
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  defaultValue: string;
  checked: boolean;
  optionsText: string;
  required: boolean;
  fontSize: number;
}

interface AcroFormToolResult extends StudioToolResult {
  fieldCount: number;
  flattened: boolean;
}

interface AcroFormBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

const FIELD_TYPES: Array<{ type: AcroFieldType; label: string; icon: any; defaultW: number; defaultH: number }> = [
  { type: 'text', label: 'Text Input', icon: FormInput, defaultW: 0.28, defaultH: 0.042 },
  { type: 'checkbox', label: 'Checkbox', icon: CheckSquare, defaultW: 0.04, defaultH: 0.03 },
  { type: 'dropdown', label: 'Dropdown', icon: ListFilter, defaultW: 0.26, defaultH: 0.042 },
  { type: 'radio', label: 'Radio Group', icon: CircleDot, defaultW: 0.22, defaultH: 0.04 },
];

export const AcroFormBuilderModal: React.FC<AcroFormBuilderModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [sourceFile, setSourceFile] = useState<string>(initialFileName);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [activeFieldType, setActiveFieldType] = useState<AcroFieldType>('text');
  const [flattenForm, setFlattenForm] = useState<boolean>(false);
  const [outputFileName, setOutputFileName] = useState<string>('');

  const [fields, setFields] = useState<AcroFieldDraft[]>([]);
  const [undoStack, setUndoStack] = useState<AcroFieldDraft[][]>([]);
  const [redoStack, setRedoStack] = useState<AcroFieldDraft[][]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);

  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<AcroFormToolResult | null>(null);

  const pageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pageWrapRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<any>(null);

  const commitFields = (updater: (prev: AcroFieldDraft[]) => AcroFieldDraft[]) => {
    setFields((prev) => {
      const next = updater(prev);
      setUndoStack((u) => [...u.slice(-24), prev]);
      setRedoStack([]);
      return next;
    });
  };

  const handleUndo = () => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const previous = prevUndo[prevUndo.length - 1];
      setRedoStack((r) => [...r, fields]);
      setFields(previous);
      return prevUndo.slice(0, -1);
    });
  };

  const handleRedo = () => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const next = prevRedo[prevRedo.length - 1];
      setUndoStack((u) => [...u, fields]);
      setFields(next);
      return prevRedo.slice(0, -1);
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    const target = initialFileName || historyList[0]?.fileName || '';
    setSourceFile(target);
    setCurrentPage(1);
    setFields([]);
    setUndoStack([]);
    setRedoStack([]);
    setSelectedFieldId(null);
    setFlattenForm(false);
    setErrorMsg(null);
    setResult(null);
    setOutputFileName(target ? `${stripPdfToolSuffix(target)}_form` : 'document_form');
  }, [isOpen, initialFileName]);

  useEffect(() => {
    if (!isOpen || !sourceFile) return;
    let cancelled = false;
    const loadDoc = async () => {
      try {
        const resp = await fetch(`/api/output/${encodeURIComponent(sourceFile)}`);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const buf = await resp.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: buf }).promise;
        if (cancelled) {
          if (typeof (doc as any)?.destroy === 'function') await (doc as any).destroy().catch(() => {});
          return;
        }
        if (pdfDocRef.current && typeof pdfDocRef.current.destroy === 'function') {
          await pdfDocRef.current.destroy().catch(() => {});
        }
        pdfDocRef.current = doc;
        setTotalPages(doc.numPages);
        setCurrentPage((p) => Math.min(Math.max(1, p), doc.numPages));
      } catch (err: any) {
        if (!cancelled) setErrorMsg(err?.message || 'Unable to load PDF preview.');
      }
    };
    loadDoc();
    return () => {
      cancelled = true;
    };
  }, [isOpen, sourceFile]);

  useEffect(() => {
    if (!isOpen || !pdfDocRef.current || !pageCanvasRef.current) return;
    let cancelled = false;
    const renderPage = async () => {
      try {
        const page = await pdfDocRef.current.getPage(currentPage);
        if (cancelled) return;
        const baseVp = page.getViewport({ scale: 1 });
        const scale = 460 / Math.max(baseVp.width, 1);
        const vp = page.getViewport({ scale });
        const canvas = pageCanvasRef.current;
        if (!canvas) return;
        canvas.width = Math.round(vp.width);
        canvas.height = Math.round(vp.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
      } catch {
        // ignore cancel
      }
    };
    renderPage();
    return () => {
      cancelled = true;
    };
  }, [isOpen, sourceFile, currentPage, totalPages]);

  const addFieldAt = (xNorm: number, yNorm: number) => {
    const spec = FIELD_TYPES.find((f) => f.type === activeFieldType) || FIELD_TYPES[0];
    const id = `fld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextIdx = fields.length + 1;
    const x = Math.max(0.02, Math.min(0.96 - spec.defaultW, xNorm));
    const y = Math.max(0.02, Math.min(0.96 - spec.defaultH, yNorm));
    const newField: AcroFieldDraft = {
      id,
      name: `${activeFieldType}_${nextIdx}`,
      type: activeFieldType,
      pageNumber: currentPage,
      x: Number(x.toFixed(4)),
      y: Number(y.toFixed(4)),
      width: spec.defaultW,
      height: spec.defaultH,
      defaultValue: activeFieldType === 'text' ? '' : activeFieldType === 'dropdown' ? 'Approve' : 'Yes',
      checked: false,
      optionsText: activeFieldType === 'dropdown' ? 'Approve, Review, Reject' : 'Yes, No',
      required: false,
      fontSize: 11,
    };
    commitFields((prev) => [...prev, newField]);
    setSelectedFieldId(id);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pageWrapRef.current) return;
    if ((e.target as HTMLElement).closest('[data-acro-box="true"]')) return;
    const rect = pageWrapRef.current.getBoundingClientRect();
    const clickX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const clickY = (e.clientY - rect.top) / Math.max(1, rect.height);
    const spec = FIELD_TYPES.find((f) => f.type === activeFieldType) || FIELD_TYPES[0];
    addFieldAt(clickX - spec.defaultW / 2, clickY - spec.defaultH / 2);
  };

  const selectedField = fields.find((f) => f.id === selectedFieldId) || null;
  const updateSelectedField = (patch: Partial<AcroFieldDraft>) => {
    if (!selectedFieldId) return;
    setFields((prev) => prev.map((f) => (f.id === selectedFieldId ? { ...f, ...patch } : f)));
  };

  const handleBuildAcroForm = async () => {
    if (!sourceFile || fields.length === 0) return;
    setIsApplying(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/acroform-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: sourceFile,
          flattenForm,
          outputFileName: outputFileName.trim() || undefined,
          fields: fields.map((f) => ({
            name: f.name,
            type: f.type,
            pageNumber: f.pageNumber,
            x: f.x,
            y: f.y,
            width: f.width,
            height: f.height,
            defaultValue: f.defaultValue,
            checked: f.checked,
            options: f.optionsText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            required: f.required,
            fontSize: f.fontSize,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to build AcroForm fields.');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'AcroForm generation failed.');
    } finally {
      setIsApplying(false);
    }
  };

  if (!isOpen) return null;

  const pageFields = fields.filter((f) => f.pageNumber === currentPage);

  return (
    <div
      data-testid="acroform-builder-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <FormInput className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Interactive AcroForm Field Builder
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Drop fillable Text Inputs, Checkboxes, Dropdowns, and Radio Groups directly onto PDF pages
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-acroform-modal-btn"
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
            onChangeFile={(nextFile) => {
              setSourceFile(nextFile);
              setCurrentPage(1);
              setFields([]);
              setUndoStack([]);
              setRedoStack([]);
              setSelectedFieldId(null);
              setResult(null);
              setOutputFileName(`${stripPdfToolSuffix(nextFile)}_form`);
            }}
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
              testIdPrefix="acroform"
              headline={`Added ${result.fieldCount} interactive form field(s)`}
              detailLine={result.flattened ? 'Flattened values' : 'Fillable PDF AcroForm widgets'}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}

          {sourceFile && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Interactive Form Canvas */}
              <div className="lg:col-span-6 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Click page to place {activeFieldType} widget
                  </span>
                  <div className="flex items-center gap-1.5 tabular-nums">
                    <button
                      type="button"
                      disabled={undoStack.length === 0}
                      onClick={handleUndo}
                      title="Undo field change"
                      className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40"
                    >
                      <Undo2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={redoStack.length === 0}
                      onClick={handleRedo}
                      title="Redo field change"
                      className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40"
                    >
                      <Redo2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-slate-700 dark:text-slate-300 px-1.5">
                      Page {currentPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="p-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-40"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-3 flex justify-center overflow-auto">
                  <div
                    ref={pageWrapRef}
                    data-testid="acroform-page-canvas-wrap"
                    onClick={handleCanvasClick}
                    className="relative inline-block cursor-crosshair select-none shadow-md bg-white"
                  >
                    <canvas ref={pageCanvasRef} className="block max-w-full h-auto" />
                    {pageFields.map((fld) => {
                      const isSel = fld.id === selectedFieldId;
                      return (
                        <div
                          key={fld.id}
                          data-acro-box="true"
                          data-testid={`acroform-widget-${fld.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFieldId(fld.id);
                          }}
                          style={{
                            left: `${fld.x * 100}%`,
                            top: `${fld.y * 100}%`,
                            width: `${fld.width * 100}%`,
                            height: `${fld.height * 100}%`,
                          }}
                          className={`absolute rounded-[2px] px-1 flex items-center justify-between text-[9px] font-mono transition cursor-pointer ${
                            isSel
                              ? 'bg-indigo-100/90 border-2 border-indigo-600 text-indigo-950 shadow'
                              : 'bg-sky-50/85 border border-sky-600 text-sky-900'
                          }`}
                        >
                          <span className="truncate">{fld.name}</span>
                          <span className="text-[8px] uppercase opacity-75 ml-1">{fld.type}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Palette & Field Inspector */}
              <div className="lg:col-span-6 space-y-3.5">
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Field Palette
                    </span>
                    <button
                      type="button"
                      data-testid="acroform-quick-add-btn"
                      onClick={() => addFieldAt(0.1 + (fields.length % 4) * 0.04, 0.2 + (fields.length % 6) * 0.08)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-500 text-white text-[11px] font-semibold whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add to Page {currentPage}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {FIELD_TYPES.map((ft) => {
                      const Icon = ft.icon;
                      const active = activeFieldType === ft.type;
                      return (
                        <button
                          key={ft.type}
                          type="button"
                          data-testid={`acroform-palette-${ft.type}`}
                          onClick={() => setActiveFieldType(ft.type)}
                          className={`p-2 rounded-lg border text-xs font-medium flex flex-col items-center gap-1 transition ${
                            active
                              ? 'bg-indigo-50 dark:bg-indigo-600/20 border-indigo-400 dark:border-indigo-500/60 text-indigo-700 dark:text-indigo-300'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{ft.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Field Inspector */}
                {selectedField && (
                  <div className="p-3.5 rounded-xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-950/20 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-indigo-900 dark:text-indigo-200">
                        Field Properties ({selectedField.type.toUpperCase()})
                      </span>
                      <label className="flex items-center gap-1.5 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedField.required}
                          onChange={(e) => updateSelectedField({ required: e.target.checked })}
                          className="rounded border-slate-300 dark:border-slate-700"
                        />
                        <span>Required</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-600 dark:text-slate-400 mb-0.5">Field Name</label>
                        <input
                          type="text"
                          value={selectedField.name}
                          onChange={(e) => updateSelectedField({ name: e.target.value })}
                          className="w-full px-2 py-1 text-xs rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono text-slate-900 dark:text-slate-100"
                        />
                      </div>
                      {selectedField.type === 'checkbox' ? (
                        <div className="flex items-end pb-1">
                          <label className="flex items-center gap-2 text-xs text-slate-800 dark:text-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedField.checked}
                              onChange={(e) => updateSelectedField({ checked: e.target.checked })}
                              className="rounded border-slate-300 dark:border-slate-700"
                            />
                            <span>Checked by default</span>
                          </label>
                        </div>
                      ) : (
                        <div>
                          <label className="block text-[10px] text-slate-600 dark:text-slate-400 mb-0.5">Default Value</label>
                          <input
                            type="text"
                            value={selectedField.defaultValue}
                            onChange={(e) => updateSelectedField({ defaultValue: e.target.value })}
                            className="w-full px-2 py-1 text-xs rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                          />
                        </div>
                      )}
                    </div>

                    {(selectedField.type === 'dropdown' || selectedField.type === 'radio') && (
                      <div>
                        <label className="block text-[10px] text-slate-600 dark:text-slate-400 mb-0.5">
                          Choices (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={selectedField.optionsText}
                          onChange={(e) => updateSelectedField({ optionsText: e.target.value })}
                          className="w-full px-2 py-1 text-xs rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Fields List */}
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                  <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                      Form Widgets ({fields.length})
                    </span>
                    {fields.length > 0 && (
                      <button
                        type="button"
                        onClick={() => commitFields(() => [])}
                        className="text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                      >
                        Clear all
                      </button>
                    )}
                  </div>
                  <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {fields.length === 0 ? (
                      <div className="p-3.5 text-xs text-slate-500 dark:text-slate-400 text-center">
                        Click on the PDF page preview to place interactive form fields.
                      </div>
                    ) : (
                      fields.map((fld) => (
                        <div
                          key={fld.id}
                          onClick={() => {
                            setSelectedFieldId(fld.id);
                            setCurrentPage(fld.pageNumber);
                          }}
                          className={`px-3.5 py-2 flex items-center justify-between gap-2 text-xs cursor-pointer ${
                            fld.id === selectedFieldId
                              ? 'bg-indigo-50 dark:bg-indigo-950/40'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-mono font-medium text-slate-900 dark:text-slate-100 truncate">
                              {fld.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {fld.type.toUpperCase()} · Page {fld.pageNumber}
                              {fld.required ? ' · Required' : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              commitFields((prev) => prev.filter((item) => item.id !== fld.id));
                            }}
                            className="p-1 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Output & Flatten Toggle */}
                <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2.5">
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      data-testid="acroform-flatten-checkbox"
                      checked={flattenForm}
                      onChange={(e) => setFlattenForm(e.target.checked)}
                      className="rounded border-slate-300 dark:border-slate-700 text-indigo-600"
                    />
                    <span>Flatten form fields into static page graphics (non-editable)</span>
                  </label>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Output file base name
                    </label>
                    <input
                      type="text"
                      data-testid="acroform-output-name-input"
                      value={outputFileName}
                      onChange={(e) => setOutputFileName(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-slate-900/80">
          <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {fields.length} AcroForm field(s) defined · Saves new `_form` PDF in History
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
              data-testid="execute-acroform-btn"
              disabled={!sourceFile || fields.length === 0 || isApplying}
              onClick={handleBuildAcroForm}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition whitespace-nowrap shrink-0"
            >
              {isApplying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FormInput className="w-3.5 h-3.5" />}
              <span>{isApplying ? 'Embedding Fields...' : 'Save Fillable PDF'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
