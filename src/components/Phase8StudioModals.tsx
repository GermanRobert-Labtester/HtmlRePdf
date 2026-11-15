/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  ShieldCheck,
  FileText,
  BookOpen,
  Bookmark,
  Loader2,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  History,
  Table2,
  LayoutGrid,
  Printer,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  usePersistedToolState,
} from './studioToolsShared';
import {
  PRINT_SHEET_PROFILES,
  PrintSheetProfile,
  buildSheetSimulatorSrcDoc,
  PageMarginBoxesConfig,
  MARGIN_BOX_PRESETS,
  compilePageMarginBoxesCss,
  DocumentRevisionEntry,
  computeLineDiff,
  SmartTableThemeId,
  SmartTableFormulaId,
  SmartTableColumn,
  generateSmartTableHtml,
  generateSmartTableMarkdown,
} from '../lib/phase8WorkspaceHelpers';

interface Phase8ModalProps {
  isOpen: boolean;
  onClose: () => void;
  historyList: HistoryPdfOption[];
  initialFileName?: string;
  onSuccess?: (result: StudioToolResult) => void;
  onCompleted?: () => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

// ============================================================================
// A1. DIGITAL WATERMARK & PROVENANCE STAMP MODAL
// ============================================================================

export const ProvenanceWatermarkModal: React.FC<Phase8ModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [recipientOrIssuer, setRecipientOrIssuer] = usePersistedToolState<string>(
    'p8.prov.issuer',
    'ACME Legal Distribution'
  );
  const [documentId, setDocumentId] = usePersistedToolState<string>('p8.prov.docId', 'DOC-2026-PROV-001');
  const [watermarkText, setWatermarkText] = usePersistedToolState<string>(
    'p8.prov.text',
    'CONFIDENTIAL · PROVENANCE VERIFIED'
  );
  const [secretKey, setSecretKey] = useState<string>('studio-provenance-key-2026');
  const [opacity, setOpacity] = usePersistedToolState<number>('p8.prov.opacity', 0.14);
  const [embedZeroWidthCanary, setEmbedZeroWidthCanary] = usePersistedToolState<boolean>('p8.prov.zw', true);
  const [embedMicroDots, setEmbedMicroDots] = usePersistedToolState<boolean>('p8.prov.dots', true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stampResult, setStampResult] = useState<StudioToolResult | null>(null);
  const [verifyReport, setVerifyReport] = useState<any | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
      setVerifyReport(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleStamp = async () => {
    if (!selectedFile) return;
    setIsBusy(true);
    setError(null);
    setVerifyReport(null);
    try {
      const res = await fetch('/api/provenance-watermark-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          issuer: recipientOrIssuer,
          documentId,
          watermarkText,
          opacity,
          embedZeroWidthCanary,
          embedMicroDots,
          secretKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Provenance stamping failed');
      setStampResult(data);
      setSelectedFile(data.fileName || selectedFile);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Provenance stamping failed');
    } finally {
      setIsBusy(false);
    }
  };

  const handleVerify = async () => {
    const targetFile = stampResult?.fileName || selectedFile;
    if (!targetFile) return;
    setIsBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/verify-provenance-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: targetFile, secretKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Provenance verification failed');
      setVerifyReport(data);
    } catch (err: any) {
      setError(err?.message || 'Verification failed');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      data-testid="provenance-watermark-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Digital Watermark &amp; Steganographic Provenance Stamp
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Embed HMAC-SHA256 provenance tags, zero-width canary fingerprints &amp; calibrated tracking dots
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3.5 text-xs">
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={setSelectedFile}
            disabled={isBusy}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Recipient / Issuing Authority
              </label>
              <input
                data-testid="provenance-recipient-input"
                type="text"
                value={recipientOrIssuer}
                onChange={(e) => setRecipientOrIssuer(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Document Provenance ID
              </label>
              <input
                type="text"
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Diagonal Overlay Text
              </label>
              <input
                type="text"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                HMAC Signing Secret
              </label>
              <input
                type="text"
                value={secretKey}
                onChange={(e) => setSecretKey(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={embedZeroWidthCanary}
                onChange={(e) => setEmbedZeroWidthCanary(e.target.checked)}
                className="rounded accent-emerald-600"
              />
              <span>Zero-Width Unicode Canary</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={embedMicroDots}
                onChange={(e) => setEmbedMicroDots(e.target.checked)}
                className="rounded accent-emerald-600"
              />
              <span>Micro-Dot Matrix Seal</span>
            </label>
            <label className="flex items-center gap-2">
              <span className="font-mono">Opacity {Math.round(opacity * 100)}%</span>
              <input
                type="range"
                min={0.05}
                max={0.45}
                step={0.01}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-24 accent-emerald-600"
              />
            </label>
          </div>

          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {stampResult && (
            <StudioResultBanner
              testIdPrefix="provenance"
              headline="Provenance Watermark Stamped & HMAC Embedded"
              result={stampResult}
              onOpenInViewer={onOpenInViewer}
            />
          )}

          {verifyReport && (
            <div
              data-testid="provenance-verify-report"
              className={`p-3 rounded-xl border space-y-1 font-mono text-[11px] ${
                verifyReport.verified
                  ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-200'
                  : 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200'
              }`}
            >
              <div className="font-sans font-bold flex items-center gap-1.5">
                {verifyReport.verified ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                )}
                <span>{verifyReport.summary}</span>
              </div>
              <div>Issuer: {verifyReport.issuer || '—'} · Doc ID: {verifyReport.documentId || '—'}</div>
              <div>HMAC Valid: {String(verifyReport.hmacValid)} · Canary Detected: {String(verifyReport.canaryDetected)}</div>
              {verifyReport.provenanceHmac && <div className="truncate">HMAC: {verifyReport.provenanceHmac}</div>}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="run-provenance-verify-btn"
            disabled={isBusy || (!selectedFile && !stampResult)}
            onClick={handleVerify}
            className="px-3 py-1.5 rounded-lg border border-emerald-500/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-semibold disabled:opacity-50"
          >
            Verify Provenance Payload
          </button>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">
              Close
            </button>
            <button
              type="button"
              data-testid="run-provenance-stamp-btn"
              disabled={isBusy || !selectedFile}
              onClick={handleStamp}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Stamp Provenance PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// A2. EXECUTIVE BRIEFING & ABSTRACT PAGE MODAL
// ============================================================================

export const ExecutiveBriefingModal: React.FC<
  Phase8ModalProps & {
    activeHtml: string;
    activeMarkdown: string;
    activeMode: string;
    onInsertBriefingHtml: (html: string) => void;
  }
> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  activeHtml,
  activeMarkdown,
  activeMode,
  onInsertBriefingHtml,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [title, setTitle] = usePersistedToolState<string>('p8.brief.title', 'Executive Briefing & Key Abstract');
  const [subtitle, setSubtitle] = usePersistedToolState<string>('p8.brief.sub', 'Board Readiness Synthesis');
  const [tone, setTone] = usePersistedToolState<'executive' | 'technical' | 'board' | 'legal'>('p8.brief.tone', 'executive');
  const [audience, setAudience] = usePersistedToolState<string>('p8.brief.aud', 'Executive Leadership & Stakeholders');
  const [customSummary, setCustomSummary] = useState<string>('');
  const [maxBullets, setMaxBullets] = useState<number>(5);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<{ analysis: any; html: string } | null>(null);
  const [pdfResult, setPdfResult] = useState<StudioToolResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleExtractPreview = async () => {
    setIsBusy(true);
    setError(null);
    try {
      const bodyPayload: Record<string, any> = {
        title,
        subtitle,
        tone,
        audience,
        customSummary: customSummary.trim() || undefined,
        maxBullets,
      };
      if (selectedFile) bodyPayload.fileName = selectedFile;
      if (activeMode === 'markdown' && activeMarkdown.trim()) bodyPayload.markdown = activeMarkdown;
      else if (activeHtml.trim()) bodyPayload.html = activeHtml;

      const res = await fetch('/api/preview-executive-briefing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to synthesize briefing');
      setPreviewData(data);
    } catch (err: any) {
      setError(err?.message || 'Briefing preview failed');
    } finally {
      setIsBusy(false);
    }
  };

  const handlePrependPdf = async () => {
    if (!selectedFile) return;
    setIsBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/prepend-executive-briefing-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          title,
          subtitle,
          tone,
          audience,
          customSummary: customSummary.trim() || undefined,
          maxBullets,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to prepend briefing PDF');
      setPdfResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Failed to prepend briefing PDF');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      data-testid="executive-briefing-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Executive Briefing &amp; Abstract Page Synthesizer
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Extract key metrics &amp; takeaways from HTML, Markdown, or PDFs into a crisp board briefing sheet
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3.5 text-xs">
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={setSelectedFile}
            disabled={isBusy}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block font-semibold mb-1">Briefing Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Tone Profile</label>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as any)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="executive">Executive</option>
                <option value="board">Board of Directors</option>
                <option value="technical">Technical Architecture</option>
                <option value="legal">Legal / Regulatory</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Max Takeaways ({maxBullets})</label>
              <input
                type="range"
                min={3}
                max={8}
                value={maxBullets}
                onChange={(e) => setMaxBullets(Number(e.target.value))}
                className="w-full accent-blue-600 mt-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Briefing Subtitle"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <input
              type="text"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              placeholder="Target Audience"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <textarea
            value={customSummary}
            onChange={(e) => setCustomSummary(e.target.value)}
            rows={2}
            placeholder="Optional custom abstract summary override (leave blank for automatic synthesis)..."
            className="w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
          />

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="extract-briefing-takeaways-btn"
              disabled={isBusy}
              onClick={handleExtractPreview}
              className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Extract Key Takeaways &amp; Metrics</span>
            </button>
            {previewData?.html && (
              <button
                type="button"
                data-testid="insert-briefing-html-btn"
                onClick={() => {
                  onInsertBriefingHtml(previewData.html);
                  onClose();
                }}
                className="px-3.5 py-1.5 rounded-lg border border-blue-400 text-blue-700 dark:text-blue-300 font-semibold"
              >
                Insert Briefing Page into Editor
              </button>
            )}
          </div>

          {previewData && (
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-400">
                <span>
                  {previewData.analysis?.wordCount ?? 0} words · ~{previewData.analysis?.estimatedReadMinutes ?? 1} min read
                </span>
                <span>Metrics: {(previewData.analysis?.extractedMetrics || []).join(' · ') || 'Auto'}</span>
              </div>
              <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                {previewData.analysis?.abstractParagraph}
              </p>
              <ul className="list-disc pl-5 space-y-1 text-slate-700 dark:text-slate-300">
                {(previewData.analysis?.keyTakeaways || []).map((k: string, idx: number) => (
                  <li key={idx}>{k}</li>
                ))}
              </ul>
            </div>
          )}

          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700">
              {error}
            </div>
          )}

          {pdfResult && (
            <StudioResultBanner
              testIdPrefix="executive-briefing"
              headline="Executive Briefing Prepended to PDF"
              result={pdfResult}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">
            Close
          </button>
          <button
            type="button"
            data-testid="run-executive-briefing-pdf-btn"
            disabled={isBusy || !selectedFile}
            onClick={handlePrependPdf}
            className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Prepend Briefing Page to PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// A3. ACADEMIC CITATION, FOOTNOTE & BIBLIOGRAPHY ENGINE MODAL
// ============================================================================

const SAMPLE_CITATIONS_TEXT = `# Distributed Print Architecture & PDF Provenance

Modern automated publishing pipelines combine deterministic headless Chromium rendering [@smith2025] with cryptographic HMAC provenance signatures [@chen2024]. Strict margin-box pagination ensures consistent regulatory filings.[^1]

[^1]: Verified against ISO 32000-2 PDF 2.0 pagination criteria.`;

const SAMPLE_BIBTEX = `@article{smith2025,
  author = {Smith, Elena and Patel, Raj},
  title = {Deterministic Vector PDF Pipelines in Production},
  journal = {Journal of Digital Typography},
  year = {2025}
}
@inproceedings{chen2024,
  author = {Chen, Marcus},
  title = {Tamper-Evident Provenance Watermarks for Enterprise Documents},
  booktitle = {ACM Document Engineering},
  year = {2024}
}`;

export const AcademicCitationsModal: React.FC<
  Phase8ModalProps & {
    onApplyCompiledHtml: (compiledHtml: string) => void;
  }
> = ({
  isOpen,
  onClose,
  onApplyCompiledHtml,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [title, setTitle] = usePersistedToolState<string>(
    'p8.cite.title',
    'Distributed Print Architecture & PDF Provenance'
  );
  const [citationStyle, setCitationStyle] = usePersistedToolState<'ieee' | 'apa' | 'bluebook'>('p8.cite.style', 'ieee');
  const [sourceText, setSourceText] = useState<string>(SAMPLE_CITATIONS_TEXT);
  const [bibtexOrJson, setBibtexOrJson] = useState<string>(SAMPLE_BIBTEX);
  const [includeBibliography, setIncludeBibliography] = useState<boolean>(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [compiled, setCompiled] = useState<{
    compiledHtml: string;
    citationStyle: string;
    bibliographyCount: number;
    footnoteCount: number;
    resolvedKeys: string[];
  } | null>(null);
  const [pdfResult, setPdfResult] = useState<StudioToolResult | null>(null);

  useEffect(() => {
    if (isOpen) setError(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const compilePreview = async () => {
    setIsBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/compile-citations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, citationStyle, sourceText, bibtexOrJson, includeBibliography }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Citation compilation failed');
      setCompiled(data);
      return data;
    } catch (err: any) {
      setError(err?.message || 'Compilation failed');
      return null;
    } finally {
      setIsBusy(false);
    }
  };

  const renderPdf = async () => {
    setIsBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/compile-citations-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, citationStyle, sourceText, bibtexOrJson, includeBibliography, pageSize: 'A4' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Citation PDF render failed');
      setPdfResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'PDF render failed');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      data-testid="academic-citations-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Academic Citation, Footnote &amp; Bibliography Engine
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Resolve [@citationKey] &amp; [^footnote] syntax against BibTeX/CSL JSON in IEEE, APA 7th, or Bluebook format
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Manuscript Title"
              className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <select
              data-testid="citation-style-select"
              value={citationStyle}
              onChange={(e) => setCitationStyle(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
            >
              <option value="ieee">IEEE Numbered [1]</option>
              <option value="apa">APA 7th Author-Year</option>
              <option value="bluebook">Legal Bluebook</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Manuscript Text with [@key] &amp; [^note]</label>
              <textarea
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                rows={7}
                className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">BibTeX / CSL-JSON Bibliography Database</label>
              <textarea
                value={bibtexOrJson}
                onChange={(e) => setBibtexOrJson(e.target.value)}
                rows={7}
                className="w-full p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeBibliography}
                onChange={(e) => setIncludeBibliography(e.target.checked)}
                className="rounded accent-indigo-600"
              />
              <span>Auto-append Formatted References / Bibliography Section</span>
            </label>
            <button
              type="button"
              onClick={compilePreview}
              disabled={isBusy}
              className="px-3 py-1 rounded-lg border border-indigo-400 text-indigo-700 dark:text-indigo-300 font-semibold"
            >
              Compile Citations Preview
            </button>
          </div>

          {compiled && (
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
              <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                Style: {compiled.citationStyle.toUpperCase()} · Resolved {compiled.resolvedKeys.length} citation(s) ·{' '}
                {compiled.footnoteCount} footnote(s) · {compiled.bibliographyCount} bibliography item(s)
              </div>
              <div
                className="p-3 rounded bg-white text-slate-900 border border-slate-200 max-h-40 overflow-y-auto text-[11px]"
                dangerouslySetInnerHTML={{ __html: compiled.compiledHtml }}
              />
            </div>
          )}

          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700">
              {error}
            </div>
          )}

          {pdfResult && (
            <StudioResultBanner
              testIdPrefix="citations"
              headline="Typeset Academic PDF Rendered"
              result={pdfResult}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex flex-wrap justify-between gap-2">
          <button
            type="button"
            data-testid="apply-citations-editor-btn"
            disabled={isBusy}
            onClick={async () => {
              const res = compiled || (await compilePreview());
              if (res?.compiledHtml) {
                onApplyCompiledHtml(res.compiledHtml);
                onClose();
              }
            }}
            className="px-3.5 py-1.5 rounded-lg border border-indigo-500/50 text-indigo-700 dark:text-indigo-300 text-xs font-semibold"
          >
            Apply Compiled HTML to Editor
          </button>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">
              Close
            </button>
            <button
              type="button"
              data-testid="render-citations-pdf-btn"
              disabled={isBusy}
              onClick={renderPdf}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Render Typeset Citations PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// A4. INTERACTIVE PDF BOOKMARKS, NAMED DESTINATIONS & JUMP-ACTION BUILDER
// ============================================================================

export const PdfBookmarksBuilderModal: React.FC<Phase8ModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [bookmarks, setBookmarks] = useState<
    Array<{ title: string; pageNumber: number; level: 1 | 2; yPercent: number; namedDest: string }>
  >([
    { title: '1. Executive Overview', pageNumber: 1, level: 1, yPercent: 10, namedDest: 'exec_overview' },
  ]);
  const [appendJumpButtons, setAppendJumpButtons] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pdfResult, setPdfResult] = useState<StudioToolResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleAutoDetect = async () => {
    if (!selectedFile) return;
    setIsBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/pdf-bookmarks/${encodeURIComponent(selectedFile)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to detect bookmarks');
      if (Array.isArray(data.candidates) && data.candidates.length > 0) {
        setBookmarks(
          data.candidates.map((c: any, idx: number) => ({
            title: c.title || `Section ${idx + 1}`,
            pageNumber: Number(c.pageNumber) || 1,
            level: c.level === 2 ? 2 : 1,
            yPercent: Number(c.yPercent ?? 12),
            namedDest: c.namedDest || `sec_${idx + 1}`,
          }))
        );
      }
    } catch (err: any) {
      setError(err?.message || 'Auto-detect failed');
    } finally {
      setIsBusy(false);
    }
  };

  const handleBuild = async () => {
    if (!selectedFile || bookmarks.length === 0) return;
    setIsBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/build-pdf-bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: selectedFile, bookmarks, appendJumpButtons }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to build bookmarks');
      setPdfResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Build bookmarks failed');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      data-testid="pdf-bookmarks-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bookmark className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Interactive PDF Bookmarks &amp; Named Destinations Builder
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Compile hierarchical /Outlines tree, ISO named destinations &amp; interactive /GoTo jump actions
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3 text-xs">
          <div className="flex flex-wrap items-end gap-2">
            <div className="flex-1 min-w-[240px]">
              <StudioSourceSelector
                selectedFile={selectedFile}
                historyList={historyList}
                onChangeFile={setSelectedFile}
                disabled={isBusy}
              />
            </div>
            <button
              type="button"
              data-testid="auto-detect-bookmarks-btn"
              disabled={isBusy || !selectedFile}
              onClick={handleAutoDetect}
              className="px-3 py-1.5 rounded-lg border border-blue-400 text-blue-700 dark:text-blue-300 font-semibold"
            >
              Auto-Detect Headings
            </button>
          </div>

          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            {bookmarks.map((bm, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                <input
                  value={bm.title}
                  onChange={(e) =>
                    setBookmarks((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                  }
                  placeholder="Bookmark Title"
                  className="col-span-5 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
                <input
                  type="number"
                  min={1}
                  value={bm.pageNumber}
                  onChange={(e) =>
                    setBookmarks((p) =>
                      p.map((x, i) => (i === idx ? { ...x, pageNumber: Math.max(1, Number(e.target.value)) } : x))
                    )
                  }
                  className="col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  title="Target Page"
                />
                <select
                  value={bm.level}
                  onChange={(e) =>
                    setBookmarks((p) => p.map((x, i) => (i === idx ? { ...x, level: Number(e.target.value) === 2 ? 2 : 1 } : x)))
                  }
                  className="col-span-2 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                >
                  <option value={1}>H1</option>
                  <option value={2}>H2</option>
                </select>
                <input
                  value={bm.namedDest}
                  onChange={(e) =>
                    setBookmarks((p) => p.map((x, i) => (i === idx ? { ...x, namedDest: e.target.value } : x)))
                  }
                  placeholder="dest_slug"
                  className="col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setBookmarks((p) => p.filter((_, i) => i !== idx))}
                  className="col-span-1 flex justify-center text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                setBookmarks((p) => [
                  ...p,
                  {
                    title: `Section ${p.length + 1}`,
                    pageNumber: 1,
                    level: 1,
                    yPercent: 15,
                    namedDest: `sec_${p.length + 1}`,
                  },
                ])
              }
              className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Add Bookmark Node</span>
            </button>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={appendJumpButtons}
                onChange={(e) => setAppendJumpButtons(e.target.checked)}
                className="rounded accent-blue-600"
              />
              <span>Embed /GoTo Quick-Jump Action Bar on Cover Page</span>
            </label>
          </div>

          {error && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700">
              {error}
            </div>
          )}

          {pdfResult && (
            <StudioResultBanner
              testIdPrefix="pdf-bookmarks"
              headline="Interactive PDF Outlines & Named Destinations Built"
              result={pdfResult}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">
            Close
          </button>
          <button
            type="button"
            data-testid="run-pdf-bookmarks-btn"
            disabled={isBusy || !selectedFile || bookmarks.length === 0}
            onClick={handleBuild}
            className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Build PDF Bookmarks</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// B1. MULTI-BREAKPOINT PRINT SHEET MATRIX
// ============================================================================

export const MultiBreakpointSheetMatrix: React.FC<{
  rawHtml: string;
  extraCss: string;
  activePageSize: string;
  onApplyFormat: (profile: PrintSheetProfile) => void;
  onBatchRendered?: (files: string[]) => void;
  onClose: () => void;
}> = ({ rawHtml, extraCss, activePageSize, onApplyFormat, onBatchRendered, onClose }) => {
  const [isBatchRendering, setIsBatchRendering] = useState(false);
  const [batchResults, setBatchResults] = useState<Array<{ size: string; fileName: string; pages: number }>>([]);

  const handleBatchRenderAll = async () => {
    setIsBatchRendering(true);
    setBatchResults([]);
    try {
      const rendered: Array<{ size: string; fileName: string; pages: number }> = [];
      for (const prof of PRINT_SHEET_PROFILES) {
        const pageSizeOpt = prof.id === 'Receipt' ? 'Custom' : prof.pageSizeValue;
        const customDimensions =
          prof.id === 'Receipt' ? { width: '80mm', height: '220mm' } : undefined;
        const res = await fetch('/api/convert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            html: rawHtml || '<html><body><h1>Multi-Breakpoint Print Sheet</h1></body></html>',
            options: {
              pageSize: pageSizeOpt,
              ...(customDimensions || {}),
              orientation: prof.orientation,
              css: extraCss,
              outputFileName: `sheet-matrix-${prof.id.toLowerCase()}`,
            },
          }),
        });
        if (res.ok) {
          const data = await res.json();
          rendered.push({ size: prof.id, fileName: data.fileName, pages: data.pages || 1 });
        }
      }
      setBatchResults(rendered);
      onBatchRendered?.(rendered.map((r) => r.fileName));
    } finally {
      setIsBatchRendering(false);
    }
  };

  return (
    <div
      data-testid="multi-breakpoint-sheet-matrix"
      className="flex-1 overflow-y-auto p-4 bg-slate-100 dark:bg-slate-950 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <LayoutGrid className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Multi-Breakpoint Print Sheet Matrix (4 Concurrent Form Factors)
            </div>
            <div className="text-[11px] text-slate-500">
              Compare overflow, table wrapping &amp; page density simultaneously across A4, Letter, Legal &amp; 80mm Receipt
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="batch-render-matrix-btn"
            disabled={isBatchRendering}
            onClick={handleBatchRenderAll}
            className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-[11px] font-semibold flex items-center gap-1.5"
          >
            {isBatchRendering ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Printer className="w-3.5 h-3.5" />}
            <span>{isBatchRendering ? 'Rendering 4 PDFs...' : 'Batch Render All 4 Sizes'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px]"
          >
            Exit Matrix
          </button>
        </div>
      </div>

      {batchResults.length > 0 && (
        <div className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700/50 text-[11px] font-mono text-emerald-900 dark:text-emerald-200">
          Batch Rendered: {batchResults.map((b) => `${b.size} → ${b.fileName} (${b.pages}p)`).join(' · ')}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {PRINT_SHEET_PROFILES.map((prof) => {
          const isCurrent = activePageSize.toLowerCase() === prof.pageSizeValue.toLowerCase();
          return (
            <div
              key={prof.id}
              data-testid={`sheet-matrix-card-${prof.id}`}
              className={`rounded-xl border bg-white dark:bg-slate-900 overflow-hidden flex flex-col shadow-sm ${
                isCurrent ? 'border-blue-500 ring-1 ring-blue-500' : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{prof.id}</div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {prof.widthMm}×{prof.heightMm}mm · {prof.viewportPx}px
                  </div>
                </div>
                <button
                  type="button"
                  data-testid={`apply-sheet-format-${prof.id}`}
                  onClick={() => onApplyFormat(prof)}
                  className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-semibold shrink-0"
                >
                  Apply
                </button>
              </div>
              <div className="h-64 bg-slate-200/70 dark:bg-slate-950 p-2 flex justify-center overflow-hidden">
                <iframe
                  title={`Sheet Matrix ${prof.id}`}
                  srcDoc={buildSheetSimulatorSrcDoc(rawHtml, prof, extraCss)}
                  style={{
                    width: `${prof.viewportPx}px`,
                    height: '680px',
                    transform: `scale(${Math.min(0.45, 220 / prof.viewportPx)})`,
                    transformOrigin: 'top center',
                  }}
                  className="bg-white border border-slate-300 shadow shrink-0 pointer-events-none"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// B2. VISUAL CSS @PAGE MARGIN-BOX & RUNNING HEADER/FOOTER DESIGNER POPOVER
// ============================================================================

export const PageMarginBoxDesignerPopover: React.FC<{
  isOpen: boolean;
  config: PageMarginBoxesConfig;
  onChange: (next: PageMarginBoxesConfig) => void;
  onApply: (compiledCss: string) => void;
  onClose: () => void;
}> = ({ isOpen, config, onChange, onApply, onClose }) => {
  const compiledCss = useMemo(() => compilePageMarginBoxesCss(config), [config]);
  if (!isOpen) return null;

  const slotList: Array<{ key: keyof PageMarginBoxesConfig; label: string }> = [
    { key: 'topLeft', label: '@top-left' },
    { key: 'topCenter', label: '@top-center' },
    { key: 'topRight', label: '@top-right' },
    { key: 'bottomLeft', label: '@bottom-left' },
    { key: 'bottomCenter', label: '@bottom-center' },
    { key: 'bottomRight', label: '@bottom-right' },
  ];

  return (
    <div
      data-testid="margin-box-designer-popover"
      className="px-4 py-3 border-b border-indigo-200 dark:border-indigo-800 bg-indigo-50/80 dark:bg-slate-900 space-y-2.5 text-xs shrink-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-bold text-indigo-950 dark:text-indigo-200">
          CSS @page Margin-Box Designer (CSS Paged Media Level 3)
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="margin-preset-legal-footer"
            onClick={() => onChange(MARGIN_BOX_PRESETS['legal-footer'].config)}
            className="px-2 py-0.5 rounded border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-800 text-[10px] font-semibold"
          >
            Legal Footer
          </button>
          <button
            type="button"
            onClick={() => onChange(MARGIN_BOX_PRESETS['academic-running-head'].config)}
            className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px]"
          >
            Academic Head
          </button>
          <button
            type="button"
            onClick={() => onChange(MARGIN_BOX_PRESETS['confidential-audit'].config)}
            className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[10px]"
          >
            ISO Audit
          </button>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-800 dark:hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {slotList.map((slot) => (
          <div key={slot.key}>
            <label className="block font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-400 mb-0.5">
              {slot.label}
            </label>
            <input
              data-testid={`margin-box-input-${slot.key}`}
              type="text"
              value={String(config[slot.key])}
              onChange={(e) => onChange({ ...config, [slot.key]: e.target.value })}
              className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-[11px]">
          <label className="flex items-center gap-1.5">
            <span>Size {config.fontSizePt}pt</span>
            <input
              type="range"
              min={7}
              max={12}
              step={0.5}
              value={config.fontSizePt}
              onChange={(e) => onChange({ ...config, fontSizePt: Number(e.target.value) })}
              className="w-20 accent-indigo-600"
            />
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={config.borderRule}
              onChange={(e) => onChange({ ...config, borderRule: e.target.checked })}
              className="rounded accent-indigo-600"
            />
            <span>Hairline Divider Rule</span>
          </label>
        </div>
        <button
          type="button"
          data-testid="apply-margin-boxes-btn"
          onClick={() => onApply(compiledCss)}
          className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px]"
        >
          Apply @page Margin Boxes to CSS
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// B3. DOCUMENT VERSION HISTORY DIFF & TIME-TRAVEL INSPECTOR MODAL
// ============================================================================

export const VersionHistoryDiffModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  versions: DocumentRevisionEntry[];
  onCommitCurrent: (label: string) => void;
  onRestoreVersion: (entry: DocumentRevisionEntry) => void;
}> = ({ isOpen, onClose, versions, onCommitCurrent, onRestoreVersion }) => {
  const [commitLabel, setCommitLabel] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setSelectedIdx(0);
    }
  }, [isOpen, versions.length]);

  const clampedIdx = Math.max(0, Math.min(Math.max(0, versions.length - 1), selectedIdx));
  const currentEntry = versions[clampedIdx];
  const prevEntry = versions[Math.min(versions.length - 1, clampedIdx + 1)] || currentEntry;

  const diff = useMemo(() => {
    if (!currentEntry || !prevEntry) return { lines: [], additions: 0, deletions: 0 };
    return computeLineDiff(prevEntry.content, currentEntry.content);
  }, [currentEntry, prevEntry]);

  if (!isOpen) return null;

  return (
    <div
      data-testid="version-history-diff-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <History className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Document Version History Diff &amp; Time-Travel Inspector
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Scrub across saved editor revisions with line-level diff inspection and instant restore
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={commitLabel}
              onChange={(e) => setCommitLabel(e.target.value)}
              placeholder="Revision milestone note (e.g. Q4 Compliance Fix)..."
              className="flex-1 min-w-[220px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
            <button
              type="button"
              data-testid="commit-version-btn"
              onClick={() => {
                onCommitCurrent(commitLabel);
                setCommitLabel('');
                setSelectedIdx(0);
              }}
              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold"
            >
              Commit Revision
            </button>
          </div>

          {versions.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[11px] text-slate-600 dark:text-slate-400">
                <span>
                  Inspecting Revision {clampedIdx + 1} of {versions.length}:{' '}
                  <strong className="text-slate-900 dark:text-white">{currentEntry?.label}</strong>
                </span>
                <span>
                  +{diff.additions} / -{diff.deletions} lines · {currentEntry?.wordCount} words
                </span>
              </div>
              <input
                data-testid="version-time-travel-slider"
                type="range"
                min={0}
                max={Math.max(0, versions.length - 1)}
                value={clampedIdx}
                onChange={(e) => setSelectedIdx(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4 font-mono text-[11px] bg-slate-950 text-slate-200 space-y-0.5">
          {diff.lines.slice(0, 220).map((line, idx) => (
            <div
              key={idx}
              className={`px-2 py-0.5 rounded whitespace-pre-wrap break-all ${
                line.kind === 'added'
                  ? 'bg-emerald-950/70 text-emerald-300'
                  : line.kind === 'removed'
                  ? 'bg-rose-950/70 text-rose-300'
                  : 'text-slate-400'
              }`}
            >
              <span className="inline-block w-5 select-none opacity-70">
                {line.kind === 'added' ? '+' : line.kind === 'removed' ? '-' : ' '}
              </span>
              {line.text || ' '}
            </div>
          ))}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex items-center justify-between gap-2">
          <div className="text-[11px] font-mono text-slate-500">
            SHA: {currentEntry?.shaPreview} · {currentEntry ? new Date(currentEntry.createdAt).toLocaleString() : ''}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">
              Close
            </button>
            <button
              type="button"
              data-testid="restore-version-btn"
              disabled={!currentEntry}
              onClick={() => {
                if (currentEntry) {
                  onRestoreVersion(currentEntry);
                  onClose();
                }
              }}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Selected Revision</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// B4. SMART TABLE & GRID VISUAL BUILDER MODAL
// ============================================================================

export const SmartTableBuilderModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  editorMode: 'code' | 'markdown' | string;
  onInsertTable: (snippet: string, label: string) => void;
}> = ({ isOpen, onClose, editorMode, onInsertTable }) => {
  const [caption, setCaption] = useState('Table 1: Quarterly Infrastructure & Render Allocation');
  const [theme, setTheme] = useState<SmartTableThemeId>('sec-financial');
  const [formula, setFormula] = useState<SmartTableFormulaId>('sum');
  const [columns, setColumns] = useState<SmartTableColumn[]>([
    { header: 'Region / Cluster', align: 'left' },
    { header: 'Monthly Renders', align: 'right' },
    { header: 'Cost ($)', align: 'right' },
  ]);
  const [rows, setRows] = useState<string[][]>([
    ['US-East Chromium Pool', '42000', '$1,240.00'],
    ['EU-Central Frankfurt', '31500', '$980.00'],
    ['AP-Northeast Tokyo', '18400', '$620.00'],
  ]);

  const previewHtml = useMemo(
    () => generateSmartTableHtml({ caption, columns, rows, theme, formula }),
    [caption, columns, rows, theme, formula]
  );

  if (!isOpen) return null;

  return (
    <div
      data-testid="smart-table-builder-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Table2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Smart Table &amp; Financial Grid Visual Builder
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Design tabular-num semantic HTML or Markdown tables with auto-calculated SUM / AVG / RANGE footer rows
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Table Caption"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
            <select
              data-testid="smart-table-theme-select"
              value={theme}
              onChange={(e) => setTheme(e.target.value as SmartTableThemeId)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="sec-financial">SEC Financial Rules</option>
              <option value="swiss-grid">Swiss Grid Bold</option>
              <option value="modern-zebra">Modern Zebra Blue</option>
              <option value="minimal-rules">Minimal Hairline</option>
            </select>
            <select
              data-testid="smart-table-formula-select"
              value={formula}
              onChange={(e) => setFormula(e.target.value as SmartTableFormulaId)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="sum">Footer Formula: SUM</option>
              <option value="average">Footer Formula: AVERAGE</option>
              <option value="variance">Footer Formula: RANGE / DELTA</option>
              <option value="none">No Summary Footer</option>
            </select>
          </div>

          {/* Interactive Editable Grid */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-[11px]">
              <thead className="bg-slate-100 dark:bg-slate-950">
                <tr>
                  {columns.map((col, cIdx) => (
                    <th key={cIdx} className="p-1.5 border-b border-slate-200 dark:border-slate-800">
                      <div className="flex items-center gap-1">
                        <input
                          value={col.header}
                          onChange={(e) =>
                            setColumns((p) => p.map((c, i) => (i === cIdx ? { ...c, header: e.target.value } : c)))
                          }
                          className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setColumns((p) =>
                              p.map((c, i) =>
                                i === cIdx ? { ...c, align: c.align === 'left' ? 'right' : c.align === 'right' ? 'center' : 'left' } : c
                              )
                            )
                          }
                          className="px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 font-mono text-[9px]"
                          title="Toggle Alignment"
                        >
                          {col.align[0].toUpperCase()}
                        </button>
                      </div>
                    </th>
                  ))}
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr key={rIdx} className="border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                    {columns.map((_, cIdx) => (
                      <td key={cIdx} className="p-1">
                        <input
                          value={row[cIdx] ?? ''}
                          onChange={(e) =>
                            setRows((p) =>
                              p.map((r, ri) => (ri === rIdx ? r.map((v, ci) => (ci === cIdx ? e.target.value : v)) : r))
                            )
                          }
                          className="w-full px-1.5 py-1 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-mono"
                        />
                      </td>
                    ))}
                    <td className="p-1 text-center">
                      <button
                        type="button"
                        onClick={() => setRows((p) => p.filter((_, ri) => ri !== rIdx))}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setRows((p) => [...p, columns.map(() => '0')])}
              className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Add Row</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setColumns((p) => [...p, { header: `Col ${p.length + 1}`, align: 'right' }]);
                setRows((p) => p.map((r) => [...r, '0']));
              }}
              className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Add Column</span>
            </button>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white text-slate-900 overflow-x-auto">
            <div dangerouslySetInnerHTML={{ __html: previewHtml }} />
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs">
            Close
          </button>
          <button
            type="button"
            data-testid="insert-smart-table-btn"
            onClick={() => {
              const snippet =
                editorMode === 'markdown' ? generateSmartTableMarkdown({ columns, rows }) : previewHtml;
              onInsertTable(`\n${snippet}\n`, `Smart Table (${rows.length}×${columns.length})`);
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            Insert Semantic Table into Editor
          </button>
        </div>
      </div>
    </div>
  );
};
