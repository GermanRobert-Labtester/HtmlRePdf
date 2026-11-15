/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  Download,
  Eye,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Scale,
} from 'lucide-react';

export type Phase10ModalType =
  | 'x509-signature'
  | 'contract-clause-matrix'
  | 'scientific-formula-sheet'
  | 'pdfa3-efiling'
  | 'multilingual-typesetter'
  | 'presentation-handout'
  | 'geospatial-map-grid'
  | 'bulk-regex-replace'
  | 'pdf-table-extractor'
  | 'a11y-tag-remediator'
  | 'icc-gamut-analyzer'
  | 'merkle-page-verifier'
  | null;

interface Phase10StudioModalsProps {
  activeModal: Phase10ModalType;
  onClose: () => void;
  onNotify: (msg: string) => void;
  latestFileName?: string;
  initialHtml?: string;
  onFileCreated?: (fileName: string) => void;
  onOpenInViewer?: (result: { fileName: string; downloadUrl: string }) => void;
  onApplyHtml?: (html: string, css?: string) => void;
}

export const Phase10StudioModals: React.FC<Phase10StudioModalsProps> = ({
  activeModal,
  onClose,
  onNotify,
  latestFileName,
  initialHtml,
  onFileCreated,
  onOpenInViewer,
  onApplyHtml,
}) => {
  if (!activeModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-none text-xs text-slate-800 dark:text-slate-200">
        {activeModal === 'x509-signature' && (
          <X509SignatureModal
            onClose={onClose}
            onNotify={onNotify}
            latestFileName={latestFileName}
            onFileCreated={onFileCreated}
            onOpenInViewer={onOpenInViewer}
          />
        )}
        {activeModal === 'contract-clause-matrix' && (
          <ContractClauseMatrixModal
            onClose={onClose}
            onNotify={onNotify}
            onFileCreated={onFileCreated}
            onOpenInViewer={onOpenInViewer}
            onApplyHtml={onApplyHtml}
          />
        )}
        {activeModal === 'scientific-formula-sheet' && (
          <ScientificFormulaSheetModal
            onClose={onClose}
            onNotify={onNotify}
            onFileCreated={onFileCreated}
            onOpenInViewer={onOpenInViewer}
            onApplyHtml={onApplyHtml}
          />
        )}
        {activeModal === 'pdfa3-efiling' && (
          <PdfA3EFilingModal
            onClose={onClose}
            onNotify={onNotify}
            latestFileName={latestFileName}
            onFileCreated={onFileCreated}
            onOpenInViewer={onOpenInViewer}
          />
        )}
        {activeModal === 'multilingual-typesetter' && (
          <MultilingualTypesetterModal
            onClose={onClose}
            onNotify={onNotify}
            onFileCreated={onFileCreated}
            onOpenInViewer={onOpenInViewer}
            onApplyHtml={onApplyHtml}
          />
        )}
        {activeModal === 'presentation-handout' && (
          <PresentationHandoutModal
            onClose={onClose}
            onNotify={onNotify}
            onFileCreated={onFileCreated}
            onOpenInViewer={onOpenInViewer}
            onApplyHtml={onApplyHtml}
          />
        )}
        {activeModal === 'geospatial-map-grid' && (
          <GeospatialMapGridModal
            onClose={onClose}
            onNotify={onNotify}
            latestFileName={latestFileName}
            onFileCreated={onFileCreated}
            onOpenInViewer={onOpenInViewer}
            onApplyHtml={onApplyHtml}
          />
        )}
        {activeModal === 'bulk-regex-replace' && (
          <BulkRegexReplaceModal
            onClose={onClose}
            onNotify={onNotify}
            initialHtml={initialHtml}
            onFileCreated={onFileCreated}
            onOpenInViewer={onOpenInViewer}
            onApplyHtml={onApplyHtml}
          />
        )}
        {activeModal === 'pdf-table-extractor' && (
          <PdfTableExtractorModal
            onClose={onClose}
            onNotify={onNotify}
            latestFileName={latestFileName}
            initialHtml={initialHtml}
          />
        )}
        {activeModal === 'a11y-tag-remediator' && (
          <A11yTagRemediatorModal
            onClose={onClose}
            onNotify={onNotify}
            initialHtml={initialHtml}
            onFileCreated={onFileCreated}
            onOpenInViewer={onOpenInViewer}
            onApplyHtml={onApplyHtml}
          />
        )}
        {activeModal === 'icc-gamut-analyzer' && (
          <IccGamutAnalyzerModal
            onClose={onClose}
            onNotify={onNotify}
            initialHtml={initialHtml}
            onApplyHtml={onApplyHtml}
          />
        )}
        {activeModal === 'merkle-page-verifier' && (
          <MerklePageVerifierModal
            onClose={onClose}
            onNotify={onNotify}
            latestFileName={latestFileName}
            initialHtml={initialHtml}
          />
        )}
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// A1. X.509 Digital Signature & Certificate Inspector Modal
// -------------------------------------------------------------
function X509SignatureModal({
  onClose,
  onNotify,
  latestFileName,
  onFileCreated,
  onOpenInViewer,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  latestFileName?: string;
  onFileCreated?: (fileName: string) => void;
  onOpenInViewer?: (result: { fileName: string; downloadUrl: string }) => void;
}) {
  const [fileName, setFileName] = useState(latestFileName || 'sample.pdf');
  const [signerName, setSignerName] = useState('Authorized Legal Signatory');
  const [organization, setOrganization] = useState('HTML2PDF Studio Authority');
  const [signerEmail, setSignerEmail] = useState('compliance@studio.local');
  const [reason, setReason] = useState('Approved & Cryptographically Sealed');
  const [location, setLocation] = useState('London, UK');
  const [contactInfo, setContactInfo] = useState('');
  const [keyAlgorithm, setKeyAlgorithm] = useState<'RSA-2048' | 'ECDSA-P256'>('RSA-2048');
  const [pageNumber, setPageNumber] = useState('');
  const [signing, setSigning] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const [result, setResult] = useState<any | null>(null);
  const [inspectReport, setInspectReport] = useState<any | null>(null);

  const handleSign = async () => {
    setSigning(true);
    try {
      const res = await fetch('/api/pdf-x509-sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName,
          action: 'sign',
          signerName,
          signerEmail,
          organization,
          keyAlgorithm,
          reason,
          location,
          contactInfo: contactInfo || undefined,
          pageNumber: pageNumber ? Number(pageNumber) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'X.509 signing failed');
      setResult(data);
      setInspectReport(null);
      if (data.fileName) {
        setFileName(data.fileName);
        onFileCreated?.(data.fileName);
      }
      onNotify(`X.509 Signed: ${data.fileName}`);
    } catch (err: any) {
      onNotify(err.message || 'Error signing PDF');
    } finally {
      setSigning(false);
    }
  };

  const handleInspect = async () => {
    setInspecting(true);
    try {
      const res = await fetch('/api/pdf-x509-inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'X.509 inspection failed');
      setInspectReport(data);
      onNotify(data.tamperFree ? `Signature intact: ${fileName}` : `Tamper flagged: ${fileName}`);
    } catch (err: any) {
      onNotify(err.message || 'Error inspecting PDF');
    } finally {
      setInspecting(false);
    }
  };

  const cert = result?.certificate || inspectReport?.certificate;
  const tamperFree = (inspectReport || result)?.tamperFree;

  return (
    <div data-testid="x509-signature-modal">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            X.509 Digital Signature &amp; Certificate Inspector
          </h2>
        </div>
        <button type="button" onClick={onClose} className="p-1 hover:text-slate-900 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 overflow-y-auto space-y-4">
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Source PDF</label>
          <input
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Signer Common Name</label>
            <input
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
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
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
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Key Algorithm</label>
            <select
              value={keyAlgorithm}
              onChange={(e) => setKeyAlgorithm(e.target.value as 'RSA-2048' | 'ECDSA-P256')}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            >
              <option value="RSA-2048">RSA-2048</option>
              <option value="ECDSA-P256">ECDSA-P256</option>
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
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Contact Info (optional)</label>
            <input
              type="text"
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Page (blank = last)</label>
            <input
              type="number"
              min={1}
              value={pageNumber}
              onChange={(e) => setPageNumber(e.target.value)}
              placeholder="Last page"
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="x509-sign-submit-btn"
            onClick={handleSign}
            disabled={signing || !fileName}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5"
          >
            {signing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            Sign &amp; Stamp PDF
          </button>
          <button
            type="button"
            data-testid="x509-inspect-btn"
            onClick={handleInspect}
            disabled={inspecting || !fileName}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5"
          >
            {inspecting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            Verify / Inspect Existing Signature
          </button>
          {(result?.fileName || inspectReport?.fileName) && (
            <button
              type="button"
              onClick={() => {
                const fn = result?.fileName || inspectReport?.fileName;
                const url = result?.downloadUrl || `/api/download/${fn}`;
                onOpenInViewer?.({ fileName: fn, downloadUrl: url });
              }}
              className="px-4 py-2 rounded-lg border border-indigo-300 dark:border-indigo-500/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-600/20 font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Open Signed PDF in Viewer
            </button>
          )}
        </div>

        {cert && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-2 bg-slate-50 dark:bg-slate-800/40">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">Certificate Chain &amp; Thumbprint</h3>
              {tamperFree === true && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Tamper-free
                </span>
              )}
              {tamperFree === false && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" /> Tamper detected
                </span>
              )}
            </div>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1 font-mono break-all">
              <div><dt className="font-sans font-semibold">Subject CN</dt><dd>{cert.subjectCn}</dd></div>
              <div><dt className="font-sans font-semibold">Serial</dt><dd>{cert.serialHex}</dd></div>
              <div className="md:col-span-2"><dt className="font-sans font-semibold">SHA-256 Thumbprint</dt><dd>{cert.sha256Thumbprint}</dd></div>
              <div><dt className="font-sans font-semibold">Algorithm</dt><dd>{cert.keyAlgorithm}</dd></div>
              <div><dt className="font-sans font-semibold">Valid</dt><dd>{cert.validFrom?.slice(0, 10)} → {cert.validTo?.slice(0, 10)}</dd></div>
            </dl>
            {(inspectReport?.verificationSummary || result?.verificationSummary) && (
              <p className="text-slate-600 dark:text-slate-300 font-sans">
                {inspectReport?.verificationSummary || result?.verificationSummary}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// A2. Contract Clause Library & Risk Matrix Modal
// -------------------------------------------------------------
const CONTRACT_CLAUSE_CATEGORIES: Array<{ clauseId: string; category: string; title: string }> = [
  { clauseId: 'indemnification', category: 'Indemnification', title: 'Indemnification' },
  { clauseId: 'limitation-liability', category: 'Limitation of Liability', title: 'Limitation of Liability' },
  { clauseId: 'ip-ownership', category: 'IP Ownership', title: 'Intellectual Property Ownership' },
  { clauseId: 'termination', category: 'Termination', title: 'Termination' },
  { clauseId: 'confidentiality', category: 'Confidentiality', title: 'Confidentiality' },
  { clauseId: 'governing-law', category: 'Governing Law', title: 'Governing Law and Dispute Resolution' },
  { clauseId: 'force-majeure', category: 'Force Majeure', title: 'Force Majeure' },
  { clauseId: 'data-privacy', category: 'Data Privacy', title: 'Data Privacy and Security' },
];

type ClausePostureChoice = 'standard' | 'favorable' | 'fallback';

function ContractClauseMatrixModal({
  onClose,
  onNotify,
  onFileCreated,
  onOpenInViewer,
  onApplyHtml,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  onFileCreated?: (fileName: string) => void;
  onOpenInViewer?: (result: { fileName: string; downloadUrl: string }) => void;
  onApplyHtml?: (html: string, css?: string) => void;
}) {
  const [contractTitle, setContractTitle] = useState('Master Services Agreement');
  const [partyA, setPartyA] = useState('Acme Corporation ("Company")');
  const [partyB, setPartyB] = useState('Globex LLC ("Counterparty")');
  const [jurisdiction, setJurisdiction] = useState('Delaware, USA');
  const [effectiveDate, setEffectiveDate] = useState(new Date().toISOString().slice(0, 10));
  const [postures, setPostures] = useState<Record<string, ClausePostureChoice>>({
    indemnification: 'standard',
    'limitation-liability': 'standard',
    'ip-ownership': 'standard',
    termination: 'standard',
    confidentiality: 'standard',
    'governing-law': 'standard',
    'force-majeure': 'standard',
    'data-privacy': 'standard',
  });
  const [preview, setPreview] = useState<any | null>(null);
  const [compiling, setCompiling] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const selectedClauses = CONTRACT_CLAUSE_CATEGORIES.map((c) => ({
    clauseId: c.clauseId,
    posture: postures[c.clauseId] || 'standard',
  }));

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      setLoadingPreview(true);
      try {
        const res = await fetch('/api/contract-clause-matrix', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contractTitle, partyA, partyB, jurisdiction, governingJurisdiction: jurisdiction,
            effectiveDate, selectedClauses, includeRiskMatrixCover: true, previewOnly: true,
          }),
        });
        const data = await res.json();
        if (!cancelled && res.ok) setPreview(data);
      } catch {
        /* preview stays stale; compile surfaces errors */
      } finally {
        if (!cancelled) setLoadingPreview(false);
      }
    };
    refresh();
    return () => { cancelled = true; };
  }, [contractTitle, partyA, partyB, jurisdiction, effectiveDate, JSON.stringify(postures)]);

  const risk = preview?.riskSummary || null;

  const handleInsertEditor = () => {
    const html = preview?.compiledHtml;
    if (!html) { onNotify('Compile a preview first before inserting into the editor'); return; }
    onApplyHtml?.(html);
    onNotify('Contract agreement inserted into editor');
  };

  const handleCompile = async () => {
    setCompiling(true);
    try {
      const res = await fetch('/api/contract-clause-matrix', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contractTitle, partyA, partyB, governingJurisdiction: jurisdiction,
          effectiveDate, selectedClauses, includeRiskMatrixCover: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Contract compilation failed');
      setPreview(data);
      if (data.fileName) {
        onFileCreated?.(data.fileName);
        onOpenInViewer?.({ fileName: data.fileName, downloadUrl: data.downloadUrl || `/api/download/${data.fileName}` });
      }
      onNotify(`Contract PDF compiled: ${data.fileName || 'preview'} (risk ${data.overallRiskScore})`);
    } catch (err: any) {
      onNotify(err.message || 'Error compiling contract PDF');
    } finally {
      setCompiling(false);
    }
  };

  return (
    <div data-testid="contract-clause-matrix-modal">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Scale className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            Contract Clause Library &amp; Risk Matrix
          </h2>
        </div>
        <button type="button" onClick={onClose} className="p-1 hover:text-slate-900 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 overflow-y-auto space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Contract Title</label>
            <input type="text" value={contractTitle} onChange={(e) => setContractTitle(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Party A</label>
            <input type="text" value={partyA} onChange={(e) => setPartyA(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Party B</label>
            <input type="text" value={partyB} onChange={(e) => setPartyB(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Jurisdiction</label>
            <input type="text" value={jurisdiction} onChange={(e) => setJurisdiction(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Effective Date</label>
            <input type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 tabular-nums" />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-slate-900 dark:text-white">Live Risk Summary</h3>
            {loadingPreview && <span className="text-slate-500">Recalculating…</span>}
          </div>
          <div className="flex flex-wrap gap-4 font-mono tabular-nums">
            <span>Overall Risk Score: <strong>{risk?.overallRiskScore ?? '—'}</strong></span>
            <span>High-Risk Clauses: <strong>{risk?.highRiskClauseCount ?? '—'}</strong></span>
            <span>Fallback Postures: <strong>{risk?.fallbackCount ?? '—'}</strong></span>
            <span>Status: <strong>{risk?.complianceStatus ?? '—'}</strong></span>
          </div>
          {(risk?.warnings?.length > 0) && (
            <ul className="mt-2 space-y-1 text-amber-700 dark:text-amber-300 font-sans">
              {risk.warnings.map((w: string, i: number) => <li key={i}>⚠ {w}</li>)}
            </ul>
          )}
        </div>

        <div className="space-y-2">
          {CONTRACT_CLAUSE_CATEGORIES.map((c) => (
            <div key={c.clauseId} className="flex flex-col md:flex-row md:items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
              <div className="flex-1">
                <div className="font-semibold text-slate-900 dark:text-white">{c.title}</div>
                <div className="font-mono text-slate-500">{c.clauseId} · {c.category}</div>
              </div>
              <select
                value={postures[c.clauseId] || 'standard'}
                onChange={(e) => setPostures((p) => ({ ...p, [c.clauseId]: e.target.value as ClausePostureChoice }))}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                aria-label={`${c.title} posture`}
              >
                <option value="favorable">Favorable (Low Risk)</option>
                <option value="standard">Standard (Balanced)</option>
                <option value="fallback">Fallback (High Risk)</option>
              </select>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" data-testid="contract-insert-editor-btn" onClick={handleInsertEditor}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Insert Agreement into Editor
          </button>
          <button type="button" data-testid="contract-compile-pdf-btn" onClick={handleCompile} disabled={compiling}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5">
            {compiling ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Scale className="w-3.5 h-3.5" />}
            Compile Contract PDF
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// A3. Scientific Formula Sheet Studio Modal
// -------------------------------------------------------------
const SCIENTIFIC_FORMULA_DOMAINS = [
  { id: 'physics', label: 'Physics' },
  { id: 'calculus', label: 'Calculus' },
  { id: 'linear-algebra', label: 'Linear Algebra' },
  { id: 'thermodynamics', label: 'Thermodynamics' },
  { id: 'statistics', label: 'Statistics' },
  { id: 'electrical', label: 'Electrical' },
];

const SCIENTIFIC_PLOT_OPTIONS = [
  { id: 'gaussian-distribution', label: 'Gaussian Bell Curve' },
  { id: 'damped-oscillator', label: 'Damped Harmonic Oscillator' },
  { id: 'fourier-square-wave', label: 'Fourier Square-Wave' },
  { id: 'vector-field-grid', label: 'Vector Field Grid' },
];

function ScientificFormulaSheetModal({
  onClose,
  onNotify,
  onFileCreated,
  onOpenInViewer,
  onApplyHtml,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  onFileCreated?: (fileName: string) => void;
  onOpenInViewer?: (result: { fileName: string; downloadUrl: string }) => void;
  onApplyHtml?: (html: string, css?: string) => void;
}) {
  const [sheetTitle, setSheetTitle] = useState('Scientific Formula Sheet');
  const [courseCode, setCourseCode] = useState('STEM-101');
  const [author, setAuthor] = useState('HTML2PDF Studio');
  const [columns, setColumns] = useState<2 | 3>(2);
  const [domains, setDomains] = useState<string[]>(SCIENTIFIC_FORMULA_DOMAINS.map((d) => d.id));
  const [plotType, setPlotType] = useState('gaussian-distribution');
  const [includeConstantsTable, setIncludeConstantsTable] = useState(true);
  const [customTitle, setCustomTitle] = useState('');
  const [customFormula, setCustomFormula] = useState('');
  const [customLegend, setCustomLegend] = useState('');
  const [customFormulas, setCustomFormulas] = useState<Array<{ title: string; formula: string; variablesLegend?: string }>>([]);
  const [preview, setPreview] = useState<any | null>(null);
  const [compiling, setCompiling] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const toggleDomain = (id: string) => {
    setDomains((prev) => (prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]));
  };

  const handleAddCustom = () => {
    if (!customFormula.trim()) { onNotify('Enter a formula expression before adding'); return; }
    setCustomFormulas((prev) => [
      ...prev,
      {
        title: customTitle.trim() || `Custom Equation ${prev.length + 1}`,
        formula: customFormula.trim(),
        variablesLegend: customLegend.trim() || undefined,
      },
    ]);
    setCustomTitle('');
    setCustomFormula('');
    setCustomLegend('');
    onNotify('Custom equation added to sheet');
  };

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      setLoadingPreview(true);
      try {
        const res = await fetch('/api/scientific-formula-sheet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sheetTitle, courseCode, author, columns, domains,
            customFormulas, plotType, includeConstantsTable, previewOnly: true,
          }),
        });
        const data = await res.json();
        if (!cancelled && res.ok) setPreview(data);
      } catch {
        /* preview stays stale; compile surfaces errors */
      } finally {
        if (!cancelled) setLoadingPreview(false);
      }
    };
    refresh();
    return () => { cancelled = true; };
  }, [sheetTitle, courseCode, author, columns, JSON.stringify(domains), JSON.stringify(customFormulas), plotType, includeConstantsTable]);

  const handleApplyEditor = () => {
    const html = preview?.compiledHtml;
    if (!html) { onNotify('Compile a preview first before inserting into the editor'); return; }
    onApplyHtml?.(html);
    onNotify('Formula sheet inserted into editor');
  };

  const handleCompile = async () => {
    setCompiling(true);
    try {
      const res = await fetch('/api/scientific-formula-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sheetTitle, courseCode, author, columns, domains,
          customFormulas, plotType, includeConstantsTable,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Formula sheet compilation failed');
      setPreview(data);
      if (data.fileName) {
        onFileCreated?.(data.fileName);
        onOpenInViewer?.({ fileName: data.fileName, downloadUrl: data.downloadUrl || `/api/download/${data.fileName}` });
      }
      onNotify(`STEM sheet PDF compiled: ${data.fileName || 'preview'} (${data.equationCount} equations)`);
    } catch (err: any) {
      onNotify(err.message || 'Error compiling formula sheet PDF');
    } finally {
      setCompiling(false);
    }
  };

  return (
    <div data-testid="scientific-formula-modal">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            Scientific Formula Sheet Studio
          </h2>
        </div>
        <button type="button" onClick={onClose} className="p-1 hover:text-slate-900 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 overflow-y-auto space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Sheet Title</label>
            <input type="text" value={sheetTitle} onChange={(e) => setSheetTitle(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Course Code</label>
            <input type="text" value={courseCode} onChange={(e) => setCourseCode(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Author</label>
            <input type="text" value={author} onChange={(e) => setAuthor(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Column Count</label>
            <select value={columns} onChange={(e) => setColumns(Number(e.target.value) === 3 ? 3 : 2)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              aria-label="Column count">
              <option value={2}>2 columns (dense)</option>
              <option value={3}>3 columns (ultra-dense)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">SVG Plot</label>
            <select value={plotType} onChange={(e) => setPlotType(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              aria-label="SVG plot selector">
              {SCIENTIFIC_PLOT_OPTIONS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">Domains</div>
          <div className="flex flex-wrap gap-2">
            {SCIENTIFIC_FORMULA_DOMAINS.map((d) => (
              <label key={d.id} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 cursor-pointer">
                <input type="checkbox" checked={domains.includes(d.id)} onChange={() => toggleDomain(d.id)} />
                {d.label}
              </label>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={includeConstantsTable} onChange={(e) => setIncludeConstantsTable(e.target.checked)} />
          Include CODATA Fundamental Physical Constants table
        </label>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/40">
          <h3 className="font-bold text-slate-900 dark:text-white mb-2">Add Custom Equation</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <input type="text" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="Title (e.g. Navier–Stokes)"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" aria-label="Custom equation title" />
            <input type="text" value={customFormula} onChange={(e) => setCustomFormula(e.target.value)} placeholder="Formula (use ^ for sup, _ for sub)"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono" aria-label="Custom equation formula" />
            <input type="text" value={customLegend} onChange={(e) => setCustomLegend(e.target.value)} placeholder="Variables legend (optional)"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950" aria-label="Custom equation legend" />
          </div>
          <button type="button" onClick={handleAddCustom}
            className="mt-2 px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">
            Add Custom Equation ({customFormulas.length} added)
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-slate-900 dark:text-white">Live Sheet Telemetry</h3>
            {loadingPreview && <span className="text-slate-500">Recalculating…</span>}
          </div>
          <div className="flex flex-wrap gap-4 font-mono tabular-nums">
            <span>Equations: <strong>{preview?.equationCount ?? '—'}</strong></span>
            <span>Constants: <strong>{preview?.constantsCount ?? '—'}</strong></span>
            <span>Vector Nodes: <strong>{preview?.vectorNodesCount ?? '—'}</strong></span>
            <span>Eq/Page: <strong>{preview?.equationsPerPage ?? '—'}</strong></span>
          </div>
          {preview?.svgPlotMarkup && (
            <div className="mt-3 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-white"
              dangerouslySetInnerHTML={{ __html: preview.svgPlotMarkup }} />
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" data-testid="formula-apply-editor-btn" onClick={handleApplyEditor}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Apply to Studio Editor
          </button>
          <button type="button" data-testid="formula-compile-pdf-btn" onClick={handleCompile} disabled={compiling}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5">
            {compiling ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
            Compile STEM Sheet PDF
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// A4. PDF/A-3u E-Filing Hybrid Packager Modal
// -------------------------------------------------------------
const PDFA3_DOCUMENT_OPTIONS = [
  { id: 'tax-efiling', label: 'Tax E-Filing Return' },
  { id: 'ubl-invoice', label: 'UBL 2.1 Invoice' },
  { id: 'regulatory-filing', label: 'Regulatory Filing' },
  { id: 'customs-manifest', label: 'Customs Manifest' },
];

const PDFA3_CURRENCIES = ['USD', 'EUR', 'GBP', 'CHF', 'JPY'];

function PdfA3EFilingModal({
  onClose,
  onNotify,
  latestFileName,
  onFileCreated,
  onOpenInViewer,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  latestFileName?: string;
  onFileCreated?: (fileName: string) => void;
  onOpenInViewer?: (result: { fileName: string; downloadUrl: string }) => void;
}) {
  const [documentType, setDocumentType] = useState('ubl-invoice');
  const [issuerName, setIssuerName] = useState('Studio Filing Entity Ltd');
  const [issuerTaxId, setIssuerTaxId] = useState('');
  const [recipientName, setRecipientName] = useState('Receiving Authority Office');
  const [filingReference, setFilingReference] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [baseFileName, setBaseFileName] = useState('');
  const [lineItemsText, setLineItemsText] = useState(
    'SVC-001 | Professional filing preparation services | 4 | 185.00 | 20\nDOC-014 | Certified document schedule & annexures | 2 | 95.50 | 20\nDSP-007 | Regulatory dispatch & archive handling | 1 | 240.00 | 5'
  );
  const [activeTab, setActiveTab] = useState<'xml' | 'json'>('xml');
  const [preview, setPreview] = useState<any | null>(null);
  const [packaging, setPackaging] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const parseLineItems = () => {
    return lineItemsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [code = '', description = '', quantity = '', unitPrice = '', taxRatePercent = ''] =
          l.split('|').map((s) => s.trim());
        return {
          code: code || undefined,
          description: description || undefined,
          quantity: Number(quantity) || 0,
          unitPrice: Number(unitPrice) || 0,
          taxRatePercent: Number(taxRatePercent) || 0,
        };
      });
  };

  const buildPayload = (previewOnly: boolean) => ({
    fileName: baseFileName.trim() || latestFileName || undefined,
    documentType,
    issuerName,
    issuerTaxId: issuerTaxId.trim() || undefined,
    recipientName,
    filingReference: filingReference.trim() || undefined,
    currency,
    lineItems: parseLineItems(),
    previewOnly,
  });

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      setLoadingPreview(true);
      try {
        const res = await fetch('/api/pdfa3-efiling-package', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildPayload(true)),
        });
        const data = await res.json();
        if (!cancelled && res.ok) setPreview(data);
      } catch {
        /* preview stays stale; packaging surfaces errors */
      } finally {
        if (!cancelled) setLoadingPreview(false);
      }
    };
    refresh();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentType, issuerName, issuerTaxId, recipientName, filingReference, currency, lineItemsText, baseFileName, latestFileName]);

  const handlePackage = async () => {
    setPackaging(true);
    try {
      const res = await fetch('/api/pdfa3-efiling-package', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload(false)),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'PDF/A-3u packaging failed');
      setPreview(data);
      if (data.fileName) {
        onFileCreated?.(data.fileName);
        onOpenInViewer?.({ fileName: data.fileName, downloadUrl: data.downloadUrl || `/api/download/${data.fileName}` });
      }
      onNotify(`PDF/A-3u hybrid archive packaged: ${data.fileName || 'preview'} (${data.conformanceLevel})`);
    } catch (err: any) {
      onNotify(err.message || 'Error packaging PDF/A-3u archive');
    } finally {
      setPackaging(false);
    }
  };

  const handleOpenViewer = () => {
    if (!preview?.fileName) { onNotify('Package the archive first to open it in the viewer'); return; }
    onOpenInViewer?.({ fileName: preview.fileName, downloadUrl: preview.downloadUrl || `/api/download/${preview.fileName}` });
  };

  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950';
  const tabText = activeTab === 'xml' ? preview?.xmlPreview : preview?.jsonPreview;

  return (
    <div data-testid="pdfa3-efiling-modal">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            PDF/A-3u E-Filing Packager
          </h2>
        </div>
        <button type="button" onClick={onClose} className="p-1 hover:text-slate-900 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 overflow-y-auto space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Document Type</label>
            <select value={documentType} onChange={(e) => setDocumentType(e.target.value)}
              className={inputCls} aria-label="Document type">
              {PDFA3_DOCUMENT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Currency</label>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}
              className={inputCls} aria-label="Currency">
              {PDFA3_CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Issuer Name</label>
            <input type="text" value={issuerName} onChange={(e) => setIssuerName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Issuer Tax ID</label>
            <input type="text" value={issuerTaxId} onChange={(e) => setIssuerTaxId(e.target.value)}
              placeholder="Auto-generated when blank" className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Recipient Name</label>
            <input type="text" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Filing Reference</label>
            <input type="text" value={filingReference} onChange={(e) => setFilingReference(e.target.value)}
              placeholder="Auto-generated when blank" className={`${inputCls} font-mono`} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Base PDF (optional)</label>
            <input type="text" value={baseFileName} onChange={(e) => setBaseFileName(e.target.value)}
              placeholder={latestFileName || 'sample.pdf — blank uses fresh dossier'} className={`${inputCls} font-mono`} />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Line Items</label>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">One per line: CODE | Description | Qty | Unit | Tax%</div>
          </div>
        </div>
        <textarea value={lineItemsText} onChange={(e) => setLineItemsText(e.target.value)} rows={4}
          className={`${inputCls} font-mono`} aria-label="Editable line items" />

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="flex items-center gap-1 px-3 pt-2">
            {(['xml', 'json'] as const).map((t) => (
              <button key={t} type="button" onClick={() => setActiveTab(t)}
                className={`px-3 py-1.5 rounded-t-lg text-[11px] font-bold uppercase tracking-wide ${activeTab === t
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'}`}>
                {t === 'xml' ? 'UBL XML Payload' : 'Structured JSON Payload'}
              </button>
            ))}
            {loadingPreview && <span className="ml-auto text-slate-500 text-[11px]">Recalculating…</span>}
          </div>
          <pre className="m-0 max-h-64 overflow-auto p-3 text-[11px] font-mono bg-slate-950 text-emerald-200 whitespace-pre-wrap break-all">
            {tabText || '—'}
          </pre>
        </div>

        {preview && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/40">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <h3 className="font-bold text-slate-900 dark:text-white">Conformance Metrics</h3>
            </div>
            <div className="flex flex-wrap gap-4 font-mono tabular-nums">
              <span>Level: <strong>{preview.conformanceLevel}</strong></span>
              <span>Ref: <strong>{preview.filingReference}</strong></span>
              <span>Subtotal: <strong>{preview.totals?.subtotal?.toFixed?.(2)}</strong></span>
              <span>Tax: <strong>{preview.totals?.taxTotal?.toFixed?.(2)}</strong></span>
              <span>Grand: <strong>{preview.totals?.grandTotal?.toFixed?.(2)} {preview.totals?.currency}</strong></span>
              <span>SHA-256: <strong>{String(preview.sha256Digest || '').slice(0, 16)}…</strong></span>
            </div>
            <div className="mt-2 space-y-1 font-mono text-[11px]">
              {(preview.embeddedFiles || []).map((f: any) => (
                <div key={f.name} className="flex flex-wrap gap-x-3">
                  <span className="text-slate-700 dark:text-slate-300">{f.name}</span>
                  <span className="text-slate-500">{f.sizeBytes} bytes</span>
                  <span className="text-slate-500">{String(f.sha256 || '').slice(0, 12)}…</span>
                </div>
              ))}
              {preview.archiveSizeBytes != null && (
                <div className="text-slate-500">Archive: {preview.archiveSizeBytes} bytes · payload overhead {preview.payloadOverheadRatio}</div>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" data-testid="pdfa3-package-submit-btn" onClick={handlePackage} disabled={packaging}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5">
            {packaging ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
            Package PDF/A-3u Hybrid Archive
          </button>
          <button type="button" onClick={handleOpenViewer} disabled={!preview?.fileName}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5 disabled:opacity-50">
            <Eye className="w-3.5 h-3.5" /> Open Packaged PDF in Viewer
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// A5. Multilingual Bi-Directional Typesetter Modal
// -------------------------------------------------------------
const MULTILINGUAL_SCRIPT_OPTIONS = [
  { id: 'mixed-bidi', label: 'Mixed Bi-Directional (LTR + RTL + CJK)' },
  { id: 'arabic-rtl', label: 'Arabic RTL' },
  { id: 'hebrew-rtl', label: 'Hebrew RTL' },
  { id: 'japanese-cjk', label: 'Japanese CJK' },
  { id: 'simplified-chinese', label: 'Simplified Chinese' },
];

const MULTILINGUAL_PRESETS: Array<{ id: string; label: string; title: string; primaryScript: string; blocks: string }> = [
  {
    id: 'diplomatic',
    label: 'Diplomatic English/Arabic',
    title: 'Diplomatic Protocol — English / Arabic',
    primaryScript: 'arabic-rtl',
    blocks:
      'Diplomatic Protocol ||| بروتوكول دبلوماسي\nThe High Contracting Parties affirm their commitment to lasting peace under Article 12. ||| يؤكد الطرفان المتعاقدان التزامهما بالسلام الدائم بموجب المادة 12، وذلك اعتبارًا من عام 2025.',
  },
  {
    id: 'technical',
    label: 'Technical English/Japanese Ruby',
    title: 'Technical Specification — English / Japanese',
    primaryScript: 'japanese-cjk',
    blocks:
      'Pressure Vessel Rating ||| [圧力容器]{あつりょくようき}の評価\nThe pressure vessel [耐圧容器]{たいあつようき} shall withstand 4.2 MPa at [運転温度]{うんてんおんど} 320°C per JIS B 8265 (2024). ||| この[圧力容器]{あつりょくようき}は JIS B 8265 (2024) に従い 320°C において 4.2 MPa に耐えるものとする。',
  },
  {
    id: 'trilingual',
    label: 'Trilingual Executive Notice',
    title: 'Trilingual Executive Notice — EN / AR / HE',
    primaryScript: 'mixed-bidi',
    blocks:
      'Executive Notice ||| إشعار تنفيذي\nClaim No. 4581-A will be heard on 14 March 2025 at 10:00. ||| ستُنظر المطالبة رقم 4581-أ بتاريخ 14 مارس 2025 الساعة 10:00.\nBoard Resolution [決議]{けつぎ} 2025-08 ratified in Tokyo. ||| أُقر قرار المجلس [決議]{けつぎ} 2025-08 في طوكيو.\nFinal hearing notice: תביעה מס׳ 4581-א תישמע ביום 14 במרץ 2025. ||| Notice served in three working languages.',
  },
];

/** Split modal textarea into blocks: blank-line separated; ` ||| ` splits the parallel translation; first ` ||| ` line may be a heading pair. */
function parseMultilingualTextarea(raw: string): Array<{ heading?: string; body: string; bodySecondary?: string }> {
  return String(raw || '')
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk, i) => {
      const lines = chunk.split('\n').map((l) => l.trim()).filter(Boolean);
      const splitLine = (line: string): { body: string; bodySecondary?: string } => {
        const idx = line.indexOf(' ||| ');
        if (idx < 0) return { body: line };
        return { body: line.slice(0, idx).trim(), bodySecondary: line.slice(idx + 5).trim() };
      };
      if (lines.length >= 2 && !lines[0].includes(' ||| ') && lines.slice(1).join(' ').includes(' ||| ')) {
        const rest = splitLine(lines.slice(1).join(' '));
        return { heading: lines[0] || `Section ${i + 1}`, ...rest };
      }
      const merged = splitLine(lines.join(' '));
      return { heading: `Section ${i + 1}`, ...merged };
    });
}

function MultilingualTypesetterModal({
  onClose,
  onNotify,
  onFileCreated,
  onOpenInViewer,
  onApplyHtml,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  onFileCreated?: (fileName: string) => void;
  onOpenInViewer?: (result: { fileName: string; downloadUrl: string }) => void;
  onApplyHtml?: (html: string, css?: string) => void;
}) {
  const [title, setTitle] = useState('Multilingual Bi-Directional Typeset Document');
  const [primaryScript, setPrimaryScript] = useState('mixed-bidi');
  const [writingMode, setWritingMode] = useState<'horizontal-tb' | 'vertical-rl'>('horizontal-tb');
  const [parallelColumns, setParallelColumns] = useState(true);
  const [enableRuby, setEnableRuby] = useState(true);
  const [blocksText, setBlocksText] = useState(MULTILINGUAL_PRESETS[0].blocks);
  const [preview, setPreview] = useState<any | null>(null);
  const [rendering, setRendering] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950';

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      setLoadingPreview(true);
      try {
        const res = await fetch('/api/multilingual-typeset-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            primaryScript,
            writingMode,
            blocks: parseMultilingualTextarea(blocksText),
            enableRubyAnnotations: enableRuby,
            parallelColumns,
            previewOnly: true,
          }),
        });
        const data = await res.json();
        if (!cancelled && res.ok) setPreview(data);
      } catch {
        /* preview stays stale; render surfaces errors */
      } finally {
        if (!cancelled) setLoadingPreview(false);
      }
    };
    refresh();
    return () => { cancelled = true; };
  }, [title, primaryScript, writingMode, blocksText, enableRuby, parallelColumns]);

  const dist = preview?.scriptDistribution || null;

  const applyPreset = (id: string) => {
    const preset = MULTILINGUAL_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setTitle(preset.title);
    setPrimaryScript(preset.primaryScript);
    setBlocksText(preset.blocks);
    if (preset.id === 'technical') setWritingMode('horizontal-tb');
    onNotify(`Preset loaded: ${preset.label}`);
  };

  const handleInsertEditor = () => {
    const html = preview?.compiledHtml;
    if (!html) { onNotify('Wait for the live preview before inserting into the editor'); return; }
    onApplyHtml?.(html);
    onNotify('Multilingual document inserted into editor');
  };

  const handleRender = async () => {
    setRendering(true);
    try {
      const res = await fetch('/api/multilingual-typeset-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          primaryScript,
          writingMode,
          blocks: parseMultilingualTextarea(blocksText),
          enableRubyAnnotations: enableRuby,
          parallelColumns,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Multilingual render failed');
      setPreview(data);
      if (data.fileName) {
        onFileCreated?.(data.fileName);
        onOpenInViewer?.({ fileName: data.fileName, downloadUrl: data.downloadUrl || `/api/download/${data.fileName}` });
      }
      onNotify(`Multilingual PDF rendered: ${data.fileName || 'preview'} (${data.rubyCount ?? 0} ruby, ${data.bdiTagsInjected ?? 0} BDI)`);
    } catch (err: any) {
      onNotify(err.message || 'Error rendering multilingual PDF');
    } finally {
      setRendering(false);
    }
  };

  return (
    <div data-testid="multilingual-typesetter-modal">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            Multilingual Bi-Directional Typesetter
          </h2>
        </div>
        <button type="button" onClick={onClose} className="p-1 hover:text-slate-900 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 overflow-y-auto space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="md:col-span-2">
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Document Title</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Primary Script Profile</label>
            <select value={primaryScript} onChange={(e) => setPrimaryScript(e.target.value)}
              className={inputCls} aria-label="Primary script profile">
              {MULTILINGUAL_SCRIPT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Writing Mode</label>
            <select value={writingMode} onChange={(e) => setWritingMode(e.target.value as 'horizontal-tb' | 'vertical-rl')}
              className={inputCls} aria-label="Writing mode">
              <option value="horizontal-tb">Horizontal (LTR/RTL rows)</option>
              <option value="vertical-rl">Vertical CJK (vertical-rl)</option>
            </select>
          </div>
          <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={parallelColumns} onChange={(e) => setParallelColumns(e.target.checked)} />
            Parallel Bilingual Columns
          </label>
          <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={enableRuby} onChange={(e) => setEnableRuby(e.target.checked)} />
            Ruby Annotations ([漢字]&#123;かんじ&#125;)
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {MULTILINGUAL_PRESETS.map((p) => (
            <button key={p.id} type="button" onClick={() => applyPreset(p.id)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-[11px] font-semibold">
              {p.label}
            </button>
          ))}
        </div>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Passages (blank line = new block, <code> ||| </code> = parallel translation)
          </label>
          <textarea value={blocksText} onChange={(e) => setBlocksText(e.target.value)} rows={6}
            className={`${inputCls} font-mono`} aria-label="Multilingual passages" />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-slate-900 dark:text-white">Live Script Distribution</h3>
            {loadingPreview && <span className="text-slate-500">Recalculating…</span>}
          </div>
          <div className="flex flex-wrap gap-4 font-mono tabular-nums">
            <span>Latin %: <strong>{dist?.latinPct ?? '—'}</strong></span>
            <span>RTL %: <strong>{dist?.rtlPct ?? '—'}</strong></span>
            <span>CJK %: <strong>{dist?.cjkPct ?? '—'}</strong></span>
            <span>BDI Isolations: <strong>{preview?.bdiTagsInjected ?? '—'}</strong></span>
            <span>Ruby: <strong>{preview?.rubyCount ?? '—'}</strong></span>
            <span>Glyphs: <strong>{preview?.glyphCount ?? '—'}</strong></span>
          </div>
        </div>

        {preview?.compiledHtml && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">Live Preview</div>
            <iframe title="Multilingual typeset preview" srcDoc={preview.compiledHtml} sandbox="allow-same-origin"
              className="w-full h-72 bg-white" />
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" data-testid="multilingual-apply-editor-btn" onClick={handleInsertEditor}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Insert into Studio Editor
          </button>
          <button type="button" data-testid="multilingual-render-pdf-btn" onClick={handleRender} disabled={rendering}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5">
            {rendering ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            Render Multilingual PDF
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// A6. Presentation Handout & Speaker Notes Imposition Modal
// -------------------------------------------------------------
const HANDOUT_LAYOUT_OPTIONS = [
  { id: '3-up-ruled-notes', label: '3-Up Ruled Audience Notes' },
  { id: '2-up-speaker-script', label: '2-Up Speaker Script' },
  { id: '4-up-compact-grid', label: '4-Up Compact Grid' },
];

const HANDOUT_PRESET = `<section class="slide">
<h2>Executive Summary: Growth at a Glance</h2>
<ul><li>Revenue up 18% YoY with margin expansion</li><li>NPS at 62 across enterprise cohorts</li></ul>
<aside class="notes">Open with the headline number. Pause on the NPS chart.</aside>
</section>
<hr />
<section class="slide">
<h2>Market Landscape &amp; Opportunity</h2>
<ul><li>TAM of $4.2B growing at 11% CAGR</li><li>Mid-market segment underserved</li></ul>
<aside class="notes">Emphasize the mid-market gap where win rate is highest.</aside>
</section>
<hr />
<section class="slide">
<h2>Ask &amp; Next Steps</h2>
<ul><li>Approve H2 hiring plan for 12 roles</li><li>Green-light partner co-marketing spend</li></ul>
<aside class="notes">Close with the asks on screen. Confirm owners and dates.</aside>
</section>`;

function PresentationHandoutModal({
  onClose,
  onNotify,
  onFileCreated,
  onOpenInViewer,
  onApplyHtml,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  onFileCreated?: (fileName: string) => void;
  onOpenInViewer?: (result: { fileName: string; downloadUrl: string }) => void;
  onApplyHtml?: (html: string, css?: string) => void;
}) {
  const [deckTitle, setDeckTitle] = useState('Executive Presentation Handout');
  const [presenterName, setPresenterName] = useState('Presenter');
  const [layoutMode, setLayoutMode] = useState('3-up-ruled-notes');
  const [noteLinesCount, setNoteLinesCount] = useState(8);
  const [includeActionCheckboxes, setIncludeActionCheckboxes] = useState(true);
  const [slidesText, setSlidesText] = useState(HANDOUT_PRESET);
  const [preview, setPreview] = useState<any | null>(null);
  const [rendering, setRendering] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950';

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      setLoadingPreview(true);
      try {
        const res = await fetch('/api/presentation-handout-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            html: slidesText,
            deckTitle,
            presenterName,
            layoutMode,
            noteLinesCount,
            includeActionCheckboxes,
            previewOnly: true,
          }),
        });
        const data = await res.json();
        if (!cancelled && res.ok) setPreview(data);
      } catch {
        /* preview stays stale; render surfaces errors */
      } finally {
        if (!cancelled) setLoadingPreview(false);
      }
    };
    refresh();
    return () => { cancelled = true; };
  }, [slidesText, deckTitle, presenterName, layoutMode, noteLinesCount, includeActionCheckboxes]);

  const handleInsertEditor = () => {
    const html = preview?.compiledHtml;
    if (!html) { onNotify('Wait for the live preview before loading into the editor'); return; }
    onApplyHtml?.(html);
    onNotify('Handout loaded into editor');
  };

  const handleRender = async () => {
    setRendering(true);
    try {
      const res = await fetch('/api/presentation-handout-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          html: slidesText,
          deckTitle,
          presenterName,
          layoutMode,
          noteLinesCount,
          includeActionCheckboxes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Handout render failed');
      setPreview(data);
      if (data.fileName) {
        onFileCreated?.(data.fileName);
        onOpenInViewer?.({ fileName: data.fileName, downloadUrl: data.downloadUrl || `/api/download/${data.fileName}` });
      }
      onNotify(`Handout PDF rendered: ${data.fileName || 'preview'} (${data.slideCount ?? 0} slides, ${data.paperSavedPercent ?? 0}% saved)`);
    } catch (err: any) {
      onNotify(err.message || 'Error rendering handout PDF');
    } finally {
      setRendering(false);
    }
  };

  return (
    <div data-testid="presentation-handout-modal">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="font-bold text-slate-900 dark:text-white">Presentation Handout &amp; Speaker Notes Studio</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-5 py-4 space-y-4 overflow-y-auto">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Deck Title</label>
            <input value={deckTitle} onChange={(e) => setDeckTitle(e.target.value)} className={inputCls} aria-label="Deck title" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Presenter</label>
            <input value={presenterName} onChange={(e) => setPresenterName(e.target.value)} className={inputCls} aria-label="Presenter name" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Handout Imposition Mode</label>
            <select value={layoutMode} onChange={(e) => setLayoutMode(e.target.value)} className={inputCls} aria-label="Handout imposition mode">
              {HANDOUT_LAYOUT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Ruled Lines per Slide ({noteLinesCount})</label>
            <input type="range" min={3} max={16} value={noteLinesCount} onChange={(e) => setNoteLinesCount(Number(e.target.value))} className="w-full" aria-label="Ruled lines per slide" />
          </div>
        </div>

        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={includeActionCheckboxes} onChange={(e) => setIncludeActionCheckboxes(e.target.checked)} aria-label="Include action item checkboxes" />
          <span className="font-semibold">Include Session Action Items &amp; Follow-Up Checklist</span>
        </label>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Slide Deck (slide sections, <code>&lt;hr /&gt;</code> breaks, <code>&lt;aside class=&quot;notes&quot;&gt;</code> speaker notes, or <code>Note:</code> lines)
          </label>
          <textarea value={slidesText} onChange={(e) => setSlidesText(e.target.value)} rows={7}
            className={`${inputCls} font-mono`} aria-label="Slide deck source" />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-slate-900 dark:text-white">Live Handout Telemetry</h3>
            {loadingPreview && <span className="text-slate-500">Recalculating…</span>}
          </div>
          <div className="flex flex-wrap gap-4 font-mono tabular-nums">
            <span>Slides Parsed: <strong>{preview?.slideCount ?? '—'}</strong></span>
            <span>Handout Sheets: <strong>{preview?.handoutPagesCount ?? '—'}</strong></span>
            <span>Paper Saved %: <strong>{preview?.paperSavedPercent ?? '—'}</strong></span>
            <span>Est. Talk Time: <strong>{preview?.totalDurationMin != null ? `${preview.totalDurationMin} min` : '—'}</strong></span>
          </div>
        </div>

        {preview?.compiledHtml && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">Live Preview</div>
            <iframe title="Presentation handout preview" srcDoc={preview.compiledHtml} sandbox="allow-same-origin"
              className="w-full h-72 bg-white" />
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" data-testid="handout-apply-editor-btn" onClick={handleInsertEditor}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Load Handout into Editor
          </button>
          <button type="button" data-testid="handout-render-pdf-btn" onClick={handleRender} disabled={rendering}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5">
            {rendering ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            Generate Handout PDF
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// A7. Geospatial Map Scale & Coordinate Grid Studio Modal
// -------------------------------------------------------------
const GEOSPATIAL_DATUM_OPTIONS = ['WGS84', 'NAD83', 'ETRS89'];
const GEOSPATIAL_SCALE_OPTIONS = ['1:500', '1:1000', '1:2500', '1:10000', '1:50000'];
const GEOSPATIAL_PROJECTION_OPTIONS = ['UTM-Zone-30N', 'Web-Mercator-EPSG3857', 'Geographic-LatLon'];

function GeospatialMapGridModal({
  onClose,
  onNotify,
  latestFileName,
  onFileCreated,
  onOpenInViewer,
  onApplyHtml,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  latestFileName?: string;
  onFileCreated?: (fileName: string) => void;
  onOpenInViewer?: (result: { fileName: string; downloadUrl: string }) => void;
  onApplyHtml?: (html: string, css?: string) => void;
}) {
  const [siteTitle, setSiteTitle] = useState('Riverside Development — Site Plan Grid');
  const [datum, setDatum] = useState('WGS84');
  const [projection, setProjection] = useState('Geographic-LatLon');
  const [scaleRatio, setScaleRatio] = useState('1:1000');
  const [originLat, setOriginLat] = useState('51.5074');
  const [originLon, setOriginLon] = useState('-0.1278');
  const [magneticDeclinationDeg, setMagneticDeclinationDeg] = useState('1.7');
  const [gridSpacingMm, setGridSpacingMm] = useState(20);
  const [fileName, setFileName] = useState(latestFileName || '');
  const [preview, setPreview] = useState<any | null>(null);
  const [stamping, setStamping] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);

  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950';

  const buildPayload = (forStamp: boolean) => ({
    siteTitle,
    datum,
    projection,
    scaleRatio,
    originLat: Number(originLat),
    originLon: Number(originLon),
    magneticDeclinationDeg: Number(magneticDeclinationDeg),
    gridSpacingMm,
    ...(forStamp && fileName.trim() ? { fileName: fileName.trim(), stampPdf: true } : {}),
    ...(forStamp ? {} : { previewOnly: true }),
  });

  useEffect(() => {
    let cancelled = false;
    const refresh = async () => {
      setLoadingPreview(true);
      try {
        const res = await fetch('/api/geospatial-map-grid', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildPayload(false)),
        });
        const data = await res.json();
        if (!cancelled && res.ok) setPreview(data);
      } catch {
        /* preview stays stale; stamping surfaces errors */
      } finally {
        if (!cancelled) setLoadingPreview(false);
      }
    };
    refresh();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siteTitle, datum, projection, scaleRatio, originLat, originLon, magneticDeclinationDeg, gridSpacingMm]);

  const handleInsertSvg = () => {
    const svg = preview?.svg;
    if (!svg) { onNotify('Wait for the live preview before inserting the grid SVG'); return; }
    onApplyHtml?.(svg);
    onNotify('Map grid SVG inserted into editor');
  };

  const handleStamp = async () => {
    setStamping(true);
    try {
      const res = await fetch('/api/geospatial-map-grid', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload(true)),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Map grid stamping failed');
      setPreview(data);
      if (data.fileName) {
        onFileCreated?.(data.fileName);
        onOpenInViewer?.({ fileName: data.fileName, downloadUrl: data.downloadUrl || `/api/download/${data.fileName}` });
      }
      onNotify(`Grid stamped: ${data.fileName || 'preview'} (${data.graticuleTickCount ?? 0} ticks, ${data.groundWidthMeters ?? 0} m wide)`);
    } catch (err: any) {
      onNotify(err.message || 'Error stamping map grid PDF');
    } finally {
      setStamping(false);
    }
  };

  return (
    <div data-testid="geospatial-map-grid-modal">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="font-bold text-slate-900 dark:text-white">Geospatial Map Scale &amp; Coordinate Grid Studio</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-5 py-4 space-y-4 overflow-y-auto">
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Site Title</label>
          <input value={siteTitle} onChange={(e) => setSiteTitle(e.target.value)} className={inputCls} aria-label="Site title" />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Geodetic Datum</label>
            <select value={datum} onChange={(e) => setDatum(e.target.value)} className={inputCls} aria-label="Geodetic datum">
              {GEOSPATIAL_DATUM_OPTIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Projection</label>
            <select value={projection} onChange={(e) => setProjection(e.target.value)} className={inputCls} aria-label="Map projection">
              {GEOSPATIAL_PROJECTION_OPTIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Map Scale</label>
            <select value={scaleRatio} onChange={(e) => setScaleRatio(e.target.value)} className={inputCls} aria-label="Map scale">
              {GEOSPATIAL_SCALE_OPTIONS.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Origin Latitude</label>
            <input value={originLat} onChange={(e) => setOriginLat(e.target.value)} className={`${inputCls} font-mono tabular-nums`} aria-label="Origin latitude" inputMode="decimal" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Origin Longitude</label>
            <input value={originLon} onChange={(e) => setOriginLon(e.target.value)} className={`${inputCls} font-mono tabular-nums`} aria-label="Origin longitude" inputMode="decimal" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Magnetic Declination (°)</label>
            <input value={magneticDeclinationDeg} onChange={(e) => setMagneticDeclinationDeg(e.target.value)} className={`${inputCls} font-mono tabular-nums`} aria-label="Magnetic declination degrees" inputMode="decimal" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Grid Spacing ({gridSpacingMm} mm)</label>
            <input type="range" min={5} max={50} value={gridSpacingMm} onChange={(e) => setGridSpacingMm(Number(e.target.value))} className="w-full" aria-label="Grid spacing millimetres" />
          </div>
        </div>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Site-Plan PDF (optional — leave blank to generate a fresh sheet)</label>
          <input value={fileName} onChange={(e) => setFileName(e.target.value)} className={`${inputCls} font-mono`} aria-label="Target site-plan PDF file name" placeholder="site-plan.pdf" />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/40">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-slate-900 dark:text-white">Live Grid Telemetry</h3>
            {loadingPreview && <span className="text-slate-500">Recalculating…</span>}
          </div>
          <div className="flex flex-wrap gap-4 font-mono tabular-nums">
            <span>Graticule Ticks: <strong>{preview?.graticuleTickCount ?? '—'}</strong></span>
            <span>Crosshairs: <strong>{preview?.crosshairCount ?? '—'}</strong></span>
            <span>Ground Width: <strong>{preview?.groundWidthMeters != null ? `${preview.groundWidthMeters} m` : '—'}</strong></span>
            <span>Origin: <strong>{preview?.originDms ?? '—'}</strong></span>
          </div>
        </div>

        {preview?.svg && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden bg-white">
            <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">Live Preview</div>
            <div className="max-h-72 overflow-auto" dangerouslySetInnerHTML={{ __html: preview.svg }} />
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" data-testid="geospatial-insert-svg-btn" onClick={handleInsertSvg}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" /> Insert Map Grid SVG into Editor
          </button>
          <button type="button" data-testid="geospatial-stamp-pdf-btn" onClick={handleStamp} disabled={stamping}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5">
            {stamping ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            Stamp Grid onto PDF
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// D1. Bulk Regex Find-and-Replace Studio Modal
// -------------------------------------------------------------
interface BulkRegexUiRule {
  id: string;
  name: string;
  pattern: string;
  replacement: string;
  flags: string;
  scopeSelector: string;
  enabled: boolean;
}

const BULK_REGEX_PRESETS = [
  { id: 'redact-emails-phones', label: 'Mask Emails & Phones' },
  { id: 'normalize-dates-iso', label: 'ISO Date Normalizer' },
  { id: 'upgrade-legacy-tags', label: 'Modernize HTML Tags' },
  { id: 'custom', label: 'Custom Rules Only' },
] as const;

const BULK_REGEX_SAMPLE = `<h1>Quarterly Statement</h1>
<p>Contact billing@example.com or +1 (415) 555-0132 for questions.</p>
<p>Issued 03/14/2026, due 28-04-2026.</p>
<center><b>Thank you</b> for your <i>business</i>.</center>`;

let bulkRegexRuleSeq = 0;
function newBulkRegexRule(): BulkRegexUiRule {
  bulkRegexRuleSeq += 1;
  return {
    id: `custom-rule-${Date.now()}-${bulkRegexRuleSeq}`,
    name: `Custom rule ${bulkRegexRuleSeq}`,
    pattern: '',
    replacement: '',
    flags: 'g',
    scopeSelector: '',
    enabled: true,
  };
}

function BulkRegexReplaceModal({
  onClose,
  onNotify,
  initialHtml,
  onFileCreated,
  onOpenInViewer,
  onApplyHtml,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  initialHtml?: string;
  onFileCreated?: (fileName: string) => void;
  onOpenInViewer?: (result: { fileName: string; downloadUrl: string }) => void;
  onApplyHtml?: (html: string, css?: string) => void;
}) {
  const [content, setContent] = useState(initialHtml && initialHtml.trim() ? initialHtml : BULK_REGEX_SAMPLE);
  const [preset, setPreset] = useState<string>('redact-emails-phones');
  const [rules, setRules] = useState<BulkRegexUiRule[]>([newBulkRegexRule()]);
  const [result, setResult] = useState<any | null>(null);
  const [running, setRunning] = useState(false);
  const [compiling, setCompiling] = useState(false);
  const [outputFileName, setOutputFileName] = useState('bulk_regex_replace');

  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950';
  const monoCls = `${inputCls} font-mono tabular-nums`;

  const updateRule = (id: string, patch: Partial<BulkRegexUiRule>) => {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const runTransform = async (renderPdf: boolean) => {
    if (renderPdf) setCompiling(true);
    else setRunning(true);
    try {
      const res = await fetch('/api/tools/bulk-regex-replace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          preset,
          rules: rules
            .filter((r) => r.pattern.trim().length > 0)
            .map((r) => ({
              id: r.id,
              name: r.name,
              pattern: r.pattern,
              replacement: r.replacement,
              flags: r.flags,
              scopeSelector: r.scopeSelector.trim() ? r.scopeSelector.trim() : undefined,
              enabled: r.enabled,
            })),
          ...(renderPdf ? { renderPdf: true, outputFileName: outputFileName.trim() || undefined } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Bulk transform failed');
      setResult(data);
      if (renderPdf && data.fileName) {
        onFileCreated?.(data.fileName);
        onOpenInViewer?.({ fileName: data.fileName, downloadUrl: data.downloadUrl || `/api/download/${data.fileName}` });
      }
      onNotify(
        renderPdf
          ? `Bulk transform compiled: ${data.fileName || 'preview'} (${data.totalReplacements ?? 0} replacements)`
          : `Bulk transform preview: ${data.totalReplacements ?? 0} replacements across ${data.ruleBreakdown?.length ?? 0} rules`
      );
    } catch (err: any) {
      onNotify(err.message || 'Error running bulk transform');
    } finally {
      setRunning(false);
      setCompiling(false);
    }
  };

  const handleApply = () => {
    const transformed = result?.transformedContent;
    if (typeof transformed !== 'string') {
      onNotify('Run the bulk transform preview first');
      return;
    }
    onApplyHtml?.(transformed);
    onNotify(`Transformed content applied to editor (${result?.totalReplacements ?? 0} replacements)`);
  };

  return (
    <div data-testid="bulk-regex-studio-modal">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="font-bold text-slate-900 dark:text-white">Bulk Regex Find-and-Replace Studio</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-5 py-4 space-y-4 overflow-y-auto">
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Document Content</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={6}
            className={`${monoCls} text-[11px]`}
            aria-label="Document content"
            spellCheck={false}
          />
        </div>

        <div>
          <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Built-in Presets</span>
          <div className="flex flex-wrap gap-2">
            {BULK_REGEX_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreset(p.id)}
                aria-pressed={preset === p.id}
                className={`px-3 py-1.5 rounded-lg border font-semibold ${
                  preset === p.id
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Custom Rules (ordered)</span>
            <button
              type="button"
              onClick={() => setRules((prev) => [...prev, newBulkRegexRule()])}
              className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
            >
              + Add Rule
            </button>
          </div>
          <div className="space-y-2">
            {rules.map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={r.enabled}
                    onChange={(e) => updateRule(r.id, { enabled: e.target.checked })}
                    aria-label={`Enable ${r.name}`}
                  />
                  <input
                    value={r.name}
                    onChange={(e) => updateRule(r.id, { name: e.target.value })}
                    className={inputCls}
                    aria-label="Rule name"
                    placeholder="Rule name"
                  />
                  <select
                    value={r.flags}
                    onChange={(e) => updateRule(r.id, { flags: e.target.value })}
                    className={`${inputCls} w-24 font-mono`}
                    aria-label="Regex flags"
                  >
                    <option value="g">g</option>
                    <option value="gi">gi</option>
                    <option value="gm">gm</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setRules((prev) => prev.filter((x) => x.id !== r.id))}
                    aria-label={`Delete ${r.name}`}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <input
                  value={r.pattern}
                  onChange={(e) => updateRule(r.id, { pattern: e.target.value })}
                  className={monoCls}
                  aria-label="Regex pattern"
                  placeholder="Regex pattern, e.g. (\\d{4})-(\\d{2})-(\\d{2})"
                  spellCheck={false}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={r.replacement}
                    onChange={(e) => updateRule(r.id, { replacement: e.target.value })}
                    className={monoCls}
                    aria-label="Replacement"
                    placeholder="Replacement with $1, $2 capture groups"
                    spellCheck={false}
                  />
                  <input
                    value={r.scopeSelector}
                    onChange={(e) => updateRule(r.id, { scopeSelector: e.target.value })}
                    className={monoCls}
                    aria-label="Scope selector (optional)"
                    placeholder="Scope: tag (p) or [data-note]"
                    spellCheck={false}
                  />
                </div>
              </div>
            ))}
            {rules.length === 0 && (
              <p className="text-slate-500">No custom rules — the selected preset runs on its own.</p>
            )}
          </div>
        </div>

        {result && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/40 space-y-3">
            <div className="flex flex-wrap gap-4 font-mono tabular-nums">
              <span>Total replacements: <strong>{result.totalReplacements ?? 0}</strong></span>
              <span>Chars Δ: <strong>{result.charactersDelta ?? 0}</strong></span>
              <span>Duration: <strong>{result.durationMs ?? 0} ms</strong></span>
            </div>
            <div className="space-y-1">
              {(result.ruleBreakdown || []).map((b: any) => (
                <div key={b.ruleId} className="flex items-center gap-2 font-mono tabular-nums">
                  {b.applied ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  )}
                  <span className="font-semibold">{b.ruleName}</span>
                  <span>{b.matchesCount ?? 0} matches</span>
                  {!b.enabled && <span className="text-slate-500">(disabled)</span>}
                  {b.error && <span className="text-rose-600">{b.error}</span>}
                </div>
              ))}
            </div>
            {(result.snippets || []).length > 0 && (
              <div className="space-y-1">
                {(result.snippets || []).slice(0, 10).map((s: string, i: number) => (
                  <pre key={i} className="text-[11px] font-mono whitespace-pre-wrap break-words bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">{s}</pre>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Output File Name</label>
            <input value={outputFileName} onChange={(e) => setOutputFileName(e.target.value)} className={monoCls} aria-label="Output file name" placeholder="bulk_regex_replace" />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" data-testid="bulk-regex-run-btn" onClick={() => runTransform(false)} disabled={running}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5 disabled:opacity-50">
            {running ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            Run Bulk Transform Preview
          </button>
          <button type="button" data-testid="bulk-regex-apply-btn" onClick={handleApply} disabled={!result}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5 disabled:opacity-50">
            <CheckCircle2 className="w-3.5 h-3.5" /> Apply Transformed Content to Editor
          </button>
          <button type="button" onClick={() => runTransform(true)} disabled={compiling}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5">
            {compiling ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Compile Transformed PDF
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// D2. PDF Table-to-CSV/JSON Structured Data Extractor Modal
// -------------------------------------------------------------
const TABLE_EXTRACTOR_SAMPLE = `<table>
<thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Line Total</th></tr></thead>
<tbody>
<tr><td>Widget A</td><td>12</td><td>$4.50</td><td>$54.00</td></tr>
<tr><td>Widget B</td><td>8</td><td>$12.75</td><td>$102.00</td></tr>
<tr><td>Service C</td><td>3</td><td>$49.99</td><td>$149.97</td></tr>
</tbody>
</table>`;

type TableExtractorTab = 'json' | 'csv' | 'markdown' | 'stats';
type TableExtractorSource = 'editor' | 'pdf';

function PdfTableExtractorModal({
  onClose,
  onNotify,
  latestFileName,
  initialHtml,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  latestFileName?: string;
  initialHtml?: string;
}) {
  const [source, setSource] = useState<TableExtractorSource>('editor');
  const [html, setHtml] = useState(initialHtml && initialHtml.trim() ? initialHtml : TABLE_EXTRACTOR_SAMPLE);
  const [fileName, setFileName] = useState(latestFileName || 'sample.pdf');
  const [outputFormat, setOutputFormat] = useState('all');
  const [detectNumericStats, setDetectNumericStats] = useState(true);
  const [result, setResult] = useState<any | null>(null);
  const [running, setRunning] = useState(false);
  const [tab, setTab] = useState<TableExtractorTab>('json');
  const [selectedTable, setSelectedTable] = useState(0);

  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950';
  const monoCls = `${inputCls} font-mono tabular-nums`;

  const tables: any[] = Array.isArray(result?.tables) ? result.tables : [];
  const activeTable = tables[Math.min(selectedTable, Math.max(0, tables.length - 1))] || null;

  const runExtraction = async () => {
    setRunning(true);
    try {
      const res = await fetch('/api/tools/extract-pdf-tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(source === 'editor' ? { html } : { fileName: fileName.trim() || undefined }),
          outputFormat,
          detectNumericStats,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Table extraction failed');
      setResult(data);
      setSelectedTable(0);
      setTab('json');
      onNotify(`Extracted ${data.tablesCount ?? 0} table(s), ${data.totalRowsExtracted ?? 0} rows (${data.source || 'unknown'})`);
    } catch (err: any) {
      onNotify(err.message || 'Error extracting tables');
    } finally {
      setRunning(false);
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${label} copied to clipboard`);
    } catch {
      onNotify(`Copy failed — select the ${label} text manually`);
    }
  };

  const downloadCsv = () => {
    if (!activeTable?.csvText) {
      onNotify('Run extraction first — no CSV available');
      return;
    }
    const blob = new Blob([activeTable.csvText], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `table-${(activeTable.tableIndex ?? 0) + 1}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify(`Downloaded table-${(activeTable.tableIndex ?? 0) + 1}.csv`);
  };

  const tabs: Array<{ id: TableExtractorTab; label: string }> = [
    { id: 'json', label: 'JSON Records' },
    { id: 'csv', label: 'CSV Output' },
    { id: 'markdown', label: 'Markdown Table' },
    { id: 'stats', label: 'Column Statistics (Sum / Avg / Min / Max)' },
  ];

  return (
    <div data-testid="table-extractor-studio-modal">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="font-bold text-slate-900 dark:text-white">PDF Table-to-CSV/JSON Extractor</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-5 py-4 space-y-4 overflow-y-auto">
        <div>
          <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Table Source</span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSource('editor')}
              aria-pressed={source === 'editor'}
              className={`px-3 py-1.5 rounded-lg border font-semibold ${
                source === 'editor'
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Active Editor HTML
            </button>
            <button
              type="button"
              onClick={() => setSource('pdf')}
              aria-pressed={source === 'pdf'}
              className={`px-3 py-1.5 rounded-lg border font-semibold ${
                source === 'pdf'
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Existing PDF
            </button>
          </div>
        </div>

        {source === 'editor' ? (
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">HTML with Tables</label>
            <textarea
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              rows={6}
              className={`${monoCls} text-[11px]`}
              aria-label="HTML with tables"
              spellCheck={false}
            />
          </div>
        ) : (
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Source PDF</label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className={monoCls}
              aria-label="Source PDF file name"
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Output Format</label>
            <select value={outputFormat} onChange={(e) => setOutputFormat(e.target.value)} className={inputCls} aria-label="Output format">
              <option value="all">All (JSON + CSV + Markdown)</option>
              <option value="json">JSON only</option>
              <option value="csv">CSV only</option>
              <option value="markdown">Markdown only</option>
            </select>
          </div>
          <div className="flex items-end gap-2 pb-1">
            <input
              type="checkbox"
              checked={detectNumericStats}
              onChange={(e) => setDetectNumericStats(e.target.checked)}
              aria-label="Detect numeric column statistics"
            />
            <span className="font-semibold text-slate-700 dark:text-slate-300">Detect numeric column statistics</span>
          </div>
        </div>

        <div>
          <button type="button" data-testid="table-extract-run-btn" onClick={runExtraction} disabled={running}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5">
            {running ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            Extract Structured Tables
          </button>
        </div>

        {result && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/40 space-y-3">
            <div className="flex flex-wrap gap-4 font-mono tabular-nums">
              <span>Tables: <strong>{result.tablesCount ?? 0}</strong></span>
              <span>Rows: <strong>{result.totalRowsExtracted ?? 0}</strong></span>
              <span>Source: <strong>{result.source || 'unknown'}</strong></span>
              <span>Duration: <strong>{result.durationMs ?? 0} ms</strong></span>
            </div>

            {tables.length > 1 && (
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Table</label>
                <select
                  value={selectedTable}
                  onChange={(e) => setSelectedTable(Number(e.target.value))}
                  className={inputCls}
                  aria-label="Select table"
                >
                  {tables.map((t: any, i: number) => (
                    <option key={i} value={i}>{t.title || `Table ${i + 1}`} ({t.rowCount ?? 0} rows)</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  aria-pressed={tab === t.id}
                  className={`px-3 py-1.5 rounded-lg border font-semibold ${
                    tab === t.id
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTable && tab === 'json' && (
              <pre className="text-[11px] font-mono whitespace-pre-wrap break-words bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 max-h-56 overflow-y-auto tabular-nums">
                {JSON.stringify(activeTable.jsonObjects, null, 2)}
              </pre>
            )}
            {activeTable && tab === 'csv' && (
              <pre className="text-[11px] font-mono whitespace-pre-wrap break-words bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 max-h-56 overflow-y-auto tabular-nums">
                {activeTable.csvText || 'CSV output disabled for this format selection.'}
              </pre>
            )}
            {activeTable && tab === 'markdown' && (
              <pre className="text-[11px] font-mono whitespace-pre-wrap break-words bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 max-h-56 overflow-y-auto tabular-nums">
                {activeTable.markdownTable || 'Markdown output disabled for this format selection.'}
              </pre>
            )}
            {activeTable && tab === 'stats' && (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] font-mono tabular-nums">
                  <thead>
                    <tr className="text-left text-slate-500">
                      <th className="py-1 pr-3">Column</th>
                      <th className="py-1 pr-3">Numeric</th>
                      <th className="py-1 pr-3">Sum</th>
                      <th className="py-1 pr-3">Avg</th>
                      <th className="py-1 pr-3">Min</th>
                      <th className="py-1 pr-3">Max</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(activeTable.columnStats || []).map((s: any) => (
                      <tr key={s.columnIndex} className="border-t border-slate-200 dark:border-slate-700">
                        <td className="py-1 pr-3 font-semibold">{s.header}</td>
                        <td className="py-1 pr-3">{s.numericCount} ({Math.round((s.numericRatio ?? 0) * 100)}%)</td>
                        <td className="py-1 pr-3">{s.sum}</td>
                        <td className="py-1 pr-3">{s.avg}</td>
                        <td className="py-1 pr-3">{s.min}</td>
                        <td className="py-1 pr-3">{s.max}</td>
                      </tr>
                    ))}
                    {(activeTable.columnStats || []).length === 0 && (
                      <tr><td colSpan={6} className="py-2 text-slate-500">No numeric columns detected (needs ≥60% numeric cells).</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTable && (
              <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="text-left">
                      {(activeTable.headers || []).map((h: string, i: number) => (
                        <th key={i} className="py-1 pr-3 font-semibold border-b border-slate-200 dark:border-slate-700">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="font-mono tabular-nums">
                    {(activeTable.rows || []).slice(0, 25).map((row: any[], ri: number) => (
                      <tr key={ri} className="border-b border-slate-100 dark:border-slate-800">
                        {row.map((cell: any, ci: number) => (
                          <td key={ci} className="py-1 pr-3">{String(cell)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {(activeTable.rows || []).length > 25 && (
                  <p className="text-slate-500 mt-1">Showing 25 of {activeTable.rows.length} rows.</p>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => copyText(activeTable?.csvText || '', 'CSV')}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">
                Copy CSV
              </button>
              <button type="button" onClick={() => copyText(JSON.stringify(activeTable?.jsonObjects || [], null, 2), 'JSON')}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold">
                Copy JSON
              </button>
              <button type="button" data-testid="table-download-csv-btn" onClick={downloadCsv}
                className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" /> Download .csv File
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// D3. Accessibility Alt-Text & Tag Remediator Modal
// (component name avoids the Phase 5 `AccessibilityRemediatorModal` export;
//  the required `a11y-remediator-studio-modal` testid is preserved)
// -------------------------------------------------------------
const A11Y_SAMPLE = `<h1>Quarterly Report</h1>
<p>Summary of quarterly performance.</p>
<img src="revenue-chart.png">
<h4>Regional Breakdown</h4>
<table><tr><td>Region</td><td>Sales</td></tr><tr><td>North</td><td>1200</td></tr></table>
<svg width="100" height="40"><rect width="100" height="40" fill="#4F46E5"/></svg>`;

const A11Y_LANGUAGES = ['en', 'de', 'fr', 'ja', 'ar'];

function A11yTagRemediatorModal({
  onClose,
  onNotify,
  initialHtml,
  onFileCreated,
  onOpenInViewer,
  onApplyHtml,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  initialHtml?: string;
  onFileCreated?: (fileName: string) => void;
  onOpenInViewer?: (result: { fileName: string; downloadUrl: string }) => void;
  onApplyHtml?: (html: string, css?: string) => void;
}) {
  const [html, setHtml] = useState(initialHtml && initialHtml.trim() ? initialHtml : A11Y_SAMPLE);
  const [language, setLanguage] = useState('en');
  const [documentTitle, setDocumentTitle] = useState('Accessible Document');
  const [fixHeadings, setFixHeadings] = useState(true);
  const [tagTables, setTagTables] = useState(true);
  const [outputFileName, setOutputFileName] = useState('accessible-document');
  const [result, setResult] = useState<any | null>(null);
  const [running, setRunning] = useState(false);
  const [compiling, setCompiling] = useState(false);

  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950';
  const monoCls = `${inputCls} font-mono tabular-nums`;

  const runRemediation = async (renderPdf: boolean) => {
    if (renderPdf) setCompiling(true);
    else setRunning(true);
    try {
      const res = await fetch('/api/tools/remediate-accessibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          html,
          defaultLanguage: language,
          documentTitle: documentTitle.trim() || undefined,
          autoFixHeadingHierarchy: fixHeadings,
          autoTagTables: tagTables,
          renderPdf,
          ...(renderPdf && outputFileName.trim() ? { outputFileName: outputFileName.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Accessibility remediation failed');
      setResult(data);
      const fixCount = Array.isArray(data.fixesApplied) ? data.fixesApplied.length : 0;
      onNotify(`Remediated ${fixCount} tag(s) — score ${data.scoreBefore} → ${data.scoreAfter}`);
      if (renderPdf && data.fileName) {
        onFileCreated?.(data.fileName);
        if (data.downloadUrl) onOpenInViewer?.({ fileName: data.fileName, downloadUrl: data.downloadUrl });
      }
    } catch (err: any) {
      onNotify(err.message || 'Error remediating accessibility tags');
    } finally {
      setRunning(false);
      setCompiling(false);
    }
  };

  const handleApply = () => {
    if (!result?.remediatedHtml) {
      onNotify('Run remediation first — no remediated HTML to apply');
      return;
    }
    onApplyHtml?.(result.remediatedHtml);
    onNotify('Remediated HTML applied to editor');
  };

  const fixes: any[] = Array.isArray(result?.fixesApplied) ? result.fixesApplied : [];

  return (
    <div data-testid="a11y-remediator-studio-modal">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="font-bold text-slate-900 dark:text-white">Accessibility Tag Remediator (WCAG 2.2 AA / PDF/UA-2)</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-5 py-4 space-y-4 overflow-y-auto">
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Document HTML (untagged markup)</label>
          <textarea
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            rows={6}
            className={`${monoCls} text-[11px]`}
            aria-label="Untagged document HTML"
            spellCheck={false}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Language Code (&lt;html lang&gt;)</span>
            <div className="flex flex-wrap gap-2">
              {A11Y_LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  aria-pressed={language === lang}
                  aria-label={`Language ${lang}`}
                  className={`px-3 py-1.5 rounded-lg border font-mono font-semibold ${
                    language === lang
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Document Title (&lt;title&gt;)</label>
            <input
              type="text"
              value={documentTitle}
              onChange={(e) => setDocumentTitle(e.target.value)}
              className={inputCls}
              aria-label="Document title"
              placeholder="Accessible Document"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={fixHeadings}
              onChange={(e) => setFixHeadings(e.target.checked)}
              aria-label="Normalize heading hierarchy"
            />
            Normalize heading hierarchy
          </label>
          <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={tagTables}
              onChange={(e) => setTagTables(e.target.checked)}
              aria-label="Inject table th scope"
            />
            Inject table &lt;th scope=&quot;col&quot;&gt;
          </label>
        </div>

        <div>
          <button type="button" data-testid="a11y-remediate-run-btn" onClick={() => runRemediation(false)} disabled={running}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5">
            {running ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            Scan &amp; Auto-Remediate WCAG / PDF/UA Tags
          </button>
        </div>

        {result && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/40 space-y-3">
            <div className="flex flex-wrap gap-4 font-mono tabular-nums">
              <span>Score Before: <strong>{result.scoreBefore}</strong></span>
              <span>Score After: <strong>{result.scoreAfter}</strong></span>
              <span>Fixes: <strong>{fixes.length}</strong></span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="py-1 pr-3">Rule ID</th>
                    <th className="py-1 pr-3">Element</th>
                    <th className="py-1 pr-3">Applied Fix</th>
                    <th className="py-1 pr-3">Status</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums">
                  {fixes.map((f: any, i: number) => (
                    <tr key={i} className="border-t border-slate-200 dark:border-slate-700">
                      <td className="py-1 pr-3 font-semibold">{f.ruleId}</td>
                      <td className="py-1 pr-3 break-all">{f.elementSnippet}</td>
                      <td className="py-1 pr-3">{f.appliedFix}</td>
                      <td className="py-1 pr-3">{f.status}</td>
                    </tr>
                  ))}
                  {fixes.length === 0 && (
                    <tr><td colSpan={4} className="py-2 text-slate-500">No defects found — markup already compliant.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" data-testid="a11y-remediate-apply-btn" onClick={handleApply} disabled={!result}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5 disabled:opacity-50">
            <CheckCircle2 className="w-3.5 h-3.5" /> Apply Remediated HTML to Editor
          </button>
          <button type="button" onClick={() => runRemediation(true)} disabled={compiling || !result}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5">
            {compiling ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            Compile Accessible PDF/UA
          </button>
          <input
            type="text"
            value={outputFileName}
            onChange={(e) => setOutputFileName(e.target.value)}
            className={`${monoCls} !w-48`}
            aria-label="Output file name"
            placeholder="accessible-document"
          />
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// D4. ICC Profile Gamut Warning Analyzer Modal
// -------------------------------------------------------------
const ICC_GAMUT_SAMPLE = `<div style="background: #00FF66; color: #FF00FF; border: 2px solid #1F2937;">
<h1 style="color: rgb(0, 255, 102);">Neon Launch Banner</h1>
<p style="color: hsl(300, 100%, 50%);">Hyper-saturated magenta callout.</p>
</div>`;

const ICC_GAMUT_PROFILES = [
  'FOGRA39-Coated',
  'SWOP-v2-Coated',
  'GRACoL-2013',
  'FOGRA29-Uncoated',
] as const;

function IccGamutAnalyzerModal({
  onClose,
  onNotify,
  initialHtml,
  onApplyHtml,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  initialHtml?: string;
  onApplyHtml?: (html: string, css?: string) => void;
}) {
  const [html, setHtml] = useState(initialHtml && initialHtml.trim() ? initialHtml : ICC_GAMUT_SAMPLE);
  const [css, setCss] = useState('');
  const [iccProfile, setIccProfile] = useState<string>('FOGRA39-Coated');
  const [maxTac, setMaxTac] = useState('300');
  const [result, setResult] = useState<any | null>(null);
  const [running, setRunning] = useState(false);

  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950';
  const monoCls = `${inputCls} font-mono tabular-nums`;

  const runAnalysis = async () => {
    setRunning(true);
    try {
      const res = await fetch('/api/tools/analyze-icc-gamut', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          html,
          css: css || undefined,
          iccProfile,
          maxTacPercent: Number(maxTac) || 300,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ICC gamut analysis failed');
      setResult(data);
      const ooo = Number(data.outOfGamutCount) || 0;
      const total = Number(data.totalColorsScanned) || 0;
      onNotify(`Gamut scan (${data.iccProfile}): ${ooo}/${total} color(s) out of gamut — max TAC ${data.maxTacObserved}%`);
    } catch (err: any) {
      onNotify(err.message || 'Error analyzing ICC gamut');
    } finally {
      setRunning(false);
    }
  };

  const handleApply = () => {
    if (!result?.remediatedHtml && !result?.remediatedCss) {
      onNotify('Run gamut analysis first — no remediated output to apply');
      return;
    }
    onApplyHtml?.(result.remediatedHtml ?? html, result.remediatedCss ?? css);
    onNotify('Press-safe gamut colors applied to editor');
  };

  const colors: any[] = Array.isArray(result?.colors) ? result.colors : [];

  return (
    <div data-testid="icc-gamut-studio-modal">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-fuchsia-600 dark:text-fuchsia-400" />
          <h2 className="font-bold text-slate-900 dark:text-white">ICC Gamut Warning Analyzer (Print Color-Space)</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-5 py-4 space-y-4 overflow-y-auto">
        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Document HTML (sRGB source)</label>
          <textarea
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            rows={5}
            className={`${monoCls} text-[11px]`}
            aria-label="Document HTML for gamut analysis"
            spellCheck={false}
          />
        </div>

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Stylesheet CSS (optional)</label>
          <textarea
            value={css}
            onChange={(e) => setCss(e.target.value)}
            rows={3}
            className={`${monoCls} text-[11px]`}
            aria-label="Stylesheet CSS for gamut analysis"
            spellCheck={false}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">ICC Profile</span>
            <div className="flex flex-wrap gap-2">
              {ICC_GAMUT_PROFILES.map((profile) => (
                <button
                  key={profile}
                  type="button"
                  onClick={() => setIccProfile(profile)}
                  aria-pressed={iccProfile === profile}
                  aria-label={`ICC profile ${profile}`}
                  className={`px-3 py-1.5 rounded-lg border font-mono font-semibold ${
                    iccProfile === profile
                      ? 'border-fuchsia-600 bg-fuchsia-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {profile}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Max TAC % Threshold</label>
            <input
              type="number"
              min={0}
              max={400}
              value={maxTac}
              onChange={(e) => setMaxTac(e.target.value)}
              className={monoCls}
              aria-label="Max total area coverage percent"
            />
          </div>
        </div>

        <div>
          <button type="button" data-testid="icc-gamut-run-btn" onClick={runAnalysis} disabled={running}
            className="px-4 py-2 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5">
            {running ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            Analyze Print Color Gamut
          </button>
        </div>

        {result && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/40 space-y-3">
            <div className="flex flex-wrap gap-4 font-mono tabular-nums">
              <span>Profile: <strong>{result.iccProfile}</strong></span>
              <span>Scanned: <strong>{result.totalColorsScanned}</strong></span>
              <span>Out of Gamut: <strong>{result.outOfGamutCount}</strong></span>
              <span>Max TAC: <strong>{result.maxTacObserved}%</strong></span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="py-1 pr-3">Original sRGB</th>
                    <th className="py-1 pr-3">CMYK (C/M/Y/K + TAC%)</th>
                    <th className="py-1 pr-3">ΔE Shift</th>
                    <th className="py-1 pr-3">Press-Safe Replacement</th>
                    <th className="py-1 pr-3">Status</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums">
                  {colors.map((cItem: any, i: number) => (
                    <tr key={i} className="border-t border-slate-200 dark:border-slate-700">
                      <td className="py-1 pr-3">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="inline-block w-4 h-4 rounded-sm border border-slate-300 dark:border-slate-600"
                            style={{ backgroundColor: `rgb(${cItem.rgb?.r ?? 0}, ${cItem.rgb?.g ?? 0}, ${cItem.rgb?.b ?? 0})` }}
                          />
                          {cItem.originalColor}
                        </span>
                      </td>
                      <td className="py-1 pr-3">
                        {Number(cItem.cmyk?.c ?? 0).toFixed(1)}/{Number(cItem.cmyk?.m ?? 0).toFixed(1)}/
                        {Number(cItem.cmyk?.y ?? 0).toFixed(1)}/{Number(cItem.cmyk?.k ?? 0).toFixed(1)} · TAC {Number(cItem.tacPercent ?? 0).toFixed(1)}%
                      </td>
                      <td className="py-1 pr-3">{Number(cItem.deltaE ?? 0).toFixed(1)}</td>
                      <td className="py-1 pr-3">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="inline-block w-4 h-4 rounded-sm border border-slate-300 dark:border-slate-600"
                            style={{ backgroundColor: cItem.cmykSafeHex }}
                          />
                          {cItem.cmykSafeHex}
                        </span>
                      </td>
                      <td className="py-1 pr-3">{cItem.inGamut ? 'In gamut' : cItem.warningReason}</td>
                    </tr>
                  ))}
                  {colors.length === 0 && (
                    <tr><td colSpan={5} className="py-2 text-slate-500">No colors found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" data-testid="icc-gamut-apply-btn" onClick={handleApply} disabled={!result}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5 disabled:opacity-50">
            <CheckCircle2 className="w-3.5 h-3.5" /> Replace Out-of-Gamut Colors in Editor
          </button>
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// D5. Merkle-Tree Page Verifier Modal
// -------------------------------------------------------------
const MERKLE_SAMPLE_HTML = `<section>
<h1>Master Services Agreement</h1>
<p>Page one terms and signatures.</p>
</section>
<section>
<h1>Exhibit A — Fee Schedule</h1>
<p>Page two pricing table.</p>
</section>
<section>
<h1>Exhibit B — Data Processing</h1>
<p>Page three privacy clauses.</p>
</section>`;

function MerklePageVerifierModal({
  onClose,
  onNotify,
  latestFileName,
  initialHtml,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  latestFileName?: string;
  initialHtml?: string;
}) {
  const [source, setSource] = useState<'pdf' | 'editor'>('pdf');
  const [fileName, setFileName] = useState(latestFileName || 'sample.pdf');
  const [html, setHtml] = useState(initialHtml && initialHtml.trim() ? initialHtml : MERKLE_SAMPLE_HTML);
  const [pageNumber, setPageNumber] = useState('1');
  const [result, setResult] = useState<any | null>(null);
  const [running, setRunning] = useState(false);

  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950';
  const monoCls = `${inputCls} font-mono tabular-nums`;

  const runVerification = async (page: number) => {
    setRunning(true);
    try {
      const res = await fetch('/api/tools/pdf-merkle-tree', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(source === 'pdf' ? { fileName: fileName.trim() || undefined } : { html }),
          verifyPageNumber: page,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Merkle tree verification failed');
      setResult(data);
      onNotify(
        `Merkle root ${String(data.merkleRootHex || '').slice(0, 12)}… · page ${data.verifiedPageNumber}/${data.pageCount} proof ${data.proofValid ? 'VALID' : 'INVALID'}`
      );
    } catch (err: any) {
      onNotify(err.message || 'Error verifying Merkle page tree');
    } finally {
      setRunning(false);
    }
  };

  const handleRun = () => {
    const page = Math.max(1, Number(pageNumber) || 1);
    setPageNumber(String(page));
    void runVerification(page);
  };

  const handlePageChange = (value: string) => {
    setPageNumber(value);
    const page = Number(value);
    if (result && Number.isInteger(page) && page >= 1 && page <= (result.pageCount || 0)) {
      void runVerification(page);
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(`${label} copied to clipboard`);
    } catch {
      onNotify(`Copy failed — select the ${label} text manually`);
    }
  };

  const leaves: any[] = Array.isArray(result?.leaves) ? result.leaves : [];
  const activeLeaf = leaves.find((l: any) => l.pageNumber === (result?.verifiedPageNumber ?? 1)) || null;
  const proofSteps: any[] = Array.isArray(activeLeaf?.siblingProof) ? activeLeaf.siblingProof : [];

  return (
    <div data-testid="merkle-verifier-studio-modal">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="font-bold text-slate-900 dark:text-white">Merkle-Tree Page Verifier</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-5 py-4 space-y-4 overflow-y-auto">
        <div className="flex flex-wrap gap-2">
          {(['pdf', 'editor'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSource(s)}
              aria-pressed={source === s}
              className={`px-3 py-1.5 rounded-lg border font-semibold ${
                source === s
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {s === 'pdf' ? 'Target PDF' : 'Editor HTML Sections'}
            </button>
          ))}
        </div>

        {source === 'pdf' ? (
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Target PDF (output directory)</label>
            <input
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className={monoCls}
              aria-label="Target PDF file name"
              placeholder="sample.pdf"
              spellCheck={false}
            />
          </div>
        ) : (
          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">HTML Sections (one leaf per section)</label>
            <textarea
              value={html}
              onChange={(e) => setHtml(e.target.value)}
              rows={5}
              className={`${monoCls} text-[11px]`}
              aria-label="HTML sections for Merkle leaves"
              spellCheck={false}
            />
          </div>
        )}

        <div>
          <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Page Number (inclusion proof)</label>
          <input
            type="number"
            min={1}
            max={result?.pageCount || undefined}
            value={pageNumber}
            onChange={(e) => handlePageChange(e.target.value)}
            className={`${monoCls} !w-40`}
            aria-label="Page number to verify"
          />
        </div>

        <div>
          <button type="button" data-testid="merkle-verify-run-btn" onClick={handleRun} disabled={running}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold flex items-center gap-1.5">
            {running ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
            Compute Page Merkle Tree &amp; Verify Proof
          </button>
        </div>

        {result && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 bg-slate-50 dark:bg-slate-800/40 space-y-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono tabular-nums text-[11px]">
              <span className="break-all">Root: <strong>{result.merkleRootHex}</strong></span>
              <span>Depth: <strong>{result.treeDepth}</strong></span>
              <span>Pages: <strong>{result.pageCount}</strong></span>
              <span className={result.proofValid ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-rose-600 dark:text-rose-400 font-bold'}>
                Proof: {result.proofValid ? 'VALID' : 'INVALID'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="text-left text-slate-500">
                    <th className="py-1 pr-3">Page</th>
                    <th className="py-1 pr-3">Dimensions (pt)</th>
                    <th className="py-1 pr-3">Text Len</th>
                    <th className="py-1 pr-3">Leaf SHA-256</th>
                  </tr>
                </thead>
                <tbody className="font-mono tabular-nums">
                  {leaves.map((leaf: any) => (
                    <tr
                      key={leaf.pageNumber}
                      onClick={() => handlePageChange(String(leaf.pageNumber))}
                      className={`border-t border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 ${
                        leaf.pageNumber === result.verifiedPageNumber ? 'bg-emerald-50 dark:bg-emerald-950/40' : ''
                      }`}
                    >
                      <td className="py-1 pr-3">{leaf.pageNumber}</td>
                      <td className="py-1 pr-3">{leaf.dimensionsPt?.width}x{leaf.dimensionsPt?.height}</td>
                      <td className="py-1 pr-3">{leaf.textLength}</td>
                      <td className="py-1 pr-3 break-all">{leaf.leafHashHex}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <div className="font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Sibling Inclusion Proof — Page {result.verifiedPageNumber}
              </div>
              <ol className="space-y-1 font-mono tabular-nums text-[11px]">
                {proofSteps.map((step: any, i: number) => (
                  <li key={i} className="break-all">
                    <span className="text-slate-500">L{i} {step.position === 'left' ? '◀ sibling-left' : 'sibling-right ▶'}:</span> {step.hashHex}
                  </li>
                ))}
                {proofSteps.length === 0 && (
                  <li className="text-slate-500">Single-page tree — leaf is the root, no siblings.</li>
                )}
              </ol>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" data-testid="merkle-copy-proof-btn" onClick={() => {
            if (!result || !activeLeaf) {
              onNotify('Run verification first — no Merkle proof to copy');
              return;
            }
            void copyText(JSON.stringify({
              fileName: result.fileName,
              pageNumber: result.verifiedPageNumber,
              leafHashHex: activeLeaf.leafHashHex,
              siblingProof: activeLeaf.siblingProof,
              merkleRootHex: result.merkleRootHex,
            }, null, 2), 'Merkle proof JSON');
          }} disabled={!result}
            className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold flex items-center gap-1.5 disabled:opacity-50">
            <Download className="w-3.5 h-3.5" /> Copy Merkle Proof JSON
          </button>
        </div>
      </div>
    </div>
  );
}
