/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Receipt, X, Loader2, AlertCircle, Plus, Trash2, Code2 } from 'lucide-react';
import {
  HistoryPdfOption,
  StudioResultBanner,
  StudioToolResult,
  usePersistedToolState,
} from './studioToolsShared';

interface LineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  taxRatePct: number;
}

interface FacturXResult extends StudioToolResult {
  invoiceNumber: string;
  profile: string;
  xmlAttachmentName: string;
  xmlContent: string;
  netTotal: number;
  taxTotal: number;
  grandTotal: number;
}

interface FacturXModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFileName: string;
  historyList: HistoryPdfOption[];
  onCompleted: (result: StudioToolResult) => void;
  onOpenInViewer: (result: StudioToolResult) => void;
}

export const FacturXModal: React.FC<FacturXModalProps> = ({
  isOpen,
  onClose,
  initialFileName,
  historyList,
  onCompleted,
  onOpenInViewer,
}) => {
  const [sourceMode, setSourceMode] = usePersistedToolState<'fresh' | 'existing'>('facturx:mode', 'fresh');
  const [existingFile, setExistingFile] = useState<string>('');
  const [profile, setProfile] = usePersistedToolState<'EN16931' | 'BASIC'>('facturx:profile', 'EN16931');
  const [invoiceNumber, setInvoiceNumber] = usePersistedToolState<string>('facturx:invNum', 'INV-2026-042');
  const [issueDate, setIssueDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [currency, setCurrency] = usePersistedToolState<string>('facturx:currency', 'EUR');
  const [sellerName, setSellerName] = usePersistedToolState<string>('facturx:sellerName', 'Acme Studio GmbH');
  const [sellerVatId, setSellerVatId] = usePersistedToolState<string>('facturx:sellerVat', 'DE298765432');
  const [buyerName, setBuyerName] = usePersistedToolState<string>('facturx:buyerName', 'Northwind Logistics SAS');
  const [lineItems, setLineItems] = usePersistedToolState<LineItem[]>('facturx:items', [
    { description: 'Enterprise Document Automation License', quantity: 2, unitPrice: 450, taxRatePct: 19 },
    { description: 'PDF/A Compliance Setup & Integration', quantity: 1, unitPrice: 300, taxRatePct: 19 },
  ]);
  const [notes, setNotes] = usePersistedToolState<string>('facturx:notes', 'Net 30 days via SEPA transfer.');

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<FacturXResult | null>(null);
  const [showXml, setShowXml] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;
    setExistingFile(initialFileName || historyList[0]?.fileName || '');
    setErrorMsg(null);
    setResult(null);
  }, [isOpen, initialFileName, historyList]);

  const handlePackage = async () => {
    setIsRunning(true);
    setErrorMsg(null);
    setResult(null);
    try {
      const resp = await fetch('/api/facturx-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
        body: JSON.stringify({
          existingPdfFileName: sourceMode === 'existing' ? existingFile : undefined,
          invoiceNumber,
          issueDate,
          currency,
          profile,
          sellerName,
          sellerVatId,
          buyerName,
          notes,
          lineItems,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Factur-X packaging failed.');
      setResult(data);
      onCompleted(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to package Factur-X invoice.');
    } finally {
      setIsRunning(false);
    }
  };

  if (!isOpen) return null;

  const netSum = lineItems.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);
  const taxSum = lineItems.reduce((acc, i) => acc + (i.quantity * i.unitPrice * i.taxRatePct) / 100, 0);

  return (
    <div
      data-testid="facturx-modal"
      className="fixed inset-0 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl max-h-[90vh] shadow-2xl overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-500/15 border border-blue-200 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Receipt className="w-4.5 h-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                ZUGFeRD &amp; Factur-X E-Invoice Packager
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Embeds UN/CEFACT CrossIndustryInvoice XML (`factur-x.xml`) &amp; XMP conformance metadata
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSourceMode('fresh')}
                className={`px-3 py-1.5 rounded-md font-medium transition ${
                  sourceMode === 'fresh'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Generate Fresh Invoice PDF
              </button>
              <button
                type="button"
                disabled={historyList.length === 0}
                onClick={() => setSourceMode('existing')}
                className={`px-3 py-1.5 rounded-md font-medium transition disabled:opacity-40 ${
                  sourceMode === 'existing'
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                Attach to Existing History PDF
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500">Profile:</span>
              <select
                value={profile}
                onChange={(e) => setProfile(e.target.value as 'EN16931' | 'BASIC')}
                className="px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 font-mono text-xs"
              >
                <option value="EN16931">EN 16931 (Comfort)</option>
                <option value="BASIC">BASIC</option>
              </select>
            </div>
          </div>

          {sourceMode === 'existing' && historyList.length > 0 && (
            <div>
              <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
                Target PDF in Output History
              </label>
              <select
                value={existingFile}
                onChange={(e) => setExistingFile(e.target.value)}
                className="w-full px-3 py-1.5 rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              >
                {historyList.map((h) => (
                  <option key={h.fileName} value={h.fileName}>
                    {h.fileName}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Invoice #</label>
              <input
                type="text"
                data-testid="facturx-invoice-num"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Issue Date</label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
              >
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Seller VAT ID</label>
              <input
                type="text"
                value={sellerVatId}
                onChange={(e) => setSellerVatId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Seller Name</label>
              <input
                type="text"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Buyer Name</label>
              <input
                type="text"
                value={buyerName}
                onChange={(e) => setBuyerName(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-md bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800 dark:text-slate-200">Invoice Line Items</span>
              <button
                type="button"
                onClick={() =>
                  setLineItems((prev) => [...prev, { description: 'Consulting Hour', quantity: 1, unitPrice: 120, taxRatePct: 19 }])
                }
                className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-medium flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Add Line</span>
              </button>
            </div>
            <div className="space-y-1.5">
              {lineItems.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) =>
                      setLineItems((prev) => prev.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r)))
                    }
                    className="col-span-5 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                  <input
                    type="number"
                    value={item.quantity}
                    onChange={(e) =>
                      setLineItems((prev) => prev.map((r, i) => (i === idx ? { ...r, quantity: Number(e.target.value) || 0 } : r)))
                    }
                    className="col-span-2 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-right"
                  />
                  <input
                    type="number"
                    value={item.unitPrice}
                    onChange={(e) =>
                      setLineItems((prev) => prev.map((r, i) => (i === idx ? { ...r, unitPrice: Number(e.target.value) || 0 } : r)))
                    }
                    className="col-span-2 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-right"
                  />
                  <input
                    type="number"
                    value={item.taxRatePct}
                    onChange={(e) =>
                      setLineItems((prev) => prev.map((r, i) => (i === idx ? { ...r, taxRatePct: Number(e.target.value) || 0 } : r)))
                    }
                    className="col-span-2 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-right"
                  />
                  <button
                    type="button"
                    disabled={lineItems.length <= 1}
                    onClick={() => setLineItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 p-1 text-slate-400 hover:text-rose-500 disabled:opacity-30"
                  >
                    <Trash2 className="w-3.5 h-3.5 mx-auto" />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-4 font-mono tabular-nums text-[11px] pt-1 text-slate-600 dark:text-slate-300">
              <span>Net: {currency} {netSum.toFixed(2)}</span>
              <span>Tax: {currency} {taxSum.toFixed(2)}</span>
              <span className="font-bold text-slate-900 dark:text-white">
                Grand Total: {currency} {(netSum + taxSum).toFixed(2)}
              </span>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <div className="space-y-2.5">
              <StudioResultBanner
                testIdPrefix="facturx"
                headline={`Factur-X (${result.profile}) packaged with embedded factur-x.xml`}
                detailLine={`Total ${currency} ${result.grandTotal.toFixed(2)}`}
                result={result}
                onOpenInViewer={onOpenInViewer}
              />
              <button
                type="button"
                onClick={() => setShowXml((s) => !s)}
                className="text-[11px] font-mono text-blue-600 dark:text-blue-400 flex items-center gap-1 hover:underline"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{showXml ? 'Hide' : 'Inspect'} Embedded factur-x.xml Payload</span>
              </button>
              {showXml && (
                <pre className="p-3 rounded-lg bg-slate-950 text-emerald-300 font-mono text-[10px] overflow-x-auto max-h-48">
                  {result.xmlContent}
                </pre>
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-900/80 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-md text-xs font-medium bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700"
          >
            Close
          </button>
          <button
            type="button"
            data-testid="execute-facturx-btn"
            disabled={isRunning || (sourceMode === 'existing' && !existingFile)}
            onClick={handlePackage}
            className="flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition"
          >
            {isRunning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Receipt className="w-3.5 h-3.5" />}
            <span>{isRunning ? 'Packaging Factur-X...' : 'Build Factur-X E-Invoice'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
