/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  X,
  QrCode,
  ShieldCheck,
  ShieldAlert,
  AlertCircle,
  Loader2,
  Fingerprint,
} from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioSourceSelector,
  StudioToolResult,
  stripPdfToolSuffix,
} from './studioToolsShared';

interface QrSealToolResult extends StudioToolResult {
  sealId: string;
  sourceSha256: string;
  sealedSha256: string;
  signerLabel: string;
  issuedAt: string;
  stampedPages: number[];
}

interface VerifySealResponse {
  fileName: string;
  currentSha256: string;
  status: 'verified' | 'modified' | 'unsealed';
  sealId?: string;
  sourceSha256?: string;
  sealedSha256?: string;
  signerLabel?: string;
  issuedAt?: string;
  message: string;
}

interface QrSealVerifyModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export const QrSealVerifyModal: React.FC<QrSealVerifyModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [sourceFile, setSourceFile] = useState<string>(initialFileName);
  const [activeTab, setActiveTab] = useState<'stamp' | 'verify'>('stamp');

  const [signerLabel, setSignerLabel] = useState<string>('HTML2PDF Studio Authority');
  const [pageTarget, setPageTarget] = useState<'last' | 'first' | 'all'>('last');
  const [position, setPosition] = useState<'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'>('bottom-right');
  const [outputFileName, setOutputFileName] = useState<string>('');

  const [isStamping, setIsStamping] = useState<boolean>(false);
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sealResult, setSealResult] = useState<QrSealToolResult | null>(null);
  const [verifyResult, setVerifyResult] = useState<VerifySealResponse | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const target = initialFileName || historyList[0]?.fileName || '';
    setSourceFile(target);
    setActiveTab('stamp');
    setSealResult(null);
    setVerifyResult(null);
    setErrorMsg(null);
    setOutputFileName(target ? `${stripPdfToolSuffix(target)}_sealed` : 'document_sealed');
  }, [isOpen, initialFileName]);

  const handleSourceChange = (nextFile: string) => {
    setSourceFile(nextFile);
    setSealResult(null);
    setVerifyResult(null);
    setErrorMsg(null);
    setOutputFileName(`${stripPdfToolSuffix(nextFile)}_sealed`);
  };

  const handleStampSeal = async () => {
    if (!sourceFile) return;
    setIsStamping(true);
    setErrorMsg(null);
    setSealResult(null);
    try {
      const resp = await fetch('/api/qr-seal-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: sourceFile,
          signerLabel: signerLabel.trim() || 'HTML2PDF Studio Authority',
          pageTarget,
          position,
          outputFileName: outputFileName.trim() || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to stamp QR verification seal.');
      setSealResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Seal stamping failed.');
    } finally {
      setIsStamping(false);
    }
  };

  const handleVerifyPdf = async (fileToVerify = sourceFile) => {
    if (!fileToVerify) return;
    setIsVerifying(true);
    setErrorMsg(null);
    setVerifyResult(null);
    try {
      const resp = await fetch('/api/qr-verify-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: fileToVerify }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Verification check failed.');
      setVerifyResult(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Verification failed.');
    } finally {
      setIsVerifying(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      data-testid="qr-seal-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <QrCode className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                QR Verification Seal &amp; Checksum
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                Embed SHA-256 cryptographic QR verification seals and verify file integrity against tampering
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-qr-seal-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          <StudioSourceSelector
            selectedFile={sourceFile}
            historyList={historyList}
            onChangeFile={handleSourceChange}
            disabled={isStamping || isVerifying}
          />

          {/* Mode Tabs */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-slate-800 w-fit text-xs">
            <button
              type="button"
              data-testid="qr-tab-stamp"
              onClick={() => setActiveTab('stamp')}
              className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition ${
                activeTab === 'stamp'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <QrCode className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Stamp Verification Seal</span>
            </button>
            <button
              type="button"
              data-testid="qr-tab-verify"
              onClick={() => {
                setActiveTab('verify');
                if (sourceFile) handleVerifyPdf(sourceFile);
              }}
              className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition ${
                activeTab === 'verify'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Fingerprint className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>Verify PDF Checksum</span>
            </button>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {activeTab === 'stamp' && (
            <div className="space-y-4">
              {sealResult && (
                <div className="space-y-2.5">
                  <StudioResultBanner
                    testIdPrefix="qr-seal"
                    headline={`Seal ${sealResult.sealId} embedded on page(s) ${sealResult.stampedPages.join(', ')}`}
                    detailLine={`SHA-256 ${sealResult.sealedSha256.slice(0, 12)}...`}
                    result={sealResult}
                    onOpenInViewer={onOpenInViewer}
                  />
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] font-mono space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">Source SHA-256:</span>
                      <span className="text-slate-900 dark:text-slate-200 truncate">{sealResult.sourceSha256}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">Sealed SHA-256:</span>
                      <span className="text-emerald-700 dark:text-emerald-300 truncate">{sealResult.sealedSha256}</span>
                    </div>
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        data-testid="qr-verify-sealed-btn"
                        onClick={() => {
                          setSourceFile(sealResult.fileName);
                          setActiveTab('verify');
                          handleVerifyPdf(sealResult.fileName);
                        }}
                        className="px-2.5 py-1 rounded bg-slate-900 dark:bg-blue-600 text-white text-[11px] font-sans font-semibold hover:bg-slate-800 dark:hover:bg-blue-500"
                      >
                        Verify Sealed File Now
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Issuing authority / signer label
                  </label>
                  <input
                    type="text"
                    data-testid="qr-signer-label-input"
                    value={signerLabel}
                    onChange={(e) => setSignerLabel(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Output file base name
                  </label>
                  <input
                    type="text"
                    data-testid="qr-output-name-input"
                    value={outputFileName}
                    onChange={(e) => setOutputFileName(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Target pages
                  </label>
                  <select
                    data-testid="qr-page-target-select"
                    value={pageTarget}
                    onChange={(e) => setPageTarget(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    <option value="last">Last Page (Signature Block)</option>
                    <option value="first">First Page (Cover Stamp)</option>
                    <option value="all">Every Page</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Seal corner placement
                  </label>
                  <select
                    data-testid="qr-position-select"
                    value={position}
                    onChange={(e) => setPosition(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                  >
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'verify' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  Checks embedded `HTML2PDF_SEAL_V1` token and computes live SHA-256 digest
                </span>
                <button
                  type="button"
                  data-testid="qr-run-verify-btn"
                  disabled={!sourceFile || isVerifying}
                  onClick={() => handleVerifyPdf(sourceFile)}
                  className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  {isVerifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Fingerprint className="w-3.5 h-3.5" />}
                  <span>Run Checksum Check</span>
                </button>
              </div>

              {verifyResult && (
                <div
                  data-testid="qr-verify-status-card"
                  className={`p-4 rounded-xl border space-y-2.5 text-xs ${
                    verifyResult.status === 'verified'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-100'
                      : verifyResult.status === 'modified'
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-500/40 text-rose-900 dark:text-rose-100'
                      : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-100'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    {verifyResult.status === 'verified' ? (
                      <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400" />
                    )}
                    <span>
                      {verifyResult.status === 'verified'
                        ? 'Authentic & Unmodified'
                        : verifyResult.status === 'modified'
                        ? 'Checksum Mismatch (Modified)'
                        : 'Unsealed Document'}
                    </span>
                  </div>
                  <p className="text-xs opacity-90">{verifyResult.message}</p>
                  <div className="pt-2 border-t border-black/10 dark:border-white/10 font-mono text-[11px] space-y-1">
                    {verifyResult.sealId && <div>Seal ID: {verifyResult.sealId}</div>}
                    {verifyResult.signerLabel && <div>Issuer: {verifyResult.signerLabel}</div>}
                    <div className="truncate">Current SHA-256: {verifyResult.currentSha256}</div>
                    {verifyResult.sealedSha256 && (
                      <div className="truncate">Expected SHA-256: {verifyResult.sealedSha256}</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50 dark:bg-slate-900/80">
          <div className="text-xs text-slate-600 dark:text-slate-400">
            Cryptographic SHA-256 Registry · Non-destructive `_sealed` PDF output
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-md text-xs font-medium bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 whitespace-nowrap shrink-0"
            >
              Close
            </button>
            {activeTab === 'stamp' && (
              <button
                type="button"
                data-testid="execute-qr-seal-btn"
                disabled={!sourceFile || isStamping}
                onClick={handleStampSeal}
                className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 text-white transition whitespace-nowrap shrink-0"
              >
                {isStamping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <QrCode className="w-3.5 h-3.5" />}
                <span>{isStamping ? 'Sealing PDF...' : 'Stamp QR Seal'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
