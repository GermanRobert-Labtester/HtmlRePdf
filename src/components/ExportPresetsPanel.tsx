/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Bookmark, Save, Trash2, Check, Upload } from 'lucide-react';

export interface PdfExportPreset {
  id: string;
  name: string;
  updatedAt: string;
  pageSize: string;
  customWidth: string;
  customHeight: string;
  orientation: 'portrait' | 'landscape';
  pageRotation: 0 | 90 | 180 | 270;
  scale: number;
  marginPreset: 'none' | 'normal' | 'minimal' | 'custom';
  marginTop: string;
  marginBottom: string;
  marginLeft: string;
  marginRight: string;
  enableMetadata: boolean;
  metaTitle: string;
  metaAuthor: string;
  metaSubject: string;
  metaKeywords: string;
}

export const EXPORT_PRESETS_STORAGE_KEY = 'html2pdf_export_presets_v1';

export const DEFAULT_EXPORT_PRESETS: PdfExportPreset[] = [
  {
    id: 'preset-a4-formal',
    name: 'A4 Formal Report',
    updatedAt: '2026-01-01T00:00:00.000Z',
    pageSize: 'A4',
    customWidth: '210',
    customHeight: '297',
    orientation: 'portrait',
    pageRotation: 0,
    scale: 1.0,
    marginPreset: 'normal',
    marginTop: '10',
    marginBottom: '10',
    marginLeft: '10',
    marginRight: '10',
    enableMetadata: true,
    metaTitle: 'Formal Report',
    metaAuthor: 'HTML2PDF Studio',
    metaSubject: 'Business Report Document',
    metaKeywords: 'report, formal, pdf',
  },
  {
    id: 'preset-letter-invoice',
    name: 'US Letter Minimal',
    updatedAt: '2026-01-01T00:00:00.000Z',
    pageSize: 'Letter',
    customWidth: '215.9',
    customHeight: '279.4',
    orientation: 'portrait',
    pageRotation: 0,
    scale: 1.0,
    marginPreset: 'minimal',
    marginTop: '5',
    marginBottom: '5',
    marginLeft: '5',
    marginRight: '5',
    enableMetadata: true,
    metaTitle: 'Invoice / Statement',
    metaAuthor: 'Billing Department',
    metaSubject: 'Billing Statement',
    metaKeywords: 'invoice, billing, statement',
  },
  {
    id: 'preset-landscape-deck',
    name: 'A4 Landscape Full-Bleed',
    updatedAt: '2026-01-01T00:00:00.000Z',
    pageSize: 'A4',
    customWidth: '210',
    customHeight: '297',
    orientation: 'landscape',
    pageRotation: 0,
    scale: 1.0,
    marginPreset: 'none',
    marginTop: '0',
    marginBottom: '0',
    marginLeft: '0',
    marginRight: '0',
    enableMetadata: false,
    metaTitle: '',
    metaAuthor: '',
    metaSubject: '',
    metaKeywords: '',
  },
];

export function loadStoredExportPresets(): PdfExportPreset[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_EXPORT_PRESETS;
    }
    const raw = window.localStorage.getItem(EXPORT_PRESETS_STORAGE_KEY);
    if (!raw) return DEFAULT_EXPORT_PRESETS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // ignore corrupted storage
  }
  return DEFAULT_EXPORT_PRESETS;
}

interface ExportPresetsPanelProps {
  presets: PdfExportPreset[];
  activePresetId: string | null;
  onSavePreset: (name: string) => void;
  onLoadPreset: (preset: PdfExportPreset) => void;
  onDeletePreset: (id: string) => void;
}

export const ExportPresetsPanel: React.FC<ExportPresetsPanelProps> = ({
  presets,
  activePresetId,
  onSavePreset,
  onLoadPreset,
  onDeletePreset,
}) => {
  const [presetName, setPresetName] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setPresetName('');
    setFeedback(`Saved "${trimmed}"`);
    setTimeout(() => setFeedback(null), 2500);
  };

  const handleLoad = (preset: PdfExportPreset) => {
    onLoadPreset(preset);
    setFeedback(`Loaded "${preset.name}"`);
    setTimeout(() => setFeedback(null), 2500);
  };

  return (
    <div data-testid="export-presets-panel" className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-950/30 text-xs">
      {/* Save Current Configuration Form */}
      <form onSubmit={handleSave} className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-medium text-slate-700 dark:text-slate-300">
            Save Current Page Size, Margins &amp; Metadata
          </label>
          {feedback && (
            <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1">
              <Check className="w-3 h-3" />
              {feedback}
            </span>
          )}
        </div>
        <div className="flex gap-1.5">
          <input
            type="text"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
            placeholder="Preset name (e.g. Client Invoice A4)"
            className="flex-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 text-xs focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={!presetName.trim()}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white rounded-md font-semibold text-xs flex items-center gap-1 transition shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Preset</span>
          </button>
        </div>
      </form>

      {/* Saved Presets List */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold">
          <span className="tabular-nums">Saved Presets ({presets.length})</span>
          <span>Click Load to Apply</span>
        </div>

        {presets.length === 0 ? (
          <div className="p-3 bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg text-center text-slate-500 text-[11px]">
            No presets saved yet. Name and save your current settings above.
          </div>
        ) : (
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
            {presets.map((preset) => {
              const isActive = activePresetId === preset.id;
              const pageLabel =
                preset.pageSize === 'Custom'
                  ? `${preset.customWidth}×${preset.customHeight}mm`
                  : preset.pageSize;
              const marginLabel =
                preset.marginPreset === 'custom'
                  ? `${preset.marginTop}/${preset.marginRight}/${preset.marginBottom}/${preset.marginLeft}mm`
                  : preset.marginPreset;

              return (
                <div
                  key={preset.id}
                  className={`p-2 rounded-lg border transition flex items-center justify-between gap-2 ${
                    isActive
                      ? 'bg-amber-50 border-amber-400 dark:bg-amber-950/30 dark:border-amber-500/60'
                      : 'bg-white border-slate-200 hover:border-slate-300 dark:bg-slate-900/70 dark:border-slate-800 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Bookmark
                        className={`w-3 h-3 shrink-0 ${
                          isActive ? 'text-amber-600 dark:text-amber-400' : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span className="font-semibold text-slate-900 dark:text-slate-100 truncate text-[11px]">
                        {preset.name}
                      </span>
                      {isActive && (
                        <span className="px-1.5 py-0.2 bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30 rounded text-[9px] font-semibold">
                          Active
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1 text-[9px] font-mono text-slate-600 dark:text-slate-400">
                      <span className="px-1.5 py-0.2 bg-slate-100 dark:bg-slate-950 rounded border border-slate-200 dark:border-slate-800">
                        {pageLabel} • {preset.orientation}
                      </span>
                      <span className="px-1.5 py-0.2 bg-slate-100 dark:bg-slate-950 rounded border border-slate-200 dark:border-slate-800">
                        margins: {marginLabel}
                      </span>
                      {preset.enableMetadata && (
                        <span className="px-1.5 py-0.2 bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 rounded border dark:border-teal-800/50 truncate max-w-[140px]">
                          meta: {preset.metaTitle || 'enabled'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLoad(preset)}
                      className="px-2 py-1 bg-slate-100 hover:bg-blue-600 text-slate-800 hover:text-white dark:bg-slate-800 dark:hover:bg-blue-600 dark:text-slate-200 rounded text-[10px] font-medium flex items-center gap-1 border border-slate-300 dark:border-slate-700 hover:border-blue-500 transition"
                      title={`Load preset "${preset.name}"`}
                    >
                      <Upload className="w-2.5 h-2.5" />
                      <span>Load</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePreset(preset.id)}
                      className="p-1 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded transition"
                      title={`Delete preset "${preset.name}"`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
