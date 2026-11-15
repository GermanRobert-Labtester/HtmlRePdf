/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  X,
  Image as ImageIcon,
  Download,
  FolderArchive,
  Loader2,
  Check,
  RefreshCw,
  FileText,
  Sliders,
  CheckSquare,
  Square,
  Maximize2,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfHistoryEntry {
  fileName: string;
  pdfPath?: string;
  fileSizeBytes?: number;
  fileSizeFormatted: string;
  createdAt: string;
  downloadUrl: string;
}

export interface RenderedPageImage {
  pageNumber: number;
  dataUrl: string;
  blob: Blob;
  widthPx: number;
  heightPx: number;
  sizeBytes: number;
  fileName: string;
}

interface PdfToImagesModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string | null;
  historyList: PdfHistoryEntry[];
}

/**
 * Fast, standard-compliant in-memory ZIP archive builder (STORE method)
 * for bundling exported PNG/JPG blobs into a single downloadable .zip file.
 */
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

async function createZipFromImages(files: Array<{ name: string; blob: Blob }>): Promise<Blob> {
  const encoder = new TextEncoder();
  const entries: Array<{
    nameBytes: Uint8Array;
    data: Uint8Array;
    crc: number;
    offset: number;
  }> = [];

  let currentOffset = 0;
  const localChunks: Uint8Array[] = [];

  for (const file of files) {
    const arrayBuffer = await file.blob.arrayBuffer();
    const data = new Uint8Array(arrayBuffer);
    const nameBytes = encoder.encode(file.name);
    const fileCrc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const view = new DataView(localHeader.buffer);
    view.setUint32(0, 0x04034b50, true); // Local file header signature
    view.setUint16(4, 20, true); // Version needed to extract
    view.setUint16(6, 0, true); // General purpose bit flag
    view.setUint16(8, 0, true); // Compression method (0 = store)
    view.setUint16(10, 0, true); // Last mod file time
    view.setUint16(12, 0, true); // Last mod file date
    view.setUint32(14, fileCrc, true); // CRC-32
    view.setUint32(18, data.length, true); // Compressed size
    view.setUint32(22, data.length, true); // Uncompressed size
    view.setUint16(26, nameBytes.length, true); // File name length
    view.setUint16(28, 0, true); // Extra field length
    localHeader.set(nameBytes, 30);

    entries.push({
      nameBytes,
      data,
      crc: fileCrc,
      offset: currentOffset,
    });

    localChunks.push(localHeader, data);
    currentOffset += localHeader.length + data.length;
  }

  const centralChunks: Uint8Array[] = [];
  let centralSize = 0;

  for (const entry of entries) {
    const centralHeader = new Uint8Array(46 + entry.nameBytes.length);
    const view = new DataView(centralHeader.buffer);
    view.setUint32(0, 0x02014b50, true); // Central directory file header signature
    view.setUint16(4, 20, true); // Version made by
    view.setUint16(6, 20, true); // Version needed to extract
    view.setUint16(8, 0, true); // General purpose bit flag
    view.setUint16(10, 0, true); // Compression method
    view.setUint16(12, 0, true); // Last mod time
    view.setUint16(14, 0, true); // Last mod date
    view.setUint32(16, entry.crc, true); // CRC-32
    view.setUint32(20, entry.data.length, true); // Compressed size
    view.setUint32(24, entry.data.length, true); // Uncompressed size
    view.setUint16(28, entry.nameBytes.length, true); // File name length
    view.setUint16(30, 0, true); // Extra field length
    view.setUint16(32, 0, true); // File comment length
    view.setUint16(34, 0, true); // Disk number start
    view.setUint16(36, 0, true); // Internal file attributes
    view.setUint32(38, 0, true); // External file attributes
    view.setUint32(42, entry.offset, true); // Relative offset of local header
    centralHeader.set(entry.nameBytes, 46);

    centralChunks.push(centralHeader);
    centralSize += centralHeader.length;
  }

  const endRecord = new Uint8Array(22);
  const endView = new DataView(endRecord.buffer);
  endView.setUint32(0, 0x06054b50, true); // End of central directory signature
  endView.setUint16(4, 0, true); // Number of this disk
  endView.setUint16(6, 0, true); // Disk where central directory starts
  endView.setUint16(8, entries.length, true); // Number of central directory records on this disk
  endView.setUint16(10, entries.length, true); // Total number of central directory records
  endView.setUint32(12, centralSize, true); // Size of central directory
  endView.setUint32(16, currentOffset, true); // Offset of start of central directory
  endView.setUint16(20, 0, true); // Comment length

  return new Blob([...localChunks, ...centralChunks, endRecord] as unknown as BlobPart[], {
    type: 'application/zip',
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export const PdfToImagesModal: React.FC<PdfToImagesModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
}) => {
  const [selectedPdf, setSelectedPdf] = useState<string>('');
  const [format, setFormat] = useState<'png' | 'jpg'>('png');
  const [scale, setScale] = useState<number>(2); // 1x = 72dpi, 2x = 144dpi, 3x = 216dpi, 4x = 288dpi
  const [jpgQuality, setJpgQuality] = useState<number>(92);
  const [renderedImages, setRenderedImages] = useState<RenderedPageImage[]>([]);
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [renderProgress, setRenderProgress] = useState<{ current: number; total: number }>({
    current: 0,
    total: 0,
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [previewImage, setPreviewImage] = useState<RenderedPageImage | null>(null);
  const [downloadedNotice, setDownloadedNotice] = useState<string | null>(null);

  const renderAbortRef = useRef<number>(0);

  // Sync initial file selection when modal opens
  useEffect(() => {
    if (!isOpen) return;
    if (initialFileName) {
      setSelectedPdf(initialFileName);
    } else if (!selectedPdf && historyList.length > 0) {
      setSelectedPdf(historyList[0].fileName);
    }
  }, [isOpen, initialFileName, historyList]);

  // Automatically render pages when PDF, format, scale, or quality changes while open
  useEffect(() => {
    if (!isOpen || !selectedPdf) return;
    renderPdfPagesToImages(selectedPdf, format, scale, jpgQuality);
  }, [isOpen, selectedPdf, format, scale, jpgQuality]);

  const renderPdfPagesToImages = async (
    pdfFileName: string,
    imgFormat: 'png' | 'jpg',
    dpiScale: number,
    qualityPct: number
  ) => {
    const taskId = ++renderAbortRef.current;
    setIsRendering(true);
    setErrorMsg(null);
    setDownloadedNotice(null);

    try {
      const response = await fetch(`/api/output/${encodeURIComponent(pdfFileName)}`);
      if (!response.ok) {
        throw new Error(`Could not load PDF "${pdfFileName}"`);
      }
      const arrayBuf = await response.arrayBuffer();
      if (taskId !== renderAbortRef.current) return;

      const loadingTask = pdfjsLib.getDocument({ data: arrayBuf });
      const pdfDoc = await loadingTask.promise;
      if (taskId !== renderAbortRef.current) return;

      const numPages = pdfDoc.numPages;
      setRenderProgress({ current: 0, total: numPages });

      const baseSlug = pdfFileName.replace(/\.pdf$/i, '');
      const mimeType = imgFormat === 'png' ? 'image/png' : 'image/jpeg';
      const qualityArg = imgFormat === 'jpg' ? Math.max(0.1, Math.min(1, qualityPct / 100)) : undefined;

      const results: RenderedPageImage[] = [];

      for (let pageNum = 1; pageNum <= numPages; pageNum++) {
        if (taskId !== renderAbortRef.current) return;
        setRenderProgress({ current: pageNum, total: numPages });

        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale: dpiScale });

        const canvas = document.createElement('canvas');
        const widthPx = Math.max(1, Math.floor(viewport.width));
        const heightPx = Math.max(1, Math.floor(viewport.height));
        canvas.width = widthPx;
        canvas.height = heightPx;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Canvas 2D context unavailable');
        }

        // White background for clean export (especially important for JPEG)
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, widthPx, heightPx);

        await page.render({
          canvasContext: ctx,
          viewport,
          canvas,
        } as any).promise;

        const dataUrl = canvas.toDataURL(mimeType, qualityArg);
        const blob: Blob = await new Promise((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Failed to encode image blob'))),
            mimeType,
            qualityArg
          );
        });

        const paddedPage = String(pageNum).padStart(numPages >= 10 ? 2 : 1, '0');
        const outName = `${baseSlug}_page_${paddedPage}.${imgFormat}`;

        results.push({
          pageNumber: pageNum,
          dataUrl,
          blob,
          widthPx,
          heightPx,
          sizeBytes: blob.size,
          fileName: outName,
        });
      }

      if (taskId !== renderAbortRef.current) return;
      setRenderedImages(results);
      setSelectedPages(new Set(results.map((r) => r.pageNumber)));
    } catch (err: any) {
      if (taskId !== renderAbortRef.current) return;
      console.error('[PdfToImages] Render error:', err);
      setErrorMsg(err?.message || 'Failed to render PDF pages to images.');
    } finally {
      if (taskId === renderAbortRef.current) {
        setIsRendering(false);
      }
    }
  };

  const togglePageSelection = (pageNumber: number) => {
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (next.has(pageNumber)) {
        next.delete(pageNumber);
      } else {
        next.add(pageNumber);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedPages.size === renderedImages.length) {
      setSelectedPages(new Set());
    } else {
      setSelectedPages(new Set(renderedImages.map((img) => img.pageNumber)));
    }
  };

  const downloadSingleImage = (img: RenderedPageImage) => {
    const url = URL.createObjectURL(img.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = img.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    setDownloadedNotice(`Downloaded ${img.fileName}`);
  };

  const handleDownloadZip = async () => {
    const activeImages = renderedImages.filter((img) => selectedPages.has(img.pageNumber));
    if (activeImages.length === 0) return;

    setIsZipping(true);
    setErrorMsg(null);
    try {
      const zipBlob = await createZipFromImages(
        activeImages.map((img) => ({
          name: img.fileName,
          blob: img.blob,
        }))
      );
      const baseSlug = selectedPdf.replace(/\.pdf$/i, '');
      const zipName = `${baseSlug}_${format.toUpperCase()}_${scale}x.zip`;
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = zipName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setDownloadedNotice(
        `Exported ${activeImages.length} ${format.toUpperCase()} image${activeImages.length === 1 ? '' : 's'} as ${zipName}`
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to bundle ZIP archive');
    } finally {
      setIsZipping(false);
    }
  };

  const totalSelectedBytes = useMemo(() => {
    return renderedImages
      .filter((img) => selectedPages.has(img.pageNumber))
      .reduce((acc, item) => acc + item.sizeBytes, 0);
  }, [renderedImages, selectedPages]);

  if (!isOpen) return null;

  const dpiLabel = scale * 72;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-to-images-title"
      data-testid="pdf-to-images-modal"
      className="fixed inset-0 z-50 bg-slate-900/50 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="pdf-to-images-title" className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Convert PDF Pages to High-Resolution Images
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  · {format.toUpperCase()} · {dpiLabel} DPI ({scale}x)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Rasterize every page of your generated PDF into crisp PNG or JPG assets for presentations, social cards, or archival
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="close-pdf-to-images-modal"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Control Toolbar */}
        <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          {/* Source PDF Selector */}
          <div className="md:col-span-4">
            <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
              Source PDF Document
            </label>
            <div className="relative">
              <FileText className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
              <select
                data-testid="pdf-to-images-source-select"
                value={selectedPdf}
                onChange={(e) => setSelectedPdf(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-200 focus:outline-none focus:border-amber-500"
              >
                {historyList.map((item) => (
                  <option key={item.fileName} value={item.fileName}>
                    {item.fileName} ({item.fileSizeFormatted})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Image Format Selector (PNG vs JPG) */}
          <div className="md:col-span-3">
            <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
              Image Format
            </label>
            <div className="grid grid-cols-2 gap-1 bg-slate-200/70 dark:bg-slate-900 p-1 rounded-lg border border-slate-300 dark:border-slate-800">
              <button
                type="button"
                data-testid="pdf-to-images-format-png"
                onClick={() => setFormat('png')}
                className={`py-1 px-2.5 rounded-md text-xs font-semibold transition ${
                  format === 'png'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                PNG (Lossless)
              </button>
              <button
                type="button"
                data-testid="pdf-to-images-format-jpg"
                onClick={() => setFormat('jpg')}
                className={`py-1 px-2.5 rounded-md text-xs font-semibold transition ${
                  format === 'jpg'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                JPG (Compact)
              </button>
            </div>
          </div>

          {/* Resolution / Scale Selector */}
          <div className="md:col-span-3">
            <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 block mb-1">
              Resolution Scale (DPI)
            </label>
            <div className="grid grid-cols-4 gap-1 bg-slate-200/70 dark:bg-slate-900 p-1 rounded-lg border border-slate-300 dark:border-slate-800">
              {[
                { val: 1, label: '1x', title: '72 DPI Standard' },
                { val: 2, label: '2x', title: '144 DPI High-Res' },
                { val: 3, label: '3x', title: '216 DPI Print' },
                { val: 4, label: '4x', title: '288 DPI Ultra HD' },
              ].map((s) => (
                <button
                  key={s.val}
                  type="button"
                  data-testid={`pdf-to-images-scale-${s.val}x`}
                  onClick={() => setScale(s.val)}
                  title={s.title}
                  className={`py-1 px-1.5 rounded-md text-xs font-semibold transition ${
                    scale === s.val
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quality Slider (for JPG) or Re-render button */}
          <div className="md:col-span-2">
            {format === 'jpg' ? (
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-1">
                  <span>JPG Quality</span>
                  <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400 font-semibold">{jpgQuality}%</span>
                </div>
                <input
                  type="range"
                  min={60}
                  max={100}
                  step={2}
                  value={jpgQuality}
                  onChange={(e) => setJpgQuality(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>
            ) : (
              <button
                type="button"
                disabled={isRendering || !selectedPdf}
                onClick={() => renderPdfPagesToImages(selectedPdf, format, scale, jpgQuality)}
                className="w-full py-1.5 px-3 bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-50 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRendering ? 'animate-spin text-amber-500 dark:text-amber-400' : ''}`} />
                <span>Re-render</span>
              </button>
            )}
          </div>
        </div>

        {/* Sub-bar: Selection stats & bulk actions */}
        <div className="px-5 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSelectAll}
              disabled={renderedImages.length === 0}
              className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white font-medium disabled:opacity-40"
            >
              {selectedPages.size === renderedImages.length && renderedImages.length > 0 ? (
                <CheckSquare className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              ) : (
                <Square className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              )}
              <span>
                {selectedPages.size === renderedImages.length
                  ? 'Deselect All'
                  : 'Select All Pages'}
              </span>
            </button>

            <span className="text-slate-300 dark:text-slate-600">·</span>

            <span className="text-slate-600 dark:text-slate-400 tabular-nums" data-testid="pdf-to-images-summary">
              {selectedPages.size} of {renderedImages.length} page{renderedImages.length === 1 ? '' : 's'} selected
              {totalSelectedBytes > 0 && ` · Total ${formatBytes(totalSelectedBytes)}`}
            </span>
          </div>

          {downloadedNotice && (
            <div
              data-testid="pdf-to-images-notice"
              className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{downloadedNotice}</span>
            </div>
          )}
        </div>

        {/* Main Gallery Area */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-100 dark:bg-slate-950/60">
          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {isRendering ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-200">
                  Rendering High-Resolution {format.toUpperCase()} Pages...
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                  Page {renderProgress.current} of {renderProgress.total || '?'} · {dpiLabel} DPI
                </div>
              </div>
              {renderProgress.total > 0 && (
                <div className="w-64 bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-500 h-full transition-all duration-150"
                    style={{
                      width: `${Math.round((renderProgress.current / renderProgress.total) * 100)}%`,
                    }}
                  />
                </div>
              )}
            </div>
          ) : renderedImages.length === 0 ? (
            <div className="py-16 text-center text-slate-500 text-xs">
              Select a generated PDF above to render high-resolution page images.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {renderedImages.map((img) => {
                const isSelected = selectedPages.has(img.pageNumber);
                return (
                  <div
                    key={img.pageNumber}
                    data-testid={`rendered-image-card-${img.pageNumber}`}
                    className={`group rounded-xl border transition overflow-hidden flex flex-col bg-white dark:bg-slate-900 ${
                      isSelected
                        ? 'border-amber-500 dark:border-amber-500/60 shadow-lg shadow-amber-500/10 dark:shadow-amber-950/20'
                        : 'border-slate-200 dark:border-slate-800 opacity-80 hover:opacity-100'
                    }`}
                  >
                    {/* Card Top Bar */}
                    <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs bg-slate-50 dark:bg-slate-950/50">
                      <button
                        type="button"
                        onClick={() => togglePageSelection(img.pageNumber)}
                        className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-200 hover:text-amber-600 dark:hover:text-amber-400"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                        )}
                        <span>Page {img.pageNumber}</span>
                      </button>

                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {img.widthPx}×{img.heightPx}px · {formatBytes(img.sizeBytes)}
                      </div>
                    </div>

                    {/* Thumbnail Preview */}
                    <div className="relative bg-slate-100 dark:bg-slate-950 p-3 flex items-center justify-center h-56 overflow-hidden">
                      <img
                        src={img.dataUrl}
                        alt={`Page ${img.pageNumber}`}
                        className="max-h-full max-w-full object-contain rounded shadow-md border border-slate-200 dark:border-slate-800 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setPreviewImage(img)}
                        className="opacity-0 group-hover:opacity-100 transition absolute top-2 right-2 p-1.5 rounded-lg bg-white/95 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white border border-slate-300 dark:border-slate-700 shadow"
                        title="Inspect full resolution"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Card Footer with File Name & Download Button */}
                    <div className="px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-white dark:bg-slate-900">
                      <span
                        className="text-[11px] font-mono text-slate-600 dark:text-slate-400 truncate"
                        title={img.fileName}
                      >
                        {img.fileName}
                      </span>

                      <button
                        type="button"
                        data-testid={`download-page-image-${img.pageNumber}`}
                        onClick={() => downloadSingleImage(img)}
                        className="px-2.5 py-1 rounded-md bg-amber-100 hover:bg-amber-200 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 text-xs font-semibold flex items-center gap-1 shrink-0 transition"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{format.toUpperCase()}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600 dark:text-slate-400">
            Rendered client-side via PDF.js vector rasterizer at {dpiLabel} DPI ({scale}x scale)
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-300 text-xs font-medium transition"
            >
              Close
            </button>

            <button
              type="button"
              data-testid="download-all-images-zip-btn"
              disabled={isRendering || isZipping || selectedPages.size === 0}
              onClick={handleDownloadZip}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition"
            >
              {isZipping ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FolderArchive className="w-4 h-4" />
              )}
              <span>
                Download {selectedPages.size === renderedImages.length ? 'All' : selectedPages.size} as ZIP (.zip)
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox Inspector */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/75 dark:bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="max-w-4xl w-full max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-900">
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-200 tabular-nums">
                Page {previewImage.pageNumber} · {previewImage.fileName} ({previewImage.widthPx}×{previewImage.heightPx}px)
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadSingleImage(previewImage)}
                  className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-slate-100 dark:bg-slate-950 flex items-center justify-center">
              <img
                src={previewImage.dataUrl}
                alt={previewImage.fileName}
                className="max-w-full max-h-[75vh] object-contain shadow-xl border border-slate-300 dark:border-slate-800 bg-white"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
