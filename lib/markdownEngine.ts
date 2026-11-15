/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Marked } from 'marked';
import katex from 'katex';
import { convert, ConvertOptions, ConvertResult } from './converter.ts';
import {
  renderChartSvg,
  renderBarcodeSvg,
  hydrateChartsAndBarcodesInHtml,
  StudioBarcodeType,
} from './chartBarcodeEngine.ts';

export type MarkdownThemeId = 'editorial' | 'technical' | 'executive';

export interface ParsedMarkdownResult {
  html: string;
  title?: string;
  author?: string;
  subject?: string;
  theme: MarkdownThemeId;
  pageSize?: string;
  mermaidCount: number;
  mathCount: number;
}

const THEME_STYLES: Record<MarkdownThemeId, string> = {
  editorial: `
    body {
      font-family: 'Georgia', 'Source Serif 4', 'Times New Roman', serif;
      color: #1e293b;
      line-height: 1.72;
      font-size: 10.5pt;
      max-width: 72ch;
      margin: 0 auto;
    }
    h1, h2, h3, h4 {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      color: #0f172a;
      line-height: 1.25;
      margin-top: 1.5em;
      margin-bottom: 0.45em;
      break-after: avoid;
    }
    h1 { font-size: 22pt; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 8px; margin-top: 0; }
    h2 { font-size: 15pt; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
    h3 { font-size: 12pt; }
    blockquote {
      margin: 1em 0;
      padding: 8px 14px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      color: #334155;
      font-style: italic;
    }
  `,
  technical: `
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      color: #0f172a;
      line-height: 1.62;
      font-size: 10pt;
      margin: 0 auto;
    }
    h1, h2, h3, h4 {
      color: #0f172a;
      font-weight: 700;
      margin-top: 1.4em;
      margin-bottom: 0.4em;
      break-after: avoid;
    }
    h1 { font-size: 20pt; letter-spacing: -0.02em; margin-top: 0; }
    h2 { font-size: 14pt; color: #1d4ed8; }
    h3 { font-size: 11.5pt; }
    code {
      font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
      background: #f1f5f9;
      color: #0f172a;
      padding: 1px 4px;
      border-radius: 4px;
      font-size: 0.88em;
    }
    pre {
      background: #0f172a;
      color: #f8fafc;
      padding: 12px 14px;
      border-radius: 8px;
      overflow-x: auto;
      font-size: 8.8pt;
      line-height: 1.5;
      break-inside: avoid;
    }
    pre code { background: transparent; color: inherit; padding: 0; }
  `,
  executive: `
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      color: #1e293b;
      line-height: 1.65;
      font-size: 10pt;
    }
    h1 {
      font-size: 21pt;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.02em;
      margin-top: 0;
      padding-bottom: 10px;
      border-bottom: 2px solid #2563eb;
    }
    h2 {
      font-size: 13.5pt;
      font-weight: 700;
      color: #1e3a8a;
      margin-top: 1.4em;
      break-after: avoid;
    }
    table th {
      background: #1e293b;
      color: #ffffff;
    }
  `,
};

function parseFrontmatter(raw: string): {
  meta: Record<string, string>;
  body: string;
} {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw || '');
  if (!match) return { meta: {}, body: raw || '' };
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(':');
    if (idx > 0) {
      const k = line.slice(0, idx).trim().toLowerCase();
      const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
      if (k) meta[k] = v;
    }
  }
  return { meta, body: match[2] };
}

function escapeHtmlAttr(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function renderMarkdownToHtml(
  rawMarkdown: string,
  options: { theme?: MarkdownThemeId; title?: string } = {}
): ParsedMarkdownResult {
  const { meta, body } = parseFrontmatter(rawMarkdown);
  const rawTheme = (options.theme || meta.theme || 'technical').toLowerCase();
  const theme: MarkdownThemeId =
    rawTheme === 'editorial' || rawTheme === 'executive' ? rawTheme : 'technical';

  // Protect fenced code blocks & extract mermaid blocks before running KaTeX replacement
  const codePlaceholders: string[] = [];
  let mermaidCount = 0;
  let mathCount = 0;

  let transformed = body.replace(/```([a-zA-Z0-9_-]*)\r?\n([\s\S]*?)```/g, (_m, langRaw, code) => {
    const lang = String(langRaw || '').trim().toLowerCase();
    const idx = codePlaceholders.length;
    if (lang === 'mermaid') {
      mermaidCount++;
      codePlaceholders.push(`<div class="mermaid">${escapeHtmlAttr(code.trim())}</div>`);
    } else if (lang === 'chart' || lang === 'sparkline') {
      const svgHtml = renderChartSvg(
        lang === 'sparkline' ? `type: sparkline\n${code.trim()}` : code.trim()
      );
      codePlaceholders.push(svgHtml);
    } else if (lang === 'barcode' || lang === 'code128' || lang === 'ean13' || lang === 'datamatrix') {
      const lines = code.trim().split(/\r?\n/);
      let bType: StudioBarcodeType =
        lang === 'barcode' ? 'code128' : (lang as StudioBarcodeType);
      let bValue = code.trim();
      let bLabel: string | undefined;
      for (const l of lines) {
        const cIdx = l.indexOf(':');
        if (cIdx > 0) {
          const k = l.slice(0, cIdx).trim().toLowerCase();
          const v = l.slice(cIdx + 1).trim();
          if (k === 'type') bType = v.toLowerCase() as StudioBarcodeType;
          else if (k === 'value') bValue = v;
          else if (k === 'label') bLabel = v;
        }
      }
      codePlaceholders.push(renderBarcodeSvg({ type: bType, value: bValue, label: bLabel }));
    } else {
      codePlaceholders.push(
        `<pre><code class="language-${escapeHtmlAttr(lang || 'text')}">${escapeHtmlAttr(code)}</code></pre>`
      );
    }
    return `%%MDCODEBLOCK${idx}%%`;
  });

  // Safe MDX directives: <PageBreak />, <Chart ... />, <Barcode ... />, and <Callout type="..." title="...">...</Callout>
  transformed = transformed.replace(/<PageBreak\s*\/?>/gi, '<div style="page-break-before: always;"></div>');
  transformed = hydrateChartsAndBarcodesInHtml(transformed);
  transformed = transformed.replace(
    /<Callout(?:\s+type=["']([^"']+)["'])?(?:\s+title=["']([^"']+)["'])?\s*>([\s\S]*?)<\/Callout>/gi,
    (_m, typeRaw, titleRaw, inner) => {
      const t = String(typeRaw || 'info').toLowerCase();
      const bg = t === 'warn' || t === 'warning' ? '#fffbeb' : t === 'tip' ? '#ecfdf5' : '#eff6ff';
      const border = t === 'warn' || t === 'warning' ? '#f59e0b' : t === 'tip' ? '#10b981' : '#3b82f6';
      const titleHtml = titleRaw ? `<div style="font-weight:700;margin-bottom:4px;color:#0f172a;">${escapeHtmlAttr(titleRaw)}</div>` : '';
      return `<div class="mdx-callout" style="background:${bg};border:1px solid ${border};border-radius:8px;padding:10px 14px;margin:12px 0;break-inside:avoid;">${titleHtml}<div>${inner.trim()}</div></div>`;
    }
  );

  // Render Display Math $$...$$
  const mathPlaceholders: string[] = [];
  transformed = transformed.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr) => {
    mathCount++;
    const rendered = katex.renderToString(String(expr).trim(), {
      displayMode: true,
      throwOnError: false,
    });
    const idx = mathPlaceholders.length;
    mathPlaceholders.push(`<div class="katex-display-block" style="margin:12px 0;overflow-x:auto;">${rendered}</div>`);
    return `%%MDMATHBLOCK${idx}%%`;
  });

  // Render Inline Math $...$ without breaking currency like $1,250.00
  transformed = transformed.replace(/(^|[\s(>:])\$(?!\s|\d[\d,.]*(?:[\s).,;!?]|$))([^$\n]+?)(?<!\s)\$/g, (_m, prefix, expr) => {
    mathCount++;
    const rendered = katex.renderToString(String(expr).trim(), {
      displayMode: false,
      throwOnError: false,
    });
    const idx = mathPlaceholders.length;
    mathPlaceholders.push(rendered);
    return `${prefix}%%MDMATHBLOCK${idx}%%`;
  });

  const md = new Marked({ gfm: true, breaks: false });
  let htmlBody = md.parse(transformed) as string;

  htmlBody = htmlBody.replace(/%%MDMATHBLOCK(\d+)%%/g, (_m, idxStr) => mathPlaceholders[Number(idxStr)] || '');
  htmlBody = htmlBody.replace(/%%MDCODEBLOCK(\d+)%%/g, (_m, idxStr) => codePlaceholders[Number(idxStr)] || '');

  const docTitle = options.title || meta.title || 'Markdown Document';
  const commonCss = `
    * { box-sizing: border-box; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 9.2pt; break-inside: avoid; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 10px; text-align: left; }
    th { background: #f1f5f9; font-weight: 700; }
    tr:nth-child(even) td { background: #f8fafc; }
    img { max-width: 100%; height: auto; border-radius: 6px; }
    ul, ol { padding-left: 1.5em; }
    .mermaid { display: flex; justify-content: center; margin: 16px 0; break-inside: avoid; }
    ${THEME_STYLES[theme]}
  `;

  const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlAttr(docTitle)}</title>
  ${meta.author ? `<meta name="author" content="${escapeHtmlAttr(meta.author)}" />` : ''}
  ${meta.subject ? `<meta name="description" content="${escapeHtmlAttr(meta.subject)}" />` : ''}
  <style>${commonCss}</style>
</head>
<body>
  ${htmlBody}
</body>
</html>`;

  return {
    html: fullHtml,
    title: docTitle,
    author: meta.author,
    subject: meta.subject,
    theme,
    pageSize: meta.pagesize || meta.pageSize,
    mermaidCount,
    mathCount,
  };
}

export async function convertMarkdownToPdf(
  rawMarkdown: string,
  options: ConvertOptions & { theme?: MarkdownThemeId } = {}
): Promise<ConvertResult & { mermaidCount: number; mathCount: number; theme: MarkdownThemeId }> {
  const rendered = renderMarkdownToHtml(rawMarkdown, {
    theme: options.theme,
    title: options.metadata?.title,
  });

  const mergedConvertOpts: ConvertOptions = {
    pageSize: (rendered.pageSize as any) || options.pageSize || 'A4',
    background: true,
    ...options,
    metadata: {
      title: rendered.title,
      author: rendered.author,
      subject: rendered.subject,
      ...(options.metadata || {}),
    },
  };

  const pdfResult = await convert({ html: rendered.html }, mergedConvertOpts, 'convert');
  return {
    ...pdfResult,
    mermaidCount: rendered.mermaidCount,
    mathCount: rendered.mathCount,
    theme: rendered.theme,
  };
}
