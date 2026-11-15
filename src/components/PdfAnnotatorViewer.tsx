/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  Highlighter,
  StickyNote,
  MousePointer,
  Trash2,
  Download,
  CheckCircle2,
  Loader2,
  ZoomIn,
  ZoomOut,
  MessageSquare,
  ListChecks,
  X,
  FileCheck2,
  Eye,
  AlertCircle,
  Layers,
  Crop,
  RotateCcw,
  Search,
  ChevronUp,
  ChevronDown,
  Heading,
  Wand2,
  FileOutput,
  Undo2,
  Redo2,
  Columns2,
  Square,
  Maximize2,
  Scan,
  Copy,
  FileCode2,
  FormInput,
  LayoutGrid,
  ShieldAlert,
  Minimize2,
  Save,
  RotateCw,
} from 'lucide-react';
import { OverlayEditorPanel, OverlayLayerItem } from './OverlayEditorPanel';
import type { StudioToolResult } from './studioToolsShared';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface NormalizedAnnotationRect {
  xNorm: number;
  yNorm: number;
  widthNorm: number;
  heightNorm: number;
}

export interface StickyNoteItem {
  id: string;
  type: 'sticky-note';
  pageNumber: number;
  xNorm: number;
  yNorm: number;
  text: string;
  author: string;
  color: string;
  createdAt: string;
}

export interface HighlightItem {
  id: string;
  type: 'highlight';
  pageNumber: number;
  rects: NormalizedAnnotationRect[];
  color: string;
  opacity: number;
  quotedText: string;
  comment: string;
  author: string;
  createdAt: string;
}

export type PdfAnnotationItem = StickyNoteItem | HighlightItem;

export type AnnotationTool = 'select' | 'highlight' | 'sticky-note' | 'crop';

export const ANNOTATION_COLORS = [
  { id: 'yellow', label: 'Amber Yellow', hex: '#fde047', bgClass: 'bg-yellow-300' },
  { id: 'green', label: 'Mint Green', hex: '#86efac', bgClass: 'bg-emerald-300' },
  { id: 'blue', label: 'Sky Blue', hex: '#7dd3fc', bgClass: 'bg-sky-300' },
  { id: 'pink', label: 'Rose Pink', hex: '#fda4af', bgClass: 'bg-rose-300' },
] as const;

interface TextSpanBox {
  id: string;
  str: string;
  leftPct: number;
  topPct: number;
  widthPct: number;
  heightPct: number;
  fontSizePx: number;
}

interface PageRenderMeta {
  pageNumber: number;
  width: number;
  height: number;
  ptWidth: number;
  ptHeight: number;
  textSpans: TextSpanBox[];
  bakedAnnots: Array<{
    id: string;
    subtype: string;
    contents: string;
    author: string;
    xPct: number;
    yPct: number;
    wPct: number;
    hPct: number;
  }>;
}

interface DragState {
  pageNumber: number;
  startX: number;
  startY: number;
  currX: number;
  currY: number;
}

interface PendingSelectionAction {
  pageNumber: number;
  rects: NormalizedAnnotationRect[];
  quotedText: string;
  anchorXNorm: number;
  anchorYNorm: number;
}

export interface DocumentHeadingSummary {
  index: number;
  level: number;
  text: string;
  isSkipped: boolean;
  isEmpty: boolean;
  isDuplicateH1: boolean;
  isMissingH1: boolean;
  hasIssue: boolean;
  smartTargetLevel: number;
}

interface PdfAnnotatorViewerProps {
  fileName: string;
  totalPages: number;
  selectedPageNumber: number;
  onSelectPage: (pageNumber: number) => void;
  searchKeyword?: string;
  onChangeSearchKeyword?: (keyword: string) => void;
  activeSearchMatchIndex?: number;
  onChangeActiveSearchMatchIndex?: (index: number) => void;
  annotations: PdfAnnotationItem[];
  onChangeAnnotations: React.Dispatch<React.SetStateAction<PdfAnnotationItem[]>>;
  overlays: OverlayLayerItem[];
  onChangeOverlays: React.Dispatch<React.SetStateAction<OverlayLayerItem[]>>;
  onBakeAnnotations: (triggerDownload: boolean) => Promise<void>;
  isBaking: boolean;
  bakedNotice?: {
    fileName: string;
    annotationCount: number;
    stickyNoteCount: number;
    highlightCount: number;
    overlayCount?: number;
  } | null;
  onDismissBakedNotice?: () => void;
  defaultAuthor?: string;
  viewMode: 'interactive' | 'native';
  onChangeViewMode: (mode: 'interactive' | 'native') => void;
  onApplyCrop?: (crop: {
    pageNumber: number;
    xNorm: number;
    yNorm: number;
    widthNorm: number;
    heightNorm: number;
    applyToAll: boolean;
  }) => Promise<void>;
  isCropping?: boolean;
  cropNotice?: {
    fileName: string;
    scopeLabel: string;
    croppedPagesCount: number;
  } | null;
  onDismissCropNotice?: () => void;
  documentHeadings?: DocumentHeadingSummary[];
  selectedHeadingIndex?: number;
  onSelectHeadingIndex?: (index: number) => void;
  smartHeadingTargetLevel?: number;
  onChangeSmartHeadingTargetLevel?: (level: number) => void;
  onSmartHeadingFix?: (headingIndex?: number, targetLevel?: number) => void | Promise<void>;
  isFixingHeading?: boolean;
  canEditHeadings?: boolean;
  headingFixNotice?: {
    text: string;
    fromLevel: number;
    toLevel: number;
    refreshedPdf: boolean;
  } | null;
  onDismissHeadingFixNotice?: () => void;
  onOpenExtractModal?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  spreadMode?: 'single' | 'spread';
  onChangeSpreadMode?: (mode: 'single' | 'spread') => void;
  zoomPreset?: 'custom' | 'fit-width' | 'fit-page';
  onChangeZoomPreset?: (preset: 'custom' | 'fit-width' | 'fit-page') => void;
  isSplitView?: boolean;
  onToggleSplitView?: () => void;
  onCopyPageContent?: (format: 'text' | 'markdown') => void;
  onRefreshFromServerResult?: (result: StudioToolResult, toastTitle?: string, preservePageNumber?: number) => void;
  onOpenOrganizerModal?: () => void;
  isZenMode?: boolean;
  onToggleZenMode?: () => void;
  recentFiles?: Array<{ fileName: string; pages?: number }>;
  onSelectRecentFile?: (fileName: string) => void;
}

interface AcroFormFieldWidget {
  name: string;
  fieldType: 'text' | 'checkbox' | 'dropdown' | 'optionlist' | 'radio';
  value: string | boolean | string[];
  options?: string[];
  readOnly: boolean;
  pageNumber: number;
  xNorm: number;
  yNorm: number;
  widthNorm: number;
  heightNorm: number;
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function mergeLineRects(rects: NormalizedAnnotationRect[]): NormalizedAnnotationRect[] {
  if (rects.length <= 1) return rects;
  const sorted = [...rects].sort((a, b) => a.yNorm - b.yNorm || a.xNorm - b.xNorm);
  const merged: NormalizedAnnotationRect[] = [];

  for (const r of sorted) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      Math.abs(prev.yNorm - r.yNorm) < 0.008 &&
      Math.abs(prev.heightNorm - r.heightNorm) < 0.01 &&
      r.xNorm <= prev.xNorm + prev.widthNorm + 0.012
    ) {
      const right = Math.max(prev.xNorm + prev.widthNorm, r.xNorm + r.widthNorm);
      const bottom = Math.max(prev.yNorm + prev.heightNorm, r.yNorm + r.heightNorm);
      prev.xNorm = Math.min(prev.xNorm, r.xNorm);
      prev.yNorm = Math.min(prev.yNorm, r.yNorm);
      prev.widthNorm = right - prev.xNorm;
      prev.heightNorm = bottom - prev.yNorm;
    } else {
      merged.push({ ...r });
    }
  }
  return merged;
}

export const PdfAnnotatorViewer: React.FC<PdfAnnotatorViewerProps> = ({
  fileName,
  totalPages,
  selectedPageNumber,
  onSelectPage,
  searchKeyword,
  onChangeSearchKeyword,
  activeSearchMatchIndex,
  onChangeActiveSearchMatchIndex,
  annotations,
  onChangeAnnotations,
  overlays,
  onChangeOverlays,
  onBakeAnnotations,
  isBaking,
  bakedNotice,
  onDismissBakedNotice,
  defaultAuthor = 'Reviewer',
  viewMode,
  onChangeViewMode,
  onApplyCrop,
  isCropping = false,
  cropNotice,
  onDismissCropNotice,
  documentHeadings = [],
  selectedHeadingIndex = 0,
  onSelectHeadingIndex,
  smartHeadingTargetLevel,
  onChangeSmartHeadingTargetLevel,
  onSmartHeadingFix,
  isFixingHeading = false,
  canEditHeadings = true,
  headingFixNotice,
  onDismissHeadingFixNotice,
  onOpenExtractModal,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  spreadMode: externalSpreadMode,
  onChangeSpreadMode,
  zoomPreset: externalZoomPreset,
  onChangeZoomPreset,
  isSplitView,
  onToggleSplitView,
  onCopyPageContent,
  onRefreshFromServerResult,
  onOpenOrganizerModal,
  isZenMode,
  onToggleZenMode,
  recentFiles = [],
  onSelectRecentFile,
}) => {
  const [activeTool, setActiveTool] = useState<AnnotationTool>('select');
  const [activeColor, setActiveColor] = useState<string>(ANNOTATION_COLORS[0].hex);
  const [zoom, setZoom] = useState<number>(1.0);
  const [localSpreadMode, setLocalSpreadMode] = useState<'single' | 'spread'>('single');
  const [localZoomPreset, setLocalZoomPreset] = useState<'custom' | 'fit-width' | 'fit-page'>('custom');
  const [containerSize, setContainerSize] = useState<{ width: number; height: number }>({
    width: 900,
    height: 760,
  });

  const spreadMode = externalSpreadMode ?? localSpreadMode;
  const setSpreadMode = (mode: 'single' | 'spread') => {
    setLocalSpreadMode(mode);
    onChangeSpreadMode?.(mode);
  };
  const zoomPreset = externalZoomPreset ?? localZoomPreset;
  const setZoomPreset = (preset: 'custom' | 'fit-width' | 'fit-page') => {
    setLocalZoomPreset(preset);
    onChangeZoomPreset?.(preset);
  };

  const [showListPanel, setShowListPanel] = useState<boolean>(false);
  const [showOverlayEditor, setShowOverlayEditor] = useState<boolean>(false);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);
  const [openStickyId, setOpenStickyId] = useState<string | null>(null);
  const [openBakedAnnotId, setOpenBakedAnnotId] = useState<string | null>(null);
  const [pendingSelection, setPendingSelection] = useState<PendingSelectionAction | null>(null);
  const [localSearchKeyword, setLocalSearchKeyword] = useState<string>('');
  const [localMatchIndex, setLocalMatchIndex] = useState<number>(0);
  const [pendingCrop, setPendingCrop] = useState<{
    pageNumber: number;
    xNorm: number;
    yNorm: number;
    widthNorm: number;
    heightNorm: number;
  } | null>(null);

  const [loadingDoc, setLoadingDoc] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [renderedPages, setRenderedPages] = useState<number>(0);
  const [pageMetas, setPageMetas] = useState<Record<number, PageRenderMeta>>({});
  const [basePageDims, setBasePageDims] = useState<{ ptWidth: number; ptHeight: number } | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  // Interactive AcroForm Filling Mode state
  const [fillFormMode, setFillFormMode] = useState<boolean>(false);
  const [formWidgets, setFormWidgets] = useState<AcroFormFieldWidget[]>([]);
  const [formValues, setFormValues] = useState<Record<string, string | boolean | string[]>>({});
  const [loadingFormFields, setLoadingFormFields] = useState<boolean>(false);
  const [savingFormFields, setSavingFormFields] = useState<boolean>(false);
  const [formErrorMsg, setFormErrorMsg] = useState<string | null>(null);
  const [quickRedacting, setQuickRedacting] = useState<boolean>(false);
  const [isRotatingPage, setIsRotatingPage] = useState<boolean>(false);

  // Interactive Magnifier Loupe (400%-800%) state
  const [loupeEnabled, setLoupeEnabled] = useState<boolean>(false);
  const [loupeScale, setLoupeScale] = useState<4 | 8>(4);
  const [loupeState, setLoupeState] = useState<{
    pageNumber: number;
    xNorm: number;
    yNorm: number;
    previewDataUrl?: string;
  } | null>(null);

  // Side-by-Side Dual-PDF Synchronized Reader state
  const [dualPdfOpen, setDualPdfOpen] = useState<boolean>(false);
  const [dualPdfFileName, setDualPdfFileName] = useState<string>('');
  const [dualSyncScroll, setDualSyncScroll] = useState<boolean>(true);
  const [dualPages, setDualPages] = useState<Array<{ pageNumber: number; width: number; height: number }>>([]);
  const [dualLoading, setDualLoading] = useState<boolean>(false);
  const dualScrollContainerRef = useRef<HTMLDivElement | null>(null);
  const dualCanvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});
  const isSyncingScrollRef = useRef<boolean>(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pageContainerRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const canvasRefs = useRef<Record<number, HTMLCanvasElement | null>>({});
  const textLayerRefs = useRef<Record<number, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!dualPdfFileName) {
      const alt = recentFiles?.find((r) => r.fileName !== fileName)?.fileName || fileName;
      if (alt) setDualPdfFileName(alt);
    }
  }, [fileName, recentFiles, dualPdfFileName]);

  const draggingNoteRef = useRef<{
    id: string;
    pageNumber: number;
    moved: boolean;
    startClientX: number;
    startClientY: number;
  } | null>(null);
  const draggingOverlayRef = useRef<{
    id: string;
    pageNumber: number;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    widthNorm: number;
    heightNorm: number;
  } | null>(null);
  const resizingOverlayRef = useRef<{
    id: string;
    pageNumber: number;
    startClientX: number;
    startClientY: number;
    xNorm: number;
    yNorm: number;
    origW: number;
    origH: number;
  } | null>(null);
  const cropAdjustRef = useRef<{
    mode: 'move' | 'nw' | 'ne' | 'sw' | 'se';
    pageNumber: number;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);
  const cropDrawRef = useRef<DragState | null>(null);
  const prevScrolledPageRef = useRef<number>(selectedPageNumber);
  const activeMatchElRef = useRef<HTMLDivElement | null>(null);
  const prevScrolledMatchIdRef = useRef<string | null>(null);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cr = entry.contentRect;
        if (cr.width > 100 && cr.height > 100) {
          setContainerSize({ width: Math.round(cr.width), height: Math.round(cr.height) });
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [viewMode]);

  useEffect(() => {
    setPendingCrop(null);
    setDragState(null);
    setBasePageDims(null);
    setFormErrorMsg(null);
  }, [fileName]);

  useEffect(() => {
    if (!fillFormMode || !fileName) return;
    let active = true;
    const loadWidgets = async () => {
      setLoadingFormFields(true);
      setFormErrorMsg(null);
      try {
        const res = await fetch(`/api/acroform-values/${encodeURIComponent(fileName)}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Failed to read PDF form fields');
        if (!active) return;
        const fields: AcroFormFieldWidget[] = Array.isArray(data.fields) ? data.fields : [];
        setFormWidgets(fields);
        const nextVals: Record<string, string | boolean | string[]> = {};
        for (const f of fields) {
          nextVals[f.name] = f.value;
        }
        setFormValues(nextVals);
      } catch (err: any) {
        if (active) setFormErrorMsg(err?.message || 'Unable to inspect form fields');
      } finally {
        if (active) setLoadingFormFields(false);
      }
    };
    loadWidgets();
    return () => {
      active = false;
    };
  }, [fillFormMode, fileName]);

  const handleSaveFilledForm = async (flatten: boolean) => {
    if (!fileName || savingFormFields) return;
    setSavingFormFields(true);
    setFormErrorMsg(null);
    try {
      const res = await fetch('/api/fill-acroform', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName,
          values: formValues,
          flatten,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to save filled AcroForm PDF');
      if (flatten) setFillFormMode(false);
      onRefreshFromServerResult?.(
        data as StudioToolResult,
        flatten ? 'AcroForm Flattened & Saved' : 'Filled Form Values Saved'
      );
    } catch (err: any) {
      setFormErrorMsg(err?.message || 'Failed to save form values');
    } finally {
      setSavingFormFields(false);
    }
  };

  const handleQuickRotateCurrentPage = async () => {
    if (!fileName || isRotatingPage) return;
    setIsRotatingPage(true);
    try {
      const res = await fetch('/api/rotate-optimize-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName,
          rotations: { [selectedPageNumber]: 90 },
          preset: 'lossless',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to rotate current page');
      onRefreshFromServerResult?.(
        data as StudioToolResult,
        `Rotated Page ${selectedPageNumber} 90° Clockwise`,
        selectedPageNumber
      );
    } catch (err: any) {
      setLoadError(err?.message || 'Failed to rotate page');
    } finally {
      setIsRotatingPage(false);
    }
  };

  const handleQuickRedactSelection = async (sel: PendingSelectionAction) => {
    if (!fileName || quickRedacting) return;
    setQuickRedacting(true);
    try {
      const boxes = sel.rects.map((r, i) => ({
        id: `qred-${Date.now()}-${i}`,
        pageNumber: sel.pageNumber,
        x: r.xNorm,
        y: r.yNorm,
        width: r.widthNorm,
        height: r.heightNorm,
        matchedText: sel.quotedText,
      }));
      const res = await fetch('/api/redact-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName,
          boxes,
          permanentBurnIn: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Quick redaction failed');
      setPendingSelection(null);
      window.getSelection()?.removeAllRanges();
      onRefreshFromServerResult?.(data as StudioToolResult, 'Burned Selection Redaction');
    } catch (err: any) {
      setLoadError(err?.message || 'Quick redaction failed');
    } finally {
      setQuickRedacting(false);
    }
  };

  // Compute dynamic zoom from Fit Width / Fit Page preset when active
  const effectiveZoom = useMemo(() => {
    if (zoomPreset === 'custom' || !basePageDims) return zoom;
    const rawW = Math.max(basePageDims.ptWidth, 1);
    const rawH = Math.max(basePageDims.ptHeight, 1);
    const baseFitScale = Math.min(1.45, Math.max(0.75, 760 / rawW));
    const baseCssW = rawW * baseFitScale;
    const baseCssH = rawH * baseFitScale;

    if (zoomPreset === 'fit-width') {
      const availW = Math.max(260, containerSize.width - (spreadMode === 'spread' ? 88 : 64));
      const targetPerPageW = spreadMode === 'spread' ? availW / 2 : availW;
      return clamp(+(targetPerPageW / baseCssW).toFixed(2), 0.45, 2.0);
    }
    if (zoomPreset === 'fit-page') {
      const availW = Math.max(260, containerSize.width - (spreadMode === 'spread' ? 88 : 64));
      const availH = Math.max(260, containerSize.height - 84);
      const targetPerPageW = spreadMode === 'spread' ? availW / 2 : availW;
      const scaleW = targetPerPageW / baseCssW;
      const scaleH = availH / baseCssH;
      return clamp(+Math.min(scaleW, scaleH).toFixed(2), 0.45, 2.0);
    }
    return zoom;
  }, [zoom, zoomPreset, containerSize, spreadMode, basePageDims]);

  useEffect(() => {
    if (!dualPdfOpen || !dualPdfFileName) return;
    let cancelled = false;
    setDualLoading(true);
    (async () => {
      try {
        const res = await fetch(`/api/output/${encodeURIComponent(dualPdfFileName)}`);
        if (!res.ok) throw new Error('Failed to load secondary PDF');
        const arr = await res.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: arr }).promise;
        if (cancelled) return;
        const pageList: Array<{ pageNumber: number; width: number; height: number }> = [];
        for (let p = 1; p <= doc.numPages; p++) {
          const page = await doc.getPage(p);
          const vp = page.getViewport({ scale: Math.max(0.5, Math.min(2.2, effectiveZoom)) });
          pageList.push({ pageNumber: p, width: vp.width, height: vp.height });
        }
        if (cancelled) return;
        setDualPages(pageList);
        setDualLoading(false);
        setTimeout(async () => {
          for (let p = 1; p <= doc.numPages; p++) {
            if (cancelled) return;
            const canvas = dualCanvasRefs.current[p];
            if (!canvas) continue;
            const page = await doc.getPage(p);
            const vp = page.getViewport({ scale: Math.max(0.5, Math.min(2.2, effectiveZoom)) });
            const ctx = canvas.getContext('2d');
            if (!ctx) continue;
            canvas.width = vp.width;
            canvas.height = vp.height;
            await page.render({ canvas, viewport: vp }).promise;
          }
        }, 30);
      } catch {
        if (!cancelled) setDualLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dualPdfOpen, dualPdfFileName, effectiveZoom]);

  // Render PDF pages via pdfjs-dist when fileName, effectiveZoom, or viewMode changes
  useEffect(() => {
    if (viewMode !== 'interactive') return;

    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;
    const renderTasks: Array<{ cancel: () => void }> = [];

    const renderPdf = async () => {
      setLoadingDoc(true);
      setLoadError(null);
      setRenderedPages(0);
      setPageMetas({});

      try {
        loadingTask = pdfjsLib.getDocument({
          url: `/api/output/${encodeURIComponent(fileName)}`,
        });
        pdfDoc = await loadingTask.promise;
        if (cancelled) {
          await pdfDoc.cleanup().catch(() => {});
          return;
        }

        const numPages = pdfDoc.numPages;
        setLoadingDoc(false);

        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
          if (cancelled) break;

          try {
            const page = await pdfDoc.getPage(pageNum);
            if (cancelled) break;

            // Fit comfortably around 760px base width scaled by user zoom
            const rawVp = page.getViewport({ scale: 1 });
            if (pageNum === 1 && !cancelled) {
              setBasePageDims((prev) =>
                prev && prev.ptWidth === rawVp.width && prev.ptHeight === rawVp.height
                  ? prev
                  : { ptWidth: rawVp.width, ptHeight: rawVp.height }
              );
            }
            const baseFitScale = Math.min(1.45, Math.max(0.75, 760 / Math.max(rawVp.width, 1)));
            const cssScale = baseFitScale * effectiveZoom;
            const cssViewport = page.getViewport({ scale: cssScale });
            const renderViewport = page.getViewport({ scale: cssScale * dpr });

            // Extract text spans for transparent selectable text layer & search highlighting
            const textContent = await page.getTextContent();
            const textSpans: TextSpanBox[] = [];
            const items = textContent.items as Array<any>;

            for (let i = 0; i < items.length; i++) {
              const item = items[i];
              if (!item || typeof item.str !== 'string' || item.str.length === 0) continue;

              const tx = pdfjsLib.Util.transform(cssViewport.transform, item.transform);
              const fontHeight = Math.max(
                6,
                Math.hypot(tx[2], tx[3]) || (item.height || 10) * cssScale
              );
              const itemWidth = Math.max(3, (item.width || 0) * cssScale);
              const leftPx = tx[4];
              const topPx = tx[5] - fontHeight * 0.88;
              const boxHeight = fontHeight * 1.12;

              textSpans.push({
                id: `p${pageNum}-t${i}`,
                str: item.str,
                leftPct: (leftPx / cssViewport.width) * 100,
                topPct: (topPx / cssViewport.height) * 100,
                widthPct: (itemWidth / cssViewport.width) * 100,
                heightPct: (boxHeight / cssViewport.height) * 100,
                fontSizePx: fontHeight,
              });
            }

            // Read any already-baked annotations in the PDF binary so users can inspect them
            const rawAnnots = await page.getAnnotations().catch(() => []);
            const bakedAnnots = (rawAnnots as any[])
              .filter((a) => (a.subtype === 'Text' || a.subtype === 'Highlight') && Array.isArray(a.rect))
              .map((a, idx) => {
                const p1 = cssViewport.convertToViewportPoint(a.rect[0], a.rect[1]);
                const p2 = cssViewport.convertToViewportPoint(a.rect[2], a.rect[3]);
                const minX = Math.min(p1[0], p2[0]);
                const maxX = Math.max(p1[0], p2[0]);
                const minY = Math.min(p1[1], p2[1]);
                const maxY = Math.max(p1[1], p2[1]);
                return {
                  id: `baked-${pageNum}-${idx}`,
                  subtype: a.subtype as string,
                  contents: a.contentsObj?.str || a.contents || '',
                  author: a.titleObj?.str || a.title || '',
                  xPct: clamp((minX / cssViewport.width) * 100, 0, 99),
                  yPct: clamp((minY / cssViewport.height) * 100, 0, 99),
                  wPct: clamp(((maxX - minX) / cssViewport.width) * 100, 1.5, 100),
                  hPct: clamp(((maxY - minY) / cssViewport.height) * 100, 1.5, 100),
                };
              });

            if (cancelled) break;

            setPageMetas((prev) => ({
              ...prev,
              [pageNum]: {
                pageNumber: pageNum,
                width: Math.floor(cssViewport.width),
                height: Math.floor(cssViewport.height),
                ptWidth: Math.round(rawVp.width * 100) / 100,
                ptHeight: Math.round(rawVp.height * 100) / 100,
                textSpans,
                bakedAnnots,
              },
            }));

            // Wait a microtask for canvas ref after state update if needed
            await new Promise((r) => setTimeout(r, 0));
            const canvas = canvasRefs.current[pageNum];
            if (canvas) {
              canvas.width = Math.max(1, Math.floor(renderViewport.width));
              canvas.height = Math.max(1, Math.floor(renderViewport.height));
              canvas.style.width = `${Math.floor(cssViewport.width)}px`;
              canvas.style.height = `${Math.floor(cssViewport.height)}px`;

              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
              }

              const task = page.render({
                canvas,
                viewport: renderViewport,
              });
              renderTasks.push(task);
              await task.promise;
            }

            page.cleanup();
            if (!cancelled) {
              setRenderedPages((prev) => Math.max(prev, pageNum));
            }
          } catch (pageErr: any) {
            if (pageErr?.name === 'RenderingCancelledException' || cancelled) break;
            console.warn(`[PdfAnnotatorViewer] Error rendering page ${pageNum}:`, pageErr);
          }
        }
      } catch (err: any) {
        if (!cancelled) {
          console.error('[PdfAnnotatorViewer] Failed to load PDF:', err);
          setLoadError(err?.message || 'Unable to load PDF preview');
          setLoadingDoc(false);
        }
      }
    };

    renderPdf();

    return () => {
      cancelled = true;
      for (const task of renderTasks) {
        try {
          task.cancel();
        } catch {
          // ignore
        }
      }
      if (loadingTask) loadingTask.destroy().catch(() => {});
      if (pdfDoc) pdfDoc.cleanup().catch(() => {});
    };
  }, [fileName, effectiveZoom, viewMode]);

  // Scroll to page when selectedPageNumber changes externally (e.g. thumbnail or P1/P2 click)
  useEffect(() => {
    if (viewMode !== 'interactive') return;
    if (prevScrolledPageRef.current === selectedPageNumber) return;
    prevScrolledPageRef.current = selectedPageNumber;
    const el = pageContainerRefs.current[selectedPageNumber];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedPageNumber, viewMode]);

  // Global mousemove/mouseup handlers for dragging sticky note pins & overlay layers
  useEffect(() => {
    const handleWindowMouseMove = (e: MouseEvent) => {
      const dragNote = draggingNoteRef.current;
      if (dragNote) {
        const dist = Math.hypot(e.clientX - dragNote.startClientX, e.clientY - dragNote.startClientY);
        if (dist > 4) {
          dragNote.moved = true;
        }
        if (dragNote.moved) {
          const pageEl = pageContainerRefs.current[dragNote.pageNumber];
          if (pageEl) {
            const rect = pageEl.getBoundingClientRect();
            const xNorm = clamp((e.clientX - rect.left) / Math.max(rect.width, 1), 0.02, 0.98);
            const yNorm = clamp((e.clientY - rect.top) / Math.max(rect.height, 1), 0.02, 0.98);

            onChangeAnnotations((prev) =>
              prev.map((a) =>
                a.id === dragNote.id && a.type === 'sticky-note' ? { ...a, xNorm, yNorm } : a
              )
            );
          }
        }
      }

      const dragOv = draggingOverlayRef.current;
      if (dragOv) {
        const pageEl = pageContainerRefs.current[dragOv.pageNumber];
        if (pageEl) {
          const rect = pageEl.getBoundingClientRect();
          const dx = (e.clientX - dragOv.startClientX) / Math.max(rect.width, 1);
          const dy = (e.clientY - dragOv.startClientY) / Math.max(rect.height, 1);
          const nextX = clamp(dragOv.origX + dx, 0, Math.max(0, 1 - dragOv.widthNorm));
          const nextY = clamp(dragOv.origY + dy, 0, Math.max(0, 1 - dragOv.heightNorm));
          onChangeOverlays((prev) =>
            prev.map((l) => (l.id === dragOv.id ? { ...l, xNorm: nextX, yNorm: nextY } : l))
          );
        }
      }

      const resOv = resizingOverlayRef.current;
      if (resOv) {
        const pageEl = pageContainerRefs.current[resOv.pageNumber];
        if (pageEl) {
          const rect = pageEl.getBoundingClientRect();
          const dx = (e.clientX - resOv.startClientX) / Math.max(rect.width, 1);
          const dy = (e.clientY - resOv.startClientY) / Math.max(rect.height, 1);
          const nextW = clamp(resOv.origW + dx, 0.04, Math.max(0.05, 1 - resOv.xNorm));
          const nextH = clamp(resOv.origH + dy, 0.025, Math.max(0.03, 1 - resOv.yNorm));
          onChangeOverlays((prev) =>
            prev.map((l) => (l.id === resOv.id ? { ...l, widthNorm: nextW, heightNorm: nextH } : l))
          );
        }
      }
      const cropAdj = cropAdjustRef.current;
      if (cropAdj) {
        const pageEl = pageContainerRefs.current[cropAdj.pageNumber];
        if (pageEl) {
          const rect = pageEl.getBoundingClientRect();
          const dx = (e.clientX - cropAdj.startClientX) / Math.max(rect.width, 1);
          const dy = (e.clientY - cropAdj.startClientY) / Math.max(rect.height, 1);
          const minSize = 0.05;
          let nextX = cropAdj.origX;
          let nextY = cropAdj.origY;
          let nextW = cropAdj.origW;
          let nextH = cropAdj.origH;

          if (cropAdj.mode === 'move') {
            nextX = clamp(cropAdj.origX + dx, 0, Math.max(0, 1 - cropAdj.origW));
            nextY = clamp(cropAdj.origY + dy, 0, Math.max(0, 1 - cropAdj.origH));
          } else {
            const origRight = cropAdj.origX + cropAdj.origW;
            const origBottom = cropAdj.origY + cropAdj.origH;

            if (cropAdj.mode === 'nw' || cropAdj.mode === 'sw') {
              nextX = clamp(cropAdj.origX + dx, 0, origRight - minSize);
              nextW = origRight - nextX;
            }
            if (cropAdj.mode === 'ne' || cropAdj.mode === 'se') {
              const right = clamp(origRight + dx, cropAdj.origX + minSize, 1);
              nextW = right - cropAdj.origX;
            }
            if (cropAdj.mode === 'nw' || cropAdj.mode === 'ne') {
              nextY = clamp(cropAdj.origY + dy, 0, origBottom - minSize);
              nextH = origBottom - nextY;
            }
            if (cropAdj.mode === 'sw' || cropAdj.mode === 'se') {
              const bottom = clamp(origBottom + dy, cropAdj.origY + minSize, 1);
              nextH = bottom - cropAdj.origY;
            }
          }

          setPendingCrop({
            pageNumber: cropAdj.pageNumber,
            xNorm: nextX,
            yNorm: nextY,
            widthNorm: nextW,
            heightNorm: nextH,
          });
        }
      }
      const cropDraw = cropDrawRef.current;
      if (cropDraw) {
        const pageEl = pageContainerRefs.current[cropDraw.pageNumber];
        if (pageEl) {
          const rect = pageEl.getBoundingClientRect();
          const x = clamp((e.clientX - rect.left) / Math.max(rect.width, 1), 0, 1);
          const y = clamp((e.clientY - rect.top) / Math.max(rect.height, 1), 0, 1);
          const next = { ...cropDraw, currX: x, currY: y };
          cropDrawRef.current = next;
          setDragState(next);
        }
      }
    };

    const handleWindowMouseUp = () => {
      if (draggingNoteRef.current) {
        setTimeout(() => {
          draggingNoteRef.current = null;
        }, 0);
      }
      draggingOverlayRef.current = null;
      resizingOverlayRef.current = null;
      cropAdjustRef.current = null;

      const cropDraw = cropDrawRef.current;
      if (cropDraw) {
        cropDrawRef.current = null;
        const minX = Math.min(cropDraw.startX, cropDraw.currX);
        const minY = Math.min(cropDraw.startY, cropDraw.currY);
        const rawW = Math.abs(cropDraw.currX - cropDraw.startX);
        const rawH = Math.abs(cropDraw.currY - cropDraw.startY);
        if (rawW >= 0.03 && rawH >= 0.03) {
          const clampedX = clamp(minX, 0, 0.95);
          const clampedY = clamp(minY, 0, 0.95);
          const widthNorm = clamp(rawW, 0.05, 1 - clampedX);
          const heightNorm = clamp(rawH, 0.05, 1 - clampedY);
          setPendingCrop({
            pageNumber: cropDraw.pageNumber,
            xNorm: clampedX,
            yNorm: clampedY,
            widthNorm,
            heightNorm,
          });
        }
        setDragState(null);
      }
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };
  }, [onChangeAnnotations, onChangeOverlays]);

  const extractOverlappingText = useCallback(
    (pageNumber: number, rectNorm: NormalizedAnnotationRect): string => {
      const meta = pageMetas[pageNumber];
      if (!meta) return '';
      const x1 = rectNorm.xNorm * 100;
      const y1 = rectNorm.yNorm * 100;
      const x2 = (rectNorm.xNorm + rectNorm.widthNorm) * 100;
      const y2 = (rectNorm.yNorm + rectNorm.heightNorm) * 100;

      const hits = meta.textSpans.filter((span) => {
        const cx = span.leftPct + span.widthPct / 2;
        const cy = span.topPct + span.heightPct / 2;
        return cx >= x1 - 1 && cx <= x2 + 1 && cy >= y1 - 1 && cy <= y2 + 1;
      });
      return hits.map((h) => h.str).join(' ').replace(/\s+/g, ' ').trim();
    },
    [pageMetas]
  );

  const captureWindowTextSelection = useCallback(
    (pageNumber: number): PendingSelectionAction | null => {
      const sel = window.getSelection();
      const pageEl = pageContainerRefs.current[pageNumber];
      const textLayerEl = textLayerRefs.current[pageNumber];
      if (!sel || sel.isCollapsed || sel.rangeCount === 0 || !pageEl || !textLayerEl) {
        return null;
      }

      const range = sel.getRangeAt(0);
      if (
        !textLayerEl.contains(range.commonAncestorContainer) &&
        !pageEl.contains(range.commonAncestorContainer)
      ) {
        return null;
      }

      const selectedText = sel.toString().replace(/\s+/g, ' ').trim();
      if (!selectedText) return null;

      const pageRect = pageEl.getBoundingClientRect();
      if (pageRect.width <= 0 || pageRect.height <= 0) return null;

      const clientRects = Array.from(range.getClientRects()).filter(
        (r) =>
          r.width > 2 &&
          r.height > 2 &&
          r.right > pageRect.left &&
          r.left < pageRect.right &&
          r.bottom > pageRect.top &&
          r.top < pageRect.bottom
      );

      if (clientRects.length === 0) return null;

      const normRects: NormalizedAnnotationRect[] = clientRects.map((r) => {
        const left = clamp((r.left - pageRect.left) / pageRect.width, 0, 0.99);
        const top = clamp((r.top - pageRect.top) / pageRect.height, 0, 0.99);
        const right = clamp((r.right - pageRect.left) / pageRect.width, left + 0.005, 1);
        const bottom = clamp((r.bottom - pageRect.top) / pageRect.height, top + 0.005, 1);
        return {
          xNorm: left,
          yNorm: top,
          widthNorm: right - left,
          heightNorm: bottom - top,
        };
      });

      const merged = mergeLineRects(normRects);
      const first = merged[0];
      return {
        pageNumber,
        rects: merged,
        quotedText: selectedText,
        anchorXNorm: clamp(first.xNorm + first.widthNorm / 2, 0.05, 0.95),
        anchorYNorm: clamp(first.yNorm, 0.04, 0.96),
      };
    },
    []
  );

  const createHighlight = useCallback(
    (pageNumber: number, rects: NormalizedAnnotationRect[], quotedText: string, color = activeColor) => {
      const id = generateId('hl');
      const newItem: HighlightItem = {
        id,
        type: 'highlight',
        pageNumber,
        rects,
        color,
        opacity: 0.36,
        quotedText,
        comment: '',
        author: defaultAuthor || 'Reviewer',
        createdAt: new Date().toISOString(),
      };
      onChangeAnnotations((prev) => [...prev, newItem]);
      setSelectedAnnotationId(id);
      setOpenStickyId(null);
      setPendingSelection(null);
      window.getSelection()?.removeAllRanges();
    },
    [activeColor, defaultAuthor, onChangeAnnotations]
  );

  const createStickyNote = useCallback(
    (pageNumber: number, xNorm: number, yNorm: number, initialText = '', color = activeColor) => {
      const id = generateId('note');
      const newItem: StickyNoteItem = {
        id,
        type: 'sticky-note',
        pageNumber,
        xNorm: clamp(xNorm, 0.03, 0.96),
        yNorm: clamp(yNorm, 0.03, 0.96),
        text: initialText,
        author: defaultAuthor || 'Reviewer',
        color,
        createdAt: new Date().toISOString(),
      };
      onChangeAnnotations((prev) => [...prev, newItem]);
      setSelectedAnnotationId(id);
      setOpenStickyId(id);
      setPendingSelection(null);
      window.getSelection()?.removeAllRanges();
    },
    [activeColor, defaultAuthor, onChangeAnnotations]
  );

  const handlePageMouseDown = (pageNumber: number, e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    // Ignore clicks inside popovers/notes
    if ((e.target as HTMLElement).closest('[data-annot-ui="true"]')) return;

    onSelectPage(pageNumber);
    prevScrolledPageRef.current = pageNumber;
    setOpenBakedAnnotId(null);
    setPendingSelection(null);
    setSelectedOverlayId(null);

    if (activeTool === 'highlight' || activeTool === 'crop') {
      const pageEl = pageContainerRefs.current[pageNumber];
      if (!pageEl) return;
      const rect = pageEl.getBoundingClientRect();
      const x = clamp((e.clientX - rect.left) / Math.max(rect.width, 1), 0, 1);
      const y = clamp((e.clientY - rect.top) / Math.max(rect.height, 1), 0, 1);
      const nextDrag: DragState = { pageNumber, startX: x, startY: y, currX: x, currY: y };
      if (activeTool === 'crop') {
        e.preventDefault();
        setPendingCrop(null);
        cropDrawRef.current = nextDrag;
      }
      setDragState(nextDrag);
    }
  };

  const updateLoupeSample = useCallback(
    (pageNumber: number, xNorm: number, yNorm: number) => {
      const srcCanvas = canvasRefs.current[pageNumber];
      let previewDataUrl: string | undefined;
      if (srcCanvas && srcCanvas.width > 10 && srcCanvas.height > 10) {
        try {
          const off = document.createElement('canvas');
          off.width = 160;
          off.height = 160;
          const ctx = off.getContext('2d');
          if (ctx) {
            const sampleW = Math.max(24, srcCanvas.width / (loupeScale * 2.2));
            const sampleH = Math.max(24, srcCanvas.height / (loupeScale * 2.2));
            const sx = clamp(xNorm * srcCanvas.width - sampleW / 2, 0, Math.max(0, srcCanvas.width - sampleW));
            const sy = clamp(yNorm * srcCanvas.height - sampleH / 2, 0, Math.max(0, srcCanvas.height - sampleH));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, 160, 160);
            ctx.drawImage(srcCanvas, sx, sy, sampleW, sampleH, 0, 0, 160, 160);
            previewDataUrl = off.toDataURL('image/png');
          }
        } catch {
          // ignore canvas security/taint edge cases
        }
      }
      setLoupeState({ pageNumber, xNorm, yNorm, previewDataUrl });
    },
    [loupeScale]
  );

  const handlePageMouseMove = (pageNumber: number, e: React.MouseEvent<HTMLDivElement>) => {
    const pageEl = pageContainerRefs.current[pageNumber];
    if (pageEl && loupeEnabled) {
      const rect = pageEl.getBoundingClientRect();
      const lx = clamp((e.clientX - rect.left) / Math.max(rect.width, 1), 0, 1);
      const ly = clamp((e.clientY - rect.top) / Math.max(rect.height, 1), 0, 1);
      updateLoupeSample(pageNumber, lx, ly);
    }
    if (!dragState || dragState.pageNumber !== pageNumber) return;
    if (!pageEl) return;
    const rect = pageEl.getBoundingClientRect();
    const x = clamp((e.clientX - rect.left) / Math.max(rect.width, 1), 0, 1);
    const y = clamp((e.clientY - rect.top) / Math.max(rect.height, 1), 0, 1);
    setDragState((prev) => (prev ? { ...prev, currX: x, currY: y } : null));
  };

  const handlePageMouseUp = (pageNumber: number, e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-annot-ui="true"]')) {
      setDragState(null);
      return;
    }

    const pageEl = pageContainerRefs.current[pageNumber];
    if (!pageEl) {
      setDragState(null);
      return;
    }

    if (activeTool === 'sticky-note') {
      const rect = pageEl.getBoundingClientRect();
      const xNorm = clamp((e.clientX - rect.left) / Math.max(rect.width, 1), 0.03, 0.96);
      const yNorm = clamp((e.clientY - rect.top) / Math.max(rect.height, 1), 0.03, 0.96);
      createStickyNote(pageNumber, xNorm, yNorm, '');
      setDragState(null);
      return;
    }

    if (activeTool === 'highlight') {
      // 1. Prefer exact selected text rects if text was selected across the text layer
      const textSel = captureWindowTextSelection(pageNumber);
      if (textSel && textSel.rects.length > 0) {
        createHighlight(pageNumber, textSel.rects, textSel.quotedText);
        setDragState(null);
        return;
      }

      // 2. Fallback to dragged highlight region (works on headings, graphics, or quick drags)
      if (dragState && dragState.pageNumber === pageNumber) {
        const minX = Math.min(dragState.startX, dragState.currX);
        const minY = Math.min(dragState.startY, dragState.currY);
        const w = Math.abs(dragState.currX - dragState.startX);
        const h = Math.abs(dragState.currY - dragState.startY);

        if (w >= 0.015 || h >= 0.012) {
          const normRect: NormalizedAnnotationRect = {
            xNorm: minX,
            yNorm: minY,
            widthNorm: Math.max(0.02, w),
            heightNorm: Math.max(0.018, h),
          };
          const quoted = extractOverlappingText(pageNumber, normRect);
          createHighlight(pageNumber, [normRect], quoted);
        }
      }
      setDragState(null);
      return;
    }

    if (activeTool === 'crop') {
      // Finalized by window mouseup handler via cropDrawRef so off-page drags always complete
      return;
    }

    // In 'select' mode, check if user highlighted or clicked text matching a document heading
    if (activeTool === 'select') {
      const textSel = captureWindowTextSelection(pageNumber);
      if (textSel) {
        setPendingSelection(textSel);
        if (onSelectHeadingIndex && documentHeadings.length > 0) {
          const normalizedSel = textSel.quotedText.replace(/\s+/g, ' ').trim().toLowerCase();
          if (normalizedSel.length >= 2) {
            const matched =
              documentHeadings.find((h) => h.text.replace(/\s+/g, ' ').trim().toLowerCase() === normalizedSel) ||
              documentHeadings.find((h) => {
                const ht = h.text.replace(/\s+/g, ' ').trim().toLowerCase();
                return ht.length >= 2 && (ht.includes(normalizedSel) || normalizedSel.includes(ht));
              });
            if (matched) {
              onSelectHeadingIndex(matched.index);
            }
          }
        }
      } else if (onSelectHeadingIndex && documentHeadings.length > 0) {
        const clickedText = ((e.target as HTMLElement)?.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (clickedText.length >= 3) {
          const matched = documentHeadings.find((h) => {
            const ht = h.text.replace(/\s+/g, ' ').trim().toLowerCase();
            return ht.length >= 3 && (ht === clickedText || ht.includes(clickedText));
          });
          if (matched) {
            onSelectHeadingIndex(matched.index);
          }
        }
      }
    }
    setDragState(null);
  };

  const updateAnnotation = useCallback(
    (id: string, updater: (item: PdfAnnotationItem) => PdfAnnotationItem) => {
      onChangeAnnotations((prev) => prev.map((a) => (a.id === id ? updater(a) : a)));
    },
    [onChangeAnnotations]
  );

  const deleteAnnotation = useCallback(
    (id: string) => {
      onChangeAnnotations((prev) => prev.filter((a) => a.id !== id));
      if (selectedAnnotationId === id) setSelectedAnnotationId(null);
      if (openStickyId === id) setOpenStickyId(null);
    },
    [onChangeAnnotations, openStickyId, selectedAnnotationId]
  );

  const stickyCount = useMemo(
    () => annotations.filter((a) => a.type === 'sticky-note').length,
    [annotations]
  );
  const highlightCount = useMemo(
    () => annotations.filter((a) => a.type === 'highlight').length,
    [annotations]
  );
  const validAnnotationCount = useMemo(
    () =>
      annotations.filter((a) =>
        a.type === 'sticky-note' ? a.text.trim().length > 0 : a.rects.length > 0
      ).length,
    [annotations]
  );
  const hasEmptyNotes = useMemo(
    () => annotations.some((a) => a.type === 'sticky-note' && a.text.trim().length === 0),
    [annotations]
  );

  const totalBakeCount = validAnnotationCount + overlays.length;

  const effectiveSearchKeyword = searchKeyword !== undefined ? searchKeyword : localSearchKeyword;
  const setEffectiveSearchKeyword = useCallback(
    (next: string) => {
      if (onChangeSearchKeyword) {
        onChangeSearchKeyword(next);
      } else {
        setLocalSearchKeyword(next);
      }
      if (onChangeActiveSearchMatchIndex) {
        onChangeActiveSearchMatchIndex(0);
      } else {
        setLocalMatchIndex(0);
      }
    },
    [onChangeActiveSearchMatchIndex, onChangeSearchKeyword]
  );

  const effectiveMatchIndex =
    activeSearchMatchIndex !== undefined ? activeSearchMatchIndex : localMatchIndex;
  const setEffectiveMatchIndex = useCallback(
    (next: number) => {
      if (onChangeActiveSearchMatchIndex) {
        onChangeActiveSearchMatchIndex(next);
      } else {
        setLocalMatchIndex(next);
      }
    },
    [onChangeActiveSearchMatchIndex]
  );

  const trimmedKeyword = effectiveSearchKeyword.trim().toLowerCase();

  const { allSearchMatches, matchesByPage } = useMemo(() => {
    const matches: Array<{
      id: string;
      globalIndex: number;
      pageNumber: number;
      leftPct: number;
      topPct: number;
      widthPct: number;
      heightPct: number;
    }> = [];
    const byPage: Array<{
      pageNumber: number;
      count: number;
      firstGlobalIndex: number;
    }> = [];

    if (!trimmedKeyword) {
      return { allSearchMatches: matches, matchesByPage: byPage };
    }

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const meta = pageMetas[pageNum];
      if (!meta) continue;
      const pageFirstIdx = matches.length;
      let pageCount = 0;

      for (const sp of meta.textSpans) {
        const lower = sp.str.toLowerCase();
        const strLen = Math.max(1, sp.str.length);
        let pos = 0;
        let occ = 0;
        while ((pos = lower.indexOf(trimmedKeyword, pos)) !== -1) {
          const leftPct = sp.leftPct + (pos / strLen) * sp.widthPct;
          const widthPct = Math.max(0.8, (trimmedKeyword.length / strLen) * sp.widthPct);
          matches.push({
            id: `srch-${sp.id}-${occ}`,
            globalIndex: matches.length,
            pageNumber: pageNum,
            leftPct,
            topPct: sp.topPct,
            widthPct,
            heightPct: sp.heightPct,
          });
          pageCount++;
          occ++;
          pos += trimmedKeyword.length || 1;
        }
      }

      if (pageCount > 0) {
        byPage.push({
          pageNumber: pageNum,
          count: pageCount,
          firstGlobalIndex: pageFirstIdx,
        });
      }
    }

    return { allSearchMatches: matches, matchesByPage: byPage };
  }, [pageMetas, totalPages, trimmedKeyword]);

  const clampedActiveMatchIndex =
    allSearchMatches.length > 0
      ? ((effectiveMatchIndex % allSearchMatches.length) + allSearchMatches.length) %
        allSearchMatches.length
      : 0;
  const activeSearchMatch =
    allSearchMatches.length > 0 ? allSearchMatches[clampedActiveMatchIndex] : null;

  const jumpToSearchMatch = useCallback(
    (targetIndex: number) => {
      if (allSearchMatches.length === 0) return;
      const nextIdx =
        ((targetIndex % allSearchMatches.length) + allSearchMatches.length) %
        allSearchMatches.length;
      setEffectiveMatchIndex(nextIdx);
      const target = allSearchMatches[nextIdx];
      if (target) {
        prevScrolledPageRef.current = target.pageNumber;
        onSelectPage(target.pageNumber);
      }
    },
    [allSearchMatches, onSelectPage, setEffectiveMatchIndex]
  );

  // Smoothly scroll the active search match highlight into view when cycling occurrences
  useEffect(() => {
    if (viewMode !== 'interactive' || !activeSearchMatch) {
      if (!activeSearchMatch) prevScrolledMatchIdRef.current = null;
      return;
    }
    if (prevScrolledMatchIdRef.current === activeSearchMatch.id) return;
    prevScrolledMatchIdRef.current = activeSearchMatch.id;
    const el = activeMatchElRef.current;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    }
  }, [activeSearchMatch, viewMode]);

  return (
    <div data-testid="pdf-annotator-viewer" className="flex-1 flex flex-col overflow-hidden bg-slate-100 dark:bg-slate-900">
      {/* Recent PDFs Quick-Switcher Strip */}
      {recentFiles.length > 0 && onSelectRecentFile && (
        <div
          data-testid="viewer-recent-pdfs-strip"
          className="bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-3 py-1 flex items-center gap-1.5 overflow-x-auto text-[11px] shrink-0"
        >
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0">
            Recent PDFs:
          </span>
          {recentFiles.slice(0, 5).map((rf) => {
            const isCurrent = rf.fileName === fileName;
            return (
              <button
                key={rf.fileName}
                type="button"
                data-testid={`recent-pdf-chip-${rf.fileName}`}
                onClick={() => onSelectRecentFile(rf.fileName)}
                className={`px-2 py-0.5 rounded-md border font-mono text-[10px] truncate max-w-[190px] shrink-0 transition ${
                  isCurrent
                    ? 'bg-blue-600 text-white border-blue-600 font-semibold shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-400'
                }`}
                title={`Switch viewer to ${rf.fileName}`}
              >
                {rf.fileName}
                {rf.pages ? ` (${rf.pages}p)` : ''}
              </button>
            );
          })}
        </div>
      )}

      {/* Annotation Tools Bar */}
      <div className="bg-white dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mr-1">
            Annotate:
          </span>

          {/* Mode Toggle Buttons */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-0.5 rounded-md border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              data-testid="tool-select"
              onClick={() => {
                setActiveTool('select');
                setDragState(null);
              }}
              className={`px-2 py-1 rounded flex items-center gap-1 text-[11px] font-medium transition ${
                activeTool === 'select'
                  ? 'bg-slate-800 dark:bg-slate-700 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title="Select text or inspect existing annotations"
            >
              <MousePointer className="w-3 h-3" />
              <span>Select</span>
            </button>

            <button
              type="button"
              data-testid="tool-highlight"
              onClick={() => {
                setActiveTool('highlight');
                onChangeViewMode('interactive');
                setOpenStickyId(null);
              }}
              className={`px-2 py-1 rounded flex items-center gap-1 text-[11px] font-medium transition ${
                activeTool === 'highlight'
                  ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-300'
              }`}
              title="Drag across text or a region on any PDF page to highlight"
            >
              <Highlighter className="w-3 h-3" />
              <span>Highlight</span>
            </button>

            <button
              type="button"
              data-testid="tool-sticky-note"
              onClick={() => {
                setActiveTool('sticky-note');
                onChangeViewMode('interactive');
                setDragState(null);
              }}
              className={`px-2 py-1 rounded flex items-center gap-1 text-[11px] font-medium transition ${
                activeTool === 'sticky-note'
                  ? 'bg-blue-600 text-white font-semibold shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-300'
              }`}
              title="Click anywhere on a PDF page to place a sticky note"
            >
              <StickyNote className="w-3 h-3" />
              <span>Sticky Note</span>
            </button>

            <button
              type="button"
              data-testid="tool-crop"
              onClick={() => {
                setActiveTool('crop');
                onChangeViewMode('interactive');
                setDragState(null);
                setOpenStickyId(null);
                setPendingSelection(null);
              }}
              className={`px-2 py-1 rounded flex items-center gap-1 text-[11px] font-medium transition ${
                activeTool === 'crop'
                  ? 'bg-cyan-500 text-slate-950 font-semibold shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-cyan-700 dark:hover:text-cyan-300'
              }`}
              title="Drag a selection box on any PDF page to crop margins"
            >
              <Crop className="w-3 h-3" />
              <span>Crop</span>
            </button>
          </div>

          {/* Color Palette */}
          <div className="flex items-center gap-1 px-1.5 py-1 bg-slate-100 dark:bg-slate-950 rounded-md border border-slate-200 dark:border-slate-800">
            {ANNOTATION_COLORS.map((c) => {
              const isSelected = activeColor === c.hex;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveColor(c.hex);
                    if (selectedAnnotationId) {
                      updateAnnotation(selectedAnnotationId, (item) => ({
                        ...item,
                        color: c.hex,
                      }));
                    }
                  }}
                  title={c.label}
                  aria-label={c.label}
                  className={`w-4 h-4 rounded-sm ${c.bgClass} transition ${
                    isSelected
                      ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-1 ring-offset-white dark:ring-offset-slate-950 scale-110'
                      : 'opacity-70 hover:opacity-100'
                  }`}
                />
              );
            })}
          </div>

          {/* Undo / Redo Stack Controls */}
          {onUndo && onRedo && (
            <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-950 px-1 py-0.5 rounded-md border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                data-testid="viewer-undo-btn"
                disabled={!canUndo}
                onClick={onUndo}
                className="p-1 text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white disabled:opacity-35 rounded transition"
                title="Undo annotation/overlay action (Ctrl/Cmd+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                data-testid="viewer-redo-btn"
                disabled={!canRedo}
                onClick={onRedo}
                className="p-1 text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white disabled:opacity-35 rounded transition"
                title="Redo annotation/overlay action (Ctrl/Cmd+Y)"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Spread View Toggle + Zoom Presets & Controls */}
          {viewMode === 'interactive' && (
            <>
              <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-0.5 rounded-md border border-slate-200 dark:border-slate-800 text-[10px]">
                <button
                  type="button"
                  data-testid="viewer-spread-single-btn"
                  onClick={() => setSpreadMode('single')}
                  className={`px-1.5 py-0.5 rounded flex items-center gap-1 transition whitespace-nowrap shrink-0 ${
                    spreadMode === 'single'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                  title="Single page vertical stream"
                >
                  <Square className="w-3 h-3" />
                  <span>Single</span>
                </button>
                <button
                  type="button"
                  data-testid="viewer-spread-two-btn"
                  onClick={() => setSpreadMode('spread')}
                  className={`px-1.5 py-0.5 rounded flex items-center gap-1 transition whitespace-nowrap shrink-0 ${
                    spreadMode === 'spread'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                  title="Two-page side-by-side book spread"
                >
                  <Columns2 className="w-3 h-3" />
                  <span>2-Page Spread</span>
                </button>
              </div>

              <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-950 px-1 py-0.5 rounded-md border border-slate-200 dark:border-slate-800 text-[11px]">
                <button
                  type="button"
                  data-testid="viewer-zoom-out-btn"
                  onClick={() => {
                    setZoomPreset('custom');
                    setZoom((z) => Math.max(0.45, +(effectiveZoom - 0.15).toFixed(2)));
                  }}
                  className="p-1 text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white rounded"
                  title="Zoom Out (-)"
                >
                  <ZoomOut className="w-3 h-3" />
                </button>
                <span
                  data-testid="viewer-zoom-readout"
                  className="font-mono tabular-nums text-slate-700 dark:text-slate-300 w-10 text-center"
                >
                  {Math.round(effectiveZoom * 100)}%
                </span>
                <button
                  type="button"
                  data-testid="viewer-zoom-in-btn"
                  onClick={() => {
                    setZoomPreset('custom');
                    setZoom((z) => Math.min(2.0, +(effectiveZoom + 0.15).toFixed(2)));
                  }}
                  className="p-1 text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white rounded"
                  title="Zoom In (+)"
                >
                  <ZoomIn className="w-3 h-3" />
                </button>
                <span className="h-3.5 w-px bg-slate-300 dark:bg-slate-700 mx-0.5" />
                <button
                  type="button"
                  data-testid="viewer-fit-width-btn"
                  onClick={() => setZoomPreset(zoomPreset === 'fit-width' ? 'custom' : 'fit-width')}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium flex items-center gap-1 transition whitespace-nowrap shrink-0 ${
                    zoomPreset === 'fit-width'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title="Fit Width to viewport"
                >
                  <Maximize2 className="w-2.5 h-2.5" />
                  <span>Fit Width</span>
                </button>
                <button
                  type="button"
                  data-testid="viewer-fit-page-btn"
                  onClick={() => setZoomPreset(zoomPreset === 'fit-page' ? 'custom' : 'fit-page')}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium flex items-center gap-1 transition whitespace-nowrap shrink-0 ${
                    zoomPreset === 'fit-page'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title="Fit Full Page inside viewport"
                >
                  <Scan className="w-2.5 h-2.5" />
                  <span>Fit Page</span>
                </button>
              </div>
            </>
          )}

          {/* Annotations List Toggle */}
          <button
            type="button"
            data-testid="toggle-annotations-list"
            onClick={() => setShowListPanel((v) => !v)}
            className={`px-2 py-1 rounded-md border text-[11px] flex items-center gap-1.5 transition ${
              showListPanel
                ? 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300 border-indigo-400 dark:border-indigo-500/50 font-semibold'
                : annotations.length > 0
                ? 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500'
                : 'bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            <span className="tabular-nums">
              Notes &amp; Highlights ({annotations.length})
            </span>
          </button>

          {/* Overlay Editor Toggle */}
          <button
            type="button"
            data-testid="toggle-overlay-editor"
            onClick={() => {
              setShowOverlayEditor((v) => {
                const next = !v;
                if (next) {
                  onChangeViewMode('interactive');
                  setActiveTool('select');
                }
                return next;
              });
            }}
            className={`px-2 py-1 rounded-md border text-[11px] flex items-center gap-1.5 transition ${
              showOverlayEditor
                ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border-blue-400 dark:border-blue-500/60 font-semibold'
                : overlays.length > 0
                ? 'bg-slate-200 dark:bg-slate-800 text-blue-700 dark:text-blue-200 border-blue-300 dark:border-blue-700/60 hover:border-blue-500'
                : 'bg-slate-100 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
            title="Open Overlay Editor to add positioned text, stamps, and signatures"
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="tabular-nums">Overlay Editor{overlays.length > 0 ? ` (${overlays.length})` : ''}</span>
          </button>

          {/* Page Extraction Tool Button */}
          {onOpenExtractModal && (
            <button
              type="button"
              data-testid="viewer-extract-pages-btn"
              onClick={onOpenExtractModal}
              className="px-2 py-1 rounded-md border text-[11px] flex items-center gap-1.5 bg-slate-100 dark:bg-slate-950 text-blue-700 dark:text-blue-300 border-slate-200 dark:border-slate-800 hover:bg-blue-50 dark:hover:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-500/50 font-medium whitespace-nowrap shrink-0 transition"
              title="Select a range of pages to extract into a new PDF file"
            >
              <FileOutput className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Extract Pages</span>
            </button>
          )}

          {/* One-Click Copy Active Page Text / Markdown */}
          {onCopyPageContent && (
            <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-0.5 rounded-md border border-slate-200 dark:border-slate-800 text-[10px]">
              <button
                type="button"
                data-testid="viewer-copy-page-text-btn"
                onClick={() => onCopyPageContent('text')}
                className="px-1.5 py-0.5 rounded flex items-center gap-1 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition whitespace-nowrap shrink-0"
                title={`Copy text from page ${selectedPageNumber}`}
              >
                <Copy className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                <span>Copy Text</span>
              </button>
              <button
                type="button"
                data-testid="viewer-copy-page-md-btn"
                onClick={() => onCopyPageContent('markdown')}
                className="px-1.5 py-0.5 rounded flex items-center gap-1 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition whitespace-nowrap shrink-0"
                title={`Copy page ${selectedPageNumber} formatted as Markdown`}
              >
                <FileCode2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                <span>Copy MD</span>
              </button>
            </div>
          )}

          {/* Side-by-Side Split PDF Viewer Toggle */}
          {onToggleSplitView && (
            <button
              type="button"
              data-testid="viewer-split-toggle-btn"
              onClick={onToggleSplitView}
              className={`px-2 py-1 rounded-md border text-[11px] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                isSplitView
                  ? 'bg-indigo-600 text-white border-indigo-600 font-semibold shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
              }`}
              title="Compare two PDFs side-by-side in split view"
            >
              <Columns2 className="w-3.5 h-3.5" />
              <span>Split View</span>
            </button>
          )}

          {/* Interactive AcroForm Fill Mode Toggle */}
          <button
            type="button"
            data-testid="viewer-fill-form-toggle-btn"
            onClick={() => {
              setFillFormMode((v) => !v);
              onChangeViewMode('interactive');
              setActiveTool('select');
            }}
            className={`px-2 py-1 rounded-md border text-[11px] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
              fillFormMode
                ? 'bg-sky-600 text-white border-sky-600 font-semibold shadow-sm'
                : 'bg-slate-100 dark:bg-slate-950 text-sky-700 dark:text-sky-300 border-slate-200 dark:border-slate-800 hover:border-sky-400'
            }`}
            title="Inspect & fill interactive AcroForm fields directly inside the PDF viewer"
          >
            <FormInput className="w-3.5 h-3.5" />
            <span>Fill Forms</span>
          </button>

          {/* Quick-Action: Rotate Current Page 90° Clockwise */}
          <button
            type="button"
            data-testid="viewer-rotate-page-cw-btn"
            disabled={isRotatingPage}
            onClick={handleQuickRotateCurrentPage}
            className="px-2 py-1 rounded-md border text-[11px] flex items-center gap-1.5 bg-slate-100 dark:bg-slate-950 text-amber-700 dark:text-amber-300 border-slate-200 dark:border-slate-800 hover:border-amber-400 disabled:opacity-50 font-medium whitespace-nowrap shrink-0 transition tabular-nums"
            title={`Rotate currently viewed page (Page ${selectedPageNumber}) 90° clockwise`}
          >
            {isRotatingPage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCw className="w-3.5 h-3.5" />}
            <span>Rotate 90° CW</span>
          </button>

          {/* Full-Screen Multi-Page Thumbnail Grid Organizer */}
          {onOpenOrganizerModal && (
            <button
              type="button"
              data-testid="viewer-open-organizer-btn"
              onClick={onOpenOrganizerModal}
              className="px-2 py-1 rounded-md border text-[11px] flex items-center gap-1.5 bg-slate-100 dark:bg-slate-950 text-violet-700 dark:text-violet-300 border-slate-200 dark:border-slate-800 hover:border-violet-400 font-medium whitespace-nowrap shrink-0 transition"
              title="Open full-screen multi-page visual thumbnail organizer (reorder, rotate, duplicate, delete)"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Organize Pages</span>
            </button>
          )}

          {/* Interactive Magnifier Loupe Toggle (400%-800%) */}
          <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-950 p-0.5 rounded-md border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              data-testid="viewer-loupe-toggle-btn"
              onClick={() => {
                setLoupeEnabled((v) => {
                  const next = !v;
                  if (next) {
                    updateLoupeSample(selectedPageNumber, 0.5, 0.35);
                  } else {
                    setLoupeState(null);
                  }
                  return next;
                });
              }}
              className={`px-2 py-0.5 rounded text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 transition ${
                loupeEnabled
                  ? 'bg-cyan-600 text-white font-semibold shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:text-cyan-600'
              }`}
              title="Toggle high-DPI Magnifier Loupe (400%-800%) to inspect vector edges, crop marks, and micro-typography"
            >
              <ZoomIn className="w-3 h-3" />
              <span>Loupe {loupeScale * 100}%</span>
            </button>
            {loupeEnabled && (
              <button
                type="button"
                data-testid="viewer-loupe-scale-btn"
                onClick={() => setLoupeScale((s) => (s === 4 ? 8 : 4))}
                className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-white dark:bg-slate-800 text-cyan-700 dark:text-cyan-300"
                title="Switch between 400% and 800% magnification"
              >
                {loupeScale === 4 ? '8x' : '4x'}
              </button>
            )}
          </div>

          {/* Side-by-Side Dual-PDF Synchronized Reader Toggle */}
          <button
            type="button"
            data-testid="toggle-dual-pdf-btn"
            onClick={() => setDualPdfOpen((v) => !v)}
            className={`px-2 py-1 rounded-md border text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 transition ${
              dualPdfOpen
                ? 'bg-indigo-600 text-white border-indigo-600 font-semibold shadow-sm'
                : 'bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
            }`}
            title="Open Side-by-Side Dual-PDF Synchronized Reader & Inspector"
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>Dual Reader</span>
          </button>

          {/* Zen Focus Mode Toggle */}
          {onToggleZenMode && (
            <button
              type="button"
              data-testid="viewer-zen-mode-btn"
              onClick={onToggleZenMode}
              className={`px-2 py-1 rounded-md border text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 transition ${
                isZenMode
                  ? 'bg-emerald-600 text-white border-emerald-600 font-semibold shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-400'
              }`}
              title="Toggle Zen Focus Mode (Ctrl/Cmd+Shift+Z)"
            >
              {isZenMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isZenMode ? 'Exit Zen' : 'Zen'}</span>
            </button>
          )}

          {/* Smart Heading Fix Control Group (One-click single heading re-leveler) */}
          {onSmartHeadingFix && (() => {
            const hasHeadings = documentHeadings.length > 0;
            const safeIdx = Math.min(Math.max(0, selectedHeadingIndex), Math.max(0, documentHeadings.length - 1));
            const activeHeading = hasHeadings ? documentHeadings[safeIdx] : null;
            const resolvedTarget = activeHeading
              ? smartHeadingTargetLevel ?? activeHeading.smartTargetLevel
              : 1;
            const hasActiveIssue = Boolean(activeHeading?.hasIssue);

            return (
              <div
                data-testid="pdf-toolbar-smart-heading-group"
                className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-slate-800"
              >
                {hasHeadings && activeHeading ? (
                  <>
                    <select
                      data-testid="toolbar-heading-selector"
                      aria-label="Select document heading to re-level"
                      disabled={!canEditHeadings || isFixingHeading}
                      value={safeIdx}
                      onChange={(e) => onSelectHeadingIndex?.(Number(e.target.value))}
                      className="max-w-[170px] bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded px-1.5 py-0.5 text-[11px] font-mono text-slate-900 dark:text-slate-200 focus:outline-none focus:border-indigo-500 truncate"
                      title="Pick a single heading in the document (or click/select heading text on the page)"
                    >
                      {documentHeadings.map((h) => (
                        <option key={h.index} value={h.index}>
                          {h.hasIssue ? `⚠ H${h.level}` : `H${h.level}`} · {h.text.slice(0, 28)}
                          {h.text.length > 28 ? '…' : ''}
                        </option>
                      ))}
                    </select>

                    <select
                      data-testid="toolbar-heading-target-level"
                      aria-label="Target heading level"
                      disabled={!canEditHeadings || isFixingHeading}
                      value={resolvedTarget}
                      onChange={(e) => onChangeSmartHeadingTargetLevel?.(Number(e.target.value))}
                      className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded px-1 py-0.5 text-[11px] font-mono tabular-nums text-indigo-700 dark:text-indigo-300 focus:outline-none focus:border-indigo-500"
                      title="Target heading level (smart default pre-selected)"
                    >
                      {[1, 2, 3, 4, 5, 6].map((lvl) => (
                        <option key={lvl} value={lvl}>
                          H{lvl}
                        </option>
                      ))}
                    </select>
                  </>
                ) : null}

                <button
                  type="button"
                  data-testid="toolbar-smart-heading-fix-btn"
                  disabled={!canEditHeadings || isFixingHeading || (activeHeading ? resolvedTarget === activeHeading.level : false)}
                  onClick={() => onSmartHeadingFix(activeHeading?.index, resolvedTarget)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition disabled:opacity-50 ${
                    hasActiveIssue || !hasHeadings
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-500/20 dark:shadow-indigo-950/50'
                      : 'bg-indigo-50 hover:bg-indigo-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-500/40'
                  }`}
                  title={
                    !canEditHeadings
                      ? 'Smart Heading Fix edits HTML source directly — switch to HTML Code input to use'
                      : activeHeading
                      ? `Re-level "${activeHeading.text}" from <H${activeHeading.level}> to <H${resolvedTarget}> without opening the compliance modal`
                      : 'Insert a primary <H1> heading at the top of the document'
                  }
                >
                  {isFixingHeading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Wand2 className="w-3 h-3" />
                  )}
                  <span>Smart Heading Fix</span>
                  <span className="font-mono tabular-nums text-[10px] opacity-90">
                    {activeHeading ? `H${activeHeading.level} → H${resolvedTarget}` : '+ H1'}
                  </span>
                </button>
              </div>
            );
          })()}
        </div>

        {/* Right: Bake & View Mode Actions */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-0.5 rounded-md border border-slate-200 dark:border-slate-800 text-[10px]">
            <button
              type="button"
              onClick={() => onChangeViewMode('interactive')}
              className={`px-2 py-0.5 rounded flex items-center gap-1 transition ${
                viewMode === 'interactive'
                  ? 'bg-slate-800 text-white font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Highlighter className="w-2.5 h-2.5" />
              <span>Annotator</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('native')}
              className={`px-2 py-0.5 rounded flex items-center gap-1 transition ${
                viewMode === 'native'
                  ? 'bg-slate-800 text-white font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
              title="Switch to native browser PDF viewer"
            >
              <Eye className="w-2.5 h-2.5" />
              <span>Native PDF</span>
            </button>
          </div>

          {(annotations.length > 0 || overlays.length > 0) && (
            <>
              <button
                type="button"
                data-testid="bake-pdf-btn"
                disabled={isBaking || totalBakeCount === 0}
                onClick={() => onBakeAnnotations(false)}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-md font-semibold text-[11px] flex items-center gap-1.5 shadow transition"
                title="Embed annotations and overlay layers permanently into a new PDF revision"
              >
                {isBaking ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <FileCheck2 className="w-3.5 h-3.5" />
                )}
                <span className="tabular-nums">Bake into PDF ({totalBakeCount})</span>
              </button>

              <button
                type="button"
                data-testid="bake-download-btn"
                disabled={isBaking || totalBakeCount === 0}
                onClick={() => onBakeAnnotations(true)}
                className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-md font-semibold text-[11px] flex items-center gap-1.5 shadow transition"
                title="Bake annotations and overlay layers into the PDF and download immediately"
              >
                {isBaking ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>Bake &amp; Download</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Visual Search Highlighter Bar (Cycle Occurrences + Per-Page Summary) */}
      {viewMode === 'interactive' && (
        <div
          data-testid="annotator-search-bar"
          className="bg-slate-50 dark:bg-slate-950/90 border-b border-slate-200 dark:border-slate-800 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 pointer-events-none" />
              <input
                type="text"
                data-testid="annotator-search-input"
                value={effectiveSearchKeyword}
                onChange={(e) => setEffectiveSearchKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (e.shiftKey) {
                      jumpToSearchMatch(clampedActiveMatchIndex - 1);
                    } else {
                      jumpToSearchMatch(clampedActiveMatchIndex + 1);
                    }
                  } else if (e.key === 'Escape') {
                    setEffectiveSearchKeyword('');
                  }
                }}
                placeholder="Highlight & cycle term in PDF..."
                className="w-52 sm:w-64 pl-7 pr-6 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700/80 rounded-md text-[11px] text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/60"
              />
              {effectiveSearchKeyword && (
                <button
                  type="button"
                  data-testid="annotator-search-clear"
                  onClick={() => setEffectiveSearchKeyword('')}
                  className="absolute right-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  title="Clear search highlights"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {trimmedKeyword.length > 0 && (
              <div className="flex items-center gap-1">
                <span
                  data-testid="annotator-search-count"
                  className={`px-2 py-0.5 rounded font-mono tabular-nums text-[11px] border ${
                    allSearchMatches.length > 0
                      ? 'bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300 border-orange-300 dark:border-orange-500/50 font-semibold'
                      : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800/60'
                  }`}
                >
                  {allSearchMatches.length > 0
                    ? `${clampedActiveMatchIndex + 1} of ${allSearchMatches.length}`
                    : '0 matches'}
                </span>

                <button
                  type="button"
                  data-testid="annotator-search-prev"
                  disabled={allSearchMatches.length === 0}
                  onClick={() => jumpToSearchMatch(clampedActiveMatchIndex - 1)}
                  className="p-1 rounded bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700/80 transition"
                  title="Previous occurrence (Shift+Enter)"
                  aria-label="Previous occurrence"
                >
                  <ChevronUp className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  data-testid="annotator-search-next"
                  disabled={allSearchMatches.length === 0}
                  onClick={() => jumpToSearchMatch(clampedActiveMatchIndex + 1)}
                  className="p-1 rounded bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700/80 transition"
                  title="Next occurrence (Enter)"
                  aria-label="Next occurrence"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {trimmedKeyword.length > 0 && (
            <div
              data-testid="annotator-search-summary"
              className="flex items-center gap-1.5 flex-wrap text-[11px]"
            >
              {matchesByPage.length > 0 ? (
                <>
                  <span className="text-[10px] uppercase tracking-wider text-slate-600 dark:text-slate-400 font-semibold">
                    Matches per page ({matchesByPage.length}/{totalPages}):
                  </span>
                  {matchesByPage.map((pm) => {
                    const isActivePage = activeSearchMatch?.pageNumber === pm.pageNumber;
                    return (
                      <button
                        key={pm.pageNumber}
                        type="button"
                        data-testid={`annotator-page-matches-${pm.pageNumber}`}
                        onClick={() => jumpToSearchMatch(pm.firstGlobalIndex)}
                        className={`px-2 py-0.5 rounded font-mono text-[10px] transition flex items-center gap-1 border ${
                          isActivePage
                            ? 'bg-orange-500 text-slate-950 border-orange-400 font-bold shadow-sm'
                            : 'bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/40 hover:bg-amber-200 dark:hover:bg-amber-500/25'
                        }`}
                        title={`Jump to ${pm.count} match${pm.count === 1 ? '' : 'es'} on Page ${pm.pageNumber}`}
                      >
                        <span>P{pm.pageNumber}:</span>
                        <span>{pm.count}</span>
                      </button>
                    );
                  })}
                </>
              ) : (
                !loadingDoc && (
                  <span className="text-[11px] text-slate-500">
                    No occurrences found across {totalPages} page{totalPages === 1 ? '' : 's'}
                  </span>
                )
              )}
            </div>
          )}
        </div>
      )}

      {/* Smart Heading Fix Confirmation Banner */}
      {headingFixNotice && (
        <div
          data-testid="smart-heading-fix-notice"
          className="bg-indigo-50 dark:bg-indigo-950/70 border-b border-indigo-200 dark:border-indigo-500/40 px-3 py-1.5 flex items-center justify-between text-[11px] text-indigo-900 dark:text-indigo-100"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Heading className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-300 shrink-0" />
            <span className="truncate">
              Re-leveled heading <strong>&ldquo;{headingFixNotice.text}&rdquo;</strong> from{' '}
              <span className="font-mono text-indigo-700 dark:text-indigo-200">&lt;H{headingFixNotice.fromLevel}&gt;</span> to{' '}
              <span className="font-mono text-emerald-700 dark:text-emerald-300 font-semibold">&lt;H{headingFixNotice.toLevel}&gt;</span>
              {headingFixNotice.refreshedPdf ? ' and refreshed the PDF preview.' : '.'}
            </span>
          </div>
          {onDismissHeadingFixNotice && (
            <button
              type="button"
              onClick={onDismissHeadingFixNotice}
              className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white p-0.5 rounded shrink-0"
              aria-label="Dismiss heading fix notice"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Mode Hint or Baked Confirmation Banner */}
      {bakedNotice && (
        <div
          data-testid="baked-pdf-notice"
          className="bg-emerald-50 dark:bg-emerald-950/60 border-b border-emerald-200 dark:border-emerald-700/50 px-3 py-1.5 flex items-center justify-between text-[11px] text-emerald-900 dark:text-emerald-200"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              Baked{' '}
              {(bakedNotice.stickyNoteCount > 0 || bakedNotice.highlightCount > 0) && (
                <>
                  <strong>
                    {bakedNotice.stickyNoteCount} sticky note{bakedNotice.stickyNoteCount === 1 ? '' : 's'}
                  </strong>{' '}
                  &amp;{' '}
                  <strong>
                    {bakedNotice.highlightCount} highlight{bakedNotice.highlightCount === 1 ? '' : 's'}
                  </strong>
                  {bakedNotice.overlayCount && bakedNotice.overlayCount > 0 ? ' + ' : ' '}
                </>
              )}
              {bakedNotice.overlayCount && bakedNotice.overlayCount > 0 ? (
                <>
                  <strong>
                    {bakedNotice.overlayCount} overlay layer{bakedNotice.overlayCount === 1 ? '' : 's'}
                  </strong>{' '}
                </>
              ) : null}
              into <span className="font-mono text-emerald-700 dark:text-emerald-300">{bakedNotice.fileName}</span>.
            </span>
          </div>
          {onDismissBakedNotice && (
            <button
              type="button"
              onClick={onDismissBakedNotice}
              className="p-0.5 text-emerald-600 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-white rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {cropNotice && (
        <div
          data-testid="cropped-pdf-notice"
          className="bg-cyan-50 dark:bg-cyan-950/60 border-b border-cyan-200 dark:border-cyan-700/50 px-3 py-1.5 flex items-center justify-between text-[11px] text-cyan-900 dark:text-cyan-200"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <span>
              Cropped <strong>{cropNotice.scopeLabel}</strong> ({cropNotice.croppedPagesCount} page
              {cropNotice.croppedPagesCount === 1 ? '' : 's'}) into{' '}
              <span className="font-mono text-cyan-700 dark:text-cyan-300">{cropNotice.fileName}</span>.
            </span>
          </div>
          {onDismissCropNotice && (
            <button
              type="button"
              onClick={onDismissCropNotice}
              className="p-0.5 text-cyan-600 dark:text-cyan-400 hover:text-cyan-900 dark:hover:text-white rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {activeTool !== 'select' && viewMode === 'interactive' && (
        <div className="bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700 dark:text-slate-300">
          {activeTool === 'highlight' ? (
            <span className="flex items-center gap-1.5">
              <Highlighter className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>
                <strong>Highlight Mode:</strong> Drag across text (or any region) on a page to highlight it.
              </span>
            </span>
          ) : activeTool === 'sticky-note' ? (
            <span className="flex items-center gap-1.5">
              <StickyNote className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>
                <strong>Sticky Note Mode:</strong> Click anywhere on a page to drop a sticky note comment.
              </span>
            </span>
          ) : (
            <div className="w-full flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <Crop className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                {pendingCrop ? (
                  <span>
                    <strong>Crop Selection (Page {pendingCrop.pageNumber}):</strong>{' '}
                    <span className="font-mono tabular-nums text-cyan-700 dark:text-cyan-300 font-semibold">
                      {Math.round(pendingCrop.widthNorm * 100)}% × {Math.round(pendingCrop.heightNorm * 100)}%
                    </span>
                    {pageMetas[pendingCrop.pageNumber]?.ptWidth ? (
                      <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums ml-1.5">
                        ({Math.round(pendingCrop.widthNorm * pageMetas[pendingCrop.pageNumber].ptWidth)} ×{' '}
                        {Math.round(pendingCrop.heightNorm * pageMetas[pendingCrop.pageNumber].ptHeight)} pt)
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span>
                    <strong>Page Crop Mode:</strong> Drag a selection box across any PDF page to trim outer margins.
                  </span>
                )}
              </span>

              {pendingCrop && onApplyCrop && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="reset-crop-btn"
                    disabled={isCropping}
                    onClick={() => setPendingCrop(null)}
                    className="px-2 py-1 rounded bg-white hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 disabled:opacity-50 text-slate-700 dark:text-slate-200 text-[11px] flex items-center gap-1 transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                  <button
                    type="button"
                    data-testid="apply-crop-page-btn"
                    disabled={isCropping}
                    onClick={async () => {
                      await onApplyCrop({ ...pendingCrop, applyToAll: false });
                      setPendingCrop(null);
                    }}
                    className="px-2.5 py-1 rounded bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold text-[11px] flex items-center gap-1 shadow transition"
                  >
                    {isCropping ? <Loader2 className="w-3 h-3 animate-spin" /> : <Crop className="w-3 h-3" />}
                    <span>Apply to Page {pendingCrop.pageNumber}</span>
                  </button>
                  {totalPages > 1 && (
                    <button
                      type="button"
                      data-testid="apply-crop-all-btn"
                      disabled={isCropping}
                      onClick={async () => {
                        await onApplyCrop({ ...pendingCrop, applyToAll: true });
                        setPendingCrop(null);
                      }}
                      className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-[11px] flex items-center gap-1 shadow transition"
                    >
                      {isCropping ? <Loader2 className="w-3 h-3 animate-spin" /> : <Crop className="w-3 h-3" />}
                      <span>Apply to All Pages ({totalPages})</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
          {hasEmptyNotes && activeTool !== 'crop' && (
            <span className="text-amber-700 dark:text-amber-300 text-[10px] font-medium">
              Type text in open sticky notes before baking.
            </span>
          )}
        </div>
      )}

      {/* Interactive AcroForm Fill Bar */}
      {fillFormMode && viewMode === 'interactive' && (
        <div
          data-testid="acroform-fill-banner"
          className="bg-sky-50 dark:bg-sky-950/60 border-b border-sky-200 dark:border-sky-800 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-sky-900 dark:text-sky-100"
        >
          <div className="flex items-center gap-2">
            <FormInput className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
            {loadingFormFields ? (
              <span>Inspecting PDF AcroForm widgets...</span>
            ) : formWidgets.length === 0 ? (
              <span>No fillable AcroForm fields detected in this PDF. Use PDF Tools → Interactive AcroForm Builder to add fields.</span>
            ) : (
              <span>
                <strong>Interactive Form Mode:</strong> <span className="font-mono tabular-nums">{formWidgets.length}</span> fillable field(s) active on canvas — edit directly below, then save.
              </span>
            )}
            {formErrorMsg && (
              <span className="text-rose-600 dark:text-rose-300 font-semibold">{formErrorMsg}</span>
            )}
          </div>
          {formWidgets.length > 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="acroform-save-btn"
                disabled={savingFormFields}
                onClick={() => handleSaveFilledForm(false)}
                className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-semibold flex items-center gap-1 transition"
              >
                {savingFormFields ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                <span>Save Filled PDF</span>
              </button>
              <button
                type="button"
                data-testid="acroform-flatten-btn"
                disabled={savingFormFields}
                onClick={() => handleSaveFilledForm(true)}
                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold flex items-center gap-1 transition"
              >
                <FileCheck2 className="w-3 h-3" />
                <span>Flatten &amp; Save</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main Content Split: Scrollable PDF Pages + Optional Annotations List Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {viewMode === 'native' ? (
          <div
            key={`${fileName}-native`}
            data-testid="pdf-document-transition"
            className="flex-1 h-full flex animate-pdf-fade-in"
          >
            <iframe
              key={`${fileName}-native-p${selectedPageNumber}`}
              src={`/api/output/${fileName}#page=${selectedPageNumber}`}
              className="flex-1 h-full border-0 bg-slate-200 dark:bg-slate-900"
              title="Generated PDF Viewer"
            />
          </div>
        ) : (
          <div
            ref={scrollContainerRef}
            onScroll={() => {
              if (!dualPdfOpen || !dualSyncScroll || isSyncingScrollRef.current) return;
              const src = scrollContainerRef.current;
              const dst = dualScrollContainerRef.current;
              if (!src || !dst) return;
              isSyncingScrollRef.current = true;
              const ratio = src.scrollHeight > src.clientHeight ? src.scrollTop / (src.scrollHeight - src.clientHeight) : 0;
              dst.scrollTop = ratio * Math.max(0, dst.scrollHeight - dst.clientHeight);
              requestAnimationFrame(() => {
                isSyncingScrollRef.current = false;
              });
            }}
            className="flex-1 overflow-auto bg-slate-200/70 dark:bg-slate-950/80 p-5 flex flex-col items-center gap-6"
          >
            {loadingDoc && (
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 py-12 animate-pdf-fade-in">
                <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
                <span>Rendering interactive PDF pages...</span>
              </div>
            )}

            {loadError && (
              <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800/60 rounded-lg text-xs text-rose-700 dark:text-rose-200 flex items-center gap-2 animate-pdf-fade-in">
                <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <span>{loadError}</span>
              </div>
            )}

            {!loadingDoc && !loadError && (
              <div
                key={fileName}
                data-testid="pdf-document-transition"
                data-spread-mode={spreadMode}
                className={
                  spreadMode === 'spread'
                    ? 'w-full grid grid-cols-1 xl:grid-cols-2 justify-items-center items-start gap-6 animate-pdf-fade-in'
                    : 'w-full flex flex-col items-center gap-6 animate-pdf-fade-in'
                }
              >
                {Array.from({ length: totalPages }).map((_, idx) => {
                  const pageNum = idx + 1;
                  const meta = pageMetas[pageNum];
                  const isSelectedPage = selectedPageNumber === pageNum;
                  const isPageRendered = renderedPages >= pageNum;
                  const pageAnnotations = annotations.filter((a) => a.pageNumber === pageNum);
                  const pageHighlights = pageAnnotations.filter(
                    (a): a is HighlightItem => a.type === 'highlight'
                  );
                  const pageNotes = pageAnnotations.filter(
                    (a): a is StickyNoteItem => a.type === 'sticky-note'
                  );
                  const pageOverlays = overlays.filter((l) => l.pageNumber === pageNum);
                  const pageSearchMatches = allSearchMatches.filter((m) => m.pageNumber === pageNum);

                  return (
                    <div key={pageNum} className="flex flex-col items-center gap-1.5">
                      {/* Page Header Label */}
                      <div className="w-full flex items-center justify-between text-[10px] font-mono text-slate-600 dark:text-slate-400 px-1">
                        <span>
                          Page {pageNum} of {totalPages}
                          {pageSearchMatches.length > 0 && (
                            <span className="ml-2 text-orange-700 dark:text-orange-300 font-semibold">
                              • {pageSearchMatches.length} search match
                              {pageSearchMatches.length === 1 ? '' : 'es'}
                            </span>
                          )}
                          {pageAnnotations.length > 0 && (
                            <span className="ml-2 text-amber-700 dark:text-amber-300 font-semibold">
                              • {pageAnnotations.length} pending annotation
                              {pageAnnotations.length === 1 ? '' : 's'}
                            </span>
                          )}
                          {pageOverlays.length > 0 && (
                            <span className="ml-2 text-blue-700 dark:text-blue-300 font-semibold">
                              • {pageOverlays.length} overlay layer
                              {pageOverlays.length === 1 ? '' : 's'}
                            </span>
                          )}
                        </span>
                        {!isPageRendered && (
                          <span className="text-blue-600 dark:text-blue-400 flex items-center gap-1">
                            <Loader2 className="w-2.5 h-2.5 animate-spin" />
                            Rendering...
                          </span>
                        )}
                      </div>

                      {/* Interactive Page Surface */}
                      <div
                        ref={(el) => {
                          pageContainerRefs.current[pageNum] = el;
                        }}
                        data-testid={`pdf-page-canvas-${pageNum}`}
                        data-rendered={isPageRendered ? 'true' : 'false'}
                        onMouseDown={(e) => handlePageMouseDown(pageNum, e)}
                        onMouseMove={(e) => handlePageMouseMove(pageNum, e)}
                        onMouseUp={(e) => handlePageMouseUp(pageNum, e)}
                        style={{
                          width: meta ? `${meta.width}px` : '760px',
                          height: meta ? `${meta.height}px` : '980px',
                        }}
                        className={`relative bg-white shadow-2xl rounded-sm overflow-visible select-text transition-[opacity,transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                          isPageRendered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
                        } ${
                          isSelectedPage
                            ? 'ring-2 ring-blue-500/80'
                            : 'ring-1 ring-slate-300 dark:ring-slate-700/80'
                        } ${
                          activeTool === 'sticky-note' || activeTool === 'crop'
                            ? 'cursor-crosshair'
                            : activeTool === 'highlight'
                            ? 'cursor-text'
                            : 'cursor-default'
                        }`}
                      >
                        {/* 1. Rendered PDF Bitmap Canvas */}
                        <canvas
                          ref={(el) => {
                            canvasRefs.current[pageNum] = el;
                          }}
                          className="block w-full h-full pointer-events-none select-none"
                        />

                      {/* 2. Search Term Visual Highlights on Page */}
                      {trimmedKeyword.length > 0 && pageSearchMatches.length > 0 && (
                        <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
                          {pageSearchMatches.map((m) => {
                            const isActiveMatch = activeSearchMatch?.id === m.id;
                            return (
                              <div
                                key={m.id}
                                ref={
                                  isActiveMatch
                                    ? (el) => {
                                        activeMatchElRef.current = el;
                                      }
                                    : undefined
                                }
                                data-testid={`search-match-highlight-${m.globalIndex}`}
                                data-active={isActiveMatch ? 'true' : 'false'}
                                style={{
                                  left: `${m.leftPct}%`,
                                  top: `${m.topPct}%`,
                                  width: `${m.widthPct}%`,
                                  height: `${m.heightPct}%`,
                                }}
                                className={`absolute rounded-[2px] transition-all ${
                                  isActiveMatch
                                    ? 'bg-orange-500/55 border-2 border-orange-500 ring-2 ring-amber-300 shadow-[0_0_12px_rgba(249,115,22,0.75)] z-10'
                                    : 'bg-amber-400/35 border border-amber-500/80'
                                }`}
                              />
                            );
                          })}
                        </div>
                      )}

                      {/* 3. Pending Text Highlight Overlays */}
                      <div className="absolute inset-0 pointer-events-none">
                        {pageHighlights.map((hl) =>
                          hl.rects.map((r, rIdx) => {
                            const isSel = selectedAnnotationId === hl.id;
                            return (
                              <div
                                key={`${hl.id}-${rIdx}`}
                                data-annot-ui="true"
                                data-testid={`highlight-overlay-${hl.id}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedAnnotationId(hl.id);
                                  setShowListPanel(true);
                                }}
                                style={{
                                  left: `${r.xNorm * 100}%`,
                                  top: `${r.yNorm * 100}%`,
                                  width: `${r.widthNorm * 100}%`,
                                  height: `${r.heightNorm * 100}%`,
                                  backgroundColor: hl.color,
                                  opacity: hl.opacity,
                                }}
                                title={
                                  hl.comment
                                    ? `${hl.comment}${hl.quotedText ? ` ("${hl.quotedText}")` : ''}`
                                    : hl.quotedText || 'Text Highlight (click to edit/delete)'
                                }
                                className={`absolute pointer-events-auto cursor-pointer rounded-[2px] mix-blend-multiply transition ${
                                  isSel ? 'ring-2 ring-blue-600' : 'hover:ring-1 hover:ring-slate-800'
                                }`}
                              />
                            );
                          })
                        )}
                      </div>

                      {/* 4. Transparent Selectable PDF Text Layer */}
                      <div
                        ref={(el) => {
                          textLayerRefs.current[pageNum] = el;
                        }}
                        className={`absolute inset-0 overflow-hidden ${
                          activeTool === 'sticky-note' || activeTool === 'crop'
                            ? 'pointer-events-none'
                            : 'pointer-events-auto'
                        }`}
                      >
                        {meta?.textSpans.map((sp) => (
                          <span
                            key={sp.id}
                            style={{
                              position: 'absolute',
                              left: `${sp.leftPct}%`,
                              top: `${sp.topPct}%`,
                              width: `${sp.widthPct}%`,
                              height: `${sp.heightPct}%`,
                              fontSize: `${sp.fontSizePx}px`,
                              lineHeight: 1,
                              color: 'transparent',
                              whiteSpace: 'pre',
                              userSelect: 'text',
                              WebkitUserSelect: 'text',
                            }}
                          >
                            {sp.str}
                          </span>
                        ))}
                      </div>

                      {/* 5. Live Drag Box Preview in Highlight Mode */}
                      {activeTool === 'highlight' &&
                        dragState &&
                        dragState.pageNumber === pageNum &&
                        (Math.abs(dragState.currX - dragState.startX) > 0.008 ||
                          Math.abs(dragState.currY - dragState.startY) > 0.008) && (
                          <div
                            style={{
                              left: `${Math.min(dragState.startX, dragState.currX) * 100}%`,
                              top: `${Math.min(dragState.startY, dragState.currY) * 100}%`,
                              width: `${Math.abs(dragState.currX - dragState.startX) * 100}%`,
                              height: `${Math.abs(dragState.currY - dragState.startY) * 100}%`,
                              backgroundColor: activeColor,
                              opacity: 0.38,
                            }}
                            className="absolute pointer-events-none border border-amber-500 rounded-[2px]"
                          />
                        )}

                      {/* 5b. Page Crop Selection Box & Darkened Margin Mask */}
                      {activeTool === 'crop' && (() => {
                        const isLiveDrag =
                          dragState &&
                          dragState.pageNumber === pageNum &&
                          (Math.abs(dragState.currX - dragState.startX) > 0.01 ||
                            Math.abs(dragState.currY - dragState.startY) > 0.01);
                        const box = isLiveDrag
                          ? {
                              xNorm: Math.min(dragState.startX, dragState.currX),
                              yNorm: Math.min(dragState.startY, dragState.currY),
                              widthNorm: Math.abs(dragState.currX - dragState.startX),
                              heightNorm: Math.abs(dragState.currY - dragState.startY),
                              dragging: true,
                            }
                          : pendingCrop && pendingCrop.pageNumber === pageNum
                          ? { ...pendingCrop, dragging: false }
                          : null;

                        if (!box) return null;

                        const xPct = box.xNorm * 100;
                        const yPct = box.yNorm * 100;
                        const wPct = box.widthNorm * 100;
                        const hPct = box.heightNorm * 100;

                        return (
                          <div className="absolute inset-0 overflow-hidden pointer-events-none z-30">
                            {/* Darkened outer margin mask (4 edge bands) */}
                            <div
                              style={{ left: 0, right: 0, top: 0, height: `${yPct}%` }}
                              className="absolute bg-slate-950/55"
                            />
                            <div
                              style={{ left: 0, right: 0, top: `${yPct + hPct}%`, bottom: 0 }}
                              className="absolute bg-slate-950/55"
                            />
                            <div
                              style={{ left: 0, top: `${yPct}%`, height: `${hPct}%`, width: `${xPct}%` }}
                              className="absolute bg-slate-950/55"
                            />
                            <div
                              style={{
                                left: `${xPct + wPct}%`,
                                right: 0,
                                top: `${yPct}%`,
                                height: `${hPct}%`,
                              }}
                              className="absolute bg-slate-950/55"
                            />

                            {/* Interactive Crop Rectangle */}
                            <div
                              data-annot-ui={!box.dragging ? 'true' : undefined}
                              data-testid="crop-selection-box"
                              onMouseDown={
                                !box.dragging
                                  ? (e) => {
                                      e.stopPropagation();
                                      cropAdjustRef.current = {
                                        mode: 'move',
                                        pageNumber: pageNum,
                                        startClientX: e.clientX,
                                        startClientY: e.clientY,
                                        origX: box.xNorm,
                                        origY: box.yNorm,
                                        origW: box.widthNorm,
                                        origH: box.heightNorm,
                                      };
                                    }
                                  : undefined
                              }
                              style={{
                                left: `${xPct}%`,
                                top: `${yPct}%`,
                                width: `${wPct}%`,
                                height: `${hPct}%`,
                              }}
                              className={`absolute border-2 border-dashed border-cyan-400 shadow-[0_0_0_1px_rgba(8,145,178,0.6)] ${
                                box.dragging ? 'pointer-events-none' : 'pointer-events-auto cursor-move'
                              }`}
                            >
                              {/* Subtle rule-of-thirds guides */}
                              <div className="absolute inset-y-0 left-1/3 border-l border-cyan-400/25 pointer-events-none" />
                              <div className="absolute inset-y-0 left-2/3 border-l border-cyan-400/25 pointer-events-none" />
                              <div className="absolute inset-x-0 top-1/3 border-t border-cyan-400/25 pointer-events-none" />
                              <div className="absolute inset-x-0 top-2/3 border-t border-cyan-400/25 pointer-events-none" />

                              {/* Live crop readout badge */}
                              <div className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-950/85 text-cyan-300 font-mono text-[10px] pointer-events-none whitespace-nowrap shadow">
                                {Math.round(wPct)}% × {Math.round(hPct)}%
                                {meta?.ptWidth
                                  ? ` (${Math.round(box.widthNorm * meta.ptWidth)}×${Math.round(
                                      box.heightNorm * meta.ptHeight
                                    )}pt)`
                                  : ''}
                              </div>

                              {/* Corner resize handles */}
                              {!box.dragging &&
                                (
                                  [
                                    { mode: 'nw' as const, cls: '-top-1.5 -left-1.5 cursor-nwse-resize' },
                                    { mode: 'ne' as const, cls: '-top-1.5 -right-1.5 cursor-nesw-resize' },
                                    { mode: 'sw' as const, cls: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
                                    { mode: 'se' as const, cls: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
                                  ] as const
                                ).map((h) => (
                                  <div
                                    key={h.mode}
                                    data-annot-ui="true"
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                      cropAdjustRef.current = {
                                        mode: h.mode,
                                        pageNumber: pageNum,
                                        startClientX: e.clientX,
                                        startClientY: e.clientY,
                                        origX: box.xNorm,
                                        origY: box.yNorm,
                                        origW: box.widthNorm,
                                        origH: box.heightNorm,
                                      };
                                    }}
                                    className={`absolute w-3 h-3 bg-cyan-400 border border-slate-950 rounded-[2px] shadow ${h.cls}`}
                                  />
                                ))}
                            </div>
                          </div>
                        );
                      })()}

                      {/* 6. Interactive Baked Annotation Indicators (for already-baked PDFs) */}
                      {meta?.bakedAnnots.map((ba) => (
                        <div
                          key={ba.id}
                          data-annot-ui="true"
                          style={{
                            left: `${ba.xPct}%`,
                            top: `${ba.yPct}%`,
                            width: `${ba.wPct}%`,
                            height: `${ba.hPct}%`,
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenBakedAnnotId((cur) => (cur === ba.id ? null : ba.id));
                          }}
                          title={ba.contents || `Baked ${ba.subtype}`}
                          className="absolute cursor-pointer hover:ring-2 hover:ring-blue-500/70 rounded-[2px]"
                        >
                          {openBakedAnnotId === ba.id && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute left-0 top-full mt-1 z-30 w-56 p-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xl text-slate-900 dark:text-slate-100 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold uppercase">
                                <span>Baked {ba.subtype}</span>
                                <button
                                  type="button"
                                  onClick={() => setOpenBakedAnnotId(null)}
                                  className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                              {ba.author && (
                                <div className="text-[10px] text-slate-600 dark:text-slate-400">By {ba.author}</div>
                              )}
                              <div className="text-[11px] text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                                {ba.contents || '(No comment text)'}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}

                      {/* 7. Quick Floating Action Bar on Text Selection in Select Mode */}
                      {pendingSelection && pendingSelection.pageNumber === pageNum && (() => {
                        const normalizedSel = pendingSelection.quotedText.replace(/\s+/g, ' ').trim().toLowerCase();
                        const matchedHeading =
                          onSmartHeadingFix && canEditHeadings && normalizedSel.length >= 2
                            ? documentHeadings.find(
                                (h) => h.text.replace(/\s+/g, ' ').trim().toLowerCase() === normalizedSel
                              ) ||
                              documentHeadings.find((h) => {
                                const ht = h.text.replace(/\s+/g, ' ').trim().toLowerCase();
                                return ht.length >= 2 && (ht.includes(normalizedSel) || normalizedSel.includes(ht));
                              })
                            : undefined;

                        return (
                          <div
                            data-annot-ui="true"
                            data-testid="pdf-selection-popover"
                            style={{
                              left: `${pendingSelection.anchorXNorm * 100}%`,
                              top: `${Math.max(2, pendingSelection.anchorYNorm * 100 - 6)}%`,
                            }}
                            className="absolute -translate-x-1/2 -translate-y-full z-30 flex items-center gap-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md p-1 shadow-xl"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                createHighlight(
                                  pageNum,
                                  pendingSelection.rects,
                                  pendingSelection.quotedText
                                )
                              }
                              className="px-2 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                            >
                              <Highlighter className="w-3 h-3" />
                              <span>Highlight</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                createStickyNote(
                                  pageNum,
                                  pendingSelection.anchorXNorm,
                                  pendingSelection.anchorYNorm,
                                  `"${pendingSelection.quotedText}"`
                                )
                              }
                              className="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                            >
                              <StickyNote className="w-3 h-3" />
                              <span>Note</span>
                            </button>
                            <button
                              type="button"
                              data-testid="selection-copy-text-btn"
                              onClick={() => {
                                navigator.clipboard?.writeText(pendingSelection.quotedText).catch(() => {});
                                setPendingSelection(null);
                                window.getSelection()?.removeAllRanges();
                              }}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 rounded text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                              title="Copy selected text to clipboard"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </button>
                            <button
                              type="button"
                              data-testid="selection-quick-redact-btn"
                              disabled={quickRedacting}
                              onClick={() => handleQuickRedactSelection(pendingSelection)}
                              className="px-2 py-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                              title="Permanently black-box redact this selected text"
                            >
                              {quickRedacting ? <Loader2 className="w-3 h-3 animate-spin" /> : <ShieldAlert className="w-3 h-3" />}
                              <span>Quick Redact</span>
                            </button>
                            {matchedHeading && matchedHeading.smartTargetLevel !== matchedHeading.level && (
                              <button
                                type="button"
                                data-testid="selection-smart-heading-fix-btn"
                                disabled={isFixingHeading}
                                onClick={() => {
                                  setPendingSelection(null);
                                  window.getSelection()?.removeAllRanges();
                                  onSmartHeadingFix?.(matchedHeading.index, matchedHeading.smartTargetLevel);
                                }}
                                className="px-2 py-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
                                title={`Re-level "${matchedHeading.text}" from H${matchedHeading.level} to H${matchedHeading.smartTargetLevel}`}
                              >
                                <Wand2 className="w-3 h-3" />
                                <span className="font-mono tabular-nums">
                                  Fix H{matchedHeading.level} → H{matchedHeading.smartTargetLevel}
                                </span>
                              </button>
                            )}
                          </div>
                        );
                      })()}

                      {/* 7b. Interactive AcroForm Overlay Inputs */}
                      {fillFormMode &&
                        formWidgets
                          .filter((w) => w.pageNumber === pageNum)
                          .map((w) => {
                            const curVal = formValues[w.name] ?? w.value;
                            return (
                              <div
                                key={`${w.name}-${w.pageNumber}-${w.xNorm}-${w.yNorm}`}
                                data-annot-ui="true"
                                data-testid={`acroform-overlay-${w.name}`}
                                style={{
                                  left: `${w.xNorm * 100}%`,
                                  top: `${w.yNorm * 100}%`,
                                  width: `${Math.max(3, w.widthNorm * 100)}%`,
                                  height: `${Math.max(2.2, w.heightNorm * 100)}%`,
                                }}
                                onMouseDown={(e) => e.stopPropagation()}
                                className="absolute z-30 flex items-center"
                                title={`${w.name} (${w.fieldType})`}
                              >
                                {w.fieldType === 'checkbox' ? (
                                  <input
                                    type="checkbox"
                                    disabled={w.readOnly}
                                    checked={Boolean(curVal)}
                                    onChange={(e) =>
                                      setFormValues((prev) => ({ ...prev, [w.name]: e.target.checked }))
                                    }
                                    className="w-full h-full accent-sky-600 cursor-pointer bg-white/90 border border-sky-500 rounded-sm"
                                  />
                                ) : w.fieldType === 'dropdown' || w.fieldType === 'optionlist' ? (
                                  <select
                                    disabled={w.readOnly}
                                    value={Array.isArray(curVal) ? curVal[0] || '' : String(curVal || '')}
                                    onChange={(e) =>
                                      setFormValues((prev) => ({ ...prev, [w.name]: e.target.value }))
                                    }
                                    className="w-full h-full px-1 bg-sky-50/95 border border-sky-500 rounded-sm text-[11px] text-slate-900 focus:outline-none focus:ring-1 focus:ring-sky-600"
                                  >
                                    {(w.options || []).map((opt) => (
                                      <option key={opt} value={opt}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                ) : w.fieldType === 'radio' ? (
                                  <select
                                    disabled={w.readOnly}
                                    value={String(curVal || '')}
                                    onChange={(e) =>
                                      setFormValues((prev) => ({ ...prev, [w.name]: e.target.value }))
                                    }
                                    className="w-full h-full px-1 bg-sky-50/95 border border-sky-500 rounded-sm text-[11px] text-slate-900"
                                  >
                                    {(w.options || [String(curVal || 'Option')]).map((opt) => (
                                      <option key={opt} value={opt}>
                                        {opt}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type="text"
                                    disabled={w.readOnly}
                                    value={String(curVal ?? '')}
                                    onChange={(e) =>
                                      setFormValues((prev) => ({ ...prev, [w.name]: e.target.value }))
                                    }
                                    placeholder={w.name}
                                    className="w-full h-full px-1.5 bg-sky-50/95 border border-sky-500 rounded-sm text-[11px] text-slate-900 focus:outline-none focus:ring-1 focus:ring-sky-600"
                                  />
                                )}
                              </div>
                            );
                          })}

                      {/* 8. Sticky Note Pins & Popover Editors */}
                      {pageNotes.map((note) => {
                        const isOpen = openStickyId === note.id;
                        const isSel = selectedAnnotationId === note.id;
                        const placeLeft = note.xNorm > 0.65;
                        const placeTop = note.yNorm > 0.72;

                        return (
                          <div
                            key={note.id}
                            data-annot-ui="true"
                            style={{
                              left: `${note.xNorm * 100}%`,
                              top: `${note.yNorm * 100}%`,
                            }}
                            className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                          >
                            {/* Sticky Note Pin Button */}
                            <button
                              type="button"
                              data-testid={`sticky-note-pin-${note.id}`}
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                draggingNoteRef.current = {
                                  id: note.id,
                                  pageNumber: pageNum,
                                  moved: false,
                                  startClientX: e.clientX,
                                  startClientY: e.clientY,
                                };
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (draggingNoteRef.current?.moved) return;
                                setSelectedAnnotationId(note.id);
                                setOpenStickyId((cur) => (cur === note.id ? null : note.id));
                              }}
                              style={{ backgroundColor: note.color }}
                              title={note.text || 'Empty sticky note — click to edit'}
                              className={`w-7 h-7 rounded-md shadow-lg border-2 flex items-center justify-center text-slate-900 transition-transform hover:scale-110 cursor-grab active:cursor-grabbing ${
                                isSel || isOpen ? 'border-blue-600 ring-2 ring-blue-400/60' : 'border-slate-900/60'
                              }`}
                            >
                              <StickyNote className="w-4 h-4" />
                            </button>

                            {/* Open Sticky Note Popover Editor */}
                            {isOpen && (
                              <div
                                data-testid={`sticky-note-popover-${note.id}`}
                                onClick={(e) => e.stopPropagation()}
                                className={`absolute z-30 w-64 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg shadow-2xl p-2.5 space-y-2 text-xs text-slate-900 dark:text-slate-100 ${
                                  placeLeft ? 'right-full mr-2' : 'left-full ml-2'
                                } ${placeTop ? 'bottom-0' : 'top-0'}`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className="w-2.5 h-2.5 rounded-sm border border-slate-300 dark:border-slate-700"
                                      style={{ backgroundColor: note.color }}
                                    />
                                    <span className="font-semibold text-[11px] text-slate-800 dark:text-slate-200">
                                      Sticky Note • P{note.pageNumber}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => deleteAnnotation(note.id)}
                                      className="p-1 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded"
                                      title="Delete sticky note"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setOpenStickyId(null)}
                                      className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white rounded"
                                      title="Collapse"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                <textarea
                                  autoFocus
                                  data-testid="sticky-note-textarea"
                                  rows={3}
                                  value={note.text}
                                  onChange={(e) =>
                                    updateAnnotation(note.id, (item) =>
                                      item.type === 'sticky-note'
                                        ? { ...item, text: e.target.value }
                                        : item
                                    )
                                  }
                                  placeholder="Write your sticky note comment..."
                                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded p-2 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-y"
                                />

                                <div className="flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1">
                                    {ANNOTATION_COLORS.map((c) => (
                                      <button
                                        key={c.id}
                                        type="button"
                                        onClick={() =>
                                          updateAnnotation(note.id, (item) => ({
                                            ...item,
                                            color: c.hex,
                                          }))
                                        }
                                        className={`w-3.5 h-3.5 rounded-sm ${c.bgClass} ${
                                          note.color === c.hex
                                            ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-1 ring-offset-white dark:ring-offset-slate-900'
                                            : 'opacity-65'
                                        }`}
                                        title={c.label}
                                      />
                                    ))}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setOpenStickyId(null)}
                                    className="px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded text-[10px] font-semibold"
                                  >
                                    Done
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {/* 9. Absolutely Positioned Overlay Layers (Text, Image Stamps, Signatures) */}
                      {pageOverlays.map((layer, layerIdx) => {
                        const isSel = selectedOverlayId === layer.id;
                        const pageWidthPx = meta?.width || 760;
                        const fontPx =
                          layer.type === 'text'
                            ? Math.max(7, layer.fontSizePt * (pageWidthPx / 595))
                            : 12;

                        return (
                          <div
                            key={layer.id}
                            data-annot-ui="true"
                            data-testid={`overlay-layer-${layer.id}`}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              onSelectPage(pageNum);
                              setSelectedOverlayId(layer.id);
                              setShowOverlayEditor(true);
                              draggingOverlayRef.current = {
                                id: layer.id,
                                pageNumber: pageNum,
                                startClientX: e.clientX,
                                startClientY: e.clientY,
                                origX: layer.xNorm,
                                origY: layer.yNorm,
                                widthNorm: layer.widthNorm,
                                heightNorm: layer.heightNorm,
                              };
                            }}
                            style={{
                              left: `${layer.xNorm * 100}%`,
                              top: `${layer.yNorm * 100}%`,
                              width: `${layer.widthNorm * 100}%`,
                              height: `${layer.heightNorm * 100}%`,
                              opacity: layer.opacity,
                              transform: `rotate(${layer.rotation}deg)`,
                              transformOrigin: 'center center',
                              zIndex: 25 + layerIdx,
                            }}
                            className={`absolute cursor-move select-none transition-shadow ${
                              isSel
                                ? 'ring-2 ring-blue-500 shadow-lg'
                                : 'hover:ring-1 hover:ring-blue-400/70'
                            }`}
                          >
                            {layer.type === 'text' ? (
                              <div
                                style={{
                                  fontSize: `${fontPx}px`,
                                  color: layer.color,
                                  backgroundColor: layer.backgroundColor || 'transparent',
                                  border: layer.borderColor
                                    ? `1.5px solid ${layer.borderColor}`
                                    : '1px dashed rgba(148,163,184,0.35)',
                                  fontWeight: layer.bold ? 700 : 400,
                                  lineHeight: 1.25,
                                }}
                                className="w-full h-full px-2 py-1 rounded-[2px] flex items-center justify-center text-center whitespace-pre-wrap break-words overflow-hidden"
                              >
                                {layer.text || 'Text Layer'}
                              </div>
                            ) : (
                              <img
                                src={layer.imageDataUrl}
                                alt={layer.label}
                                draggable={false}
                                className="w-full h-full object-fill pointer-events-none select-none"
                              />
                            )}

                            {isSel && (
                              <div
                                data-annot-ui="true"
                                data-testid={`overlay-resize-${layer.id}`}
                                title="Drag to resize layer"
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  resizingOverlayRef.current = {
                                    id: layer.id,
                                    pageNumber: pageNum,
                                    startClientX: e.clientX,
                                    startClientY: e.clientY,
                                    xNorm: layer.xNorm,
                                    yNorm: layer.yNorm,
                                    origW: layer.widthNorm,
                                    origH: layer.heightNorm,
                                  };
                                }}
                                className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-blue-500 border-2 border-white rounded-sm cursor-nwse-resize shadow"
                              />
                            )}
                          </div>
                        );
                      })}

                      {/* 10. Interactive High-DPI Magnifier Loupe (400%-800%) */}
                      {loupeEnabled && loupeState && loupeState.pageNumber === pageNum && (
                        <div
                          data-testid="viewer-magnifier-loupe"
                          style={{
                            left: `${clamp(loupeState.xNorm * 100, 12, 88)}%`,
                            top: `${clamp(loupeState.yNorm * 100, 12, 88)}%`,
                          }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-2 border-cyan-500 shadow-2xl pointer-events-none z-40 overflow-hidden bg-white flex items-center justify-center"
                        >
                          {loupeState.previewDataUrl ? (
                            <img
                              src={loupeState.previewDataUrl}
                              alt="Magnified PDF region"
                              className="w-full h-full object-cover"
                            />
                          ) : null}
                          <div className="absolute inset-x-0 top-1/2 border-t border-cyan-500/45" />
                          <div className="absolute inset-y-0 left-1/2 border-l border-cyan-500/45" />
                          <div className="absolute bottom-1.5 px-1.5 py-0.5 rounded bg-slate-950/85 text-cyan-300 font-mono text-[9px]">
                            {loupeScale * 100}% · {Math.round(loupeState.xNorm * 100)}%,{Math.round(loupeState.yNorm * 100)}%
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              </div>
            )}
          </div>
        )}

        {/* Side-by-Side Dual-PDF Synchronized Reader & Inspector */}
        {dualPdfOpen && (
          <div
            data-testid="dual-pdf-reader-pane"
            className="w-1/2 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 flex flex-col overflow-hidden"
          >
            <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2 min-w-0">
                <Columns2 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <select
                  data-testid="dual-pdf-file-select"
                  value={dualPdfFileName}
                  onChange={(e) => setDualPdfFileName(e.target.value)}
                  className="max-w-[210px] px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-[11px] text-slate-800 dark:text-slate-100 truncate"
                >
                  {[fileName, ...(recentFiles || []).map((r) => r.fileName)]
                    .filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i)
                    .map((fn) => (
                      <option key={fn} value={fn}>
                        {fn}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <label className="flex items-center gap-1 cursor-pointer text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={dualSyncScroll}
                    onChange={(e) => setDualSyncScroll(e.target.checked)}
                    className="rounded accent-indigo-600"
                  />
                  <span>Sync Scroll</span>
                </label>
                <button
                  type="button"
                  onClick={() => setDualPdfOpen(false)}
                  className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  title="Close Dual Reader"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div
              ref={dualScrollContainerRef}
              onScroll={() => {
                if (!dualSyncScroll || isSyncingScrollRef.current) return;
                const src = dualScrollContainerRef.current;
                const dst = scrollContainerRef.current;
                if (!src || !dst) return;
                isSyncingScrollRef.current = true;
                const ratio = src.scrollHeight > src.clientHeight ? src.scrollTop / (src.scrollHeight - src.clientHeight) : 0;
                dst.scrollTop = ratio * Math.max(0, dst.scrollHeight - dst.clientHeight);
                requestAnimationFrame(() => {
                  isSyncingScrollRef.current = false;
                });
              }}
              className="flex-1 overflow-auto p-4 flex flex-col items-center gap-5"
            >
              {dualLoading && (
                <div className="flex items-center gap-2 text-xs text-slate-500 py-10">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
                  <span>Loading comparison PDF...</span>
                </div>
              )}
              {!dualLoading &&
                dualPages.map((dp) => (
                  <div key={dp.pageNumber} className="shadow-lg bg-white border border-slate-300 dark:border-slate-700">
                    <canvas
                      ref={(el) => {
                        dualCanvasRefs.current[dp.pageNumber] = el;
                      }}
                      width={dp.width}
                      height={dp.height}
                      className="block max-w-full h-auto"
                    />
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Right Side Panel: Pending Notes & Highlights List */}
        {showListPanel && (
          <aside
            data-testid="annotations-list-panel"
            className="w-72 shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col overflow-hidden text-xs"
          >
            <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-200">
                <MessageSquare className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span className="tabular-nums">Annotations ({annotations.length})</span>
              </div>
              <div className="flex items-center gap-1.5">
                {annotations.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onChangeAnnotations([]);
                      setSelectedAnnotationId(null);
                      setOpenStickyId(null);
                    }}
                    className="text-[10px] text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 px-1.5 py-0.5 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    Clear All
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowListPanel(false)}
                  className="p-0.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="px-3 py-1.5 border-b border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-slate-900/40 flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-400 tabular-nums">
              <span>{stickyCount} Sticky Note{stickyCount === 1 ? '' : 's'}</span>
              <span>{highlightCount} Highlight{highlightCount === 1 ? '' : 's'}</span>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-2 bg-white dark:bg-slate-950">
              {annotations.length === 0 ? (
                <div className="p-4 text-center text-slate-500 text-[11px] space-y-1.5">
                  <p>No pending notes or highlights yet.</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-600">
                    Use Highlight or Sticky Note above to annotate the PDF preview, then bake them into your download.
                  </p>
                </div>
              ) : (
                annotations.map((ann) => {
                  const isSel = selectedAnnotationId === ann.id;
                  return (
                    <div
                      key={ann.id}
                      onClick={() => {
                        setSelectedAnnotationId(ann.id);
                        onSelectPage(ann.pageNumber);
                        if (ann.type === 'sticky-note') {
                          setOpenStickyId(ann.id);
                        }
                      }}
                      className={`p-2 rounded-lg border cursor-pointer transition space-y-1.5 ${
                        isSel
                          ? 'bg-blue-50 dark:bg-slate-900 border-blue-400 dark:border-blue-500/70'
                          : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0 border border-slate-300 dark:border-slate-700"
                            style={{ backgroundColor: ann.color }}
                          />
                          {ann.type === 'sticky-note' ? (
                            <StickyNote className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                          ) : (
                            <Highlighter className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />
                          )}
                          <span className="font-semibold text-slate-900 dark:text-slate-200 text-[11px]">
                            {ann.type === 'sticky-note' ? 'Sticky Note' : 'Highlight'}
                          </span>
                          <span className="px-1.5 py-0.2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded font-mono text-[9px]">
                            P{ann.pageNumber}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteAnnotation(ann.id);
                          }}
                          className="p-0.5 text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 rounded"
                          title="Remove annotation"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      {ann.type === 'sticky-note' ? (
                        <textarea
                          rows={2}
                          value={ann.text}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            updateAnnotation(ann.id, (item) =>
                              item.type === 'sticky-note' ? { ...item, text: e.target.value } : item
                            )
                          }
                          placeholder="Enter sticky note comment..."
                          className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded p-1.5 text-[11px] text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-blue-500"
                        />
                      ) : (
                        <div className="space-y-1">
                          {ann.quotedText && (
                            <div className="text-[10px] text-amber-900 dark:text-amber-200/90 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/40 rounded px-1.5 py-1 italic line-clamp-2">
                              "{ann.quotedText}"
                            </div>
                          )}
                          <input
                            type="text"
                            value={ann.comment}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              updateAnnotation(ann.id, (item) =>
                                item.type === 'highlight'
                                  ? { ...item, comment: e.target.value }
                                  : item
                              )
                            }
                            placeholder="Optional highlight note..."
                            className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded px-1.5 py-1 text-[11px] text-slate-900 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-amber-500"
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {annotations.length > 0 && (
              <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 space-y-1.5">
                <button
                  type="button"
                  disabled={isBaking || validAnnotationCount === 0}
                  onClick={() => onBakeAnnotations(true)}
                  className="w-full py-1.5 px-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-md font-semibold text-xs flex items-center justify-center gap-1.5 shadow transition"
                >
                  {isBaking ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span className="tabular-nums">Bake &amp; Download PDF ({validAnnotationCount})</span>
                </button>
              </div>
            )}
          </aside>
        )}
        {/* Right Side Panel: Overlay Editor */}
        {showOverlayEditor && (
          <OverlayEditorPanel
            selectedPageNumber={selectedPageNumber}
            overlays={overlays}
            selectedLayerId={selectedOverlayId}
            onSelectLayer={setSelectedOverlayId}
            onChangeOverlays={onChangeOverlays}
            onSelectPage={onSelectPage}
            onClose={() => setShowOverlayEditor(false)}
            onBakeNow={onBakeAnnotations}
            isBaking={isBaking}
            totalBakeCount={totalBakeCount}
          />
        )}
      </div>
    </div>
  );
};
