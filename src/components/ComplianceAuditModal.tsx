import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  HelpCircle,
  RefreshCw,
  Sparkles,
  Layers,
  Heading,
  Image as ImageIcon,
  Compass,
  FileCode,
  Table,
  Check,
  ChevronRight,
  ExternalLink,
  Loader2,
  Wand2,
} from 'lucide-react';
import type { ComplianceAuditResult, ComplianceAuditItem, HeadingItem, ImageAltItem } from '../../lib/converter';

interface ComplianceAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
  audit: ComplianceAuditResult | null;
  isAuditing: boolean;
  onReAudit: () => void;
  onApplyQuickFix?: (fix: ComplianceAuditItem['quickFix']) => void;
  onFixAll?: () => void;
  isFixingAll?: boolean;
  fixAllSummary?: string | null;
  onSelectPage?: (pageNumber: number) => void;
  onExportSidecar?: () => void;
}

export const ComplianceAuditModal: React.FC<ComplianceAuditModalProps> = ({
  isOpen,
  onClose,
  audit,
  isAuditing,
  onReAudit,
  onApplyQuickFix,
  onFixAll,
  isFixingAll = false,
  fixAllSummary = null,
  onSelectPage,
  onExportSidecar,
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'fail' | 'warn' | 'pass' | 'headings' | 'images'>('all');
  const [appliedFixIds, setAppliedFixIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setAppliedFixIds(new Set());
  }, [audit?.auditedAt]);

  if (!isOpen) return null;

  const score = audit?.score ?? 100;
  const scoreColor =
    score >= 88 ? 'text-emerald-700 border-emerald-200 bg-emerald-50 dark:text-emerald-400 dark:border-emerald-500/50 dark:bg-emerald-950/40' :
    score >= 65 ? 'text-amber-700 border-amber-200 bg-amber-50 dark:text-amber-400 dark:border-amber-500/50 dark:bg-amber-950/40' :
    'text-rose-700 border-rose-200 bg-rose-50 dark:text-rose-400 dark:border-rose-500/50 dark:bg-rose-950/40';

  const items = audit?.items || [];
  const filteredItems = items.filter((item) => {
    if (activeTab === 'fail') return item.status === 'fail';
    if (activeTab === 'warn') return item.status === 'warn';
    if (activeTab === 'pass') return item.status === 'pass';
    return true;
  });

  const failCount = audit?.summary.errorCount ?? 0;
  const warnCount = audit?.summary.warningCount ?? 0;
  const passCount = audit?.summary.passedCount ?? 0;
  const fixableItems = items.filter(
    (item) => (item.status === 'fail' || item.status === 'warn') && item.quickFix && !appliedFixIds.has(item.id)
  );

  const handleFixClick = (item: ComplianceAuditItem) => {
    if (!item.quickFix || !onApplyQuickFix) return;
    onApplyQuickFix(item.quickFix);
    setAppliedFixIds((prev) => new Set(prev).add(item.id));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-600/20 dark:shadow-emerald-950/50">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="audit-modal-title" className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  WCAG & PDF/UA Compliance Audit
                </h2>
                {audit && (
                  <span
                    className={`text-[10px] font-mono tabular-nums font-bold px-2 py-0.5 rounded-full border ${scoreColor}`}
                  >
                    {score}% · {audit.wcagLevel}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Automated accessibility validation against WCAG 2.1 AA and Section 508 / PDF/UA requirements
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onFixAll && audit && (
              <button
                type="button"
                data-testid="audit-fix-all-btn"
                disabled={isAuditing || isFixingAll || fixableItems.length === 0}
                onClick={onFixAll}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap ${
                  fixableItems.length > 0
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20 dark:shadow-emerald-950/50'
                    : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 border dark:border-slate-700 cursor-not-allowed'
                } disabled:opacity-50`}
                title="Automatically apply all available accessibility fixes (missing alt-tags, sequential headings, language, metadata, landmarks, and PDF/UA tags)"
              >
                {isFixingAll ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Applying Fixes...</span>
                  </>
                ) : fixableItems.length > 0 ? (
                  <>
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Fix All ({fixableItems.length})</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>All Auto-Fixes Applied</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              disabled={isAuditing || isFixingAll}
              onClick={onReAudit}
              className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 disabled:opacity-40 transition flex items-center gap-1.5 text-xs font-medium"
              title="Re-run compliance audit"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 ${isAuditing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{isAuditing ? 'Auditing...' : 'Re-scan'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Automated Fix All Confirmation Banner */}
        {fixAllSummary && (
          <div
            data-testid="audit-fix-all-summary"
            className="px-5 py-2.5 bg-emerald-50 dark:bg-emerald-950/60 border-b border-emerald-200 dark:border-emerald-500/40 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span className="font-medium truncate">{fixAllSummary}</span>
            </div>
          </div>
        )}

        {/* Score & Summary KPI Ribbon */}
        {audit && (
          <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {/* Overall Score */}
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex items-center gap-3 shadow-xs dark:shadow-none">
              <div
                className={`w-11 h-11 rounded-lg border flex flex-col items-center justify-center font-mono tabular-nums font-black text-sm shrink-0 ${scoreColor}`}
              >
                <span>{score}</span>
                <span className="text-[8px] font-normal uppercase opacity-75">/ 100</span>
              </div>
              <div>
                <span className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-bold block">
                  WCAG Rating
                </span>
                <span className="font-semibold text-slate-900 dark:text-slate-200 text-xs">
                  {audit.wcagLevel}
                </span>
              </div>
            </div>

            {/* Violations / Errors */}
            <button
              type="button"
              onClick={() => setActiveTab('fail')}
              className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                activeTab === 'fail'
                  ? 'bg-rose-50 border-rose-400 ring-1 ring-rose-400/50 dark:bg-rose-950/40 dark:border-rose-500/80 dark:ring-rose-500/50'
                  : 'bg-white border-slate-200 hover:border-slate-300 dark:bg-slate-900/90 dark:border-slate-800 dark:hover:border-slate-700'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400 flex items-center justify-center shrink-0">
                <XCircle className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums block">
                  {failCount}
                </span>
                <span className="text-[10px] text-rose-700 dark:text-rose-300 font-medium">
                  Violations (Must Fix)
                </span>
              </div>
            </button>

            {/* Warnings */}
            <button
              type="button"
              onClick={() => setActiveTab('warn')}
              className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                activeTab === 'warn'
                  ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-400/50 dark:bg-amber-950/40 dark:border-amber-500/80 dark:ring-amber-500/50'
                  : 'bg-white border-slate-200 hover:border-slate-300 dark:bg-slate-900/90 dark:border-slate-800 dark:hover:border-slate-700'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums block">
                  {warnCount}
                </span>
                <span className="text-[10px] text-amber-800 dark:text-amber-300 font-medium">
                  Warnings (Attention)
                </span>
              </div>
            </button>

            {/* Passed Checks */}
            <button
              type="button"
              onClick={() => setActiveTab('pass')}
              className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                activeTab === 'pass'
                  ? 'bg-emerald-50 border-emerald-400 ring-1 ring-emerald-400/50 dark:bg-emerald-950/40 dark:border-emerald-500/80 dark:ring-emerald-500/50'
                  : 'bg-white border-slate-200 hover:border-slate-300 dark:bg-slate-900/90 dark:border-slate-800 dark:hover:border-slate-700'
              }`}
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div>
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums block">
                  {passCount}
                </span>
                <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-medium">
                  Passed Standards
                </span>
              </div>
            </button>
          </div>
        )}

        {/* Tab Filters */}
        <div className="px-5 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs overflow-x-auto">
          <div className="flex items-center gap-1.5 font-medium">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1 rounded-md transition ${
                activeTab === 'all'
                  ? 'bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-white font-semibold'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              All Rules ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('fail')}
              className={`px-3 py-1 rounded-md transition flex items-center gap-1 ${
                activeTab === 'fail'
                  ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 font-semibold border dark:border-rose-800/80'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <span>Errors</span>
              <span className="text-[10px] bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300 px-1.5 py-0.2 rounded-full font-mono tabular-nums">
                {failCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('warn')}
              className={`px-3 py-1 rounded-md transition flex items-center gap-1 ${
                activeTab === 'warn'
                  ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 font-semibold border dark:border-amber-800/80'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <span>Warnings</span>
              <span className="text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 px-1.5 py-0.2 rounded-full font-mono tabular-nums">
                {warnCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('headings')}
              className={`px-3 py-1 rounded-md transition flex items-center gap-1 ${
                activeTab === 'headings'
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/70 dark:text-indigo-300 font-semibold border dark:border-indigo-800/80'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Heading className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Headings Outline</span>
              <span className="text-[10px] bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 px-1.5 py-0.2 rounded-full font-mono tabular-nums">
                {audit?.headingsHierarchy.length || 0}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('images')}
              className={`px-3 py-1 rounded-md transition flex items-center gap-1 ${
                activeTab === 'images'
                  ? 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 font-semibold border dark:border-sky-800/80'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Image Alt Tags</span>
              <span className="text-[10px] bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 px-1.5 py-0.2 rounded-full font-mono tabular-nums">
                {audit?.imagesList.length || 0}
              </span>
            </button>
          </div>

          <div className="text-[11px] text-slate-500 font-mono hidden md:block">
            Standard: WCAG 2.1 Level AA
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-100 dark:bg-slate-950">
          {isAuditing ? (
            <div className="p-12 text-center flex flex-col items-center justify-center space-y-3">
              <Loader2 className="w-8 h-8 text-emerald-600 dark:text-emerald-400 animate-spin" />
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Auditing Document Structure & Accessibility...
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm">
                Scanning heading hierarchy, alt attributes, landmarks, and reading order against WCAG AA requirements.
              </p>
            </div>
          ) : !audit ? (
            <div className="p-12 text-center text-slate-500 dark:text-slate-400 text-xs">
              No audit results available. Click "Re-scan" to run the compliance audit.
            </div>
          ) : activeTab === 'headings' ? (
            /* ── Headings Hierarchy Tree View ──────────────────────────── */
            <div className="space-y-2">
              <div className="p-3 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <span className="font-semibold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                  <Heading className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Headings Hierarchy Tree (WCAG 1.3.1 & 2.4.6)
                </span>
                <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                  Logical heading structures allow assistive software users to navigate and understand document structure.
                </p>
              </div>

              {audit.headingsHierarchy.length === 0 ? (
                <div className="p-8 text-center text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-xl text-xs">
                  No heading tags (&lt;H1&gt;-&lt;H6&gt;) detected in the document.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {audit.headingsHierarchy.map((h, idx) => (
                    <div
                      key={idx}
                      style={{ paddingLeft: `${(h.level - 1) * 20 + 12}px` }}
                      className={`py-2 pr-3 rounded-lg border flex items-center justify-between text-xs transition ${
                        h.isEmpty || h.isSkipped
                          ? 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/20 dark:border-rose-800/60 dark:text-rose-200'
                          : h.level === 1
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-900 dark:bg-indigo-950/30 dark:border-indigo-800/50 dark:text-indigo-200 font-semibold'
                          : 'bg-white border-slate-200 text-slate-800 dark:bg-slate-900/60 dark:border-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`font-mono font-bold text-[10px] px-1.5 py-0.5 rounded border uppercase shrink-0 ${
                            h.level === 1
                              ? 'bg-indigo-600 text-white border-indigo-500 dark:border-indigo-400'
                              : 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                          }`}
                        >
                          H{h.level}
                        </span>
                        <span className="truncate">{h.text}</span>
                        {h.isSkipped && (
                          <span className="text-[9px] bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 px-1.5 py-0.2 rounded border dark:border-rose-500/40 font-mono font-bold">
                            Skipped Level
                          </span>
                        )}
                        {h.isEmpty && (
                          <span className="text-[9px] bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 px-1.5 py-0.2 rounded border dark:border-rose-500/40 font-mono font-bold">
                            Empty
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums shrink-0">
                        <span>~Page {h.pageEstimate}</span>
                        {onSelectPage && (
                          <button
                            type="button"
                            onClick={() => onSelectPage(h.pageEstimate)}
                            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                            title={`Jump to Page ${h.pageEstimate}`}
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === 'images' ? (
            /* ── Image Alt Tags Gallery ─────────────────────────────────── */
            <div className="space-y-2">
              <div className="p-3 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-700 dark:text-slate-300 space-y-1">
                <span className="font-semibold text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  Image Alternative Text Audit (WCAG 1.1.1 Non-text Content)
                </span>
                <p className="text-slate-600 dark:text-slate-400 text-[11px]">
                  All informative graphics must convey purpose via descriptive alt text. Decorative elements should use alt="".
                </p>
              </div>

              {audit.imagesList.length === 0 ? (
                <div className="p-8 text-center text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 rounded-xl text-xs">
                  No images or graphic icons found in the document.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {audit.imagesList.map((img, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border flex flex-col justify-between text-xs space-y-2 ${
                        !img.hasAlt
                          ? 'bg-rose-50 border-rose-200 dark:bg-rose-950/20 dark:border-rose-800/60'
                          : img.isSuspicious
                          ? 'bg-amber-50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-800/60'
                          : 'bg-white border-slate-200 dark:bg-slate-900/70 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 rounded bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
                            {img.src.startsWith('data:') || img.src.startsWith('http') || img.src.startsWith('/') ? (
                              <img
                                src={img.src}
                                alt={img.alt || 'preview'}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <ImageIcon className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400 block truncate">
                              {img.src.slice(0, 40)}
                            </span>
                            <span className="text-[10px] text-slate-500 tabular-nums">
                              ~Page {img.pageEstimate}
                            </span>
                          </div>
                        </div>

                        {!img.hasAlt ? (
                          <span className="text-[9px] bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 border dark:border-rose-500/40 px-1.5 py-0.5 rounded font-mono font-bold shrink-0">
                            Missing Alt
                          </span>
                        ) : img.isSuspicious ? (
                          <span className="text-[9px] bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 border dark:border-amber-500/40 px-1.5 py-0.5 rounded font-mono font-bold shrink-0">
                            Generic Alt
                          </span>
                        ) : (
                          <span className="text-[9px] bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 border dark:border-emerald-500/40 px-1.5 py-0.5 rounded font-mono font-bold shrink-0">
                            Alt OK
                          </span>
                        )}
                      </div>

                      <div className="bg-slate-50 dark:bg-slate-950/70 rounded p-2 border border-slate-200 dark:border-slate-800 text-[11px] font-mono">
                        {img.hasAlt ? (
                          img.isEmpty ? (
                            <span className="text-slate-500 italic">alt="" (Marked Decorative)</span>
                          ) : (
                            <span className="text-slate-800 dark:text-slate-300">alt="{img.alt}"</span>
                          )
                        ) : (
                          <span className="text-rose-700 dark:text-rose-400 font-bold">No alt attribute present</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* ── Filtered Rules Checklist ───────────────────────────────── */
            <div className="space-y-2.5">
              {filteredItems.length === 0 ? (
                <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs">
                  No checks matching "{activeTab}".
                </div>
              ) : (
                filteredItems.map((item) => {
                  const isFail = item.status === 'fail';
                  const isWarn = item.status === 'warn';
                  const isPass = item.status === 'pass';
                  const isFixed = appliedFixIds.has(item.id);

                  return (
                    <div
                      key={item.id}
                      className={`p-3.5 rounded-xl border transition space-y-2 ${
                        isFail
                          ? 'bg-rose-50/70 border-rose-200 dark:bg-rose-950/25 dark:border-rose-900/60'
                          : isWarn
                          ? 'bg-amber-50/70 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900/50'
                          : 'bg-white border-slate-200 dark:bg-slate-900/70 dark:border-slate-800/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <div className="mt-0.5 shrink-0">
                            {isFail ? (
                              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                            ) : isWarn ? (
                              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-0.5">
                              <span className="text-xs font-semibold text-slate-900 dark:text-slate-200">
                                {item.title}
                              </span>
                              <span
                                className={`text-[9px] font-mono px-1.5 py-0.2 rounded border font-bold uppercase ${
                                  isFail
                                    ? 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/40'
                                    : isWarn
                                    ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/40'
                                    : 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40'
                                }`}
                              >
                                {item.wcagLevel}
                              </span>
                              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                                {item.wcagCriterion}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        </div>

                        {item.pageEstimate && onSelectPage && (
                          <button
                            type="button"
                            onClick={() => onSelectPage(item.pageEstimate!)}
                            className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 text-[10px] font-mono tabular-nums shrink-0 transition"
                            title={`Inspect Page ${item.pageEstimate}`}
                          >
                            ~Page {item.pageEstimate}
                          </button>
                        )}
                      </div>

                      {/* Remediation & Quick Fix Action */}
                      {(item.remediation || item.quickFix) && (
                        <div className="pt-2 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between gap-3 flex-wrap text-xs">
                          {item.remediation && (
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug flex-1">
                              <strong className="text-slate-800 dark:text-slate-300">Remediation:</strong>{' '}
                              {item.remediation}
                            </p>
                          )}

                          {item.quickFix && onApplyQuickFix && (
                            <button
                              type="button"
                              disabled={isFixed}
                              onClick={() => handleFixClick(item)}
                              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold shrink-0 transition ${
                                isFixed
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 border dark:border-emerald-800'
                                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-600/30'
                              }`}
                            >
                              {isFixed ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Applied</span>
                                </>
                              ) : (
                                <>
                                  <Wand2 className="w-3.5 h-3.5" />
                                  <span>{item.quickFix.label}</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="font-mono tabular-nums text-[11px]">
              Summary: {passCount} passed · {warnCount} warnings · {failCount} violations
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onFixAll && audit && fixableItems.length > 0 && (
              <button
                type="button"
                data-testid="audit-footer-fix-all-btn"
                disabled={isAuditing || isFixingAll}
                onClick={onFixAll}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5 transition"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Fix All ({fixableItems.length})</span>
              </button>
            )}
            {onExportSidecar && (
              <button
                type="button"
                data-testid="audit-export-sidecar-btn"
                onClick={onExportSidecar}
                className="px-3.5 py-1.5 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border-cyan-200 dark:bg-cyan-500/15 dark:hover:bg-cyan-500/25 dark:text-cyan-300 border dark:border-cyan-500/40 font-semibold flex items-center gap-1.5 transition"
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>Export Sidecar (JSON / XML / CSV)</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium transition"
            >
              Close Audit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
