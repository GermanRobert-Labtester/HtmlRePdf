/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Command, FileText, ArrowRight, X } from 'lucide-react';
import type { HistoryPdfOption } from './studioToolsShared';

export interface CommandPaletteAction {
  id: string;
  group:
    | 'Author & Forms'
    | 'Protect & Verify'
    | 'Layout & Batch'
    | 'Data & Print Studio'
    | 'Workspace'
    | 'Studio Theme'
    | 'Workspace Layout'
    | 'Linux & Agent Ops'
    | 'Editor Action';
  title: string;
  subtitle: string;
  shortcut?: string;
  onExecute: () => void;
}

const PALETTE_FILTER_GROUPS = [
  'All',
  'Author & Forms',
  'Protect & Verify',
  'Layout & Batch',
  'Data & Print Studio',
  'Workspace',
  'Studio Theme',
  'Workspace Layout',
  'Linux & Agent Ops',
  'Editor Action',
] as const;

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  actions: CommandPaletteAction[];
  historyList: HistoryPdfOption[];
  onOpenHistoryFile: (fileName: string) => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  actions,
  historyList,
  onOpenHistoryFile,
}) => {
  const [query, setQuery] = useState<string>('');
  const [activeGroup, setActiveGroup] = useState<string>('All');
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveGroup('All');
    setSelectedIndex(0);
    setTimeout(() => inputRef.current?.focus(), 20);
  }, [isOpen]);

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    const actionItems = actions
      .filter((a) => {
        if (activeGroup !== 'All' && a.group !== activeGroup) return false;
        if (!q) return true;
        return (
          a.title.toLowerCase().includes(q) ||
          a.subtitle.toLowerCase().includes(q) ||
          a.group.toLowerCase().includes(q)
        );
      })
      .map((a) => ({
        key: `act-${a.id}`,
        rawId: a.id,
        group: a.group,
        title: a.title,
        subtitle: a.subtitle,
        shortcut: a.shortcut,
        isHistory: false,
        run: () => {
          onClose();
          a.onExecute();
        },
      }));

    const historyItems =
      activeGroup !== 'All'
        ? []
        : historyList
            .filter((h) => !q || h.fileName.toLowerCase().includes(q))
            .slice(0, 8)
            .map((h) => ({
              key: `hist-${h.fileName}`,
              rawId: h.fileName,
              group: 'History PDFs',
              title: h.fileName,
              subtitle: `${h.fileSizeFormatted || 'PDF'} · Open in PDF Viewer`,
              shortcut: undefined as string | undefined,
              isHistory: true,
              run: () => {
                onClose();
                onOpenHistoryFile(h.fileName);
              },
            }));

    return [...actionItems, ...historyItems];
  }, [actions, historyList, query, activeGroup, onClose, onOpenHistoryFile]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, activeGroup]);

  if (!isOpen) return null;

  const safeIndex = entries.length > 0 ? Math.min(selectedIndex, entries.length - 1) : 0;

  return (
    <div
      data-testid="command-palette-modal"
      onClick={onClose}
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/75 backdrop-blur-sm z-50 flex items-start justify-center pt-[10vh] p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2.5">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            data-testid="command-palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex((i) => (entries.length > 0 ? (i + 1) % entries.length : 0));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex((i) => (entries.length > 0 ? (i - 1 + entries.length) % entries.length : 0));
              } else if (e.key === 'Enter' && entries[safeIndex]) {
                e.preventDefault();
                entries[safeIndex].run();
              }
            }}
            placeholder="Search tools, 10 UI themes, 8 layouts, Linux/Agent ops, or History PDFs..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center gap-1 overflow-x-auto">
          {PALETTE_FILTER_GROUPS.map((grp) => (
            <button
              key={grp}
              type="button"
              data-testid={`palette-filter-${grp.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
              onClick={() => setActiveGroup(grp)}
              className={`px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap shrink-0 transition ${
                activeGroup === grp
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {grp}
            </button>
          ))}
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {entries.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching commands or PDFs found.
            </div>
          ) : (
            entries.map((item, idx) => {
              const active = idx === safeIndex;
              return (
                <button
                  key={item.key}
                  type="button"
                  data-testid={item.isHistory ? `palette-item-${item.key}` : `command-palette-item-${item.rawId}`}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={item.run}
                  className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between gap-3 transition text-xs ${
                    active
                      ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-950 dark:text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.isHistory ? (
                      <FileText className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Command className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{item.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.group} · {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {item.shortcut && (
                      <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono text-[10px] text-slate-600 dark:text-slate-300">
                        {item.shortcut}
                      </kbd>
                    )}
                    <ArrowRight className="w-3 h-3 opacity-50" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
