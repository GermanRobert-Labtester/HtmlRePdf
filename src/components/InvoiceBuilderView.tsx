/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { Receipt, Plus, Trash2, FileCode2, FileDown, ShieldCheck, Loader2 } from 'lucide-react';
import { StudioToolResult, usePersistedToolState } from './studioToolsShared';

export interface InvoiceFormState {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  sellerName: string;
  sellerVatId: string;
  sellerAddress: string;
  buyerName: string;
  buyerAddress: string;
  notes: string;
  lineItems: Array<{ description: string; quantity: number; unitPrice: number; taxRatePct: number }>;
}

interface InvoiceBuilderViewProps {
  onLoadHtmlToEditor: (html: string) => void;
  onGeneratePdfResult: (res: StudioToolResult, toastMsg: string) => void;
  onError: (msg: string) => void;
}

export function buildClientInvoiceHtml(s: InvoiceFormState): string {
  const sym = s.currency === 'EUR' ? '€' : s.currency === 'GBP' ? '£' : s.currency === 'JPY' ? '¥' : '$';
  const esc = (v: string) =>
    String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let net = 0;
  let tax = 0;
  const rows = s.lineItems
    .map((i) => {
      const lineNet = (Number(i.quantity) || 0) * (Number(i.unitPrice) || 0);
      net += lineNet;
      tax += (lineNet * (Number(i.taxRatePct) || 0)) / 100;
      return `<tr>
        <td>${esc(i.description)}</td>
        <td style="text-align:right;">${i.quantity}</td>
        <td style="text-align:right;">${sym}${Number(i.unitPrice).toFixed(2)}</td>
        <td style="text-align:right;">${i.taxRatePct}%</td>
        <td style="text-align:right;font-weight:600;">${sym}${lineNet.toFixed(2)}</td>
      </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Invoice ${esc(s.invoiceNumber)}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #0f172a; padding: 12px; font-size: 10pt; }
  .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0f172a; padding-bottom: 14px; margin-bottom: 18px; }
  .brand { font-size: 18pt; font-weight: 800; }
  .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 18px; }
  .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 11px; }
  .lbl { font-size: 8pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; margin-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
  th { background: #0f172a; color: #fff; text-align: left; padding: 8px 10px; font-size: 9pt; }
  td { border-bottom: 1px solid #e2e8f0; padding: 8px 10px; }
  .totals { width: 255px; margin-left: auto; border: 1px solid #cbd5e1; border-radius: 6px; padding: 12px; background: #f8fafc; }
  .row { display: flex; justify-content: space-between; margin-bottom: 4px; font-size: 9.5pt; }
  .grand { border-top: 1.5px solid #0f172a; padding-top: 6px; margin-top: 6px; font-weight: 800; font-size: 11.5pt; }
  .notes { margin-top: 20px; border-top: 1px solid #e2e8f0; padding-top: 10px; font-size: 9pt; color: #475569; }
</style>
</head>
<body>
  <div class="top">
    <div>
      <div class="brand">${esc(s.sellerName)}</div>
      ${s.sellerVatId ? `<div style="font-size:8.5pt;color:#475569;margin-top:2px;">Tax / VAT: ${esc(s.sellerVatId)}</div>` : ''}
    </div>
    <div style="text-align:right;">
      <div style="font-size:15pt;font-weight:800;color:#1d4ed8;">INVOICE #${esc(s.invoiceNumber)}</div>
      <div>Issue: ${esc(s.issueDate)}</div>
      ${s.dueDate ? `<div>Due: ${esc(s.dueDate)}</div>` : ''}
      <div>Currency: ${esc(s.currency)}</div>
    </div>
  </div>
  <div class="parties">
    <div class="box">
      <div class="lbl">From</div>
      <div style="font-weight:700;">${esc(s.sellerName)}</div>
      <div style="white-space:pre-line;font-size:9pt;color:#475569;margin-top:2px;">${esc(s.sellerAddress)}</div>
    </div>
    <div class="box">
      <div class="lbl">Bill To</div>
      <div style="font-weight:700;">${esc(s.buyerName)}</div>
      <div style="white-space:pre-line;font-size:9pt;color:#475569;margin-top:2px;">${esc(s.buyerAddress)}</div>
    </div>
  </div>
  <table>
    <thead><tr><th>Description</th><th style="text-align:right;">Qty</th><th style="text-align:right;">Price</th><th style="text-align:right;">Tax</th><th style="text-align:right;">Total</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="totals">
    <div class="row"><span>Subtotal</span><span>${sym}${net.toFixed(2)}</span></div>
    <div class="row"><span>Tax</span><span>${sym}${tax.toFixed(2)}</span></div>
    <div class="row grand"><span>Total (${esc(s.currency)})</span><span>${sym}${(net + tax).toFixed(2)}</span></div>
  </div>
  ${s.notes ? `<div class="notes"><strong>Terms &amp; Notes:</strong> ${esc(s.notes)}</div>` : ''}
</body>
</html>`;
}

export const InvoiceBuilderView: React.FC<InvoiceBuilderViewProps> = ({
  onLoadHtmlToEditor,
  onGeneratePdfResult,
  onError,
}) => {
  const [form, setForm] = usePersistedToolState<InvoiceFormState>('invoiceBuilder:form', {
    invoiceNumber: 'INV-2026-108',
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: '',
    currency: 'USD',
    sellerName: 'Northstar Digital Studio',
    sellerVatId: 'US-EIN-88-41209',
    sellerAddress: '450 Townsend St\nSan Francisco, CA 94107',
    buyerName: 'Aperture Labs Inc.',
    buyerAddress: '200 Westlake Ave N\nSeattle, WA 98109',
    notes: 'Payment due within 14 days. Wire or ACH accepted.',
    lineItems: [
      { description: 'PDF Authoring Platform Architecture', quantity: 1, unitPrice: 2400, taxRatePct: 8.5 },
      { description: 'Custom Print Layout & Automation Pipeline', quantity: 4, unitPrice: 325, taxRatePct: 8.5 },
    ],
  });
  const [isBusy, setIsBusy] = React.useState<'pdf' | 'facturx' | null>(null);

  const totals = useMemo(() => {
    const net = form.lineItems.reduce((a, i) => a + i.quantity * i.unitPrice, 0);
    const tax = form.lineItems.reduce((a, i) => a + (i.quantity * i.unitPrice * i.taxRatePct) / 100, 0);
    return { net, tax, grand: net + tax };
  }, [form.lineItems]);

  const handleGenerate = async (asFacturX: boolean) => {
    setIsBusy(asFacturX ? 'facturx' : 'pdf');
    try {
      if (asFacturX) {
        const resp = await fetch('/api/facturx-pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
          body: JSON.stringify({ ...form, profile: 'EN16931' }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Factur-X invoice creation failed.');
        onGeneratePdfResult(data, `Factur-X e-invoice ${data.fileName} created`);
      } else {
        const html = buildClientInvoiceHtml(form);
        const resp = await fetch('/api/convert', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Studio-UI': '1' },
          body: JSON.stringify({
            html,
            options: {
              pageSize: 'A4',
              background: true,
              outputFileName: `invoice_${form.invoiceNumber || 'draft'}`,
              metadata: { title: `Invoice ${form.invoiceNumber}`, author: form.sellerName },
            },
          }),
        });
        const data = await resp.json();
        if (!resp.ok) throw new Error(data.error || 'Invoice PDF conversion failed.');
        onGeneratePdfResult(data, `Invoice PDF ${data.fileName} created`);
      }
    } catch (err: any) {
      onError(err?.message || 'Invoice generation failed.');
    } finally {
      setIsBusy(null);
    }
  };

  return (
    <div data-testid="invoice-builder-view" className="h-full overflow-y-auto p-3.5 space-y-3 text-xs bg-white dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
          <Receipt className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <span>Visual Invoice &amp; Quote Builder</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onLoadHtmlToEditor(buildClientInvoiceHtml(form))}
            className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-medium flex items-center gap-1"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            <span>Open as HTML</span>
          </button>
          <button
            type="button"
            data-testid="invoice-builder-facturx-btn"
            disabled={isBusy !== null}
            onClick={() => handleGenerate(true)}
            className="px-2.5 py-1.5 rounded-md border border-indigo-300 dark:border-indigo-500/40 bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-50"
          >
            {isBusy === 'facturx' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            <span>PDF + Factur-X XML</span>
          </button>
          <button
            type="button"
            data-testid="invoice-builder-pdf-btn"
            disabled={isBusy !== null}
            onClick={() => handleGenerate(false)}
            className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold flex items-center gap-1 disabled:opacity-50"
          >
            {isBusy === 'pdf' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />}
            <span>Build Invoice PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <div>
          <label className="block text-[10px] font-medium text-slate-500 mb-0.5">Invoice #</label>
          <input
            type="text"
            value={form.invoiceNumber}
            onChange={(e) => setForm((p) => ({ ...p, invoiceNumber: e.target.value }))}
            className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
          />
        </div>
        <div>
          <label className="block text-[10px] font-medium text-slate-500 mb-0.5">Issue Date</label>
          <input
            type="date"
            value={form.issueDate}
            onChange={(e) => setForm((p) => ({ ...p, issueDate: e.target.value }))}
            className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
          />
        </div>
        <div>
          <label className="block text-[10px] font-medium text-slate-500 mb-0.5">Currency</label>
          <select
            value={form.currency}
            onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
            className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
          >
            <option value="USD">USD ($)</option>
            <option value="EUR">EUR (€)</option>
            <option value="GBP">GBP (£)</option>
            <option value="JPY">JPY (¥)</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-medium text-slate-500 mb-0.5">Seller VAT/Tax ID</label>
          <input
            type="text"
            value={form.sellerVatId}
            onChange={(e) => setForm((p) => ({ ...p, sellerVatId: e.target.value }))}
            className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">From (Seller)</div>
          <input
            type="text"
            value={form.sellerName}
            onChange={(e) => setForm((p) => ({ ...p, sellerName: e.target.value }))}
            placeholder="Company Name"
            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
          />
          <textarea
            rows={2}
            value={form.sellerAddress}
            onChange={(e) => setForm((p) => ({ ...p, sellerAddress: e.target.value }))}
            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
          />
        </div>
        <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Bill To (Buyer)</div>
          <input
            type="text"
            value={form.buyerName}
            onChange={(e) => setForm((p) => ({ ...p, buyerName: e.target.value }))}
            placeholder="Client Name"
            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
          />
          <textarea
            rows={2}
            value={form.buyerAddress}
            onChange={(e) => setForm((p) => ({ ...p, buyerAddress: e.target.value }))}
            className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-slate-800 dark:text-slate-200">Line Items</span>
          <button
            type="button"
            onClick={() =>
              setForm((p) => ({
                ...p,
                lineItems: [...p.lineItems, { description: 'New Item', quantity: 1, unitPrice: 100, taxRatePct: 0 }],
              }))
            }
            className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            <span>Add Item</span>
          </button>
        </div>

        <div className="space-y-1.5">
          {form.lineItems.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
              <input
                type="text"
                value={item.description}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    lineItems: p.lineItems.map((row, i) => (i === idx ? { ...row, description: e.target.value } : row)),
                  }))
                }
                className="col-span-5 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
              />
              <input
                type="number"
                value={item.quantity}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    lineItems: p.lineItems.map((row, i) => (i === idx ? { ...row, quantity: Number(e.target.value) || 0 } : row)),
                  }))
                }
                className="col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-right"
              />
              <input
                type="number"
                value={item.unitPrice}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    lineItems: p.lineItems.map((row, i) => (i === idx ? { ...row, unitPrice: Number(e.target.value) || 0 } : row)),
                  }))
                }
                className="col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-right"
              />
              <input
                type="number"
                value={item.taxRatePct}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    lineItems: p.lineItems.map((row, i) => (i === idx ? { ...row, taxRatePct: Number(e.target.value) || 0 } : row)),
                  }))
                }
                className="col-span-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-right"
              />
              <button
                type="button"
                disabled={form.lineItems.length <= 1}
                onClick={() =>
                  setForm((p) => ({ ...p, lineItems: p.lineItems.filter((_, i) => i !== idx) }))
                }
                className="col-span-1 p-1 text-slate-400 hover:text-rose-500 disabled:opacity-30"
              >
                <Trash2 className="w-3.5 h-3.5 mx-auto" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800 font-mono tabular-nums text-[11px]">
          <span className="text-slate-500">Live Computed Totals</span>
          <div className="flex gap-3">
            <span>Net: {form.currency} {totals.net.toFixed(2)}</span>
            <span>Tax: {form.currency} {totals.tax.toFixed(2)}</span>
            <span className="font-bold text-slate-900 dark:text-white">
              Total: {form.currency} {totals.grand.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      <div>
        <label className="block text-[10px] font-medium text-slate-500 mb-0.5">Payment Terms &amp; Notes</label>
        <input
          type="text"
          value={form.notes}
          onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
          className="w-full px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
        />
      </div>
    </div>
  );
};
