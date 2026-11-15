/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  X,
  Grid,
  ShieldCheck,
  Accessibility,
  Stamp,
  Link2,
  FileCode2,
  Languages,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  Copy,
  Check,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Barcode,
  RefreshCw,
} from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  usePersistedToolState,
} from './studioToolsShared';

interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  historyList: HistoryPdfOption[];
  initialFileName?: string;
  onSuccess?: (result: StudioToolResult) => void;
  onCompleted?: () => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

// ============================================================================
// 1. PDF POSTER & BANNER TILER MODAL (2x2, 3x3, 4x4 Multi-Sheet Wall Print)
// ============================================================================

export const PosterTilerModal: React.FC<BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [gridPreset, setGridPreset] = usePersistedToolState<'2x2' | '3x3' | '4x4'>('poster.grid', '2x2');
  const [overlapMm, setOverlapMm] = usePersistedToolState<number>('poster.overlapMm', 10);
  const [includeAssemblyMap, setIncludeAssemblyMap] = usePersistedToolState<boolean>('poster.map', true);
  const [includeCutGuides, setIncludeCutGuides] = usePersistedToolState<boolean>('poster.guides', true);
  const [sourcePageNumber, setSourcePageNumber] = useState<number>(1);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(StudioToolResult & { tileCount?: number; grid?: string }) | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const gridDim = gridPreset === '4x4' ? 4 : gridPreset === '3x3' ? 3 : 2;

  const handleRun = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/tile-poster-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          grid: gridPreset,
          overlapMm,
          includeAssemblyMap,
          includeCutGuides,
          sourcePageNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to tile poster PDF');
      setResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Poster tiling failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="poster-tiler-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Grid className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                PDF Poster &amp; Banner Wall Tiler (2×2 / 3×3 / 4×4)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Enlarge any PDF page across multi-sheet wall tiles with glue-overlap margins, cut guides &amp; assembly map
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Poster Tile Grid Size
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['2x2', '3x3', '4x4'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      data-testid={`poster-grid-${g}`}
                      onClick={() => setGridPreset(g)}
                      className={`py-2 px-3 rounded-lg border font-mono font-bold text-xs transition ${
                        gridPreset === g
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {g} ({g === '2x2' ? '4' : g === '3x3' ? '9' : '16'} sheets)
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Overlap Margin (mm)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={35}
                    value={overlapMm}
                    onChange={(e) => setOverlapMm(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Source Page #
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={sourcePageNumber}
                    onChange={(e) => setSourcePageNumber(Math.max(1, Number(e.target.value)))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeAssemblyMap}
                    onChange={(e) => setIncludeAssemblyMap(e.target.checked)}
                    className="rounded accent-blue-600"
                  />
                  <span className="text-slate-700 dark:text-slate-300">
                    Prepend Page 1 Assembly Key Map (R1C1..R{gridDim}C{gridDim})
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeCutGuides}
                    onChange={(e) => setIncludeCutGuides(e.target.checked)}
                    className="rounded accent-blue-600"
                  />
                  <span className="text-slate-700 dark:text-slate-300">
                    Draw trim crosshairs, overlap glue guides &amp; sheet coordinates
                  </span>
                </label>
              </div>
            </div>

            {/* Visual Grid Preview */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center">
              <div className="text-[10px] font-mono uppercase text-slate-500 mb-2">
                Assembly Preview ({gridPreset} · {overlapMm}mm Glue Overlap)
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(${gridDim}, minmax(0, 1fr))`,
                }}
                className="gap-1.5 w-44 h-44 p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                {Array.from({ length: gridDim * gridDim }).map((_, idx) => {
                  const r = Math.floor(idx / gridDim) + 1;
                  const c = (idx % gridDim) + 1;
                  return (
                    <div
                      key={idx}
                      className="border border-dashed border-blue-400 dark:border-blue-500/50 bg-blue-50/50 dark:bg-blue-950/30 rounded flex items-center justify-center font-mono text-[10px] font-bold text-blue-700 dark:text-blue-300"
                    >
                      R{r}C{c}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="poster-tiler"
              headline={`Generated ${result.grid || gridPreset} Tiled Poster PDF (${result.tileCount || gridDim * gridDim} tiles)`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="poster-tiler-submit-btn"
            disabled={!selectedFile || isProcessing}
            onClick={handleRun}
            className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Grid className="w-3.5 h-3.5" />}
            <span>Generate Tiled Poster PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. DIGITAL CERTIFICATE (X.509 / RSA-SHA256) & CRYPTOGRAPHIC SIGNER MODAL
// ============================================================================

export const CertificateSignModal: React.FC<BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [signerName, setSignerName] = usePersistedToolState('cert.signerName', 'Authorized Legal Signatory');
  const [signerOrg, setSignerOrg] = usePersistedToolState('cert.signerOrg', 'HTML2PDF Studio Authority');
  const [signerEmail, setSignerEmail] = usePersistedToolState('cert.signerEmail', 'compliance@studio.local');
  const [reason, setReason] = usePersistedToolState('cert.reason', 'Approved & Cryptographically Sealed');
  const [location, setLocation] = usePersistedToolState('cert.location', 'London, UK');
  const [position, setPosition] = usePersistedToolState<'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'>(
    'cert.position',
    'bottom-right'
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);
  const [verifyReport, setVerifyReport] = useState<any | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedFile(initialFileName || historyList[0]?.fileName || '');
      setError(null);
      setVerifyReport(null);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleSign = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError(null);
    setVerifyReport(null);
    try {
      const res = await fetch('/api/sign-certificate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          signerName,
          signerOrg,
          signerEmail,
          reason,
          location,
          position,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to sign PDF with X.509 certificate');
      setResult(data);
      setSelectedFile(data.fileName);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Certificate signing failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleVerify = async () => {
    if (!selectedFile) return;
    setIsVerifying(true);
    setError(null);
    try {
      const res = await fetch('/api/verify-certificate-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: selectedFile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to verify PDF certificate');
      setVerifyReport(data);
    } catch (err: any) {
      setError(err?.message || 'Certificate verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div
      data-testid="certificate-sign-modal"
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
                Digital Certificate (X.509 / RSA-SHA256) &amp; Cryptographic Signer
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Sign PDFs with a 2048-bit RSA-SHA256 signature manifest, visual seal block, and tamper verification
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
            disabled={isProcessing || isVerifying}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Signer Common Name</label>
              <input
                data-testid="cert-signer-name-input"
                type="text"
                value={signerName}
                onChange={(e) => setSignerName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Organization (O=)</label>
              <input
                type="text"
                value={signerOrg}
                onChange={(e) => setSignerOrg(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Signer Email</label>
              <input
                type="text"
                value={signerEmail}
                onChange={(e) => setSignerEmail(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Seal Stamp Position</label>
              <select
                value={position}
                onChange={(e) => setPosition(e.target.value as any)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              >
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="top-right">Top Right</option>
                <option value="top-left">Top Left</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Signing Reason</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
          </div>

          {verifyReport && (
            <div
              data-testid="cert-verify-report"
              className={`p-3.5 rounded-xl border ${
                verifyReport.verified
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-100'
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-100'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {verifyReport.verified ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                )}
                <span>{verifyReport.reason}</span>
              </div>
              {verifyReport.signerName && (
                <div className="mt-1.5 font-mono text-[11px] space-y-0.5 opacity-90">
                  <div>
                    Signer: {verifyReport.signerName} ({verifyReport.signerOrg}) · Algorithm: {verifyReport.algorithm}
                  </div>
                  <div>
                    Key Fingerprint: {verifyReport.keyFingerprint} · Seal ID: {verifyReport.sealId}
                  </div>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="cert-sign"
              headline={`Signed with RSA-SHA256 (${result.keyFingerprint})`}
              detailLine={`Seal ID: ${result.sealId}`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between gap-2">
          <button
            type="button"
            data-testid="cert-verify-btn"
            disabled={!selectedFile || isVerifying}
            onClick={handleVerify}
            className="px-3.5 py-1.5 rounded-lg border border-emerald-500/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-semibold flex items-center gap-1.5"
          >
            {isVerifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            <span>Verify Existing Seal</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
            >
              Close
            </button>
            <button
              type="button"
              data-testid="cert-sign-submit-btn"
              disabled={!selectedFile || isProcessing}
              onClick={handleSign}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              <span>Apply X.509 Cryptographic Seal</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. ACCESSIBILITY READING-ORDER & ALT-TEXT REMEDIATOR MODAL
// ============================================================================

export const AccessibilityRemediatorModal: React.FC<BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [docTitle, setDocTitle] = useState('');
  const [language, setLanguage] = useState('en-US');
  const [displayDocTitle, setDisplayDocTitle] = useState(true);
  const [figures, setFigures] = useState<Array<{ id: string; pageNumber: number; figureIndex: number; altText: string }>>([]);
  const [readingBlocks, setReadingBlocks] = useState<Array<{ pageNumber: number; orderIndex: number; role: 'H1' | 'H2' | 'H3' | 'P'; text: string }>>([]);
  const [auditScore, setAuditScore] = useState<number | null>(null);
  const [issues, setIssues] = useState<string[]>([]);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isRemediating, setIsRemediating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);

  const inspectFile = async (file: string) => {
    if (!file) return;
    setIsInspecting(true);
    setError(null);
    try {
      const res = await fetch('/api/inspect-accessibility-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to inspect accessibility');
      setDocTitle(data.title || '');
      setLanguage(data.language || 'en-US');
      setDisplayDocTitle(data.displayDocTitle !== false);
      setFigures(data.figures || []);
      setReadingBlocks(data.readingOrderBlocks || []);
      setAuditScore(data.score ?? 60);
      setIssues(data.issues || []);
    } catch (err: any) {
      setError(err?.message || 'Inspection failed');
    } finally {
      setIsInspecting(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const f = initialFileName || historyList[0]?.fileName || '';
      setSelectedFile(f);
      setResult(null);
      if (f) inspectFile(f);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleRemediate = async () => {
    if (!selectedFile) return;
    setIsRemediating(true);
    setError(null);
    try {
      const altMap: Record<string, string> = {};
      for (const f of figures) {
        altMap[f.id] = f.altText || `Figure ${f.figureIndex} on Page ${f.pageNumber}`;
      }
      const res = await fetch('/api/remediate-accessibility-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          title: docTitle,
          language,
          displayDocTitle,
          figureAltTexts: altMap,
          readingOrderOverrides: readingBlocks,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remediate PDF accessibility');
      setResult(data);
      setAuditScore(data.remediatedScore || 100);
      setIssues([]);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Accessibility remediation failed');
    } finally {
      setIsRemediating(false);
    }
  };

  return (
    <div
      data-testid="accessibility-remediator-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Accessibility className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Accessibility Reading-Order &amp; Alt-Text Remediator (PDF/UA)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Set BCP-47 /Lang, /DisplayDocTitle, /MarkInfo structure flags, figure Alt-Text &amp; reading order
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
            onChangeFile={(f) => {
              setSelectedFile(f);
              inspectFile(f);
            }}
            disabled={isInspecting || isRemediating}
          />

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800 dark:text-slate-200">PDF/UA Readiness Score:</span>
              <span
                data-testid="accessibility-score-badge"
                className={`px-2 py-0.5 rounded font-mono font-bold ${
                  (auditScore ?? 0) >= 90
                    ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                }`}
              >
                {isInspecting ? '...' : `${auditScore ?? 0}/100`}
              </span>
            </div>
            <div className="text-[11px] text-slate-500">
              {issues.length === 0 ? 'All core PDF/UA tags satisfied' : `${issues.length} remediation item(s) detected`}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Document Title (/Title)
              </label>
              <input
                data-testid="accessibility-title-input"
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Primary Language (/Lang)
              </label>
              <select
                data-testid="accessibility-lang-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              >
                <option value="en-US">en-US (English)</option>
                <option value="en-GB">en-GB (English UK)</option>
                <option value="de-DE">de-DE (Deutsch)</option>
                <option value="fr-FR">fr-FR (Français)</option>
                <option value="es-ES">es-ES (Español)</option>
                <option value="ja-JP">ja-JP (日本語)</option>
              </select>
            </div>
          </div>

          {/* Figure Alt-Text Editor */}
          <div className="space-y-2">
            <div className="font-semibold text-slate-800 dark:text-slate-200">
              Figure &amp; Visual Alt-Text Descriptions ({figures.length})
            </div>
            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
              {figures.map((fig, idx) => (
                <div key={fig.id} className="flex items-center gap-2">
                  <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] shrink-0">
                    P{fig.pageNumber} · Fig #{fig.figureIndex}
                  </span>
                  <input
                    data-testid={`accessibility-alt-input-${idx}`}
                    type="text"
                    value={fig.altText}
                    onChange={(e) =>
                      setFigures((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, altText: e.target.value } : item))
                      )
                    }
                    placeholder="Describe figure or chart for screen readers..."
                    className="flex-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Reading Order Sequence */}
          <div className="space-y-2">
            <div className="font-semibold text-slate-800 dark:text-slate-200">
              Semantic Reading Order Sequence ({readingBlocks.length} blocks)
            </div>
            <div className="max-h-40 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
              {readingBlocks.slice(0, 12).map((blk, idx) => (
                <div key={idx} className="px-3 py-1.5 flex items-center justify-between gap-2 bg-white dark:bg-slate-950/60">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[10px] text-slate-400">#{idx + 1}</span>
                    <select
                      value={blk.role}
                      onChange={(e) =>
                        setReadingBlocks((prev) =>
                          prev.map((b, i) => (i === idx ? { ...b, role: e.target.value as any } : b))
                        )
                      }
                      className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-[10px]"
                    >
                      <option value="H1">H1</option>
                      <option value="H2">H2</option>
                      <option value="H3">H3</option>
                      <option value="P">P</option>
                    </select>
                    <span className="truncate text-slate-700 dark:text-slate-300">{blk.text}</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        setReadingBlocks((prev) => {
                          const copy = [...prev];
                          const tmp = copy[idx - 1];
                          copy[idx - 1] = copy[idx];
                          copy[idx] = tmp;
                          return copy;
                        });
                      }}
                      className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === readingBlocks.length - 1}
                      onClick={() => {
                        setReadingBlocks((prev) => {
                          const copy = [...prev];
                          const tmp = copy[idx + 1];
                          copy[idx + 1] = copy[idx];
                          copy[idx] = tmp;
                          return copy;
                        });
                      }}
                      className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="accessibility-remediate"
              headline={`Remediated PDF/UA Structure (Score: ${result.remediatedScore}/100 · /Lang ${result.language})`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="accessibility-remediate-submit-btn"
            disabled={!selectedFile || isRemediating}
            onClick={handleRemediate}
            className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isRemediating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Accessibility className="w-3.5 h-3.5" />}
            <span>Apply PDF/UA Remediation</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. VECTOR RUBBER STAMP & DYNAMIC VARIABLE SEAL STUDIO MODAL
// ============================================================================

export const VectorStampStudioModal: React.FC<BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [preset, setPreset] = usePersistedToolState<
    'APPROVED' | 'CONFIDENTIAL' | 'RECEIVED' | 'PAID' | 'VOID' | 'FINAL' | 'CUSTOM'
  >('stamp.preset', 'APPROVED');
  const [customTitle, setCustomTitle] = usePersistedToolState('stamp.customTitle', 'VERIFIED ORIGINAL');
  const [subtitleTemplate, setSubtitleTemplate] = usePersistedToolState(
    'stamp.subtitle',
    'By {{user}} · {{date}} · #{{doc_hash}}'
  );
  const [userName, setUserName] = usePersistedToolState('stamp.user', 'Compliance Desk');
  const [shape, setShape] = usePersistedToolState<'rounded-box' | 'circular-seal'>('stamp.shape', 'rounded-box');
  const [color, setColor] = usePersistedToolState<'red' | 'emerald' | 'blue' | 'amber' | 'slate'>(
    'stamp.color',
    'emerald'
  );
  const [position, setPosition] = usePersistedToolState<
    'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'center'
  >('stamp.pos', 'top-right');
  const [includeBarcode, setIncludeBarcode] = usePersistedToolState<boolean>('stamp.barcode', true);
  const [barcodeValue, setBarcodeValue] = usePersistedToolState<string>('stamp.barcodeVal', 'DOC-2026-OK');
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

  const colorHexMap = {
    red: '#dc2626',
    emerald: '#059669',
    blue: '#2563eb',
    amber: '#d97706',
    slate: '#1e293b',
  };
  const strokeHex = colorHexMap[color];
  const displayHeadline = preset === 'CUSTOM' ? customTitle || 'CUSTOM' : preset;
  const previewSub = subtitleTemplate
    .replace(/\{\{date\}\}/gi, new Date().toISOString().slice(0, 10))
    .replace(/\{\{time\}\}/gi, new Date().toISOString().slice(11, 16) + ' UTC')
    .replace(/\{\{user\}\}/gi, userName)
    .replace(/\{\{doc_hash\}\}/gi, '8F4A2C91');

  const handleApplyStamp = async () => {
    if (!selectedFile) return;
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/stamp-vector-seal-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          preset,
          customTitle,
          subtitleTemplate,
          userName,
          shape,
          color,
          position,
          includeBarcode,
          barcodeValue,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to stamp vector seal');
      setResult(data);
      onSuccess?.(data);
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || 'Vector stamping failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-testid="vector-stamp-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Stamp className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Vector Rubber Stamp &amp; Dynamic Variable Seal Studio
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Stamp crisp vector seals with {'{{date}}'}, {'{{user}}'}, {'{{doc_hash}}'} &amp; embedded 1D Code128 barcode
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Stamp Preset</label>
                <div className="flex flex-wrap gap-1.5">
                  {(['APPROVED', 'CONFIDENTIAL', 'RECEIVED', 'PAID', 'VOID', 'FINAL', 'CUSTOM'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      data-testid={`stamp-preset-${p}`}
                      onClick={() => setPreset(p)}
                      className={`px-2 py-1 rounded border font-mono text-[10px] font-bold transition ${
                        preset === p
                          ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {preset === 'CUSTOM' && (
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Custom Headline</label>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Dynamic Subtitle ({'{{date}}'}, {'{{time}}'}, {'{{user}}'}, {'{{doc_hash}}'})
                </label>
                <input
                  data-testid="stamp-subtitle-input"
                  type="text"
                  value={subtitleTemplate}
                  onChange={(e) => setSubtitleTemplate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Stamp Shape</label>
                  <select
                    value={shape}
                    onChange={(e) => setShape(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="rounded-box">Double-Border Box</option>
                    <option value="circular-seal">Circular Notary Seal</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Ink Color</label>
                  <select
                    value={color}
                    onChange={(e) => setColor(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="emerald">Emerald Approved</option>
                    <option value="red">Crimson Official</option>
                    <option value="blue">Cobalt Archival</option>
                    <option value="amber">Amber Audit</option>
                    <option value="slate">Carbon Black</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeBarcode}
                    onChange={(e) => setIncludeBarcode(e.target.checked)}
                    className="rounded accent-blue-600"
                  />
                  <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <Barcode className="w-3.5 h-3.5" />
                    <span>Embed 1D Code128 Barcode</span>
                  </span>
                </label>
                {includeBarcode && (
                  <input
                    type="text"
                    value={barcodeValue}
                    onChange={(e) => setBarcodeValue(e.target.value)}
                    placeholder="Barcode value"
                    className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-[11px]"
                  />
                )}
              </div>
            </div>

            {/* Live Vector SVG Stamp Preview */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center">
              <div className="text-[10px] font-mono uppercase text-slate-500 mb-2">Live Vector Seal Preview</div>
              <div
                style={{
                  borderColor: strokeHex,
                  color: strokeHex,
                }}
                className={`border-2 p-3 flex flex-col items-center justify-center text-center bg-white dark:bg-slate-900 shadow-sm ${
                  shape === 'circular-seal' ? 'w-40 h-40 rounded-full' : 'w-56 rounded-lg'
                }`}
              >
                <div className="text-[9px] font-mono tracking-widest uppercase opacity-80">
                  OFFICIAL VECTOR SEAL
                </div>
                <div className="text-base font-black tracking-wider font-mono my-0.5">{displayHeadline}</div>
                <div className="text-[9px] font-mono opacity-90 truncate max-w-full">{previewSub}</div>
                {includeBarcode && shape === 'rounded-box' && (
                  <div className="mt-1.5 pt-1 border-t border-current/30 w-full flex flex-col items-center">
                    <div
                      className="h-3.5 w-36"
                      style={{
                        backgroundImage: `repeating-linear-gradient(90deg, ${strokeHex} 0 2px, transparent 2px 4px, ${strokeHex} 4px 5px, transparent 5px 8px)`,
                      }}
                    />
                    <span className="text-[8px] font-mono mt-0.5">{barcodeValue}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="vector-stamp"
              headline={`Stamped "${result.stampedHeadline}" on ${result.stampedPages} page(s)`}
              detailLine={result.resolvedSubtitle}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="vector-stamp-submit-btn"
            disabled={!selectedFile || isProcessing}
            onClick={handleApplyStamp}
            className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isProcessing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Stamp className="w-3.5 h-3.5" />}
            <span>Stamp Vector Seal on PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 5. PDF LINK CHECKER, URL REWRITER & HOTSPOT BUILDER MODAL
// ============================================================================

export const PdfLinksModal: React.FC<BaseModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onSuccess,
  onCompleted,
  onOpenInViewer,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [links, setLinks] = useState<Array<{ id: string; pageNumber: number; url: string; source: string; isSecureHttps: boolean }>>([]);
  const [searchPattern, setSearchPattern] = useState('http://');
  const [replaceWith, setReplaceWith] = useState('https://');
  const [utmSource, setUtmSource] = useState('');
  const [hotspotUrl, setHotspotUrl] = useState('https://example.com/docs');
  const [hotspotLabel, setHotspotLabel] = useState('Verify Online');
  const [hotspotPage, setHotspotPage] = useState(1);
  const [addHotspot, setAddHotspot] = useState(true);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any | null>(null);

  const inspectLinks = async (file: string) => {
    if (!file) return;
    setIsInspecting(true);
    setError(null);
    try {
      const res = await fetch('/api/inspect-links-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to inspect PDF links');
      setLinks(data.links || []);
    } catch (err: any) {
      setError(err?.message || 'Link inspection failed');
    } finally {
      setIsInspecting(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const f = initialFileName || historyList[0]?.fileName || '';
      setSelectedFile(f);
      setResult(null);
      if (f) inspectLinks(f);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const handleUpdateLinks = async () => {
    if (!selectedFile) return;
    setIsUpdating(true);
    setError(null);
    try {
      const res = await fetch('/api/update-links-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          rewriteRules: searchPattern.trim() ? [{ search: searchPattern.trim(), replace: replaceWith.trim() }] : [],
          appendUtm: utmSource.trim() ? { utm_source: utmSource.trim() } : undefined,
          newHotspots:
            addHotspot && hotspotUrl.trim()
              ? [
                  {
                    pageNumber: hotspotPage,
                    xNorm: 0.68,
                    yNorm: 0.04,
                    widthNorm: 0.27,
                    heightNorm: 0.045,
                    url: hotspotUrl.trim(),
                    label: hotspotLabel.trim() || hotspotUrl.trim(),
                    drawVisibleBadge: true,
                  },
                ]
              : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update PDF links');
      setResult(data);
      onSuccess?.(data);
      onCompleted?.();
      inspectLinks(data.fileName);
    } catch (err: any) {
      setError(err?.message || 'Updating PDF links failed');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div
      data-testid="pdf-links-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Link2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                PDF Link Checker, URL Rewriter &amp; Clickable Hotspot Builder
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Audit embedded URI links, batch rewrite domains/UTM tags &amp; inject clickable link hotspots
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
            onChangeFile={(f) => {
              setSelectedFile(f);
              inspectLinks(f);
            }}
            disabled={isInspecting || isUpdating}
          />

          <div className="space-y-1.5">
            <div className="font-semibold text-slate-800 dark:text-slate-200">
              Detected Links in Document ({links.length})
            </div>
            <div className="max-h-32 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 bg-slate-50 dark:bg-slate-950">
              {links.length === 0 ? (
                <div className="p-3 text-slate-500 text-center">
                  {isInspecting ? 'Scanning PDF links...' : 'No existing URI annotations found — add a hotspot below.'}
                </div>
              ) : (
                links.map((l) => (
                  <div key={l.id} className="px-3 py-1.5 flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className="truncate text-sky-700 dark:text-sky-300">
                      P{l.pageNumber} · {l.url}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-[9px] uppercase">
                      {l.source}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Find URL Substring</label>
              <input
                type="text"
                value={searchPattern}
                onChange={(e) => setSearchPattern(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Replace With</label>
              <input
                type="text"
                value={replaceWith}
                onChange={(e) => setReplaceWith(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Append utm_source</label>
              <input
                type="text"
                value={utmSource}
                onChange={(e) => setUtmSource(e.target.value)}
                placeholder="pdf_studio"
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={addHotspot}
                onChange={(e) => setAddHotspot(e.target.checked)}
                className="rounded accent-sky-600"
              />
              <span>Add Clickable URI Hotspot Annotation Badge</span>
            </label>
            {addHotspot && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <input
                  data-testid="hotspot-url-input"
                  type="text"
                  value={hotspotUrl}
                  onChange={(e) => setHotspotUrl(e.target.value)}
                  placeholder="https://..."
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
                <input
                  data-testid="hotspot-label-input"
                  type="text"
                  value={hotspotLabel}
                  onChange={(e) => setHotspotLabel(e.target.value)}
                  placeholder="Badge label"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="number"
                  min={1}
                  value={hotspotPage}
                  onChange={(e) => setHotspotPage(Math.max(1, Number(e.target.value)))}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          {result && (
            <StudioResultBanner
              testIdPrefix="pdf-links"
              headline={`Updated PDF Links (${result.rewrittenCount} rewritten · ${result.addedHotspotsCount} hotspot added)`}
              result={result}
              onOpenInViewer={onOpenInViewer}
            />
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="pdf-links-submit-btn"
            disabled={!selectedFile || isUpdating}
            onClick={handleUpdateLinks}
            className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            {isUpdating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Link2 className="w-3.5 h-3.5" />}
            <span>Apply Link Rewrites &amp; Hotspots</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 6. PDF TO REFLOWED HTML5, MARKDOWN & LLM JSON EXPORTER MODAL
// ============================================================================

interface PdfReflowModalProps {
  isOpen: boolean;
  onClose: () => void;
  historyList: HistoryPdfOption[];
  initialFileName?: string;
  onLoadHtmlIntoEditor?: (html: string) => void;
  onLoadMarkdownIntoEditor?: (md: string) => void;
  onLoadIntoEditor?: (content: string, mode: 'html' | 'markdown') => void;
}

export const PdfReflowModal: React.FC<PdfReflowModalProps> = ({
  isOpen,
  onClose,
  historyList,
  initialFileName,
  onLoadHtmlIntoEditor,
  onLoadMarkdownIntoEditor,
  onLoadIntoEditor,
}) => {
  const [selectedFile, setSelectedFile] = useState(initialFileName || '');
  const [activeView, setActiveView] = useState<'markdown' | 'html' | 'llm-json'>('markdown');
  const [reflowData, setReflowData] = useState<any | null>(null);
  const [llmJsonData, setLlmJsonData] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runReflow = async (file: string) => {
    if (!file) return;
    setIsLoading(true);
    setError(null);
    try {
      const [refRes, jsonRes] = await Promise.all([
        fetch('/api/reflow-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file }),
        }),
        fetch('/api/extract-structured-json', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file }),
        }),
      ]);
      const rData = await refRes.json();
      const jData = await jsonRes.json();
      if (!refRes.ok) throw new Error(rData.error || 'Reflow failed');
      setReflowData(rData);
      if (jsonRes.ok) setLlmJsonData(jData);
    } catch (err: any) {
      setError(err?.message || 'Failed to reflow PDF');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const f = initialFileName || historyList[0]?.fileName || '';
      setSelectedFile(f);
      if (f) runReflow(f);
    }
  }, [isOpen, initialFileName, historyList]);

  if (!isOpen) return null;

  const displayedText =
    activeView === 'markdown'
      ? reflowData?.markdown || ''
      : activeView === 'html'
      ? reflowData?.html || ''
      : JSON.stringify(llmJsonData || {}, null, 2);

  return (
    <div
      data-testid="pdf-reflow-modal"
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileCode2 className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                PDF to Reflowed HTML5, Markdown &amp; Structured LLM JSON Exporter
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Reverse-engineer any PDF into editable HTML5, clean Markdown, or unified LLM JSON
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-3 text-xs">
          <StudioSourceSelector
            selectedFile={selectedFile}
            historyList={historyList}
            onChangeFile={(f) => {
              setSelectedFile(f);
              runReflow(f);
            }}
            disabled={isLoading}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                data-testid="reflow-tab-markdown"
                onClick={() => setActiveView('markdown')}
                className={`px-2.5 py-1 rounded text-xs font-semibold ${
                  activeView === 'markdown' ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Reflowed Markdown
              </button>
              <button
                type="button"
                data-testid="reflow-tab-html"
                onClick={() => setActiveView('html')}
                className={`px-2.5 py-1 rounded text-xs font-semibold ${
                  activeView === 'html' ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Semantic HTML5
              </button>
              <button
                type="button"
                data-testid="reflow-tab-llm-json"
                onClick={() => setActiveView('llm-json')}
                className={`px-2.5 py-1 rounded text-xs font-semibold ${
                  activeView === 'llm-json' ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Structured LLM JSON
              </button>
            </div>

            {reflowData && (
              <div className="font-mono text-[11px] text-slate-500">
                {reflowData.wordCount} words · {reflowData.headingCount} headings · {reflowData.tableCount} tables
              </div>
            )}
          </div>

          <div className="relative">
            <textarea
              data-testid="reflow-output-textarea"
              readOnly
              value={isLoading ? 'Extracting reflowed structure...' : displayedText}
              rows={12}
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-[11px] text-slate-800 dark:text-slate-200"
            />
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(displayedText);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-semibold flex items-center gap-1"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="reflow-load-md-btn"
              disabled={!reflowData?.markdown}
              onClick={() => {
                if (reflowData?.markdown) {
                  onLoadMarkdownIntoEditor?.(reflowData.markdown);
                  onLoadIntoEditor?.(reflowData.markdown, 'markdown');
                  onClose();
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-xs font-semibold"
            >
              Load into Markdown Studio
            </button>
            <button
              type="button"
              data-testid="reflow-load-html-btn"
              disabled={!reflowData?.html}
              onClick={() => {
                if (reflowData?.html) {
                  onLoadHtmlIntoEditor?.(reflowData.html);
                  onLoadIntoEditor?.(reflowData.html, 'html');
                  onClose();
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-semibold"
            >
              Load into HTML Editor
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 7. BILINGUAL SIDE-BY-SIDE CONTRACT BUILDER VIEW
// ============================================================================

export interface BilingualClausePairItem {
  id: string;
  clauseNumber: string;
  leftHeading: string;
  leftBody: string;
  rightHeading: string;
  rightBody: string;
}

interface BilingualBuilderViewProps {
  onSyncHtmlToEditor?: (compiledHtml: string) => void;
  onLoadHtmlToEditor?: (compiledHtml: string) => void;
  onGeneratePdfSuccess?: (result: StudioToolResult, compiledHtml: string) => void;
  onGeneratePdfResult?: (result: StudioToolResult, msg: string) => void;
  onError?: (msg: string) => void;
}

export const BilingualBuilderView: React.FC<BilingualBuilderViewProps> = ({
  onSyncHtmlToEditor,
  onLoadHtmlToEditor,
  onGeneratePdfSuccess,
  onGeneratePdfResult,
  onError,
}) => {
  const [documentTitle, setDocumentTitle] = useState('Master Cross-Border SaaS Agreement');
  const [leftLanguage, setLeftLanguage] = useState('English (Governing)');
  const [rightLanguage, setRightLanguage] = useState('Deutsch (Referenzfassung)');
  const [partyA, setPartyA] = useState('Apex Cloud Technologies Ltd.');
  const [partyB, setPartyB] = useState('NordStern Logistik GmbH');
  const [clauses, setClauses] = useState<BilingualClausePairItem[]>([
    {
      id: 'c1',
      clauseNumber: '1.1',
      leftHeading: 'Scope of Services & Availability',
      leftBody:
        'Provider shall deliver the cloud platform with 99.95% monthly uptime and deterministic cryptographic audit trails.',
      rightHeading: 'Leistungsumfang & Verfügbarkeit',
      rightBody:
        'Der Anbieter stellt die Cloud-Plattform mit einer monatlichen Verfügbarkeit von 99,95 % und kryptografischen Prüfpfaden bereit.',
    },
    {
      id: 'c2',
      clauseNumber: '2.1',
      leftHeading: 'Data Protection & Jurisdiction',
      leftBody:
        'All personal data shall be processed strictly within European Union data centers in accordance with GDPR Art. 28.',
      rightHeading: 'Datenschutz & Gerichtsstand',
      rightBody:
        'Alle personenbezogenen Daten werden ausschließlich in Rechenzentren innerhalb der Europäischen Union gemäß Art. 28 DSGVO verarbeitet.',
    },
  ]);
  const [isCompiling, setIsCompiling] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const handleSyncHtml = async () => {
    setIsCompiling(true);
    try {
      const res = await fetch('/api/compile-bilingual-html', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentTitle,
          leftLanguage,
          rightLanguage,
          partyA,
          partyB,
          clauses,
        }),
      });
      const data = await res.json();
      if (res.ok && data.html) {
        onSyncHtmlToEditor?.(data.html);
        onLoadHtmlToEditor?.(data.html);
      } else if (!res.ok) {
        onError?.(data.error || 'Failed to compile bilingual HTML');
      }
    } catch (err: any) {
      onError?.(err?.message || 'Failed to compile bilingual HTML');
    } finally {
      setIsCompiling(false);
    }
  };

  const handleGenerateBilingualPdf = async () => {
    setIsGenerating(true);
    try {
      const res = await fetch('/api/convert-bilingual-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spec: {
            documentTitle,
            leftLanguage,
            rightLanguage,
            partyA,
            partyB,
            clauses,
          },
        }),
      });
      const data = await res.json();
      if (res.ok && data.fileName) {
        onGeneratePdfSuccess?.(data, data.compiledHtml || '');
        onGeneratePdfResult?.(data, `${data.fileName} (${data.pages}p)`);
      } else if (!res.ok) {
        onError?.(data.error || 'Failed to generate bilingual PDF');
      }
    } catch (err: any) {
      onError?.(err?.message || 'Failed to generate bilingual PDF');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div data-testid="bilingual-builder-view" className="p-3 space-y-3 text-xs overflow-y-auto flex-1">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Languages className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span className="font-bold text-slate-900 dark:text-white">
            Bilingual Side-by-Side Contract Builder (Row-Locked Print Grid)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="bilingual-sync-html-btn"
            disabled={isCompiling}
            onClick={handleSyncHtml}
            className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold flex items-center gap-1"
          >
            {isCompiling ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
            <span>Sync to HTML Editor</span>
          </button>
          <button
            type="button"
            data-testid="bilingual-generate-pdf-btn"
            disabled={isGenerating}
            onClick={handleGenerateBilingualPdf}
            className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold flex items-center gap-1"
          >
            {isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
            <span>Generate Bilingual PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        <input
          data-testid="bilingual-title-input"
          type="text"
          value={documentTitle}
          onChange={(e) => setDocumentTitle(e.target.value)}
          placeholder="Contract Title"
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
        />
        <input
          type="text"
          value={leftLanguage}
          onChange={(e) => setLeftLanguage(e.target.value)}
          placeholder="Left Column Language"
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
        />
        <input
          type="text"
          value={rightLanguage}
          onChange={(e) => setRightLanguage(e.target.value)}
          placeholder="Right Column Language"
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
        />
      </div>

      <div className="space-y-2.5">
        {clauses.map((c, idx) => (
          <div
            key={c.id}
            data-testid={`bilingual-clause-${idx}`}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">Clause §</span>
                <input
                  type="text"
                  value={c.clauseNumber}
                  onChange={(e) =>
                    setClauses((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, clauseNumber: e.target.value } : item))
                    )
                  }
                  className="w-16 px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                />
              </div>
              {clauses.length > 1 && (
                <button
                  type="button"
                  onClick={() => setClauses((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1 text-slate-400 hover:text-rose-500"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <input
                  type="text"
                  value={c.leftHeading}
                  onChange={(e) =>
                    setClauses((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, leftHeading: e.target.value } : item))
                    )
                  }
                  placeholder={`${leftLanguage} Heading`}
                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                />
                <textarea
                  rows={2}
                  value={c.leftBody}
                  onChange={(e) =>
                    setClauses((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, leftBody: e.target.value } : item))
                    )
                  }
                  className="w-full p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                />
              </div>

              <div className="space-y-1">
                <input
                  type="text"
                  value={c.rightHeading}
                  onChange={(e) =>
                    setClauses((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, rightHeading: e.target.value } : item))
                    )
                  }
                  placeholder={`${rightLanguage} Heading`}
                  className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                />
                <textarea
                  rows={2}
                  value={c.rightBody}
                  onChange={(e) =>
                    setClauses((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, rightBody: e.target.value } : item))
                    )
                  }
                  className="w-full p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      <button
        type="button"
        data-testid="bilingual-add-clause-btn"
        onClick={() =>
          setClauses((prev) => [
            ...prev,
            {
              id: `c-${Date.now()}`,
              clauseNumber: `${prev.length + 1}.1`,
              leftHeading: 'Additional Covenant',
              leftBody: 'Both parties agree to maintain aligned bilingual documentation.',
              rightHeading: 'Zusätzliche Vereinbarung',
              rightBody: 'Beide Parteien vereinbaren die Pflege synchronisierter zweisprachiger Dokumentation.',
            },
          ])
        }
        className="w-full py-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 text-slate-600 dark:text-slate-300 font-semibold flex items-center justify-center gap-1"
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Add Aligned Bilingual Clause Row</span>
      </button>
    </div>
  );
};
