/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useRef, useState } from 'react';
import {
  FileEdit,
  Sparkles,
  RotateCcw,
  Check,
  X,
  ArrowRight,
  Tag,
} from 'lucide-react';

export type BatchRenameCaseMode = 'none' | 'lowercase' | 'uppercase' | 'kebab';

export interface BatchRenameConfig {
  pattern: string;
  findText: string;
  replaceText: string;
  caseMode: BatchRenameCaseMode;
}

export const BATCH_RENAME_PRESETS = [
  {
    id: 'doc-date',
    label: 'Document-{originalName}-{date}.pdf',
    pattern: 'Document-{originalName}-{date}.pdf',
  },
  {
    id: 'seq-prefix',
    label: '{index02}-{originalName}.pdf',
    pattern: '{index02}-{originalName}.pdf',
  },
  {
    id: 'name-date',
    label: '{originalName}_{date}.pdf',
    pattern: '{originalName}_{date}.pdf',
  },
  {
    id: 'clean-orig',
    label: '{originalName}.pdf',
    pattern: '{originalName}.pdf',
  },
] as const;

export const BATCH_RENAME_TOKENS = [
  { token: '{originalName}', hint: 'Source filename without extension' },
  { token: '{date}', hint: 'Current date (YYYY-MM-DD)' },
  { token: '{index}', hint: 'Queue position (1, 2, 3...)' },
  { token: '{index02}', hint: 'Zero-padded index (01, 02...)' },
  { token: '{timestamp}', hint: 'Compact timestamp (YYYYMMDD-HHmmss)' },
  { token: '{ext}', hint: 'Original extension (html, zip)' },
] as const;

function sanitizeOutputPdfName(raw: string): string {
  const withoutExt = raw.trim().replace(/\.pdf$/i, '');
  const safeBase =
    withoutExt
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 100) || 'document';
  return `${safeBase}.pdf`;
}

export function evaluateBatchRenamePattern(
  items: Array<{ id: string; name: string }>,
  config: BatchRenameConfig,
  now = new Date()
): Record<string, string> {
  const yyyy = String(now.getFullYear());
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const dateStr = `${yyyy}-${mm}-${dd}`;
  const timestampStr = `${yyyy}${mm}${dd}-${hh}${min}${ss}`;

  const usedNames = new Set<string>();
  const result: Record<string, string> = {};
  const activePattern = config.pattern.trim() || '{originalName}.pdf';

  items.forEach((item, idx) => {
    const dotIdx = item.name.lastIndexOf('.');
    const rawBase = dotIdx > 0 ? item.name.slice(0, dotIdx) : item.name;
    const rawExt = dotIdx > 0 ? item.name.slice(dotIdx + 1) : '';

    let transformedBase = rawBase;
    if (config.findText) {
      transformedBase = transformedBase.split(config.findText).join(config.replaceText);
    }

    if (config.caseMode === 'lowercase') {
      transformedBase = transformedBase.toLowerCase();
    } else if (config.caseMode === 'uppercase') {
      transformedBase = transformedBase.toUpperCase();
    } else if (config.caseMode === 'kebab') {
      transformedBase = transformedBase
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    }

    const indexStr = String(idx + 1);
    const index02Str = String(idx + 1).padStart(2, '0');

    const interpolated = activePattern
      .replace(/\{originalName\}/gi, transformedBase || 'document')
      .replace(/\{ext\}/gi, rawExt || 'html')
      .replace(/\{index02\}|\{seq\}/gi, index02Str)
      .replace(/\{index\}/gi, indexStr)
      .replace(/\{date\}/gi, dateStr)
      .replace(/\{timestamp\}/gi, timestampStr);

    const candidate = sanitizeOutputPdfName(interpolated);
    let finalName = candidate;
    let suffix = 2;
    while (usedNames.has(finalName.toLowerCase())) {
      const stem = candidate.replace(/\.pdf$/i, '');
      finalName = `${stem}_${suffix}.pdf`;
      suffix++;
    }
    usedNames.add(finalName.toLowerCase());
    result[item.id] = finalName;
  });

  return result;
}

interface BatchRenameUtilityProps {
  items: Array<{
    id: string;
    name: string;
    status: string;
    outputName?: string;
  }>;
  isRunning: boolean;
  onApplyNames: (renamedMap: Record<string, string>) => Promise<void> | void;
  onResetNames: () => void;
  onClose: () => void;
}

export const BatchRenameUtility: React.FC<BatchRenameUtilityProps> = ({
  items,
  isRunning,
  onApplyNames,
  onResetNames,
  onClose,
}) => {
  const [pattern, setPattern] = useState<string>('Document-{originalName}-{date}.pdf');
  const [findText, setFindText] = useState<string>('');
  const [replaceText, setReplaceText] = useState<string>('');
  const [caseMode, setCaseMode] = useState<BatchRenameCaseMode>('none');
  const [isApplying, setIsApplying] = useState<boolean>(false);
  const [justApplied, setJustApplied] = useState<boolean>(false);
  const patternInputRef = useRef<HTMLInputElement | null>(null);

  const previewMap = useMemo(
    () =>
      evaluateBatchRenamePattern(items, {
        pattern,
        findText,
        replaceText,
        caseMode,
      }),
    [items, pattern, findText, replaceText, caseMode]
  );

  const hasCustomNamesApplied = items.some((i) => Boolean(i.outputName));

  const insertToken = (token: string) => {
    const input = patternInputRef.current;
    if (!input) {
      setPattern((prev) => {
        const stem = prev.replace(/\.pdf$/i, '');
        return `${stem}${stem ? '-' : ''}${token}.pdf`;
      });
      return;
    }

    const start = input.selectionStart ?? pattern.length;
    const end = input.selectionEnd ?? pattern.length;
    const next = pattern.slice(0, start) + token + pattern.slice(end);
    setPattern(next);
    setJustApplied(false);
    requestAnimationFrame(() => {
      input.focus();
      const pos = start + token.length;
      input.setSelectionRange(pos, pos);
    });
  };

  const handleApply = async () => {
    setIsApplying(true);
    try {
      await onApplyNames(previewMap);
      setJustApplied(true);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div
      data-testid="batch-rename-panel"
      className="p-2.5 bg-white dark:bg-slate-900/90 border border-indigo-200 dark:border-indigo-500/40 rounded-lg space-y-2.5 text-xs shadow-lg"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300 font-semibold text-[11px]">
          <FileEdit className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>Bulk Output Rename Utility</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-0.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded"
          title="Close bulk rename panel"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Pattern Input */}
      <div className="space-y-1">
        <label className="text-[10px] text-slate-600 dark:text-slate-400 block">
          Filename Pattern
        </label>
        <input
          ref={patternInputRef}
          type="text"
          data-testid="batch-rename-pattern-input"
          value={pattern}
          disabled={isRunning}
          onChange={(e) => {
            setPattern(e.target.value);
            setJustApplied(false);
          }}
          placeholder="Document-{originalName}-{date}.pdf"
          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:border-indigo-500 focus:outline-none rounded px-2 py-1.5 text-[11px] font-mono text-slate-900 dark:text-slate-100"
        />

        {/* Token Insert Chips */}
        <div className="flex flex-wrap gap-1 pt-0.5">
          {BATCH_RENAME_TOKENS.map((item) => (
            <button
              key={item.token}
              type="button"
              disabled={isRunning}
              onClick={() => insertToken(item.token)}
              title={item.hint}
              className="px-1.5 py-0.5 bg-slate-100 hover:bg-indigo-50 text-indigo-700 border-slate-200 hover:border-indigo-300 dark:bg-slate-950 dark:hover:bg-indigo-950/80 dark:text-indigo-300 border dark:border-slate-800 dark:hover:border-indigo-500/50 rounded font-mono text-[9px] transition"
            >
              +{item.token}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Presets */}
      <div className="space-y-1">
        <div className="text-[10px] text-slate-600 dark:text-slate-400 flex items-center gap-1">
          <Sparkles className="w-2.5 h-2.5 text-amber-500 dark:text-amber-400" />
          <span>Pattern Presets</span>
        </div>
        <div className="flex flex-wrap gap-1">
          {BATCH_RENAME_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              data-testid={`batch-rename-preset-${preset.id}`}
              disabled={isRunning}
              onClick={() => {
                setPattern(preset.pattern);
                setJustApplied(false);
              }}
              className={`px-1.5 py-0.5 rounded font-mono text-[9px] border transition ${
                pattern === preset.pattern
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-300 dark:bg-indigo-600/25 dark:text-indigo-200 dark:border-indigo-500/60'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:text-slate-900 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Find / Replace & Case Transform */}
      <div className="grid grid-cols-3 gap-1.5">
        <div>
          <label className="text-[9px] text-slate-600 dark:text-slate-400 block mb-0.5">Find in Name</label>
          <input
            type="text"
            data-testid="batch-rename-find-input"
            value={findText}
            disabled={isRunning}
            onChange={(e) => {
              setFindText(e.target.value);
              setJustApplied(false);
            }}
            placeholder="e.g. draft"
            className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded px-1.5 py-1 text-[10px] font-mono text-slate-900 dark:text-slate-200"
          />
        </div>
        <div>
          <label className="text-[9px] text-slate-600 dark:text-slate-400 block mb-0.5">Replace With</label>
          <input
            type="text"
            data-testid="batch-rename-replace-input"
            value={replaceText}
            disabled={isRunning}
            onChange={(e) => {
              setReplaceText(e.target.value);
              setJustApplied(false);
            }}
            placeholder="e.g. final"
            className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded px-1.5 py-1 text-[10px] font-mono text-slate-900 dark:text-slate-200"
          />
        </div>
        <div>
          <label className="text-[9px] text-slate-600 dark:text-slate-400 block mb-0.5">Name Case</label>
          <select
            data-testid="batch-rename-case-select"
            value={caseMode}
            disabled={isRunning}
            onChange={(e) => {
              setCaseMode(e.target.value as BatchRenameCaseMode);
              setJustApplied(false);
            }}
            className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded px-1 py-1 text-[10px] text-slate-900 dark:text-slate-200"
          >
            <option value="none">Preserve</option>
            <option value="lowercase">lowercase</option>
            <option value="uppercase">UPPERCASE</option>
            <option value="kebab">kebab-case</option>
          </select>
        </div>
      </div>

      {/* Live Preview Table */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-400">
          <span className="flex items-center gap-1 tabular-nums">
            <Tag className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
            <span>Preview ({items.length} file{items.length === 1 ? '' : 's'})</span>
          </span>
          {justApplied && (
            <span className="text-[9px] text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-0.5">
              <Check className="w-2.5 h-2.5" />
              Applied to queue
            </span>
          )}
        </div>
        <div
          data-testid="batch-rename-preview-list"
          className="max-h-28 overflow-y-auto bg-slate-50 dark:bg-slate-950/90 border border-slate-200 dark:border-slate-800 rounded p-1.5 space-y-1"
        >
          {items.map((item) => {
            const targetName = previewMap[item.id] || item.name;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-1.5 text-[10px] font-mono"
              >
                <span className="text-slate-600 dark:text-slate-400 truncate max-w-[38%]" title={item.name}>
                  {item.name}
                </span>
                <ArrowRight className="w-2.5 h-2.5 text-slate-400 dark:text-slate-600 shrink-0" />
                <span
                  className="text-emerald-700 dark:text-emerald-300 truncate flex-1 text-right"
                  title={targetName}
                >
                  {targetName}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center gap-1.5 pt-0.5">
        <button
          type="button"
          data-testid="batch-rename-apply-btn"
          disabled={isRunning || isApplying || items.length === 0}
          onClick={handleApply}
          className="flex-1 py-1.5 px-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-md font-semibold text-[11px] flex items-center justify-center gap-1.5 shadow transition"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Apply Pattern ({items.length})</span>
        </button>

        {hasCustomNamesApplied && (
          <button
            type="button"
            data-testid="batch-rename-reset-btn"
            disabled={isRunning || isApplying}
            onClick={() => {
              onResetNames();
              setJustApplied(false);
            }}
            className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 dark:text-slate-300 rounded-md text-[11px] flex items-center gap-1 border dark:border-slate-700 transition"
            title="Clear assigned custom output names"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
};
