/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  X,
  BookOpen,
  ShieldAlert,
  FileSpreadsheet,
  FolderArchive,
  Bookmark,
  FormInput,
  ListTree,
  Loader2,
  Plus,
  Trash2,
  CheckCircle2,
  Download,
} from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  usePersistedToolState,
} from './studioToolsShared';

interface Phase6BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  historyList: HistoryPdfOption[];
  initialFileName?: string;
  onSuccess?: (result: StudioToolResult) => void;
  onCompleted?: () => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

// ============================================================================
// 1. BOOKLET & N-UP PRINT IMPOSITION STUDIO
// ============================================================================

export const BookletNupStudioModal: React.FC<Phase6BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [mode, setMode] = usePersistedToolState<'2-up' | '4-up' | 'saddle-stitch'>('p6.impose.mode', 'saddle-stitch');
  const [sheetSize, setSheetSize] = usePersistedToolState<
    'A4-landscape' | 'A3-landscape' | 'Letter-landscape' | 'A4-portrait' | 'Letter-portrait'
  >('p6.impose.sheet', 'A4-landscape');
  const [marginPt, setMarginPt] = usePersistedToolState<number>('p6.impose.margin', 18);
  const [gutterPt, setGutterPt] = usePersistedToolState<number>('p6.impose.gutter', 16);
  const [drawFoldMarks, setDrawFoldMarks] = usePersistedToolState<boolean>('p6.impose.fold', true);
  const [drawPageBorders, setDrawPageBorders] = usePersistedToolState<boolean>('p6.impose.border', true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<
    (StudioToolResult & { mode?: string; sourcePages?: number; paddedPages?: number; sheetCount?: number }) | null
  >(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleRun = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/impose-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          mode,
          sheetSize,
          marginPt,
          gutterPt,
          drawFoldMarks,
          drawPageBorders,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Imposition failed');
      setResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Imposition failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="booklet-nup-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Booklet &amp; N-Up Print Imposition Studio
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                2-Up, 4-Up grid sheets, or saddle-stitch duplex booklet signatures with fold marks &amp; spine gutter
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={setSelectedFile}
            disabled={isProcessing}
          />

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: '2-up', title: '2-Up Sheet', sub: '2 pages side-by-side' },
                { id: '4-up', title: '4-Up Handout', sub: '2×2 grid per sheet' },
                { id: 'saddle-stitch', title: 'Saddle-Stitch Booklet', sub: '4-pg signature folding' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                data-testid={`impose-mode-${opt.id}`}
                onClick={() => setMode(opt.id)}
                className={`p-2.5 rounded-lg border text-left transition ${
                  mode === opt.id
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="font-bold text-xs">{opt.title}</div>
                <div className={`text-[10px] ${mode === opt.id ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                  {opt.sub}
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Sheet Size</label>
              <select
                value={sheetSize}
                onChange={(e) => setSheetSize(e.target.value as any)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              >
                <option value="A4-landscape">A4 Landscape</option>
                <option value="A3-landscape">A3 Landscape</option>
                <option value="Letter-landscape">Letter Landscape</option>
                <option value="A4-portrait">A4 Portrait</option>
                <option value="Letter-portrait">Letter Portrait</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Outer Margin (pt)</label>
              <input
                type="number"
                min={0}
                max={72}
                value={marginPt}
                onChange={(e) => setMarginPt(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Spine Gutter (pt)</label>
              <input
                type="number"
                min={0}
                max={72}
                value={gutterPt}
                onChange={(e) => setGutterPt(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={drawFoldMarks}
                onChange={(e) => setDrawFoldMarks(e.target.checked)}
                className="rounded accent-blue-600"
              />
              <span>Draw center fold &amp; trim registration marks</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={drawPageBorders}
                onChange={(e) => setDrawPageBorders(e.target.checked)}
                className="rounded accent-blue-600"
              />
              <span>Draw subtle slot cell frames</span>
            </label>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="booklet-nup"
              headline={`Imposed ${result.mode || mode} onto ${result.sheetCount ?? result.pages} sheets`}
              detailLine={`${result.sourcePages ?? '?'} source pages → ${result.pages} output sheets`}
              result={result}
              onOpenInViewer={(r) => {
                onOpenInViewer(r);
                onClose();
              }}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="booklet-nup-run-btn"
            disabled={isProcessing || !selectedFile}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookOpen className="w-3.5 h-3.5" />}
            <span>{isProcessing ? 'Imposing...' : 'Generate Imposed PDF'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. PII & SECRET AUTO-SCANNER WITH REDACTION CERTIFICATE PDF
// ============================================================================

const ALL_PII_CATEGORIES = [
  { id: 'email', label: 'Emails' },
  { id: 'phone', label: 'Phone Numbers' },
  { id: 'credit_card', label: 'Credit Cards' },
  { id: 'iban', label: 'IBAN Accounts' },
  { id: 'ssn', label: 'SSN / Tax IDs' },
  { id: 'api_key', label: 'API Keys & Tokens' },
] as const;

export const PiiRedactionCertModal: React.FC<Phase6BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [categories, setCategories] = usePersistedToolState<string[]>('p6.pii.cats', [
    'email',
    'phone',
    'credit_card',
    'iban',
    'ssn',
    'api_key',
  ]);
  const [operatorName, setOperatorName] = usePersistedToolState<string>('p6.pii.operator', 'Compliance Officer');
  const [redactionReason, setRedactionReason] = usePersistedToolState<string>(
    'p6.pii.reason',
    'GDPR / SOC2 Pre-Release Sanitization'
  );
  const [applyRedactions, setApplyRedactions] = usePersistedToolState<boolean>('p6.pii.apply', true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleRun = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/scan-redact-pii-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          categories,
          operatorName,
          redactionReason,
          applyRedactions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'PII scan & redaction failed');
      setResult(data);
      if (data.fileName && data.downloadUrl) {
        onSuccess?.(data);
        onCompleted?.();
      }
    } catch (err: any) {
      setError(err?.message || 'PII scan failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="pii-redact-cert-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                PII &amp; Secret Scanner + Redaction Certificate
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Scan Emails, Phones, Credit Cards, IBANs, SSNs &amp; API Keys, burn black redactions &amp; append a SHA-256 certificate
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={setSelectedFile}
            disabled={isProcessing}
          />

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Detection Pattern Categories
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ALL_PII_CATEGORIES.map((c) => {
                const checked = categories.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border cursor-pointer transition ${
                      checked
                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-500/40 text-rose-900 dark:text-rose-200'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        if (e.target.checked) setCategories((prev) => [...prev, c.id]);
                        else setCategories((prev) => prev.filter((x) => x !== c.id));
                      }}
                      className="rounded accent-rose-600"
                    />
                    <span className="font-medium">{c.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Certifying Operator Name
              </label>
              <input
                type="text"
                value={operatorName}
                onChange={(e) => setOperatorName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Audit / Redaction Reason
              </label>
              <input
                type="text"
                value={redactionReason}
                onChange={(e) => setRedactionReason(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={applyRedactions}
              onChange={(e) => setApplyRedactions(e.target.checked)}
              className="rounded accent-rose-600"
            />
            <span>Burn permanent black redactions &amp; append Cryptographic Redaction Certificate page</span>
          </label>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {result && (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 dark:text-white">
                    Detected Findings: <span className="font-mono tabular-nums">{result.totalFindings}</span>
                  </span>
                  <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                    Cert ID: {result.certificateId}
                  </span>
                </div>
                {Array.isArray(result.findings) && result.findings.length > 0 ? (
                  <div className="max-h-36 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 text-[11px] font-mono tabular-nums">
                    {result.findings.map((f: any, idx: number) => (
                      <div key={idx} className="py-1 flex items-center justify-between gap-2">
                        <span className="uppercase font-semibold text-rose-600 dark:text-rose-400">{f.category}</span>
                        <span className="text-slate-700 dark:text-slate-300">{f.maskedPreview}</span>
                        <span className="text-slate-500">p.{f.pageNumber}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                    Zero PII or secret matches found across the selected categories.
                  </div>
                )}
              </div>

              {result.downloadUrl && (
                <StudioResultBanner
                  testIdPrefix="pii-cert"
                  headline="Redaction Certificate PDF Generated"
                  detailLine={`SHA256: ${String(result.redactedSha256 || result.sourceSha256).slice(0, 12)}`}
                  result={result}
                  onOpenInViewer={(r) => {
                    onOpenInViewer(r);
                    onClose();
                  }}
                />
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="pii-cert-run-btn"
            disabled={isProcessing || !selectedFile}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldAlert className="w-3.5 h-3.5" />}
            <span>{isProcessing ? 'Scanning & Certifying...' : applyRedactions ? 'Scan, Redact & Issue Certificate' : 'Scan Only'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. CSV & JSON MAIL-MERGE VARIABLE PDF GENERATOR
// ============================================================================

export const MailMergeStudioModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  currentHtml?: string;
  currentMarkdown?: string;
  onSuccess?: (result: StudioToolResult) => void;
  onCompleted?: () => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}> = ({ isOpen, onClose, currentHtml, currentMarkdown, onSuccess, onCompleted, onOpenInViewer }) => {
  const [templateMode, setTemplateMode] = usePersistedToolState<'editor-html' | 'custom-html' | 'editor-md'>(
    'p6.mm.tplMode',
    'custom-html'
  );
  const [customHtml, setCustomHtml] = usePersistedToolState<string>(
    'p6.mm.html',
    `<div style="font-family: sans-serif; padding: 36px; border: 1px solid #cbd5e1; border-radius: 10px;">
  <h1 style="margin:0 0 8px 0;">Certificate of Attendance</h1>
  <p>Presented to <strong>{{recipient_name}}</strong> ({{organization}})</p>
  <p>Session: {{track}} &middot; Date: {{date}}</p>
</div>`
  );
  const [datasetText, setDatasetText] = usePersistedToolState<string>(
    'p6.mm.dataset',
    `recipient_name,organization,track,date
Alice Lindqvist,Nordic Labs,Distributed Systems,2026-11-15
Mateo Alvarez,Solstice Cloud,Security Architecture,2026-11-15`
  );
  const [outputMode, setOutputMode] = usePersistedToolState<'combined' | 'individual' | 'zip'>('p6.mm.out', 'combined');
  const [filenamePattern, setFilenamePattern] = usePersistedToolState<string>('p6.mm.pattern', 'cert_{{index}}_{{recipient_name}}');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);

  if (!isOpen) return null;

  const handleRun = async () => {
    setIsProcessing(true);
    setError(null);
    try {
      const payload: Record<string, any> = {
        datasetText,
        datasetFormat: 'auto',
        outputMode,
        filenamePattern,
      };
      if (templateMode === 'editor-html') payload.templateHtml = currentHtml || customHtml;
      else if (templateMode === 'editor-md') payload.templateMarkdown = currentMarkdown || '# {{title}}';
      else payload.templateHtml = customHtml;

      const res = await fetch('/api/mail-merge-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Mail-merge pipeline failed');
      setResult(data);
      onCompleted?.();
      if (data.mergedFileName && data.mergedDownloadUrl) {
        onSuccess?.({
          pdfPath: data.mergedFileName,
          fileName: data.mergedFileName,
          pages: data.recordCount || 1,
          fileSize: 0,
          durationMs: 0,
          downloadUrl: data.mergedDownloadUrl,
        });
      }
    } catch (err: any) {
      setError(err?.message || 'Mail-merge failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="mail-merge-studio-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                CSV &amp; JSON Mail-Merge Variable PDF Generator
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Bind CSV or JSON rows into HTML/Markdown <code className="font-mono">{'{{variable}}'}</code> templates
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Template Source</label>
              <select
                value={templateMode}
                onChange={(e) => setTemplateMode(e.target.value as any)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="custom-html">Custom HTML Template</option>
                <option value="editor-html">Active Workspace HTML</option>
                <option value="editor-md">Active Workspace Markdown</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Output Bundle Mode</label>
              <select
                value={outputMode}
                onChange={(e) => setOutputMode(e.target.value as any)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="combined">Combined Multi-Page PDF</option>
                <option value="individual">Individual Separate PDFs</option>
                <option value="zip">Single .ZIP Archive Bundle</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Filename Pattern</label>
              <input
                type="text"
                value={filenamePattern}
                onChange={(e) => setFilenamePattern(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          {templateMode === 'custom-html' && (
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                HTML Template (use {'{{column_name}}'})
              </label>
              <textarea
                rows={4}
                value={customHtml}
                onChange={(e) => setCustomHtml(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-[11px]"
              />
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              CSV or JSON Dataset Rows
            </label>
            <textarea
              rows={5}
              value={datasetText}
              onChange={(e) => setDatasetText(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-[11px]"
              placeholder="name,company,amount&#10;Jane Doe,Acme,1250"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {result && (
            <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-500/40 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-semibold text-emerald-900 dark:text-emerald-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    Merged <span className="font-mono tabular-nums">{result.recordCount}</span> records ({result.outputMode})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {result.zipDownloadUrl && (
                    <a
                      href={result.zipDownloadUrl}
                      download={result.zipFileName}
                      className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .ZIP</span>
                    </a>
                  )}
                  {result.mergedFileName && result.mergedDownloadUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenInViewer({
                          pdfPath: result.mergedFileName,
                          fileName: result.mergedFileName,
                          pages: result.recordCount || 1,
                          fileSize: 0,
                          durationMs: 0,
                          downloadUrl: result.mergedDownloadUrl,
                        });
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-semibold"
                    >
                      Open Combined PDF
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="mail-merge-run-btn"
            disabled={isProcessing || !datasetText.trim()}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileSpreadsheet className="w-3.5 h-3.5" />}
            <span>{isProcessing ? 'Merging Records...' : 'Run Mail-Merge'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. PDF PORTFOLIO & MULTI-FILE ARCHIVE PACKAGER
// ============================================================================

export const PortfolioPackagerModal: React.FC<Phase6BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedPdfs, setSelectedPdfs] = useState<string[]>([]);
  const [portfolioTitle, setPortfolioTitle] = usePersistedToolState<string>(
    'p6.port.title',
    'Executive Project Dossier Portfolio'
  );
  const [description, setDescription] = usePersistedToolState<string>(
    'p6.port.desc',
    'Bundled PDF documents with embedded /EmbeddedFiles source streams and SHA-256 verification manifest.'
  );
  const [includeIndexCover, setIncludeIndexCover] = usePersistedToolState<boolean>('p6.port.cover', true);
  const [extraNoteName, setExtraNoteName] = useState('README-portfolio.txt');
  const [extraNoteContent, setExtraNoteContent] = useState('Generated by HTML2PDF Studio Portfolio Packager.');
  const [includeExtraAsset, setIncludeExtraAsset] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(StudioToolResult & { bundledPdfCount?: number; embeddedAttachmentCount?: number }) | null>(null);

  useEffect(() => {
    if (isOpen) {
      const defaults = historyList.slice(0, 2).map((h) => h.fileName);
      if (initialFileName && !defaults.includes(initialFileName)) defaults.unshift(initialFileName);
      setSelectedPdfs(defaults);
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleRun = async () => {
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/package-portfolio-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          portfolioTitle,
          description,
          pdfFileNames: selectedPdfs,
          extraAttachments: includeExtraAsset && extraNoteName.trim()
            ? [{ name: extraNoteName.trim(), content: extraNoteContent, mimeType: 'text/plain' }]
            : [],
          includeIndexCover,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Portfolio packaging failed');
      setResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Portfolio packaging failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="portfolio-packager-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FolderArchive className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                PDF Portfolio &amp; Multi-File Archive Packager
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Package PDFs + embedded source attachments with an Attachment Index Cover Sheet &amp; SHA-256 manifest
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Portfolio Title</label>
              <input
                type="text"
                value={portfolioTitle}
                onChange={(e) => setPortfolioTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Select PDFs to Bundle ({selectedPdfs.length} selected)
            </label>
            <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 bg-slate-50 dark:bg-slate-950">
              {historyList.length === 0 ? (
                <div className="p-3 text-slate-500">No generated PDFs in storage yet.</div>
              ) : (
                historyList.map((item) => {
                  const checked = selectedPdfs.includes(item.fileName);
                  return (
                    <label key={item.fileName} className="flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-white dark:hover:bg-slate-900">
                      <span className="flex items-center gap-2 truncate">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedPdfs((prev) => [...prev, item.fileName]);
                            else setSelectedPdfs((prev) => prev.filter((f) => f !== item.fileName));
                          }}
                          className="rounded accent-indigo-600"
                        />
                        <span className="font-mono text-[11px] truncate text-slate-800 dark:text-slate-200">{item.fileName}</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 tabular-nums shrink-0">{item.pages ?? '?'} pg</span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 space-y-2">
            <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeExtraAsset}
                onChange={(e) => setIncludeExtraAsset(e.target.checked)}
                className="rounded accent-indigo-600"
              />
              <span>Embed Companion Source Text / Manifest Note inside /EmbeddedFiles</span>
            </label>
            {includeExtraAsset && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={extraNoteName}
                  onChange={(e) => setExtraNoteName(e.target.value)}
                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                />
                <input
                  type="text"
                  value={extraNoteContent}
                  onChange={(e) => setExtraNoteContent(e.target.value)}
                  className="sm:col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                />
              </div>
            )}
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={includeIndexCover}
              onChange={(e) => setIncludeIndexCover(e.target.checked)}
              className="rounded accent-indigo-600"
            />
            <span>Prepend Portfolio Attachment Index Cover Sheet (Page 1)</span>
          </label>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="portfolio"
              headline={`Packaged ${result.bundledPdfCount ?? selectedPdfs.length} PDFs + ${result.embeddedAttachmentCount ?? 1} embedded streams`}
              result={result}
              onOpenInViewer={(r) => {
                onOpenInViewer(r);
                onClose();
              }}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="portfolio-run-btn"
            disabled={isProcessing || (selectedPdfs.length === 0 && !includeExtraAsset)}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FolderArchive className="w-3.5 h-3.5" />}
            <span>{isProcessing ? 'Packaging...' : 'Package PDF Portfolio'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. LEGAL EXHIBIT & COURT APPENDIX TAB-DIVIDER STAMPING STUDIO
// ============================================================================

interface ExhibitDraft {
  label: string;
  title: string;
  startPage: number;
  endPage: number;
  color: string;
}

export const ExhibitTabsModal: React.FC<Phase6BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [caseCaption, setCaseCaption] = usePersistedToolState<string>(
    'p6.exhibit.caption',
    'Case No. 2026-CV-0419 · Joint Appendix of Documentary Exhibits'
  );
  const [prependExhibitIndex, setPrependExhibitIndex] = usePersistedToolState<boolean>('p6.exhibit.index', true);
  const [exhibits, setExhibits] = useState<ExhibitDraft[]>([
    { label: 'EXHIBIT A', title: 'Master Services Agreement', startPage: 1, endPage: 1, color: '#1e3a8a' },
    { label: 'EXHIBIT B', title: 'Change Order & Audit Trail', startPage: 2, endPage: 2, color: '#991b1b' },
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(StudioToolResult & { stampedExhibits?: number }) | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleRun = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/stamp-exhibit-tabs-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          caseCaption,
          prependExhibitIndex,
          exhibits,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Exhibit tab stamping failed');
      setResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Exhibit stamping failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="exhibit-tabs-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Bookmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Legal Exhibit &amp; Court Appendix Tab-Divider Studio
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Stamp right-margin protruding exhibit tabs &amp; prepend a clickable Court Appendix Index page
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={setSelectedFile}
            disabled={isProcessing}
          />

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Matter / Case Caption Header
            </label>
            <input
              type="text"
              value={caseCaption}
              onChange={(e) => setCaseCaption(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-700 dark:text-slate-300">Exhibit Tab Ranges</span>
              <button
                type="button"
                onClick={() => {
                  const nextChar = String.fromCharCode(65 + (exhibits.length % 26));
                  const prevEnd = exhibits[exhibits.length - 1]?.endPage || 1;
                  setExhibits((prev) => [
                    ...prev,
                    {
                      label: `EXHIBIT ${nextChar}`,
                      title: `Supporting Document ${nextChar}`,
                      startPage: prevEnd + 1,
                      endPage: prevEnd + 1,
                      color: '#0f766e',
                    },
                  ]);
                }}
                className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center gap-1 font-medium"
              >
                <Plus className="w-3 h-3" />
                <span>Add Exhibit</span>
              </button>
            </div>

            {exhibits.map((ex, idx) => (
              <div
                key={idx}
                className="grid grid-cols-12 gap-2 items-center p-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
              >
                <input
                  type="text"
                  value={ex.label}
                  onChange={(e) =>
                    setExhibits((prev) => prev.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)))
                  }
                  placeholder="EXHIBIT A"
                  className="col-span-3 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                />
                <input
                  type="text"
                  value={ex.title}
                  onChange={(e) =>
                    setExhibits((prev) => prev.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it)))
                  }
                  placeholder="Description"
                  className="col-span-4 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                />
                <input
                  type="number"
                  min={1}
                  value={ex.startPage}
                  onChange={(e) =>
                    setExhibits((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, startPage: Math.max(1, Number(e.target.value)) } : it))
                    )
                  }
                  title="Start Page"
                  className="col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px] tabular-nums"
                />
                <input
                  type="number"
                  min={1}
                  value={ex.endPage}
                  onChange={(e) =>
                    setExhibits((prev) =>
                      prev.map((it, i) => (i === idx ? { ...it, endPage: Math.max(1, Number(e.target.value)) } : it))
                    )
                  }
                  title="End Page"
                  className="col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setExhibits((prev) => prev.filter((_, i) => i !== idx))}
                  disabled={exhibits.length <= 1}
                  className="col-span-1 p-1 text-slate-400 hover:text-rose-500 disabled:opacity-30 justify-self-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={prependExhibitIndex}
              onChange={(e) => setPrependExhibitIndex(e.target.checked)}
              className="rounded accent-amber-600"
            />
            <span>Prepend clickable Court Appendix &amp; Exhibit Index page (Page 1)</span>
          </label>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="exhibit-tabs"
              headline={`Stamped ${result.stampedExhibits ?? exhibits.length} Exhibit Tab Dividers`}
              result={result}
              onOpenInViewer={(r) => {
                onOpenInViewer(r);
                onClose();
              }}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="exhibit-tabs-run-btn"
            disabled={isProcessing || !selectedFile}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bookmark className="w-3.5 h-3.5" />}
            <span>{isProcessing ? 'Stamping Tabs...' : 'Stamp Exhibit Tabs'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. VISUAL ACROFORM FILLABLE FIELD DESIGNER
// ============================================================================

interface DesignedFieldDraft {
  name: string;
  label: string;
  type: 'text' | 'checkbox' | 'dropdown';
  pageNumber: number;
  x: number;
  y: number;
  width: number;
  height: number;
  defaultValue: string;
  optionsText: string;
  required: boolean;
}

export const AcroFormDesignerModal: React.FC<Phase6BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [fields, setFields] = useState<DesignedFieldDraft[]>([
    {
      name: 'full_name',
      label: 'Authorized Signer Full Name',
      type: 'text',
      pageNumber: 1,
      x: 56,
      y: 650,
      width: 240,
      height: 24,
      defaultValue: '',
      optionsText: '',
      required: true,
    },
    {
      name: 'approval_status',
      label: 'Review Decision',
      type: 'dropdown',
      pageNumber: 1,
      x: 320,
      y: 650,
      width: 180,
      height: 24,
      defaultValue: 'Approved',
      optionsText: 'Approved,Pending Review,Revision Required',
      required: false,
    },
    {
      name: 'terms_accepted',
      label: 'I confirm all clauses and figures are accurate',
      type: 'checkbox',
      pageNumber: 1,
      x: 56,
      y: 604,
      width: 18,
      height: 18,
      defaultValue: '',
      optionsText: '',
      required: true,
    },
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(StudioToolResult & { addedFieldsCount?: number }) | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleRun = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError(null);
    try {
      const payloadFields = fields.map((f) => ({
        name: f.name,
        label: f.label,
        type: f.type,
        pageNumber: f.pageNumber,
        x: f.x,
        y: f.y,
        width: f.width,
        height: f.height,
        defaultValue: f.defaultValue || undefined,
        options: f.type === 'dropdown' ? f.optionsText.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        required: f.required,
      }));
      const res = await fetch('/api/design-acroform-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: selectedFile, fields: payloadFields }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AcroForm field design failed');
      setResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'AcroForm placement failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="acroform-designer-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FormInput className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Visual AcroForm Interactive Field Designer
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Design and inject fillable PDF TextFields, CheckBoxes, and Dropdown menus at exact pt coordinates
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={setSelectedFile}
            disabled={isProcessing}
          />

          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Form Fields ({fields.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setFields((prev) => [
                  ...prev,
                  {
                    name: `field_${prev.length + 1}`,
                    label: `Custom Field ${prev.length + 1}`,
                    type: 'text',
                    pageNumber: 1,
                    x: 56,
                    y: Math.max(80, 560 - prev.length * 42),
                    width: 200,
                    height: 22,
                    defaultValue: '',
                    optionsText: 'Option 1,Option 2',
                    required: false,
                  },
                ])
              }
              className="px-2.5 py-1 rounded-md bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-500/30 text-sky-700 dark:text-sky-300 font-semibold flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Add Field</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {fields.map((f, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2"
              >
                <div className="grid grid-cols-12 gap-2 items-center">
                  <select
                    value={f.type}
                    onChange={(e) =>
                      setFields((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, type: e.target.value as any } : it))
                      )
                    }
                    className="col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                  >
                    <option value="text">Text</option>
                    <option value="checkbox">Checkbox</option>
                    <option value="dropdown">Dropdown</option>
                  </select>
                  <input
                    type="text"
                    value={f.name}
                    onChange={(e) =>
                      setFields((prev) => prev.map((it, i) => (i === idx ? { ...it, name: e.target.value } : it)))
                    }
                    placeholder="field_name"
                    className="col-span-3 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                  />
                  <input
                    type="text"
                    value={f.label}
                    onChange={(e) =>
                      setFields((prev) => prev.map((it, i) => (i === idx ? { ...it, label: e.target.value } : it)))
                    }
                    placeholder="Visible Label"
                    className="col-span-4 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                  />
                  <label className="col-span-2 flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400">
                    <input
                      type="checkbox"
                      checked={f.required}
                      onChange={(e) =>
                        setFields((prev) => prev.map((it, i) => (i === idx ? { ...it, required: e.target.checked } : it)))
                      }
                      className="rounded accent-sky-600"
                    />
                    <span>Req</span>
                  </label>
                  <button
                    type="button"
                    disabled={fields.length <= 1}
                    onClick={() => setFields((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 p-1 text-slate-400 hover:text-rose-500 disabled:opacity-30 justify-self-end"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-5 gap-2 text-[10px] font-mono tabular-nums">
                  <label className="block">
                    <span className="text-slate-500">Page</span>
                    <input
                      type="number"
                      min={1}
                      value={f.pageNumber}
                      onChange={(e) =>
                        setFields((prev) =>
                          prev.map((it, i) => (i === idx ? { ...it, pageNumber: Math.max(1, Number(e.target.value)) } : it))
                        )
                      }
                      className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-500">X (pt)</span>
                    <input
                      type="number"
                      value={f.x}
                      onChange={(e) =>
                        setFields((prev) => prev.map((it, i) => (i === idx ? { ...it, x: Number(e.target.value) } : it)))
                      }
                      className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-500">Y (pt)</span>
                    <input
                      type="number"
                      value={f.y}
                      onChange={(e) =>
                        setFields((prev) => prev.map((it, i) => (i === idx ? { ...it, y: Number(e.target.value) } : it)))
                      }
                      className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-500">W (pt)</span>
                    <input
                      type="number"
                      value={f.width}
                      onChange={(e) =>
                        setFields((prev) => prev.map((it, i) => (i === idx ? { ...it, width: Number(e.target.value) } : it)))
                      }
                      className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-500">H (pt)</span>
                    <input
                      type="number"
                      value={f.height}
                      onChange={(e) =>
                        setFields((prev) => prev.map((it, i) => (i === idx ? { ...it, height: Number(e.target.value) } : it)))
                      }
                      className="w-full px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </label>
                </div>
                {f.type === 'dropdown' && (
                  <input
                    type="text"
                    value={f.optionsText}
                    onChange={(e) =>
                      setFields((prev) => prev.map((it, i) => (i === idx ? { ...it, optionsText: e.target.value } : it)))
                    }
                    placeholder="Comma-separated dropdown options"
                    className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[10px]"
                  />
                )}
              </div>
            ))}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="acroform-designer"
              headline={`Added ${result.addedFieldsCount ?? fields.length} interactive AcroForm fields`}
              result={result}
              onOpenInViewer={(r) => {
                onOpenInViewer(r);
                onClose();
              }}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="acroform-designer-run-btn"
            disabled={isProcessing || !selectedFile}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FormInput className="w-3.5 h-3.5" />}
            <span>{isProcessing ? 'Injecting Fields...' : 'Apply Fillable Fields'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 7. AUTOMATED CLICKABLE TABLE OF CONTENTS (TOC) INJECTOR
// ============================================================================

export const ClickableTocModal: React.FC<Phase6BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [tocTitle, setTocTitle] = usePersistedToolState<string>('p6.toc.title', 'Table of Contents');
  const [autoDetect, setAutoDetect] = usePersistedToolState<boolean>('p6.toc.auto', true);
  const [customEntries, setCustomEntries] = useState<Array<{ title: string; pageNumber: number; level: number }>>([
    { title: '1. Executive Summary', pageNumber: 1, level: 1 },
    { title: '2. Technical Architecture & Benchmarks', pageNumber: 2, level: 1 },
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(StudioToolResult & { tocEntriesCount?: number; linksInjected?: number }) | null>(
    null
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleRun = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/inject-toc-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          tocTitle,
          entries: autoDetect ? undefined : customEntries,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'TOC injection failed');
      setResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Clickable TOC injection failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="clickable-toc-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ListTree className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Automated Clickable Table of Contents (TOC) Injector
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Prepend a clickable index page with GoTo link annotations and synchronized PDF /Outlines bookmarks
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={setSelectedFile}
            disabled={isProcessing}
          />

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">TOC Page Heading</label>
            <input
              type="text"
              value={tocTitle}
              onChange={(e) => setTocTitle(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoDetect}
              onChange={(e) => setAutoDetect(e.target.checked)}
              className="rounded accent-violet-600"
            />
            <span>Auto-detect headings &amp; page structure from PDF text</span>
          </label>

          {!autoDetect && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Custom TOC Entries</span>
                <button
                  type="button"
                  onClick={() =>
                    setCustomEntries((prev) => [
                      ...prev,
                      { title: `Section ${prev.length + 1}`, pageNumber: prev.length + 1, level: 1 },
                    ])
                  }
                  className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Row</span>
                </button>
              </div>
              {customEntries.map((ent, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={ent.title}
                    onChange={(e) =>
                      setCustomEntries((prev) => prev.map((it, i) => (i === idx ? { ...it, title: e.target.value } : it)))
                    }
                    className="col-span-7 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="number"
                    min={1}
                    value={ent.pageNumber}
                    onChange={(e) =>
                      setCustomEntries((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, pageNumber: Math.max(1, Number(e.target.value)) } : it))
                      )
                    }
                    className="col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums"
                  />
                  <select
                    value={ent.level}
                    onChange={(e) =>
                      setCustomEntries((prev) =>
                        prev.map((it, i) => (i === idx ? { ...it, level: Number(e.target.value) } : it))
                      )
                    }
                    className="col-span-2 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  >
                    <option value={1}>H1</option>
                    <option value={2}>H2</option>
                  </select>
                  <button
                    type="button"
                    disabled={customEntries.length <= 1}
                    onClick={() => setCustomEntries((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 p-1 text-slate-400 hover:text-rose-500 disabled:opacity-30"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="clickable-toc"
              headline={`Injected ${result.tocEntriesCount ?? 0} Clickable TOC Bookmarks`}
              detailLine={`${result.linksInjected ?? 0} GoTo links added`}
              result={result}
              onOpenInViewer={(r) => {
                onOpenInViewer(r);
                onClose();
              }}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="clickable-toc-run-btn"
            disabled={isProcessing || !selectedFile}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ListTree className="w-3.5 h-3.5" />}
            <span>{isProcessing ? 'Injecting TOC...' : 'Inject Clickable TOC'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
