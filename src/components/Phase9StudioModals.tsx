/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  Columns,
  Calculator,
  FolderLock,
  Layers,
  Sparkles,
  Printer,
  Compass,
  Download,
  Eye,
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle2,
} from 'lucide-react';

export type Phase9ModalType =
  | 'rfc3161-timestamp'
  | 'magazine-typesetter'
  | 'calculated-acroform'
  | 'dataroom-dealbinder'
  | 'vdp-matrix'
  | 'graphics-phase9'
  | null;

interface Phase9StudioModalsProps {
  activeModal: Phase9ModalType;
  onClose: () => void;
  onNotify: (msg: string) => void;
  latestFileName?: string;
  onFileCreated?: (fileName: string) => void;
  onApplyHtml?: (html: string, css?: string) => void;
}

export const Phase9StudioModals: React.FC<Phase9StudioModalsProps> = ({
  activeModal,
  onClose,
  onNotify,
  latestFileName,
  onFileCreated,
  onApplyHtml,
}) => {
  if (!activeModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-none text-xs text-slate-800 dark:text-slate-200">
        {activeModal === 'rfc3161-timestamp' && (
          <Rfc3161TimestampModal
            onClose={onClose}
            onNotify={onNotify}
            latestFileName={latestFileName}
            onFileCreated={onFileCreated}
          />
        )}
        {activeModal === 'magazine-typesetter' && (
          <MagazineTypesetterModal
            onClose={onClose}
            onNotify={onNotify}
            onFileCreated={onFileCreated}
            onApplyHtml={onApplyHtml}
          />
        )}
        {activeModal === 'calculated-acroform' && (
          <CalculatedAcroFormModal
            onClose={onClose}
            onNotify={onNotify}
            onFileCreated={onFileCreated}
          />
        )}
        {activeModal === 'dataroom-dealbinder' && (
          <DataRoomDealBinderModal
            onClose={onClose}
            onNotify={onNotify}
            onFileCreated={onFileCreated}
          />
        )}
        {activeModal === 'vdp-matrix' && (
          <VdpMatrixModal
            onClose={onClose}
            onNotify={onNotify}
            onFileCreated={onFileCreated}
          />
        )}
        {activeModal === 'graphics-phase9' && (
          <GraphicsPhase9StudioModal
            onClose={onClose}
            onNotify={onNotify}
            latestFileName={latestFileName}
            onFileCreated={onFileCreated}
          />
        )}
      </div>
    </div>
  );
};

// -------------------------------------------------------------
// A1. RFC-3161 Cryptographic Timestamp Modal
// -------------------------------------------------------------
function Rfc3161TimestampModal({
  onClose,
  onNotify,
  latestFileName,
  onFileCreated,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  latestFileName?: string;
  onFileCreated?: (fileName: string) => void;
}) {
  const [fileName, setFileName] = useState(latestFileName || 'sample.pdf');
  const [tsaUrl, setTsaUrl] = useState('https://freetsa.org/tsr');
  const [authorityName, setAuthorityName] = useState('Fedora Cloud Timestamp Authority (RFC-3161)');
  const [stampVisualSeal, setStampVisualSeal] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any | null>(null);

  const handleStamp = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/rfc3161-timestamp-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName, tsaUrl, authorityName, stampVisualSeal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Timestamping failed');
      setResult(data);
      if (data.fileName) onFileCreated?.(data.fileName);
      onNotify(`RFC-3161 Timestamped: ${data.fileName}`);
    } catch (err: any) {
      onNotify(err.message || 'Error timestamping PDF');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            PDF Cryptographic Timestamping &amp; RFC-3161 Audit Trail
          </h2>
        </div>
        <button type="button" onClick={onClose} className="p-1 hover:text-slate-900 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-4 overflow-y-auto flex-1 font-sans">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Target PDF File
            </label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="w-full px-2.5 py-1.5 font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              RFC-3161 TSA Server URL
            </label>
            <input
              type="text"
              value={tsaUrl}
              onChange={(e) => setTsaUrl(e.target.value)}
              className="w-full px-2.5 py-1.5 font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-none"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Authority Legal Designation
            </label>
            <input
              type="text"
              value={authorityName}
              onChange={(e) => setAuthorityName(e.target.value)}
              className="w-full px-2.5 py-1.5 font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="visualSealCheck"
              checked={stampVisualSeal}
              onChange={(e) => setStampVisualSeal(e.target.checked)}
              className="rounded-none border-slate-300"
            />
            <label htmlFor="visualSealCheck" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Overlay Merkle Audit Seal &amp; Micro-print Hash onto First Page
            </label>
          </div>
        </div>

        {result && (
          <div className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 font-mono text-[11px]">
            <div className="flex items-center gap-1.5 text-emerald-600 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Timestamp Token Verified</span>
            </div>
            <div>File: <span className="text-indigo-600 dark:text-indigo-400">{result.fileName}</span></div>
            <div>SHA-256 Digest: <span className="text-slate-500 break-all">{result.sha256}</span></div>
            <div>Merkle Root: <span className="text-slate-500 break-all">{result.merkleRoot}</span></div>
            <a
              href={`/api/download/${result.fileName}`}
              download
              className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs mt-2"
            >
              <Download className="w-3.5 h-3.5" />
              Download Sealed PDF
            </a>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <button type="button" onClick={onClose} className="px-3 py-1.5 border border-slate-300 dark:border-slate-700">
          Cancel
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={handleStamp}
          className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 font-semibold"
        >
          {loading ? 'Signing...' : 'Stamp RFC-3161 Audit Seal'}
        </button>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// A2. Magazine Typesetter Modal
// -------------------------------------------------------------
function MagazineTypesetterModal({
  onClose,
  onNotify,
  onFileCreated,
  onApplyHtml,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  onFileCreated?: (fileName: string) => void;
  onApplyHtml?: (html: string, css?: string) => void;
}) {
  const [headline, setHeadline] = useState('Harmonic Grids & Editorial Typography');
  const [columns, setColumns] = useState(3);
  const [dropCap, setDropCap] = useState(true);
  const [justified, setJustified] = useState(true);
  const [loading, setLoading] = useState(false);

  const handleTypeset = async (generatePdf = false) => {
    setLoading(true);
    try {
      const endpoint = generatePdf ? '/api/typeset-magazine-pdf' : '/api/typeset-magazine-html';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: headline,
          columns,
          dropCap,
          textJustified: justified,
          bodyHtml: `Modern document composition demands an uncompromising bridge between continuous screen layouts and the deterministic physics of physical paper. In high-density editorial publishing, columns must balance dynamically without leaving stranded ragged lines.\n\nWhen mathematical baseline grids intersect with automated hyphenation, rag variations diminish. Prepress separation plates for spot colors are validated directly against total area ink coverage (TAC) curves to eliminate offset printing press smudging.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Typesetting failed');
      if (generatePdf && data.fileName) {
        onFileCreated?.(data.fileName);
        onNotify(`Magazine PDF compiled: ${data.fileName}`);
      } else if (data.html) {
        onApplyHtml?.(data.html, data.css);
        onNotify('Loaded magazine multi-column template into editor');
        onClose();
      }
    } catch (err: any) {
      onNotify(err.message || 'Error typesetting magazine');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Columns className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            Automated Multi-Column Magazine &amp; Newspaper Typesetter
          </h2>
        </div>
        <button type="button" onClick={onClose} className="p-1 hover:text-slate-900 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-4 overflow-y-auto flex-1 font-sans">
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Publication Headline
          </label>
          <input
            type="text"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-none"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Column Layout
            </label>
            <select
              value={columns}
              onChange={(e) => setColumns(Number(e.target.value))}
              className="w-full px-2 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-none font-mono"
            >
              <option value={2}>2 Columns (Editorial)</option>
              <option value={3}>3 Columns (Standard Magazine)</option>
              <option value={4}>4 Columns (Broadsheet Tabloid)</option>
            </select>
          </div>
          <div className="flex items-center gap-2 pt-5">
            <input
              type="checkbox"
              id="dropCapCheck"
              checked={dropCap}
              onChange={(e) => setDropCap(e.target.checked)}
              className="rounded-none border-slate-300"
            />
            <label htmlFor="dropCapCheck" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              3-Line Drop Cap
            </label>
          </div>
          <div className="flex items-center gap-2 pt-5">
            <input
              type="checkbox"
              id="justifiedCheck"
              checked={justified}
              onChange={(e) => setJustified(e.target.checked)}
              className="rounded-none border-slate-300"
            />
            <label htmlFor="justifiedCheck" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Justify &amp; Hyphenate
            </label>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <button
          type="button"
          onClick={() => handleTypeset(false)}
          className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          Load HTML to Editor
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => handleTypeset(true)}
          className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 font-semibold"
        >
          {loading ? 'Compiling...' : 'Render Magazine PDF'}
        </button>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// A3. Calculated AcroForm Modal
// -------------------------------------------------------------
function CalculatedAcroFormModal({
  onClose,
  onNotify,
  onFileCreated,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  onFileCreated?: (fileName: string) => void;
}) {
  const [formTitle, setFormTitle] = useState('Enterprise Services Master Order');
  const [loading, setLoading] = useState(false);

  const handleCompile = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/compile-calculated-form-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formTitle,
          fields: [
            { id: 'subtotal', label: 'Subtotal ($)', type: 'number', defaultValue: 10000, readOnly: false },
            { id: 'tax_rate', label: 'Tax Rate (%)', type: 'number', defaultValue: 8.25, readOnly: false },
            {
              id: 'tax_amount',
              label: 'Computed Tax ($)',
              type: 'calculated',
              formula: 'subtotal * (tax_rate / 100)',
              readOnly: true,
            },
            {
              id: 'total_due',
              label: 'Total Balance Due ($)',
              type: 'calculated',
              formula: 'subtotal + tax_amount',
              readOnly: true,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Form compilation failed');
      if (data.fileName) onFileCreated?.(data.fileName);
      onNotify(`Calculated AcroForm compiled: ${data.fileName}`);
      onClose();
    } catch (err: any) {
      onNotify(err.message || 'Error compiling form');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            PDF Form Calculation &amp; Conditional Logic Engine
          </h2>
        </div>
        <button type="button" onClick={onClose} className="p-1 hover:text-slate-900 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-4 overflow-y-auto flex-1 font-sans">
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Form Document Title
          </label>
          <input
            type="text"
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-none"
          />
        </div>

        <div className="border border-slate-200 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-950 space-y-2">
          <div className="font-semibold text-xs text-slate-900 dark:text-white">Built-in Formula Matrix</div>
          <table className="w-full text-[11px] font-mono border-collapse">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <th className="pb-1">Field ID</th>
                <th className="pb-1">Type</th>
                <th className="pb-1">Dynamic Calculation Rule</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-1">subtotal</td>
                <td>Number</td>
                <td className="text-slate-500">User Input</td>
              </tr>
              <tr>
                <td className="py-1">tax_rate</td>
                <td>Number</td>
                <td className="text-slate-500">User Input (Default 8.25%)</td>
              </tr>
              <tr className="text-indigo-600 dark:text-indigo-400 font-bold">
                <td className="py-1">tax_amount</td>
                <td>Calculated</td>
                <td>subtotal * (tax_rate / 100)</td>
              </tr>
              <tr className="text-emerald-600 dark:text-emerald-400 font-bold">
                <td className="py-1">total_due</td>
                <td>Calculated</td>
                <td>subtotal + tax_amount</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <button type="button" onClick={onClose} className="px-3 py-1.5 border border-slate-300 dark:border-slate-700">
          Cancel
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={handleCompile}
          className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 font-semibold"
        >
          {loading ? 'Compiling...' : 'Compile Calculated Form PDF'}
        </button>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// A4. Interactive Data-Room Deal-Binder Studio
// -------------------------------------------------------------
function DataRoomDealBinderModal({
  onClose,
  onNotify,
  onFileCreated,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  onFileCreated?: (fileName: string) => void;
}) {
  const [dealName, setDealName] = useState('Project Apex M&A Deal Binder');
  const [batesPrefix, setBatesPrefix] = useState('APEX');
  const [loading, setLoading] = useState(false);

  const handleAssemble = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/assemble-deal-binder-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          dealName,
          batesPrefix,
          exhibits: [
            { exhibitId: 'EX-01', title: 'Asset Purchase Agreement', classification: 'Highly Confidential', pages: 12 },
            { exhibitId: 'EX-02', title: 'Audited Financial Statements (FY25)', classification: 'Confidential', pages: 28 },
            { exhibitId: 'EX-03', title: 'IP & Patent Assignment Schedule', classification: 'Proprietary', pages: 8 },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Binder assembly failed');
      if (data.fileName) onFileCreated?.(data.fileName);
      onNotify(`Deal Binder compiled: ${data.fileName}`);
      onClose();
    } catch (err: any) {
      onNotify(err.message || 'Error assembling binder');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <FolderLock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            Interactive Data-Room Deal-Binder &amp; Index Studio
          </h2>
        </div>
        <button type="button" onClick={onClose} className="p-1 hover:text-slate-900 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-4 overflow-y-auto flex-1 font-sans">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Transaction / Deal Name
            </label>
            <input
              type="text"
              value={dealName}
              onChange={(e) => setDealName(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Bates Numbering Prefix
            </label>
            <input
              type="text"
              value={batesPrefix}
              onChange={(e) => setBatesPrefix(e.target.value)}
              className="w-full px-2.5 py-1.5 font-mono text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-none"
            />
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 p-3 bg-slate-50 dark:bg-slate-950 space-y-2">
          <div className="font-semibold text-xs text-slate-900 dark:text-white">Exhibit Binder Manifest</div>
          <div className="space-y-1 font-mono text-[11px]">
            <div className="flex items-center justify-between p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span>Tab 1 · EX-01: Asset Purchase Agreement</span>
              <span className="text-slate-500">12 pages · {batesPrefix}-000001</span>
            </div>
            <div className="flex items-center justify-between p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span>Tab 2 · EX-02: Audited Financial Statements</span>
              <span className="text-slate-500">28 pages · {batesPrefix}-000013</span>
            </div>
            <div className="flex items-center justify-between p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <span>Tab 3 · EX-03: IP Schedule</span>
              <span className="text-slate-500">8 pages · {batesPrefix}-000041</span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <button type="button" onClick={onClose} className="px-3 py-1.5 border border-slate-300 dark:border-slate-700">
          Cancel
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={handleAssemble}
          className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 font-semibold"
        >
          {loading ? 'Assembling...' : 'Assemble Deal Binder PDF'}
        </button>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// A5. Dynamic Variable Data Publishing (VDP) Matrix Modal
// -------------------------------------------------------------
function VdpMatrixModal({
  onClose,
  onNotify,
  onFileCreated,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  onFileCreated?: (fileName: string) => void;
}) {
  const [templateHtml, setTemplateHtml] = useState(
    '<div class="p-8 border border-black max-w-xl mx-auto font-sans">\n  <h1 class="text-xl font-bold">Certificate of Completion</h1>\n  <p class="mt-2 text-sm">Awarded to: <strong>{{name}}</strong></p>\n  <p class="text-xs text-slate-500 mt-1">Tier: {{tier}} // ID: {{id}}</p>\n</div>'
  );
  const [csvData, setCsvData] = useState('name,tier,id\nAlice Smith,Platinum,PLT-001\nBob Jones,Gold,GLD-002\nCharlie Brown,Diamond,DMD-003');
  const [loading, setLoading] = useState(false);

  const handleRunVdp = async () => {
    setLoading(true);
    try {
      const records = csvData.trim().split('\n').slice(1).map((line) => {
        const [name, tier, id] = line.split(',');
        return { name: name?.trim(), tier: tier?.trim(), id: id?.trim() };
      });
      const res = await fetch('/api/vdp-matrix-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateHtml, records, batchName: 'Certificates-Batch' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'VDP execution failed');
      if (data.fileName) onFileCreated?.(data.fileName);
      onNotify(`VDP batch completed: ${data.fileName} (${records.length} records)`);
      onClose();
    } catch (err: any) {
      onNotify(err.message || 'Error running VDP matrix');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            Dynamic Print Variable Data Publishing (VDP) Matrix
          </h2>
        </div>
        <button type="button" onClick={onClose} className="p-1 hover:text-slate-900 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-4 overflow-y-auto flex-1 font-sans">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Handlebars / Mustache HTML Template
            </label>
            <textarea
              rows={8}
              value={templateHtml}
              onChange={(e) => setTemplateHtml(e.target.value)}
              className="w-full p-2 font-mono text-[11px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
              CSV Data Records
            </label>
            <textarea
              rows={8}
              value={csvData}
              onChange={(e) => setCsvData(e.target.value)}
              className="w-full p-2 font-mono text-[11px] border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-none"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <button type="button" onClick={onClose} className="px-3 py-1.5 border border-slate-300 dark:border-slate-700">
          Cancel
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={handleRunVdp}
          className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 font-semibold"
        >
          {loading ? 'Streaming...' : 'Stream VDP Multi-Page PDF'}
        </button>
      </div>
    </>
  );
}

// -------------------------------------------------------------
// D1-D5. Vector Graphics & Prepress Studio Modal
// -------------------------------------------------------------
function GraphicsPhase9StudioModal({
  onClose,
  onNotify,
  latestFileName,
  onFileCreated,
}: {
  onClose: () => void;
  onNotify: (msg: string) => void;
  latestFileName?: string;
  onFileCreated?: (fileName: string) => void;
}) {
  const [subTab, setSubTab] = useState<'halftone' | 'polar-chord' | 'rosette' | 'spot-foil' | 'cad'>('halftone');
  const [loading, setLoading] = useState(false);
  const [svgPreview, setSvgPreview] = useState<string>('');

  const renderHalftone = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/graphics/halftone-stipple-svg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pattern: 'stipple', density: 18, color: '#1e293b' }),
      });
      const data = await res.json();
      setSvgPreview(data.svg);
      onNotify('Generated Vector Halftone Stipple Pattern');
    } finally {
      setLoading(false);
    }
  };

  const renderPolar = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/graphics/polar-chord-svg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'nightingale-rose', petals: 12 }),
      });
      const data = await res.json();
      setSvgPreview(data.svg);
      onNotify('Generated Nightingale Polar Rose SVG');
    } finally {
      setLoading(false);
    }
  };

  const renderRosette = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/graphics/guilloche-rosette-svg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lobes: 16, radius: 140, color: '#0284c7' }),
      });
      const data = await res.json();
      setSvgPreview(data.svg);
      onNotify('Generated Parametric Guilloche Rosette Seal');
    } finally {
      setLoading(false);
    }
  };

  const renderCad = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/graphics/cad-dimension-svg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ units: 'mm', showLeaderArrows: true }),
      });
      const data = await res.json();
      setSvgPreview(data.svg);
      onNotify('Generated CAD Technical Dimension Overlay');
    } finally {
      setLoading(false);
    }
  };

  const simulateSpotFoil = async () => {
    if (!latestFileName) {
      onNotify('Convert or select a PDF first to simulate prepress spot/foil plates');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/graphics/simulate-spot-foil-plates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: latestFileName,
          spotPantone: 'Pantone Reflex Blue',
          foilType: 'gold-hot-stamp',
        }),
      });
      const data = await res.json();
      if (data.fileName) onFileCreated?.(data.fileName);
      onNotify(`Prepress plates simulated: ${data.fileName}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          <h2 className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
            Prepress &amp; Vector Graphics Studio (Phase 9)
          </h2>
        </div>
        <button type="button" onClick={onClose} className="p-1 hover:text-slate-900 dark:hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Subtab selection */}
      <div className="flex items-center gap-2 px-5 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-[11px]">
        {[
          { id: 'halftone', label: 'D1. Halftone Stipple' },
          { id: 'polar-chord', label: 'D2. Polar Rose & Chord' },
          { id: 'rosette', label: 'D3. Guilloche Rosette' },
          { id: 'spot-foil', label: 'D4. Spot Pantone & Foil' },
          { id: 'cad', label: 'D5. CAD Dimensions' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setSubTab(tab.id as any);
              setSvgPreview('');
            }}
            className={`px-2.5 py-1 rounded-none border transition ${
              subTab === tab.id
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-slate-900 dark:border-white font-bold'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="p-5 space-y-4 overflow-y-auto flex-1 font-sans">
        {subTab === 'halftone' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Generates bank-note style vector halftone dots, currency stipple engravings, and geometric screens.
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={renderHalftone}
              className="px-3 py-1.5 bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold text-xs"
            >
              Generate Halftone Stipple
            </button>
          </div>
        )}

        {subTab === 'polar-chord' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Renders vector Nightingale coxcomb charts, cyclic chord dependency rings, and rose diagrams.
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={renderPolar}
              className="px-3 py-1.5 bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold text-xs"
            >
              Generate Polar Nightingale SVG
            </button>
          </div>
        )}

        {subTab === 'rosette' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Builds fine-line guilloche rosettes, spirograph border patterns, and security certificate seals.
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={renderRosette}
              className="px-3 py-1.5 bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold text-xs"
            >
              Generate Guilloche Rosette
            </button>
          </div>
        )}

        {subTab === 'spot-foil' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Simulates offset separation plates for Pantone spot colors and reflective metallic foil finishes.
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={simulateSpotFoil}
              className="px-3 py-1.5 bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold text-xs"
            >
              Simulate Spot &amp; Foil Plates
            </button>
          </div>
        )}

        {subTab === 'cad' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Overlays engineering CAD leader arrows, dimension witness lines, and ISO blueprint callouts.
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={renderCad}
              className="px-3 py-1.5 bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-semibold text-xs"
            >
              Generate CAD Dimension Overlay
            </button>
          </div>
        )}

        {svgPreview && (
          <div className="mt-4 p-4 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center">
            <div className="max-w-md w-full" dangerouslySetInnerHTML={{ __html: svgPreview }} />
          </div>
        )}
      </div>

      <div className="flex items-center justify-end px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <button type="button" onClick={onClose} className="px-4 py-1.5 border border-slate-300 dark:border-slate-700">
          Close Studio
        </button>
      </div>
    </>
  );
}
