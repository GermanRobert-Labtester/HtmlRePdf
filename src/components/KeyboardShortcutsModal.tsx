/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Keyboard, X, RotateCcw } from 'lucide-react';

export interface StudioShortcutBinding {
  id: string;
  label: string;
  category: string;
  combo: string;
}

export const DEFAULT_STUDIO_SHORTCUTS: StudioShortcutBinding[] = [
  { id: 'command_palette', label: 'Open Command Palette', category: 'Navigation', combo: 'Mod+K' },
  { id: 'convert_pdf', label: 'Convert Active Input to PDF', category: 'Authoring', combo: 'Mod+Enter' },
  { id: 'toggle_zen', label: 'Toggle Zen Focus Mode', category: 'Workspace', combo: 'Mod+Shift+Z' },
  { id: 'toggle_rulers', label: 'Toggle Preview Page Rulers', category: 'Preview', combo: 'Mod+Shift+R' },
  { id: 'open_snippets', label: 'Toggle HTML/Markdown Snippet Library', category: 'Authoring', combo: 'Mod+Shift+L' },
  { id: 'open_history', label: 'Toggle Output History Drawer', category: 'Workspace', combo: 'Mod+H' },
  { id: 'open_compare', label: 'Open Visual PDF Diff', category: 'Tools', combo: 'Mod+Shift+D' },
  { id: 'open_shortcuts', label: 'Open Keyboard Shortcut Cheat-Sheet', category: 'Help', combo: '?' },
];

export const SHORTCUTS_STORAGE_KEY = 'html2pdf_custom_shortcuts_v1';

export function loadStudioShortcuts(): StudioShortcutBinding[] {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(SHORTCUTS_STORAGE_KEY) : null;
    if (!raw) return DEFAULT_STUDIO_SHORTCUTS;
    const map = JSON.parse(raw) as Record<string, string>;
    return DEFAULT_STUDIO_SHORTCUTS.map((d) => ({
      ...d,
      combo: typeof map[d.id] === 'string' && map[d.id].trim() ? map[d.id] : d.combo,
    }));
  } catch {
    return DEFAULT_STUDIO_SHORTCUTS;
  }
}

export function saveStudioShortcuts(bindings: StudioShortcutBinding[]): void {
  try {
    const map: Record<string, string> = {};
    for (const b of bindings) map[b.id] = b.combo;
    window.localStorage.setItem(SHORTCUTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function eventToComboString(e: KeyboardEvent): string {
  const parts: string[] = [];
  if (e.metaKey || e.ctrlKey) parts.push('Mod');
  if (e.shiftKey && e.key !== '?') parts.push('Shift');
  if (e.altKey) parts.push('Alt');
  const k = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key;
  if (!['Control', 'Meta', 'Shift', 'Alt'].includes(k)) {
    parts.push(k);
  }
  return parts.join('+');
}

export function matchesBinding(e: KeyboardEvent, combo: string): boolean {
  if (combo === '?') {
    return e.key === '?' && !e.metaKey && !e.ctrlKey && !e.altKey;
  }
  return eventToComboString(e).toLowerCase() === combo.toLowerCase();
}

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  bindings: StudioShortcutBinding[];
  onChangeBindings: (next: StudioShortcutBinding[]) => void;
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({
  isOpen,
  onClose,
  bindings,
  onChangeBindings,
}) => {
  const [capturingId, setCapturingId] = useState<string | null>(null);
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCaptureKey = (e: React.KeyboardEvent, targetId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (['Control', 'Meta', 'Shift', 'Alt'].includes(e.key)) return;
    if (e.key === 'Escape') {
      setCapturingId(null);
      return;
    }
    const combo = e.nativeEvent.key === '?' && !e.ctrlKey && !e.metaKey ? '?' : eventToComboString(e.nativeEvent);
    if (!combo) return;

    const collision = bindings.find((b) => b.id !== targetId && b.combo.toLowerCase() === combo.toLowerCase());
    if (collision) {
      setConflictMsg(`"${combo}" is already assigned to "${collision.label}".`);
      return;
    }

    setConflictMsg(null);
    const updated = bindings.map((b) => (b.id === targetId ? { ...b, combo } : b));
    onChangeBindings(updated);
    saveStudioShortcuts(updated);
    setCapturingId(null);
  };

  const handleReset = () => {
    setConflictMsg(null);
    setCapturingId(null);
    onChangeBindings(DEFAULT_STUDIO_SHORTCUTS);
    saveStudioShortcuts(DEFAULT_STUDIO_SHORTCUTS);
  };

  return (
    <div
      data-testid="keyboard-shortcuts-modal"
      onClick={onClose}
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center">
              <Keyboard className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Keyboard Shortcut Cheat-Sheet &amp; Custom Mapper
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Click any binding to rebind (Mod = Ctrl / Cmd) · Persists locally per browser
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3 text-xs">
          {conflictMsg && (
            <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-200">
              {conflictMsg}
            </div>
          )}

          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {bindings.map((b) => {
              const isCap = capturingId === b.id;
              return (
                <div
                  key={b.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-4 bg-white dark:bg-slate-900"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{b.label}</div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-500">{b.category}</div>
                  </div>
                  <button
                    type="button"
                    data-testid={`shortcut-rebind-${b.id}`}
                    onClick={() => setCapturingId(b.id)}
                    onKeyDown={(e) => isCap && handleCaptureKey(e, b.id)}
                    className={`px-3 py-1.5 rounded-md font-mono text-[11px] border transition min-w-[120px] text-center ${
                      isCap
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 animate-pulse'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    {isCap ? 'Press new key...' : b.combo}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900/80">
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
