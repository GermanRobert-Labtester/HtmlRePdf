/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  BookCopy,
  X,
  Loader2,
  Ruler,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { StudioResultBanner, StudioToolResult } from './studioToolsShared';

interface BookletCoverModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPageCount?: number;
  onCompleted: () => void;
  onOpenInViewer: (result: StudioToolResult) => void;
  onNotify?: (msg: string, result?: StudioToolResult) => void;
}

const PAPER_STOCKS = [
  { id: '80-uncoated', label: '80 gsm Uncoated Offset', caliperMm: 0.105 },
  { id: '100-uncoated', label: '100 gsm Uncoated Book', caliperMm: 0.125 },
  { id: '115-gloss', label: '115 gsm Gloss Art', caliperMm: 0.092 },
  { id: '130-silk', label: '130 gsm Silk Matte', caliperMm: 0.112 },
  { id: '160-cardstock', label: '160 gsm Heavy Editorial', caliperMm: 0.175 },
];

export const BookletCoverModal: React.FC<BookletCoverModalProps> = ({
  isOpen,
  onClose,
  defaultPageCount = 80,
  onCompleted,
  onOpenInViewer,
  onNotify,
}) => {
  const [trimWidthMm, setTrimWidthMm] = useState<number>(148);
  const [trimHeightMm, setTrimHeightMm] = useState<number>(210);
  const [pageCount, setPageCount] = useState<number>(Math.max(12, defaultPageCount));
  const [paperStockId, setPaperStockId] = useState<string>('100-uncoated');
  const [bleedMm, setBleedMm] = useState<number>(3);
  const [bindingType, setBindingType] = useState<'perfect-bound' | 'saddle-stitch'>('perfect-bound');
  const [title, setTitle] = useState<string>('Annual Design Monograph');
  const [subtitle, setSubtitle] = useState<string>('2026 Print & Production Architecture');
  const [author, setAuthor] = useState<string>('HTML2PDF Studio Press');
  const [spineText, setSpineText] = useState<string>('ANNUAL DESIGN MONOGRAPH · 2026');
  const [accentColor, setAccentColor] = useState<string>('#2563eb');
  const [includeGuides, setIncludeGuides] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StudioToolResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      setResult(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const specs = useMemo(() => {
    const stock = PAPER_STOCKS.find((s) => s.id === paperStockId) || PAPER_STOCKS[1];
    const sheets = Math.ceil(Math.max(4, pageCount) / 2);
    const allowance = bindingType === 'perfect-bound' ? 0.5 : 0.25;
    const spineWidthMm = Number((sheets * stock.caliperMm + allowance).toFixed(2));
    const totalWidthMm = Number((2 * trimWidthMm + spineWidthMm + 2 * bleedMm).toFixed(2));
    const totalHeightMm = Number((trimHeightMm + 2 * bleedMm).toFixed(2));
    const creepMm = bindingType === 'saddle-stitch' ? Number(((pageCount / 4) * stock.caliperMm * 0.5).toFixed(2)) : 0;
    return { spineWidthMm, totalWidthMm, totalHeightMm, sheets, caliperMm: stock.caliperMm, creepMm };
  }, [trimWidthMm, trimHeightMm, pageCount, paperStockId, bleedMm, bindingType]);

  if (!isOpen) return null;

  const handleGenerateCover = async () => {
    setIsGenerating(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/booklet-cover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({
          trimWidthMm,
          trimHeightMm,
          pageCount,
          paperStockId,
          bleedMm,
          bindingType,
          title,
          subtitle,
          author,
          spineText,
          accentColor,
          includeGuides,
          generatePdf: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cover generation failed');
      setResult(data.pdfResult);
      onCompleted();
      onNotify?.(`Booklet wrap cover created (Spine ${specs.spineWidthMm}mm)`, data.pdfResult);
    } catch (err: any) {
      setError(err?.message || 'Cover generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  // SVG blueprint proportions
  const svgW = 460;
  const scaleFactor = svgW / specs.totalWidthMm;
  const svgH = Math.max(160, Math.round(specs.totalHeightMm * scaleFactor));
  const bleedPx = bleedMm * scaleFactor;
  const trimWPx = trimWidthMm * scaleFactor;
  const spinePx = specs.spineWidthMm * scaleFactor;

  return (
    <div
      data-testid="booklet-cover-modal"
      className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-500/20 border border-violet-200 dark:border-violet-500/30 flex items-center justify-center text-violet-600 dark:text-violet-400">
              <BookCopy className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Booklet Cover &amp; Spine Calculator
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Compute exact millimeter spine thickness and export a print-ready Front + Spine + Back wrap cover PDF
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            {/* Dimensions & Binding Controls */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-3">
              <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Ruler className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  <span>Trim, Page Count &amp; Stock Caliper</span>
                </span>
                <div className="flex gap-1">
                  {[
                    { label: 'A5', w: 148, h: 210 },
                    { label: '6×9"', w: 152.4, h: 228.6 },
                    { label: 'A4', w: 210, h: 297 },
                  ].map((pre) => (
                    <button
                      key={pre.label}
                      type="button"
                      onClick={() => {
                        setTrimWidthMm(pre.w);
                        setTrimHeightMm(pre.h);
                      }}
                      className="px-1.5 py-0.5 text-[10px] font-mono rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {pre.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] text-slate-600 dark:text-slate-400 block mb-1">Trim W (mm)</label>
                  <input
                    type="number"
                    value={trimWidthMm}
                    onChange={(e) => setTrimWidthMm(Number(e.target.value) || 148)}
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-600 dark:text-slate-400 block mb-1">Trim H (mm)</label>
                  <input
                    type="number"
                    value={trimHeightMm}
                    onChange={(e) => setTrimHeightMm(Number(e.target.value) || 210)}
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-600 dark:text-slate-400 block mb-1">Interior Pages</label>
                  <input
                    data-testid="booklet-page-count"
                    type="number"
                    min={4}
                    step={2}
                    value={pageCount}
                    onChange={(e) => setPageCount(Number(e.target.value) || 40)}
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] text-slate-600 dark:text-slate-400 block mb-1">Paper Stock</label>
                  <select
                    value={paperStockId}
                    onChange={(e) => setPaperStockId(e.target.value)}
                    className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    {PAPER_STOCKS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} ({s.caliperMm}mm)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-slate-600 dark:text-slate-400 block mb-1">Binding &amp; Bleed</label>
                  <div className="flex gap-1.5">
                    <select
                      value={bindingType}
                      onChange={(e) => setBindingType(e.target.value as any)}
                      className="flex-1 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="perfect-bound">Perfect Bound</option>
                      <option value="saddle-stitch">Saddle-Stitch</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      max={15}
                      value={bleedMm}
                      onChange={(e) => setBleedMm(Number(e.target.value) || 0)}
                      className="w-16 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      title="Bleed margin in mm"
                    />
                  </div>
                </div>
              </div>

              {/* Cover Copy */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Front cover title"
                  className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Subtitle"
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <input
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Author / Imprint"
                    className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={spineText}
                    onChange={(e) => setSpineText(e.target.value)}
                    placeholder="Spine text"
                    className="flex-1 px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer border border-slate-300 dark:border-slate-700"
                    title="Spine accent color"
                  />
                  <label className="flex items-center gap-1.5 text-[11px] cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={includeGuides}
                      onChange={(e) => setIncludeGuides(e.target.checked)}
                      className="rounded accent-violet-600"
                    />
                    <span>Fold Guides</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Live Blueprint Diagram & Computed Specs */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex flex-col justify-between space-y-3">
              <div className="grid grid-cols-3 gap-2 tabular-nums">
                <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] text-slate-500">Spine Width</div>
                  <div data-testid="booklet-spine-mm" className="text-base font-bold font-mono text-violet-600 dark:text-violet-400">
                    {specs.spineWidthMm} mm
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] text-slate-500">Full Wrap Size</div>
                  <div className="text-sm font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                    {specs.totalWidthMm}×{specs.totalHeightMm}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] text-slate-500">Sheets / Creep</div>
                  <div className="text-sm font-bold font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                    {specs.sheets}sh · {specs.creepMm}mm
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-center bg-slate-900 rounded-lg p-3 overflow-hidden">
                <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} className="max-w-full h-auto">
                  <rect x={0} y={0} width={svgW} height={svgH} fill="#1e293b" />
                  {/* Back Cover */}
                  <rect x={bleedPx} y={bleedPx} width={trimWPx} height={svgH - bleedPx * 2} fill="#0f172a" />
                  {/* Spine */}
                  <rect
                    x={bleedPx + trimWPx}
                    y={bleedPx}
                    width={Math.max(4, spinePx)}
                    height={svgH - bleedPx * 2}
                    fill={accentColor}
                  />
                  {/* Front Cover */}
                  <rect
                    x={bleedPx + trimWPx + spinePx}
                    y={bleedPx}
                    width={trimWPx}
                    height={svgH - bleedPx * 2}
                    fill="#111827"
                  />
                  {/* Guides */}
                  {includeGuides && (
                    <>
                      <rect
                        x={bleedPx}
                        y={bleedPx}
                        width={svgW - bleedPx * 2}
                        height={svgH - bleedPx * 2}
                        fill="none"
                        stroke="#38bdf8"
                        strokeDasharray="4,3"
                        strokeWidth={1}
                      />
                      <line
                        x1={bleedPx + trimWPx}
                        y1={0}
                        x2={bleedPx + trimWPx}
                        y2={svgH}
                        stroke="#facc15"
                        strokeDasharray="3,2"
                        strokeWidth={1}
                      />
                      <line
                        x1={bleedPx + trimWPx + spinePx}
                        y1={0}
                        x2={bleedPx + trimWPx + spinePx}
                        y2={svgH}
                        stroke="#facc15"
                        strokeDasharray="3,2"
                        strokeWidth={1}
                      />
                    </>
                  )}
                  <text
                    x={bleedPx + trimWPx / 2}
                    y={svgH / 2}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="11"
                    fontFamily="monospace"
                  >
                    BACK COVER
                  </text>
                  <text
                    x={bleedPx + trimWPx + spinePx + trimWPx / 2}
                    y={svgH / 2 - 8}
                    textAnchor="middle"
                    fill="#f8fafc"
                    fontSize="12"
                    fontWeight="bold"
                  >
                    {title.slice(0, 22)}
                  </text>
                  <text
                    x={bleedPx + trimWPx + spinePx + trimWPx / 2}
                    y={svgH / 2 + 12}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    FRONT ({trimWidthMm}×{trimHeightMm}mm)
                  </text>
                </svg>
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="booklet-cover"
              headline={`Generated Print-Ready Wrap Cover (Spine: ${specs.spineWidthMm}mm)`}
              detailLine={`Canvas ${specs.totalWidthMm}×${specs.totalHeightMm}mm with ${bleedMm}mm bleed saved as ${result.fileName}`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="booklet-cover-generate-btn"
            disabled={isGenerating}
            onClick={handleGenerateCover}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white flex items-center gap-1.5 shadow"
          >
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{isGenerating ? 'Generating Wrap PDF...' : 'Generate Print-Ready Cover PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
