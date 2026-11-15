/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Wand2,
  RotateCw,
  Scissors,
  Maximize2,
  Heading,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';

export interface LayoutOptimizationAction {
  type: 'page_range_rule' | 'custom_css' | 'update_options';
  rule?: {
    pages: string;
    action:
      | 'watermark_only'
      | 'watermark_exclude'
      | 'landscape'
      | 'portrait'
      | 'remove_header'
      | 'remove_footer'
      | 'remove_header_footer';
  };
  cssSnippet?: string;
  selector?: string;
  optionPatch?: {
    orientation?: 'portrait' | 'landscape';
    marginPreset?: 'none' | 'normal' | 'minimal' | 'custom';
    scale?: number;
  };
}

export interface LayoutOptimizationSuggestion {
  id: string;
  category: 'orientation' | 'page-break' | 'overflow' | 'heading-orphan' | 'spacing';
  severity: 'high' | 'medium' | 'low';
  pageNumber: number;
  title: string;
  description: string;
  impactLabel: string;
  elementLabel?: string;
  action: LayoutOptimizationAction;
}

export interface LayoutAnalysisResult {
  analyzedAt: string;
  totalPages: number;
  suggestions: LayoutOptimizationSuggestion[];
  summary: {
    pagesAnalyzed: number;
    overflowCount: number;
    splitElementCount: number;
    orphanHeadingCount: number;
  };
}

interface LayoutOptimizationsPanelProps {
  analysis: LayoutAnalysisResult | null;
  isAnalyzing: boolean;
  isApplying: boolean;
  applyingSuggestionId: string | null;
  lastAppliedNotice: string | null;
  error: string | null;
  onAnalyze: () => void;
  onApplySuggestion: (suggestion: LayoutOptimizationSuggestion) => void;
  onApplyAll: () => void;
  onSelectPage: (pageNumber: number) => void;
  onClose: () => void;
}

export const LayoutOptimizationsPanel: React.FC<LayoutOptimizationsPanelProps> = ({
  analysis,
  isAnalyzing,
  isApplying,
  applyingSuggestionId,
  lastAppliedNotice,
  error,
  onAnalyze,
  onApplySuggestion,
  onApplyAll,
  onSelectPage,
  onClose,
}) => {
  const suggestions = analysis?.suggestions || [];

  const getCategoryMeta = (cat: LayoutOptimizationSuggestion['category']) => {
    switch (cat) {
      case 'orientation':
        return {
          icon: RotateCw,
          badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
          iconClass: 'text-amber-600 dark:text-amber-400',
          label: 'Orientation',
        };
      case 'page-break':
        return {
          icon: Scissors,
          badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
          iconClass: 'text-indigo-600 dark:text-indigo-400',
          label: 'Page Break',
        };
      case 'heading-orphan':
        return {
          icon: Heading,
          badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-500/30',
          iconClass: 'text-cyan-600 dark:text-cyan-400',
          label: 'Heading Keep',
        };
      case 'overflow':
      case 'spacing':
      default:
        return {
          icon: Maximize2,
          badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
          iconClass: 'text-emerald-600 dark:text-emerald-400',
          label: 'Fit & Spacing',
        };
    }
  };

  return (
    <div
      data-testid="layout-optimizations-panel"
      className="bg-slate-50 dark:bg-slate-950/95 border-b border-slate-200 dark:border-slate-800 px-4 py-3 text-xs space-y-2.5 animate-fadeIn"
    >
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
            <Wand2 className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Layout Optimizations</span>
              {analysis && (
                <span
                  data-testid="layout-optimization-count-badge"
                  className={`px-1.5 py-0.2 rounded text-[10px] font-mono tabular-nums border ${
                    suggestions.length > 0
                      ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30'
                  }`}
                >
                  {suggestions.length} {suggestions.length === 1 ? 'suggestion' : 'suggestions'}
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-600 dark:text-slate-400">
              Inspects element widths, page-break straddling, orphan headings &amp; trailing overflow
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {suggestions.length > 1 && (
            <button
              type="button"
              data-testid="apply-all-optimizations-btn"
              disabled={isAnalyzing || isApplying}
              onClick={onApplyAll}
              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-[11px] flex items-center gap-1 shadow transition"
            >
              {isApplying && applyingSuggestionId === '__all__' ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              <span>Apply All ({suggestions.length})</span>
            </button>
          )}
          <button
            type="button"
            data-testid="reanalyze-layout-btn"
            disabled={isAnalyzing || isApplying}
            onClick={onAnalyze}
            className="px-2 py-1 rounded bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-[11px] flex items-center gap-1 transition"
          >
            <RefreshCw className={`w-3 h-3 ${isAnalyzing ? 'animate-spin text-amber-600 dark:text-amber-400' : ''}`} />
            <span>{isAnalyzing ? 'Analyzing…' : 'Re-analyze'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition"
            title="Close Layout Optimizations"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Applied confirmation notice */}
      {lastAppliedNotice && (
        <div
          data-testid="layout-optimization-applied-notice"
          className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/50 text-emerald-800 dark:text-emerald-300 text-[11px] flex items-center gap-2"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{lastAppliedNotice}</span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300 text-[11px] flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Body */}
      {isAnalyzing && !analysis ? (
        <div className="p-3 rounded-lg bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <Loader2 className="w-4 h-4 animate-spin text-amber-600 dark:text-amber-400" />
          <span>Analyzing PDF preview geometry, page boundaries, and overflowing elements…</span>
        </div>
      ) : suggestions.length === 0 ? (
        <div
          data-testid="layout-optimizations-clean"
          className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-between gap-2 text-slate-700 dark:text-slate-300"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              Layout looks clean across <strong className="text-slate-900 dark:text-white tabular-nums">{analysis?.totalPages || 1}</strong>{' '}
              {(analysis?.totalPages || 1) === 1 ? 'page' : 'pages'} — no horizontal overflows or split elements detected.
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-0.5">
          {suggestions.map((item, idx) => {
            const meta = getCategoryMeta(item.category);
            const Icon = meta.icon;
            const isItemApplying = isApplying && (applyingSuggestionId === item.id || applyingSuggestionId === '__all__');

            return (
              <div
                key={item.id}
                data-testid="layout-optimization-item"
                className="p-2.5 rounded-lg bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-500/40 transition flex items-start justify-between gap-3 shadow-xs dark:shadow-none"
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <div className="mt-0.5 p-1.5 rounded bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shrink-0">
                    <Icon className={`w-3.5 h-3.5 ${meta.iconClass}`} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectPage(item.pageNumber)}
                        className="px-1.5 py-0.2 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-600/20 dark:hover:bg-blue-600/30 dark:text-blue-300 border dark:border-blue-500/30 font-mono tabular-nums text-[10px] font-semibold transition"
                        title={`Jump to Page ${item.pageNumber}`}
                      >
                        Page {item.pageNumber}
                      </button>
                      <span className={`px-1.5 py-0.2 rounded border text-[9px] font-semibold uppercase ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">{item.impactLabel}</span>
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 text-[11.5px] leading-snug">
                      {item.title}
                    </div>
                    <p className="text-[10.5px] text-slate-600 dark:text-slate-400 leading-relaxed">{item.description}</p>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid={`apply-optimization-btn-${idx}`}
                  disabled={isAnalyzing || isApplying}
                  onClick={() => onApplySuggestion(item)}
                  className="shrink-0 px-2.5 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-[11px] flex items-center gap-1 shadow-sm transition self-center"
                  title="Apply optimization and refresh PDF preview"
                >
                  {isItemApplying ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <ArrowRight className="w-3 h-3" />
                  )}
                  <span>{isItemApplying ? 'Applying…' : 'Apply'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
