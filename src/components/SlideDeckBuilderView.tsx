/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Presentation, Loader2, Sparkles } from 'lucide-react';
import type { StudioToolResult } from './studioToolsShared';

export type SlideAspectRatio = '16:9' | '4:3';
export type SlideThemeId = 'executive-dark' | 'swiss-clean' | 'cobalt-keynote' | 'paper-editorial';

interface SlideDeckBuilderViewProps {
  onCompiledHtmlChange?: (html: string) => void;
  onConvertedPdf: (result: StudioToolResult) => void;
}

const DEFAULT_SLIDE_DECK_MD = `# Q4 Architecture & Linux Print Engine
### High-Density Sub-Second PDF Rendering at Scale

Prepared by Platform Engineering · November 2026

<!-- notes: Welcome stakeholders. Emphasize sub-second Chromium pooling via /dev/shm. -->

---

## Core Linux Optimizations

- **/dev/shm tmpfs Scratch**: Zero-disk-I/O staging for high-throughput print jobs
- **Pre-Warmed Context Pool**: Eliminates cold Chromium startup latency
- **fc-list Discovery**: Automatic native system typography resolution
- **/proc Resource Governor**: Proactive OOM prevention under sustained load

<!-- notes: Highlight how MemAvailable telemetry drives context recycling automatically. -->

---

## Performance Benchmarks

| Pipeline Stage | Standard Disk | /dev/shm + Warm Pool |
| :--- | :--- | :--- |
| Browser Launch | 620 ms | 18 ms |
| 10-Page Report Render | 890 ms | 310 ms |
| Redaction & Seal | 140 ms | 85 ms |

> Deterministic vector fidelity across 58 MCP & REST capabilities.`;

export const SlideDeckBuilderView: React.FC<SlideDeckBuilderViewProps> = ({
  onCompiledHtmlChange,
  onConvertedPdf,
}) => {
  const [deckTitle, setDeckTitle] = useState('Q4 Architecture Slide Deck');
  const [aspectRatio, setAspectRatio] = useState<SlideAspectRatio>('16:9');
  const [theme, setTheme] = useState<SlideThemeId>('executive-dark');
  const [showSlideNumbers, setShowSlideNumbers] = useState(true);
  const [showProgressBar, setShowProgressBar] = useState(true);
  const [includeSpeakerNotes, setIncludeSpeakerNotes] = useState(false);
  const [markdownSlides, setMarkdownSlides] = useState(DEFAULT_SLIDE_DECK_MD);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const slideCount = useMemo(() => {
    const parts = markdownSlides.split(/\n---\n|\r\n---\r\n/).map((s) => s.trim()).filter(Boolean);
    return Math.max(1, parts.length);
  }, [markdownSlides]);

  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const res = await fetch('/api/compile-slides-html', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deckTitle,
            markdownSlides,
            aspectRatio,
            theme,
            showSlideNumbers,
            showProgressBar,
            includeSpeakerNotes,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.html) onCompiledHtmlChange?.(data.html);
        }
      } catch {
        // silent live preview sync
      }
    }, 220);
    return () => clearTimeout(t);
  }, [
    deckTitle,
    markdownSlides,
    aspectRatio,
    theme,
    showSlideNumbers,
    showProgressBar,
    includeSpeakerNotes,
    onCompiledHtmlChange,
  ]);

  const handleConvertPdf = async () => {
    setIsGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/convert-slides-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deckTitle,
          markdownSlides,
          aspectRatio,
          theme,
          showSlideNumbers,
          showProgressBar,
          includeSpeakerNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Slide deck PDF conversion failed');
      onConvertedPdf(data);
    } catch (err: any) {
      setError(err?.message || 'Slide conversion failed');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div data-testid="slide-deck-builder-view" className="flex flex-col h-full bg-white dark:bg-slate-900">
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Presentation className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span className="font-bold text-slate-900 dark:text-white">Widescreen Slide Deck Studio</span>
          <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
            · {slideCount} {slideCount === 1 ? 'slide' : 'slides'} ({aspectRatio})
          </span>
        </div>

        <button
          type="button"
          data-testid="slides-convert-pdf-btn"
          disabled={isGenerating}
          onClick={handleConvertPdf}
          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5"
        >
          {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>{isGenerating ? 'Rendering Deck...' : 'Export Slides PDF'}</span>
        </button>
      </div>

      <div className="p-3 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs bg-white dark:bg-slate-900">
        <input
          type="text"
          value={deckTitle}
          onChange={(e) => setDeckTitle(e.target.value)}
          placeholder="Presentation Title"
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-medium text-slate-900 dark:text-slate-100"
        />
        <select
          data-testid="slides-aspect-select"
          value={aspectRatio}
          onChange={(e) => setAspectRatio(e.target.value as SlideAspectRatio)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-slate-900 dark:text-slate-100"
        >
          <option value="16:9">16:9 Widescreen (297×167mm)</option>
          <option value="4:3">4:3 Classic (266.7×200mm)</option>
        </select>
        <select
          data-testid="slides-theme-select"
          value={theme}
          onChange={(e) => setTheme(e.target.value as SlideThemeId)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-slate-900 dark:text-slate-100"
        >
          <option value="executive-dark">Theme: Executive Dark</option>
          <option value="swiss-clean">Theme: Swiss Clean</option>
          <option value="cobalt-keynote">Theme: Cobalt Keynote</option>
          <option value="paper-editorial">Theme: Paper Editorial</option>
        </select>
      </div>

      <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/40">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={showSlideNumbers}
            onChange={(e) => setShowSlideNumbers(e.target.checked)}
            className="rounded accent-indigo-600"
          />
          <span>Slide Numbers</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={showProgressBar}
            onChange={(e) => setShowProgressBar(e.target.checked)}
            className="rounded accent-indigo-600"
          />
          <span>Bottom Progress Bar</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={includeSpeakerNotes}
            onChange={(e) => setIncludeSpeakerNotes(e.target.checked)}
            className="rounded accent-indigo-600"
          />
          <span>Append Speaker Notes Pages</span>
        </label>
        <button
          type="button"
          onClick={() => setMarkdownSlides((prev) => `${prev.trimEnd()}\n\n---\n\n## New Slide\n\n- Key takeaway 1\n- Key takeaway 2\n`)}
          className="ml-auto px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px] hover:border-indigo-500"
        >
          + Insert --- Slide Break
        </button>
      </div>

      {error && (
        <div className="mx-3 mt-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300">
          {error}
        </div>
      )}

      <textarea
        data-testid="slides-markdown-textarea"
        value={markdownSlides}
        onChange={(e) => setMarkdownSlides(e.target.value)}
        spellCheck={false}
        className="flex-1 w-full p-4 resize-none bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-mono text-xs leading-relaxed focus:outline-none"
        placeholder="# Slide 1&#10;&#10;---&#10;&#10;## Slide 2"
      />
    </div>
  );
};
