/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  X,
  FileCode,
  FileJson,
  Download,
  Copy,
  Check,
  RefreshCw,
  Heading,
  Bookmark,
  Image as ImageIcon,
  ShieldCheck,
  Loader2,
  ListTree,
  Code,
  CheckSquare,
  Square,
  FileSpreadsheet,
} from 'lucide-react';
import type { PdfMetadataSidecarReport, SidecarBookmarkItem } from '../../lib/converter';

export interface SidecarExportPayload {
  report: PdfMetadataSidecarReport;
  json: string;
  xml: string;
  csv?: string;
  jsonFileName: string;
  xmlFileName: string;
  csvFileName?: string;
}

interface SidecarExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: SidecarExportPayload | null;
  isLoading: boolean;
  onRefresh: () => void;
  onSelectPage?: (pageNumber: number) => void;
}

function escapeXmlClient(str: string | number | boolean | null | undefined): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function renderBookmarkXmlClient(nodes: SidecarBookmarkItem[], indent: string): string {
  let out = '';
  for (const node of nodes) {
    if (node.children.length === 0) {
      out += `${indent}<bookmark id="${escapeXmlClient(node.id)}" level="${node.level}" page="${node.pageNumber}" anchor="${escapeXmlClient(node.anchor)}" title="${escapeXmlClient(node.title)}" />\n`;
    } else {
      out += `${indent}<bookmark id="${escapeXmlClient(node.id)}" level="${node.level}" page="${node.pageNumber}" anchor="${escapeXmlClient(node.anchor)}" title="${escapeXmlClient(node.title)}">\n`;
      out += renderBookmarkXmlClient(node.children, `${indent}  `);
      out += `${indent}</bookmark>\n`;
    }
  }
  return out;
}

function buildFilteredXml(
  report: PdfMetadataSidecarReport,
  include: {
    metadata: boolean;
    headings: boolean;
    bookmarks: boolean;
    altTags: boolean;
    auditFindings: boolean;
  }
): string {
  const lines: string[] = [];
  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  lines.push(
    `<pdfAuditSidecar schemaVersion="${escapeXmlClient(report.schemaVersion)}" exportedAt="${escapeXmlClient(report.exportedAt)}">`
  );
  lines.push(
    `  <document fileName="${escapeXmlClient(report.document.fileName)}" pageCount="${report.document.pageCount}" fileSizeBytes="${report.document.fileSizeBytes}" language="${escapeXmlClient(report.document.language)}" taggedPdf="${report.document.taggedPdf}" displayDocTitle="${report.document.displayDocTitle}" />`
  );

  if (include.metadata) {
    lines.push('  <metadata>');
    lines.push(`    <title>${escapeXmlClient(report.metadata.title)}</title>`);
    lines.push(`    <author>${escapeXmlClient(report.metadata.author)}</author>`);
    lines.push(`    <subject>${escapeXmlClient(report.metadata.subject)}</subject>`);
    lines.push('    <keywords>');
    for (const kw of report.metadata.keywords) {
      lines.push(`      <keyword>${escapeXmlClient(kw)}</keyword>`);
    }
    lines.push('    </keywords>');
    lines.push(`    <creator>${escapeXmlClient(report.metadata.creator)}</creator>`);
    lines.push(`    <producer>${escapeXmlClient(report.metadata.producer)}</producer>`);
    lines.push('  </metadata>');
  }

  const cs = report.complianceSummary;
  lines.push(
    `  <complianceSummary score="${cs.score}" wcagLevel="${escapeXmlClient(cs.wcagLevel)}" passedCount="${cs.passedCount}" warningCount="${cs.warningCount}" errorCount="${cs.errorCount}" headingsCount="${cs.headingsCount}" bookmarksCount="${cs.bookmarksCount}" altTagsCount="${cs.altTagsCount}" missingAltCount="${cs.missingAltCount}" landmarksCount="${cs.landmarksCount}" tablesCount="${cs.tablesCount}" />`
  );

  if (include.headings) {
    lines.push(`  <headings count="${report.headings.length}">`);
    for (const h of report.headings) {
      lines.push(
        `    <heading index="${h.index}" level="${h.level}" tag="${escapeXmlClient(h.tag)}" id="${escapeXmlClient(h.id)}" selector="${escapeXmlClient(h.selector)}" page="${h.pageNumber}" isSkipped="${h.isSkipped}" isEmpty="${h.isEmpty}">${escapeXmlClient(h.text)}</heading>`
      );
    }
    lines.push('  </headings>');
  }

  if (include.bookmarks) {
    lines.push(`  <bookmarks count="${cs.bookmarksCount}">`);
    const bmXml = renderBookmarkXmlClient(report.bookmarks, '    ').trimEnd();
    if (bmXml) lines.push(bmXml);
    lines.push('  </bookmarks>');
  }

  if (include.altTags) {
    lines.push(`  <altTags count="${report.altTags.length}">`);
    for (const img of report.altTags) {
      lines.push(
        `    <image index="${img.index}" status="${escapeXmlClient(img.status)}" page="${img.pageNumber}" hasAlt="${img.hasAlt}" isDecorative="${img.isDecorative}" isSuspicious="${img.isSuspicious}" selector="${escapeXmlClient(img.selector)}" src="${escapeXmlClient(img.src)}">${escapeXmlClient(img.alt ?? '')}</image>`
      );
    }
    lines.push('  </altTags>');
  }

  if (include.auditFindings) {
    lines.push(`  <auditFindings count="${report.auditFindings.length}">`);
    for (const f of report.auditFindings) {
      lines.push(
        `    <finding id="${escapeXmlClient(f.id)}" category="${escapeXmlClient(f.category)}" status="${escapeXmlClient(f.status)}" wcagCriterion="${escapeXmlClient(f.wcagCriterion)}" wcagLevel="${escapeXmlClient(f.wcagLevel)}" page="${f.pageEstimate ?? 1}">`
      );
      lines.push(`      <title>${escapeXmlClient(f.title)}</title>`);
      lines.push(`      <description>${escapeXmlClient(f.description)}</description>`);
      if (f.remediation) {
        lines.push(`      <remediation>${escapeXmlClient(f.remediation)}</remediation>`);
      }
      lines.push('    </finding>');
    }
    lines.push('  </auditFindings>');
  }

  lines.push('</pdfAuditSidecar>');
  return lines.join('\n');
}

function escapeCsvClient(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function flattenBookmarksClient(nodes: SidecarBookmarkItem[]): SidecarBookmarkItem[] {
  const flat: SidecarBookmarkItem[] = [];
  const walk = (items: SidecarBookmarkItem[]) => {
    for (const item of items) {
      flat.push(item);
      if (item.children.length > 0) walk(item.children);
    }
  };
  walk(nodes);
  return flat;
}

function buildFilteredCsv(
  report: PdfMetadataSidecarReport,
  include: {
    metadata: boolean;
    headings: boolean;
    bookmarks: boolean;
    altTags: boolean;
    auditFindings: boolean;
  }
): string {
  const row = (cols: Array<string | number | boolean | null | undefined>) => cols.map(escapeCsvClient).join(',');
  const lines: string[] = [
    row([
      'section',
      'index',
      'level_or_status',
      'tag_or_criterion',
      'title_or_alt',
      'page_number',
      'selector_or_id',
      'details',
    ]),
  ];

  const doc = report.document;
  lines.push(
    row([
      'document',
      1,
      doc.taggedPdf ? 'tagged' : 'untagged',
      doc.language,
      doc.fileName,
      doc.pageCount,
      'document',
      `fileSizeBytes=${doc.fileSizeBytes};displayDocTitle=${doc.displayDocTitle}`,
    ])
  );

  const cs = report.complianceSummary;
  lines.push(
    row([
      'compliance_summary',
      1,
      cs.wcagLevel,
      `score=${cs.score}%`,
      `headings=${cs.headingsCount};bookmarks=${cs.bookmarksCount};altTags=${cs.altTagsCount};missingAlt=${cs.missingAltCount}`,
      1,
      'summary',
      `passed=${cs.passedCount};warnings=${cs.warningCount};errors=${cs.errorCount};landmarks=${cs.landmarksCount};tables=${cs.tablesCount}`,
    ])
  );

  if (include.metadata) {
    lines.push(
      row([
        'metadata',
        1,
        'title',
        'dc:title',
        report.metadata.title,
        1,
        'meta-title',
        `author=${report.metadata.author};subject=${report.metadata.subject};keywords=${report.metadata.keywords.join('|')};creator=${report.metadata.creator}`,
      ])
    );
  }

  if (include.headings) {
    for (const h of report.headings) {
      lines.push(
        row([
          'heading',
          h.index,
          `H${h.level}`,
          h.tag,
          h.text,
          h.pageNumber,
          h.selector,
          `id=${h.id};isSkipped=${h.isSkipped};isEmpty=${h.isEmpty}`,
        ])
      );
    }
  }

  if (include.bookmarks) {
    const flatBookmarks = flattenBookmarksClient(report.bookmarks);
    flatBookmarks.forEach((bm, idx) => {
      lines.push(
        row([
          'bookmark',
          idx + 1,
          `H${bm.level}`,
          'outline',
          bm.title,
          bm.pageNumber,
          bm.anchor,
          `id=${bm.id}`,
        ])
      );
    });
  }

  if (include.altTags) {
    for (const img of report.altTags) {
      lines.push(
        row([
          'alt_tag',
          img.index,
          img.status,
          'WCAG-1.1.1',
          img.hasAlt ? (img.alt ?? '') : '',
          img.pageNumber,
          img.selector,
          `src=${img.src};hasAlt=${img.hasAlt};isDecorative=${img.isDecorative};isSuspicious=${img.isSuspicious}`,
        ])
      );
    }
  }

  if (include.auditFindings) {
    report.auditFindings.forEach((f, idx) => {
      lines.push(
        row([
          'audit_finding',
          idx + 1,
          f.status,
          `${f.wcagCriterion} (${f.wcagLevel})`,
          f.title,
          f.pageEstimate ?? 1,
          f.id,
          `${f.description}${f.remediation ? ` | Remediation: ${f.remediation}` : ''}`,
        ])
      );
    });
  }

  return lines.join('\n');
}

export const SidecarExportModal: React.FC<SidecarExportModalProps> = ({
  isOpen,
  onClose,
  data,
  isLoading,
  onRefresh,
  onSelectPage,
}) => {
  const [format, setFormat] = useState<'json' | 'xml' | 'csv'>('json');
  const [viewTab, setViewTab] = useState<'code' | 'inspector'>('code');
  const [includeSections, setIncludeSections] = useState({
    metadata: true,
    headings: true,
    bookmarks: true,
    altTags: true,
    auditFindings: true,
  });
  const [copied, setCopied] = useState<boolean>(false);
  const [downloadedNotice, setDownloadedNotice] = useState<string | null>(null);

  const report = data?.report;

  const buildFilteredJson = (
    rep: PdfMetadataSidecarReport,
    inc: typeof includeSections
  ): string => {
    const filteredObj: Record<string, any> = {
      schemaVersion: rep.schemaVersion,
      exportedAt: rep.exportedAt,
      document: rep.document,
    };
    if (inc.metadata) filteredObj.metadata = rep.metadata;
    filteredObj.complianceSummary = rep.complianceSummary;
    if (inc.headings) filteredObj.headings = rep.headings;
    if (inc.bookmarks) filteredObj.bookmarks = rep.bookmarks;
    if (inc.altTags) filteredObj.altTags = rep.altTags;
    if (inc.auditFindings) filteredObj.auditFindings = rep.auditFindings;
    return JSON.stringify(filteredObj, null, 2);
  };

  const formattedContent = useMemo(() => {
    if (!report) return '';
    if (format === 'json') {
      return buildFilteredJson(report, includeSections);
    } else if (format === 'xml') {
      return buildFilteredXml(report, includeSections);
    } else {
      return buildFilteredCsv(report, includeSections);
    }
  }, [report, format, includeSections]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    if (!formattedContent) return;
    try {
      await navigator.clipboard.writeText(formattedContent);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = formattedContent;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadFile = (targetFormat: 'json' | 'xml' | 'csv') => {
    if (!report) return;
    const content =
      targetFormat === format
        ? formattedContent
        : targetFormat === 'json'
        ? buildFilteredJson(report, includeSections)
        : targetFormat === 'xml'
        ? buildFilteredXml(report, includeSections)
        : buildFilteredCsv(report, includeSections);
    const mime =
      targetFormat === 'json'
        ? 'application/json;charset=utf-8'
        : targetFormat === 'xml'
        ? 'application/xml;charset=utf-8'
        : 'text/csv;charset=utf-8';
    const fileName =
      targetFormat === 'json'
        ? data?.jsonFileName || 'document.sidecar.json'
        : targetFormat === 'xml'
        ? data?.xmlFileName || 'document.sidecar.xml'
        : data?.csvFileName || 'document.sidecar.csv';

    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setDownloadedNotice(`Exported ${fileName}`);
    setTimeout(() => setDownloadedNotice(null), 3500);
  };

  const renderBookmarkTreeUI = (nodes: SidecarBookmarkItem[], depth = 0) => {
    return nodes.map((node) => (
      <div key={node.id} style={{ paddingLeft: `${depth * 14}px` }} className="space-y-1">
        <div className="p-2 rounded-lg bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Bookmark className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">H{node.level}</span>
            <span className="text-slate-900 dark:text-slate-200 font-medium truncate">{node.title}</span>
            <span className="text-[10px] font-mono text-slate-500 truncate">{node.anchor}</span>
          </div>
          <button
            type="button"
            onClick={() => onSelectPage && onSelectPage(node.pageNumber)}
            className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-cyan-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-cyan-300 font-mono tabular-nums text-[10px] shrink-0"
          >
            Page {node.pageNumber}
          </button>
        </div>
        {node.children.length > 0 && renderBookmarkTreeUI(node.children, depth + 1)}
      </div>
    ));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sidecar-modal-title"
      data-testid="sidecar-export-modal"
      className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-50 border-cyan-200 text-cyan-600 dark:bg-cyan-500/15 border dark:border-cyan-500/30 flex items-center justify-center dark:text-cyan-400">
              <FileCode className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="sidecar-modal-title" className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Export PDF Structure &amp; Audit Sidecar (JSON / XML / CSV)
                </h2>
                {report && (
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    · {report.document.fileName}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Machine-readable sidecar schema containing headings, hierarchical bookmarks, image alt-tags, and WCAG compliance findings
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={onRefresh}
              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 border dark:border-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Re-extract</span>
            </button>
            <button
              type="button"
              data-testid="close-sidecar-modal-btn"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        {report && (
          <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950/50 border-b border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5 shadow-xs dark:shadow-none">
              <Heading className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <div>
                <div className="font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-slate-100" data-testid="sidecar-headings-count">
                  {report.headings.length}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">Headings Extracted</div>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5 shadow-xs dark:shadow-none">
              <Bookmark className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />
              <div>
                <div className="font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-slate-100" data-testid="sidecar-bookmarks-count">
                  {report.complianceSummary.bookmarksCount}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">Outline Bookmarks</div>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5 shadow-xs dark:shadow-none">
              <ImageIcon className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <div>
                <div className="font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-slate-100" data-testid="sidecar-alttags-count">
                  {report.altTags.length}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                  Image Alt-Tags ({report.complianceSummary.missingAltCount} missing)
                </div>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5 shadow-xs dark:shadow-none">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div>
                <div className="font-mono tabular-nums font-bold text-sm text-slate-900 dark:text-slate-100">
                  {report.complianceSummary.score}% · {report.complianceSummary.wcagLevel}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">WCAG / PDF/UA Audit</div>
              </div>
            </div>
          </div>
        )}

        {/* Format & Section Filter Bar */}
        <div className="px-5 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            {/* Format Switcher: JSON vs XML vs CSV */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                data-testid="sidecar-format-json"
                onClick={() => setFormat('json')}
                className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                  format === 'json'
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>JSON (.sidecar.json)</span>
              </button>
              <button
                type="button"
                data-testid="sidecar-format-xml"
                onClick={() => setFormat('xml')}
                className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                  format === 'xml'
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>XML (.sidecar.xml)</span>
              </button>
              <button
                type="button"
                data-testid="sidecar-format-csv"
                onClick={() => setFormat('csv')}
                className={`px-3 py-1 rounded-md text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                  format === 'csv'
                    ? 'bg-cyan-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>CSV (.sidecar.csv)</span>
              </button>
            </div>

            {/* View Tab Switcher */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                data-testid="sidecar-tab-code"
                onClick={() => setViewTab('code')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition ${
                  viewTab === 'code'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Code className="w-3.5 h-3.5" />
                <span>Sidecar Code</span>
              </button>
              <button
                type="button"
                data-testid="sidecar-tab-inspector"
                onClick={() => setViewTab('inspector')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition ${
                  viewTab === 'inspector'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <ListTree className="w-3.5 h-3.5" />
                <span>Structure Tree</span>
              </button>
            </div>
          </div>

          {/* Section Inclusion Toggles */}
          <div className="flex flex-wrap items-center gap-2.5">
            {(
              [
                { key: 'headings', label: 'Headings' },
                { key: 'bookmarks', label: 'Bookmarks' },
                { key: 'altTags', label: 'Alt-Tags' },
                { key: 'metadata', label: 'Metadata' },
                { key: 'auditFindings', label: 'WCAG Rules' },
              ] as const
            ).map((sec) => {
              const checked = includeSections[sec.key];
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() =>
                    setIncludeSections((prev) => ({ ...prev, [sec.key]: !prev[sec.key] }))
                  }
                  className="flex items-center gap-1 text-[11px] text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white"
                >
                  {checked ? (
                    <CheckSquare className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600" />
                  )}
                  <span>{sec.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-100/70 dark:bg-slate-950/60">
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="w-7 h-7 text-cyan-600 dark:text-cyan-400 animate-spin" />
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                Extracting PDF Headings, Bookmarks &amp; Alt-Tag Structure...
              </div>
            </div>
          ) : !report ? (
            <div className="py-16 text-center text-slate-500 text-xs">
              Click "Re-extract" to generate the sidecar audit report.
            </div>
          ) : viewTab === 'code' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                  {format === 'json'
                    ? data?.jsonFileName || 'document.sidecar.json'
                    : format === 'xml'
                    ? data?.xmlFileName || 'document.sidecar.xml'
                    : data?.csvFileName || 'document.sidecar.csv'}{' '}
                  · {formattedContent.length.toLocaleString()} bytes
                </span>
                <button
                  type="button"
                  data-testid="copy-sidecar-btn"
                  onClick={handleCopy}
                  className="px-2.5 py-1 rounded bg-white hover:bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 border dark:border-slate-700 text-xs font-medium flex items-center gap-1.5 transition"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-emerald-700 dark:text-emerald-300">Copied {format.toUpperCase()}!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy {format.toUpperCase()}</span>
                    </>
                  )}
                </button>
              </div>
              <pre
                data-testid="sidecar-code-preview"
                className="p-4 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[11px] text-slate-800 dark:text-cyan-200/90 overflow-x-auto max-h-[420px] leading-relaxed"
              >
                {formattedContent}
              </pre>
            </div>
          ) : (
            <div data-testid="sidecar-structured-inspector" className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
              {/* Column 1: Headings Hierarchy */}
              <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2.5 shadow-xs dark:shadow-none">
                <div className="font-semibold text-slate-900 dark:text-slate-200 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <Heading className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>Headings ({report.headings.length})</span>
                  </span>
                </div>
                {report.headings.length === 0 ? (
                  <div className="text-slate-500 text-xs py-6 text-center">No headings detected</div>
                ) : (
                  <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                    {report.headings.map((h) => (
                      <div
                        key={h.index}
                        style={{ marginLeft: `${(h.level - 1) * 10}px` }}
                        className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] text-blue-700 dark:text-blue-400 mr-1.5 uppercase">
                            {h.tag}
                          </span>
                          <span className="text-slate-900 dark:text-slate-200 font-medium truncate">{h.text}</span>
                        </div>
                        <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                          P{h.pageNumber}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Column 2: Bookmarks Outline Tree */}
              <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2.5 shadow-xs dark:shadow-none">
                <div className="font-semibold text-slate-900 dark:text-slate-200 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <Bookmark className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                    <span>Bookmarks ({report.complianceSummary.bookmarksCount})</span>
                  </span>
                </div>
                {report.bookmarks.length === 0 ? (
                  <div className="text-slate-500 text-xs py-6 text-center">No bookmarks generated</div>
                ) : (
                  <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                    {renderBookmarkTreeUI(report.bookmarks)}
                  </div>
                )}
              </div>

              {/* Column 3: Alt-Tags Inventory */}
              <div className="bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-2.5 shadow-xs dark:shadow-none">
                <div className="font-semibold text-slate-900 dark:text-slate-200 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 tabular-nums">
                    <ImageIcon className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Image Alt-Tags ({report.altTags.length})</span>
                  </span>
                </div>
                {report.altTags.length === 0 ? (
                  <div className="text-slate-500 text-xs py-6 text-center">
                    No images in document
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                    {report.altTags.map((img) => (
                      <div
                        key={img.index}
                        className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] text-slate-600 dark:text-slate-400 truncate">
                            {img.selector}
                          </span>
                          <span
                            className={`text-[10px] font-mono tabular-nums uppercase ${
                              img.status === 'valid'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : img.status === 'missing'
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {img.status} · P{img.pageNumber}
                          </span>
                        </div>
                        <div className="text-xs text-slate-800 dark:text-slate-200 truncate">
                          {img.hasAlt
                            ? img.alt
                              ? `alt="${img.alt}"`
                              : 'alt="" (Decorative)'
                            : 'Missing alt attribute'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs">
            {downloadedNotice ? (
              <span
                data-testid="sidecar-download-notice"
                className="text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>{downloadedNotice}</span>
              </span>
            ) : (
              <span className="text-slate-600 dark:text-slate-400">
                Ready for external WCAG / Section 508 / PDF/UA audit ingestion
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 text-xs font-medium transition"
            >
              Close
            </button>

            <button
              type="button"
              data-testid="download-sidecar-json-btn"
              disabled={isLoading || !report}
              onClick={() => handleDownloadFile('json')}
              className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 text-xs font-bold flex items-center gap-1.5 shadow-md shadow-cyan-500/20 whitespace-nowrap shrink-0 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON (.sidecar.json)</span>
            </button>

            <button
              type="button"
              data-testid="download-sidecar-xml-btn"
              disabled={isLoading || !report}
              onClick={() => handleDownloadFile('xml')}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 whitespace-nowrap shrink-0 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export XML (.sidecar.xml)</span>
            </button>

            <button
              type="button"
              data-testid="download-sidecar-csv-btn"
              disabled={isLoading || !report}
              onClick={() => handleDownloadFile('csv')}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/20 whitespace-nowrap shrink-0 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV (.sidecar.csv)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
