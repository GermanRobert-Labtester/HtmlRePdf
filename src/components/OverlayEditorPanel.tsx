/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Layers,
  Type,
  Stamp,
  PenTool,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  Upload,
  X,
  Eraser,
  Check,
  Download,
  Loader2,
  FileCheck2,
} from 'lucide-react';

export interface OverlayTextLayer {
  id: string;
  type: 'text';
  pageNumber: number;
  xNorm: number;
  yNorm: number;
  widthNorm: number;
  heightNorm: number;
  text: string;
  fontSizePt: number;
  color: string;
  backgroundColor?: string;
  borderColor?: string;
  bold: boolean;
  rotation: number;
  opacity: number;
}

export interface OverlayImageLayer {
  id: string;
  type: 'stamp' | 'signature';
  pageNumber: number;
  xNorm: number;
  yNorm: number;
  widthNorm: number;
  heightNorm: number;
  imageDataUrl: string;
  label: string;
  rotation: number;
  opacity: number;
}

export type OverlayLayerItem = OverlayTextLayer | OverlayImageLayer;

export const STAMP_PRESET_SPECS = [
  { id: 'approved', label: 'APPROVED', subtitle: 'OFFICIAL COPY', color: '#16a34a' },
  { id: 'confidential', label: 'CONFIDENTIAL', subtitle: 'DO NOT DISTRIBUTE', color: '#dc2626' },
  { id: 'paid', label: 'PAID IN FULL', subtitle: 'VERIFIED RECEIPT', color: '#0284c7' },
  { id: 'draft', label: 'DRAFT', subtitle: 'INTERNAL REVIEW', color: '#4f46e5' },
] as const;

export function generateOverlayId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Generates a crisp 2x transparent PNG stamp image via HTML5 Canvas so it previews cleanly
 * and embeds natively with pdfDoc.embedPng().
 */
export function renderStampPresetToPng(label: string, color: string, subtitle?: string): string {
  const w = 440;
  const h = 156;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, w, h);

  // Outer double border
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(10, 10, w - 20, h - 20, 16);
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 6]);
  ctx.beginPath();
  ctx.roundRect(22, 22, w - 44, h - 44, 10);
  ctx.stroke();
  ctx.setLineDash([]);

  // Main Stamp Text
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${label.length > 10 ? 38 : 46}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(label, w / 2, subtitle ? h / 2 - 12 : h / 2);

  if (subtitle) {
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, w / 2, h / 2 + 28);
  }

  return canvas.toDataURL('image/png');
}

/**
 * Normalizes any uploaded image file (PNG, JPG, SVG, WebP) to a PNG or JPEG data URL
 * along with its natural dimensions.
 */
async function readImageAsNormalizedDataUrl(
  file: File
): Promise<{ dataUrl: string; aspect: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const rawUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const natW = Math.max(1, img.naturalWidth || 300);
        const natH = Math.max(1, img.naturalHeight || 120);
        const aspect = natW / natH;

        // Pass through native PNG/JPEG directly unless oversized
        if (/^data:image\/(png|jpeg|jpg);base64,/i.test(rawUrl) && natW <= 1600) {
          resolve({ dataUrl: rawUrl, aspect });
          return;
        }

        const scale = Math.min(1, 1200 / Math.max(natW, natH));
        const cw = Math.max(1, Math.round(natW * scale));
        const ch = Math.max(1, Math.round(natH * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: rawUrl, aspect });
          return;
        }
        ctx.drawImage(img, 0, 0, cw, ch);
        resolve({ dataUrl: canvas.toDataURL('image/png'), aspect });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function renderTypedSignatureToPng(name: string, inkColor: string): string {
  const w = 480;
  const h = 150;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = inkColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 54px "Brush Script MT", "Segoe Script", "Apple Chancery", Georgia, serif';
  ctx.fillText(name.trim(), w / 2, h / 2 - 4);

  // Subtle signature flourish underline
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.5;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.moveTo(64, h - 32);
  ctx.quadraticCurveTo(w / 2, h - 42, w - 64, h - 30);
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

interface OverlayEditorPanelProps {
  selectedPageNumber: number;
  overlays: OverlayLayerItem[];
  selectedLayerId: string | null;
  onSelectLayer: (id: string | null) => void;
  onChangeOverlays: React.Dispatch<React.SetStateAction<OverlayLayerItem[]>>;
  onSelectPage: (pageNumber: number) => void;
  onClose: () => void;
  onBakeNow: (triggerDownload: boolean) => Promise<void>;
  isBaking: boolean;
  totalBakeCount: number;
}

export const OverlayEditorPanel: React.FC<OverlayEditorPanelProps> = ({
  selectedPageNumber,
  overlays,
  selectedLayerId,
  onSelectLayer,
  onChangeOverlays,
  onSelectPage,
  onClose,
  onBakeNow,
  isBaking,
  totalBakeCount,
}) => {
  const [activeCreator, setActiveCreator] = useState<'none' | 'stamp' | 'signature'>('none');
  const [signatureMode, setSignatureMode] = useState<'draw' | 'type'>('draw');
  const [typedSignature, setTypedSignature] = useState<string>('Jane Doe');
  const [signatureInk, setSignatureInk] = useState<string>('#0f172a');
  const [hasDrawnInk, setHasDrawnInk] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const sigCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingSigRef = useRef<boolean>(false);
  const lastSigPtRef = useRef<{ x: number; y: number } | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const selectedLayer = overlays.find((l) => l.id === selectedLayerId) || null;

  useEffect(() => {
    if (activeCreator === 'signature' && signatureMode === 'draw' && sigCanvasRef.current) {
      const ctx = sigCanvasRef.current.getContext('2d');
      if (ctx) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3;
        ctx.strokeStyle = signatureInk;
      }
    }
  }, [activeCreator, signatureMode, signatureInk]);

  const addTextLayer = () => {
    const id = generateOverlayId('txt');
    const offset = (overlays.length % 4) * 0.04;
    const nextLayer: OverlayTextLayer = {
      id,
      type: 'text',
      pageNumber: selectedPageNumber,
      xNorm: 0.14 + offset,
      yNorm: 0.16 + offset,
      widthNorm: 0.32,
      heightNorm: 0.065,
      text: 'VERIFIED DOCUMENT',
      fontSizePt: 16,
      color: '#1e3a8a',
      backgroundColor: '#eff6ff',
      borderColor: '#3b82f6',
      bold: true,
      rotation: 0,
      opacity: 1,
    };
    onChangeOverlays((prev) => [...prev, nextLayer]);
    onSelectLayer(id);
    setActiveCreator('none');
  };

  const addStampPresetLayer = (preset: (typeof STAMP_PRESET_SPECS)[number]) => {
    const dataUrl = renderStampPresetToPng(preset.label, preset.color, preset.subtitle);
    if (!dataUrl) return;
    const id = generateOverlayId('stamp');
    const offset = (overlays.length % 4) * 0.04;
    const nextLayer: OverlayImageLayer = {
      id,
      type: 'stamp',
      pageNumber: selectedPageNumber,
      xNorm: 0.56 - offset,
      yNorm: 0.14 + offset,
      widthNorm: 0.28,
      heightNorm: 0.075,
      imageDataUrl: dataUrl,
      label: `${preset.label} Stamp`,
      rotation: -12,
      opacity: 0.9,
    };
    onChangeOverlays((prev) => [...prev, nextLayer]);
    onSelectLayer(id);
    setActiveCreator('none');
  };

  const handleUploadStampFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    try {
      const { dataUrl, aspect } = await readImageAsNormalizedDataUrl(file);
      const widthNorm = 0.26;
      const heightNorm = Math.max(0.04, Math.min(0.35, (widthNorm / Math.max(0.3, aspect)) * 0.72));
      const id = generateOverlayId('stamp');
      const nextLayer: OverlayImageLayer = {
        id,
        type: 'stamp',
        pageNumber: selectedPageNumber,
        xNorm: 0.35,
        yNorm: 0.25,
        widthNorm,
        heightNorm,
        imageDataUrl: dataUrl,
        label: file.name.replace(/\.[^.]+$/, ''),
        rotation: 0,
        opacity: 1,
      };
      onChangeOverlays((prev) => [...prev, nextLayer]);
      onSelectLayer(id);
      setActiveCreator('none');
    } catch (err: any) {
      setUploadError(err?.message || 'Unable to load stamp image.');
    }
  };

  const clearSignatureCanvas = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnInk(false);
  };

  const placeSignatureLayer = () => {
    let dataUrl = '';
    let label = 'Signature';
    if (signatureMode === 'type') {
      if (!typedSignature.trim()) return;
      dataUrl = renderTypedSignatureToPng(typedSignature, signatureInk);
      label = `Signature (${typedSignature.trim()})`;
    } else {
      const canvas = sigCanvasRef.current;
      if (!canvas) return;
      dataUrl = canvas.toDataURL('image/png');
    }

    if (!dataUrl) return;
    const id = generateOverlayId('sig');
    const nextLayer: OverlayImageLayer = {
      id,
      type: 'signature',
      pageNumber: selectedPageNumber,
      xNorm: 0.54,
      yNorm: 0.76,
      widthNorm: 0.28,
      heightNorm: 0.075,
      imageDataUrl: dataUrl,
      label,
      rotation: 0,
      opacity: 1,
    };
    onChangeOverlays((prev) => [...prev, nextLayer]);
    onSelectLayer(id);
    setActiveCreator('none');
  };

  const updateSelectedLayer = (updater: (layer: OverlayLayerItem) => OverlayLayerItem) => {
    if (!selectedLayerId) return;
    onChangeOverlays((prev) => prev.map((l) => (l.id === selectedLayerId ? updater(l) : l)));
  };

  const moveLayerOrder = (id: string, delta: -1 | 1) => {
    onChangeOverlays((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      if (idx === -1) return prev;
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const duplicateLayer = (layer: OverlayLayerItem) => {
    const id = generateOverlayId(layer.type === 'text' ? 'txt' : layer.type === 'stamp' ? 'stamp' : 'sig');
    const clone: OverlayLayerItem = {
      ...layer,
      id,
      xNorm: Math.min(0.85, layer.xNorm + 0.04),
      yNorm: Math.min(0.88, layer.yNorm + 0.04),
    };
    onChangeOverlays((prev) => [...prev, clone]);
    onSelectLayer(id);
  };

  const deleteLayer = (id: string) => {
    onChangeOverlays((prev) => prev.filter((l) => l.id !== id));
    if (selectedLayerId === id) onSelectLayer(null);
  };

  const getSigPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / Math.max(rect.width, 1)) * canvas.width,
      y: ((e.clientY - rect.top) / Math.max(rect.height, 1)) * canvas.height,
    };
  };

  return (
    <aside
      data-testid="overlay-editor-panel"
      className="w-80 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col overflow-hidden text-xs"
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
          <Layers className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>Overlay Editor</span>
          <span className="px-1.5 py-0.2 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-500/30 rounded text-[10px] font-mono tabular-nums">
            {overlays.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-0.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded"
          title="Close Overlay Editor"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Add Layer Action Bar */}
      <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 space-y-2">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          Add Layer to Page {selectedPageNumber}
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            data-testid="overlay-add-text-btn"
            onClick={addTextLayer}
            className="px-2 py-1.5 bg-white hover:bg-blue-600 dark:bg-slate-800 dark:hover:bg-blue-600 text-slate-700 dark:text-slate-200 hover:text-white border border-slate-300 dark:border-slate-700 hover:border-blue-500 rounded-md flex flex-col items-center gap-1 text-[10px] font-medium transition group"
          >
            <Type className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 group-hover:text-white" />
            <span>+ Text</span>
          </button>

          <button
            type="button"
            data-testid="overlay-add-stamp-btn"
            onClick={() => setActiveCreator((c) => (c === 'stamp' ? 'none' : 'stamp'))}
            className={`px-2 py-1.5 border rounded-md flex flex-col items-center gap-1 text-[10px] font-medium transition group ${
              activeCreator === 'stamp'
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-white hover:bg-rose-600 dark:bg-slate-800 dark:hover:bg-rose-600/80 text-slate-700 dark:text-slate-200 hover:text-white border-slate-300 dark:border-slate-700'
            }`}
          >
            <Stamp className={`w-3.5 h-3.5 ${activeCreator === 'stamp' ? 'text-white' : 'text-rose-600 dark:text-rose-400 group-hover:text-white'}`} />
            <span>+ Stamp</span>
          </button>

          <button
            type="button"
            data-testid="overlay-add-signature-btn"
            onClick={() => setActiveCreator((c) => (c === 'signature' ? 'none' : 'signature'))}
            className={`px-2 py-1.5 border rounded-md flex flex-col items-center gap-1 text-[10px] font-medium transition group ${
              activeCreator === 'signature'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : 'bg-white hover:bg-emerald-600 dark:bg-slate-800 dark:hover:bg-emerald-600/80 text-slate-700 dark:text-slate-200 hover:text-white border-slate-300 dark:border-slate-700'
            }`}
          >
            <PenTool className={`w-3.5 h-3.5 ${activeCreator === 'signature' ? 'text-white' : 'text-emerald-600 dark:text-emerald-400 group-hover:text-white'}`} />
            <span>+ Signature</span>
          </button>
        </div>

        {/* Stamp Picker Drawer */}
        {activeCreator === 'stamp' && (
          <div
            data-testid="stamp-creator-box"
            className="p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg space-y-2"
          >
            <div className="flex items-center justify-between text-[10px] font-semibold text-slate-700 dark:text-slate-300 uppercase">
              <span>Choose Stamp or Upload Image</span>
              <button type="button" onClick={() => setActiveCreator('none')} className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {STAMP_PRESET_SPECS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`stamp-preset-${preset.id}`}
                  onClick={() => addStampPresetLayer(preset)}
                  style={{ borderColor: preset.color, color: preset.color }}
                  className="py-1.5 px-2 bg-white hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 border rounded text-[10px] font-extrabold tracking-wide transition"
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={handleUploadStampFile}
            />
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="w-full py-1.5 px-2 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 rounded text-[11px] text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5"
            >
              <Upload className="w-3 h-3 text-rose-600 dark:text-rose-400" />
              <span>Upload Custom Image (PNG/JPG/SVG)</span>
            </button>
            {uploadError && <div className="text-[10px] text-rose-600 dark:text-rose-400">{uploadError}</div>}
          </div>
        )}

        {/* Interactive Signature Pad Drawer */}
        {activeCreator === 'signature' && (
          <div
            data-testid="signature-creator-box"
            className="p-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg space-y-2"
          >
            <div className="flex items-center justify-between">
              <div className="flex bg-slate-200/80 dark:bg-slate-950 p-0.5 rounded border border-slate-300 dark:border-slate-800 text-[10px]">
                <button
                  type="button"
                  onClick={() => setSignatureMode('draw')}
                  className={`px-2 py-0.5 rounded ${
                    signatureMode === 'draw' ? 'bg-emerald-600 text-white font-semibold' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Draw Pad
                </button>
                <button
                  type="button"
                  onClick={() => setSignatureMode('type')}
                  className={`px-2 py-0.5 rounded ${
                    signatureMode === 'type' ? 'bg-emerald-600 text-white font-semibold' : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Type Name
                </button>
              </div>

              <div className="flex items-center gap-1">
                {['#0f172a', '#1d4ed8', '#b91c1c'].map((ink) => (
                  <button
                    key={ink}
                    type="button"
                    onClick={() => setSignatureInk(ink)}
                    style={{ backgroundColor: ink }}
                    className={`w-3.5 h-3.5 rounded-full border ${
                      signatureInk === ink
                        ? 'border-slate-900 dark:border-white ring-2 ring-slate-400/60 dark:ring-0 scale-110'
                        : 'border-slate-400 dark:border-slate-600'
                    }`}
                    title="Signature Ink Color"
                  />
                ))}
              </div>
            </div>

            {signatureMode === 'draw' ? (
              <div className="space-y-1.5">
                <canvas
                  ref={sigCanvasRef}
                  data-testid="signature-pad-canvas"
                  width={320}
                  height={110}
                  onPointerDown={(e) => {
                    const canvas = sigCanvasRef.current;
                    if (!canvas) return;
                    canvas.setPointerCapture(e.pointerId);
                    isDrawingSigRef.current = true;
                    const pt = getSigPoint(e);
                    lastSigPtRef.current = pt;
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                      ctx.strokeStyle = signatureInk;
                      ctx.lineWidth = 3;
                      ctx.beginPath();
                      ctx.moveTo(pt.x, pt.y);
                      ctx.lineTo(pt.x + 0.5, pt.y + 0.5);
                      ctx.stroke();
                      setHasDrawnInk(true);
                    }
                  }}
                  onPointerMove={(e) => {
                    if (!isDrawingSigRef.current || !sigCanvasRef.current || !lastSigPtRef.current) return;
                    const ctx = sigCanvasRef.current.getContext('2d');
                    if (!ctx) return;
                    const pt = getSigPoint(e);
                    ctx.strokeStyle = signatureInk;
                    ctx.beginPath();
                    ctx.moveTo(lastSigPtRef.current.x, lastSigPtRef.current.y);
                    ctx.lineTo(pt.x, pt.y);
                    ctx.stroke();
                    lastSigPtRef.current = pt;
                    setHasDrawnInk(true);
                  }}
                  onPointerUp={() => {
                    isDrawingSigRef.current = false;
                    lastSigPtRef.current = null;
                  }}
                  className="w-full h-24 bg-white rounded border border-slate-300 dark:border-slate-700 cursor-crosshair touch-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={clearSignatureCanvas}
                    className="px-2 py-1 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded text-[10px] flex items-center gap-1"
                  >
                    <Eraser className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                  <button
                    type="button"
                    data-testid="place-signature-btn"
                    disabled={!hasDrawnInk}
                    onClick={placeSignatureLayer}
                    className="flex-1 py-1 px-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded text-[11px] font-semibold flex items-center justify-center gap-1"
                  >
                    <Check className="w-3 h-3" />
                    <span>Place Signature</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <input
                  type="text"
                  data-testid="typed-signature-input"
                  value={typedSignature}
                  onChange={(e) => setTypedSignature(e.target.value)}
                  placeholder="Type full name..."
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-100 text-xs"
                />
                <div
                  style={{ color: signatureInk }}
                  className="w-full h-14 bg-white rounded border border-slate-300 dark:border-slate-700 flex items-center justify-center italic font-serif text-xl px-2 truncate"
                >
                  {typedSignature || 'Preview'}
                </div>
                <button
                  type="button"
                  data-testid="place-signature-btn"
                  disabled={!typedSignature.trim()}
                  onClick={placeSignatureLayer}
                  className="w-full py-1 px-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded text-[11px] font-semibold flex items-center justify-center gap-1"
                >
                  <Check className="w-3 h-3" />
                  <span>Place Typed Signature</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Selected Layer Inspector + Layers Stack */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-3 bg-white dark:bg-slate-950">
        {selectedLayer && (
          <div
            data-testid="selected-overlay-inspector"
            className="p-2.5 bg-slate-50 dark:bg-slate-900/90 border border-indigo-300 dark:border-indigo-500/40 rounded-lg space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                Edit Selected {selectedLayer.type}
              </span>
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">Page {selectedLayer.pageNumber}</span>
            </div>

            {selectedLayer.type === 'text' && (
              <div className="space-y-2">
                <div>
                  <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Layer Text</label>
                  <textarea
                    rows={2}
                    data-testid="overlay-text-input"
                    value={selectedLayer.text}
                    onChange={(e) =>
                      updateSelectedLayer((l) =>
                        l.type === 'text' ? { ...l, text: e.target.value } : l
                      )
                    }
                    className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1.5 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5 items-center">
                  <div>
                    <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Size (pt)</label>
                    <input
                      type="number"
                      min="8"
                      max="72"
                      value={selectedLayer.fontSizePt}
                      onChange={(e) =>
                        updateSelectedLayer((l) =>
                          l.type === 'text'
                            ? { ...l, fontSizePt: Math.max(8, Math.min(72, parseInt(e.target.value, 10) || 14)) }
                            : l
                        )
                      }
                      className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Text Color</label>
                    <input
                      type="color"
                      value={selectedLayer.color}
                      onChange={(e) =>
                        updateSelectedLayer((l) =>
                          l.type === 'text' ? { ...l, color: e.target.value } : l
                        )
                      }
                      className="w-full h-7 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded cursor-pointer"
                    />
                  </div>
                  <div className="pt-3.5">
                    <label className="flex items-center gap-1 text-[10px] text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedLayer.backgroundColor)}
                        onChange={(e) =>
                          updateSelectedLayer((l) =>
                            l.type === 'text'
                              ? {
                                  ...l,
                                  backgroundColor: e.target.checked ? '#eff6ff' : undefined,
                                  borderColor: e.target.checked ? '#3b82f6' : undefined,
                                }
                              : l
                          )
                        }
                        className="accent-blue-500"
                      />
                      <span>Badge</span>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Absolute Position (%) & Size (%) */}
            <div className="grid grid-cols-2 gap-1.5">
              <div>
                <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">X Position (%)</label>
                <input
                  type="number"
                  data-testid="overlay-pos-x"
                  min="0"
                  max="98"
                  step="1"
                  value={Math.round(selectedLayer.xNorm * 100)}
                  onChange={(e) =>
                    updateSelectedLayer((l) => ({
                      ...l,
                      xNorm: Math.max(0, Math.min(0.98, (parseFloat(e.target.value) || 0) / 100)),
                    }))
                  }
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Y Position (%)</label>
                <input
                  type="number"
                  data-testid="overlay-pos-y"
                  min="0"
                  max="98"
                  step="1"
                  value={Math.round(selectedLayer.yNorm * 100)}
                  onChange={(e) =>
                    updateSelectedLayer((l) => ({
                      ...l,
                      yNorm: Math.max(0, Math.min(0.98, (parseFloat(e.target.value) || 0) / 100)),
                    }))
                  }
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Width (%)</label>
                <input
                  type="number"
                  min="5"
                  max="95"
                  step="1"
                  value={Math.round(selectedLayer.widthNorm * 100)}
                  onChange={(e) =>
                    updateSelectedLayer((l) => ({
                      ...l,
                      widthNorm: Math.max(0.05, Math.min(0.95, (parseFloat(e.target.value) || 10) / 100)),
                    }))
                  }
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-600 dark:text-slate-400 block mb-0.5">Height (%)</label>
                <input
                  type="number"
                  min="3"
                  max="80"
                  step="1"
                  value={Math.round(selectedLayer.heightNorm * 100)}
                  onChange={(e) =>
                    updateSelectedLayer((l) => ({
                      ...l,
                      heightNorm: Math.max(0.03, Math.min(0.8, (parseFloat(e.target.value) || 6) / 100)),
                    }))
                  }
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-1 text-slate-900 dark:text-slate-200 text-xs font-mono tabular-nums"
                />
              </div>
            </div>

            {/* Rotation & Opacity */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex justify-between text-[10px] text-slate-600 dark:text-slate-400 mb-0.5">
                  <span>Rotation</span>
                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{selectedLayer.rotation}°</span>
                </div>
                <input
                  type="range"
                  min="-45"
                  max="45"
                  step="1"
                  value={selectedLayer.rotation}
                  onChange={(e) =>
                    updateSelectedLayer((l) => ({ ...l, rotation: parseInt(e.target.value, 10) }))
                  }
                  className="w-full accent-indigo-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-slate-600 dark:text-slate-400 mb-0.5">
                  <span>Opacity</span>
                  <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{Math.round(selectedLayer.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={selectedLayer.opacity}
                  onChange={(e) =>
                    updateSelectedLayer((l) => ({ ...l, opacity: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-indigo-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Layers Stack */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
            <span className="tabular-nums">Layers Stack ({overlays.length})</span>
            {overlays.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onChangeOverlays([]);
                  onSelectLayer(null);
                }}
                className="text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300"
              >
                Clear All
              </button>
            )}
          </div>

          {overlays.length === 0 ? (
            <div className="p-3 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg text-center text-slate-500 text-[11px] space-y-1">
              <p>No overlay layers added yet.</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-600">
                Add Text, Image Stamps, or Signatures above, then drag them anywhere on a PDF page.
              </p>
            </div>
          ) : (
            <div data-testid="overlay-layers-list" className="space-y-1.5">
              {[...overlays].reverse().map((layer) => {
                const isSel = selectedLayerId === layer.id;
                const title = layer.type === 'text' ? layer.text : layer.label;
                return (
                  <div
                    key={layer.id}
                    onClick={() => {
                      onSelectLayer(layer.id);
                      onSelectPage(layer.pageNumber);
                    }}
                    className={`p-2 rounded-lg border cursor-pointer flex items-center justify-between gap-2 transition ${
                      isSel
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-500/70'
                        : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {layer.type === 'text' ? (
                        <Type className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      ) : layer.type === 'stamp' ? (
                        <Stamp className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                      ) : (
                        <PenTool className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                      <span className="truncate text-[11px] font-medium text-slate-800 dark:text-slate-200">{title}</span>
                      <span className="px-1 py-0.2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded font-mono text-[9px] shrink-0">
                        P{layer.pageNumber}
                      </span>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => moveLayerOrder(layer.id, 1)}
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded"
                        title="Bring Forward"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveLayerOrder(layer.id, -1)}
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded"
                        title="Send Backward"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateLayer(layer)}
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded"
                        title="Duplicate Layer"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLayer(layer.id)}
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded"
                        title="Delete Layer"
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

      {/* Footer Bake Actions */}
      {totalBakeCount > 0 && (
        <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={isBaking}
            onClick={() => onBakeNow(false)}
            className="py-1.5 px-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-md font-semibold text-[11px] flex items-center justify-center gap-1 transition"
          >
            {isBaking ? <Loader2 className="w-3 h-3 animate-spin" /> : <FileCheck2 className="w-3 h-3" />}
            <span>Bake Layers</span>
          </button>
          <button
            type="button"
            disabled={isBaking}
            onClick={() => onBakeNow(true)}
            className="py-1.5 px-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-md font-semibold text-[11px] flex items-center justify-center gap-1 transition"
          >
            {isBaking ? <Loader2 className="w-3 h-3 animate-spin" /> : <Download className="w-3 h-3" />}
            <span>Bake &amp; Download</span>
          </button>
        </div>
      )}
    </aside>
  );
};
