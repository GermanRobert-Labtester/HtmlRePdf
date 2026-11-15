/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  X,
  Workflow,
  Plus,
  Trash2,
  Play,
  Save,
  Loader2,
  AlertCircle,
  CheckSquare,
  Square,
} from 'lucide-react';
import { HistoryPdfOption } from './studioToolsShared';

export type PipelineStepTool =
  | 'normalize-bleed'
  | 'watermark-scrub'
  | 'qr-seal'
  | 'rotate-optimize'
  | 'outline-toc'
  | 'redact-pii'
  | 'nup-impose';

export interface PipelineStepDraft {
  id: string;
  tool: PipelineStepTool;
  label: string;
  params: Record<string, any>;
}

export interface PipelineRecipeItem {
  id: string;
  name: string;
  description: string;
  builtIn?: boolean;
  steps: PipelineStepDraft[];
  updatedAt: string;
}

interface BatchPipelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  historyList: HistoryPdfOption[];
  initialSelectedFiles?: string[];
  onJobStarted: (jobId: string) => void;
}

const STEP_CATALOG: Array<{ tool: PipelineStepTool; label: string; defaultParams: Record<string, any> }> = [
  {
    tool: 'normalize-bleed',
    label: 'Normalize Margins & Bleed (A4)',
    defaultParams: { targetSize: 'A4', bleedPt: 8.5, marginPt: 18, drawTrimMarks: true },
  },
  {
    tool: 'watermark-scrub',
    label: 'Stamp Watermark & Scrub Metadata',
    defaultParams: {
      watermark: { text: 'CONFIDENTIAL', opacity: 0.16, colorHex: '#dc2626', layout: 'diagonal', fontSize: 44 },
      scrubFields: ['author', 'creator', 'producer', 'keywords'],
    },
  },
  {
    tool: 'qr-seal',
    label: 'Stamp QR Verification Seal',
    defaultParams: { signerLabel: 'Batch Release Authority', pageTarget: 'last', position: 'bottom-right' },
  },
  {
    tool: 'rotate-optimize',
    label: 'Compress & Optimize PDF',
    defaultParams: { preset: 'ebook' },
  },
  {
    tool: 'outline-toc',
    label: 'Auto-Build Bookmarks & TOC Page',
    defaultParams: { insertTocPage: true, tocTitle: 'Table of Contents' },
  },
  {
    tool: 'redact-pii',
    label: 'Auto-Scan & Burn PII Redaction',
    defaultParams: { categories: ['email', 'phone', 'ssn', 'card'], permanentBurnIn: true },
  },
  {
    tool: 'nup-impose',
    label: 'Impose 2-Up Print Booklet',
    defaultParams: { pagesPerSheet: 2, layoutMode: 'grid', sheetSize: 'A4', orientation: 'auto' },
  },
];

export const BatchPipelineModal: React.FC<BatchPipelineModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialSelectedFiles = [],
  onJobStarted,
}) => {
  const [recipes, setRecipes] = useState<PipelineRecipeItem[]>([]);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>('');
  const [recipeName, setRecipeName] = useState<string>('Custom Release Recipe');
  const [recipeDesc, setRecipeDesc] = useState<string>('Automated multi-step PDF pipeline');
  const [steps, setSteps] = useState<PipelineStepDraft[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [newStepTool, setNewStepTool] = useState<PipelineStepTool>('qr-seal');

  const [isLoadingRecipes, setIsLoadingRecipes] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isLaunching, setIsLaunching] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadRecipes = async () => {
    setIsLoadingRecipes(true);
    try {
      const resp = await fetch('/api/recipes');
      if (!resp.ok) throw new Error('Failed to load recipes');
      const data: PipelineRecipeItem[] = await resp.json();
      setRecipes(data);
      if (data.length > 0 && !selectedRecipeId) {
        const first = data[0];
        setSelectedRecipeId(first.id);
        setRecipeName(first.name);
        setRecipeDesc(first.description);
        setSteps(first.steps);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load recipes.');
    } finally {
      setIsLoadingRecipes(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    const defaults =
      initialSelectedFiles.length > 0
        ? initialSelectedFiles
        : historyList.slice(0, 2).map((h) => h.fileName);
    setSelectedFiles(defaults);
    loadRecipes();
  }, [isOpen]);

  const handleSelectRecipe = (recipe: PipelineRecipeItem) => {
    setSelectedRecipeId(recipe.id);
    setRecipeName(recipe.name);
    setRecipeDesc(recipe.description);
    setSteps(recipe.steps.map((s) => ({ ...s, params: { ...s.params } })));
    setErrorMsg(null);
  };

  const handleAddStep = () => {
    const spec = STEP_CATALOG.find((c) => c.tool === newStepTool) || STEP_CATALOG[0];
    setSteps((prev) => [
      ...prev,
      {
        id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        tool: spec.tool,
        label: spec.label,
        params: { ...spec.defaultParams },
      },
    ]);
  };

  const handleSaveRecipe = async () => {
    if (!recipeName.trim() || steps.length === 0) return;
    setIsSaving(true);
    setErrorMsg(null);
    try {
      const existingCustom = recipes.find((r) => r.id === selectedRecipeId && !r.builtIn);
      const resp = await fetch('/api/recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: existingCustom?.id,
          name: recipeName.trim(),
          description: recipeDesc.trim(),
          steps,
        }),
      });
      const saved = await resp.json();
      if (!resp.ok) throw new Error(saved.error || 'Failed to save recipe');
      await loadRecipes();
      setSelectedRecipeId(saved.id);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to save recipe.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRecipe = async (id: string) => {
    try {
      const resp = await fetch(`/api/recipes/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (resp.ok) {
        const nextList: PipelineRecipeItem[] = await resp.json();
        setRecipes(nextList);
        if (selectedRecipeId === id && nextList[0]) {
          handleSelectRecipe(nextList[0]);
        }
      }
    } catch {
      // ignore
    }
  };

  const handleRunBatch = async () => {
    if (selectedFiles.length === 0 || steps.length === 0) return;
    setIsLaunching(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/jobs/run-recipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipeName: recipeName.trim() || 'Batch Pipeline',
          targetFiles: selectedFiles,
          steps,
        }),
      });
      const job = await resp.json();
      if (!resp.ok) throw new Error(job.error || 'Failed to launch batch job.');
      onJobStarted(job.jobId);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to launch batch recipe.');
    } finally {
      setIsLaunching(false);
    }
  };

  const toggleFile = (fileName: string) => {
    setSelectedFiles((prev) =>
      prev.includes(fileName) ? prev.filter((f) => f !== fileName) : [...prev, fileName]
    );
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="batch-pipeline-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-violet-50 dark:bg-violet-500/15 border border-violet-200 dark:border-violet-500/30 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
              <Workflow className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                Batch Workflow Pipeline Recipes
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Chain multiple studio tools into reusable recipes and execute asynchronously across selected History PDFs
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-pipeline-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Saved Recipes & Step Sequence Builder */}
            <div className="lg:col-span-7 space-y-3.5">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    Saved Pipeline Recipes ({recipes.length})
                  </span>
                  {isLoadingRecipes && <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {recipes.map((r) => {
                    const active = r.id === selectedRecipeId;
                    return (
                      <div
                        key={r.id}
                        data-testid={`recipe-card-${r.id}`}
                        onClick={() => handleSelectRecipe(r)}
                        className={`p-2.5 rounded-lg border cursor-pointer transition text-xs ${
                          active
                            ? 'bg-violet-50 dark:bg-violet-950/40 border-violet-400 dark:border-violet-500/60'
                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">{r.name}</span>
                          {!r.builtIn && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteRecipe(r.id);
                              }}
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                          {r.steps.length} step(s) · {r.description}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recipe Editor */}
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                      Recipe Name
                    </label>
                    <input
                      type="text"
                      data-testid="pipeline-recipe-name-input"
                      value={recipeName}
                      onChange={(e) => setRecipeName(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                        Description
                      </label>
                      <input
                        type="text"
                        value={recipeDesc}
                        onChange={(e) => setRecipeDesc(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <button
                      type="button"
                      data-testid="save-recipe-btn"
                      disabled={isSaving || !recipeName.trim() || steps.length === 0}
                      onClick={handleSaveRecipe}
                      className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-medium flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                      <span>Save Recipe</span>
                    </button>
                  </div>
                </div>

                {/* Ordered Steps */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                    Pipeline Execution Steps ({steps.length})
                  </div>
                  {steps.map((step, idx) => (
                    <div
                      key={step.id}
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[11px] text-violet-600 dark:text-violet-400 font-bold tabular-nums">
                          {idx + 1}.
                        </span>
                        <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {step.label}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {step.tool}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSteps((prev) => prev.filter((s) => s.id !== step.id))}
                        className="p-1 text-slate-400 hover:text-rose-500 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}

                  <div className="flex items-center gap-2 pt-1">
                    <select
                      value={newStepTool}
                      onChange={(e) => setNewStepTool(e.target.value as PipelineStepTool)}
                      className="flex-1 px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    >
                      {STEP_CATALOG.map((c) => (
                        <option key={c.tool} value={c.tool}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      data-testid="pipeline-add-step-btn"
                      onClick={handleAddStep}
                      className="px-3 py-1.5 rounded-md bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Step</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Target History PDF Multi-Selector */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
              <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-950/60">
                <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  Target PDFs ({selectedFiles.length} / {historyList.length})
                </span>
                {historyList.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedFiles((prev) =>
                        prev.length === historyList.length ? [] : historyList.map((h) => h.fileName)
                      )
                    }
                    className="text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {selectedFiles.length === historyList.length ? 'Clear' : 'Select All'}
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                {historyList.length === 0 ? (
                  <div className="p-5 text-xs text-slate-500 dark:text-slate-400 text-center">
                    No generated PDFs in Output History yet.
                  </div>
                ) : (
                  historyList.map((item) => {
                    const checked = selectedFiles.includes(item.fileName);
                    return (
                      <button
                        key={item.fileName}
                        type="button"
                        data-testid={`pipeline-file-row-${item.fileName}`}
                        onClick={() => toggleFile(item.fileName)}
                        className={`w-full text-left px-3.5 py-2.5 flex items-center gap-2.5 text-xs transition ${
                          checked ? 'bg-violet-50/70 dark:bg-violet-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                            {item.fileName}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {item.fileSizeFormatted}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-slate-900/80">
          <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
            {selectedFiles.length} PDF(s) × {steps.length} step(s) · Executes via Background Job Queue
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
              data-testid="execute-pipeline-btn"
              disabled={selectedFiles.length === 0 || steps.length === 0 || isLaunching}
              onClick={handleRunBatch}
              className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-violet-600 hover:bg-violet-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition whitespace-nowrap shrink-0"
            >
              {isLaunching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isLaunching ? 'Starting Job...' : 'Run Batch Recipe'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
