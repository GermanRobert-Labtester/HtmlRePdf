/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type StudioChartType = 'bar' | 'line' | 'donut' | 'sparkline';

export interface StudioChartSpec {
  type?: StudioChartType;
  title?: string;
  subtitle?: string;
  unit?: string;
  labels?: string[];
  values?: number[];
  colors?: string[];
  height?: number;
}

export type StudioBarcodeType = 'code128' | 'ean13' | 'datamatrix' | 'qr';

export interface StudioBarcodeSpec {
  type?: StudioBarcodeType;
  value: string;
  label?: string;
  width?: number;
  height?: number;
  color?: string;
}

const DEFAULT_PALETTE = [
  '#2563eb',
  '#059669',
  '#d97706',
  '#7c3aed',
  '#dc2626',
  '#0891b2',
  '#4f46e5',
  '#ea580c',
];

function escapeXml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Parses a chart block that may be JSON or simple line-based key: value syntax:
 * type: bar
 * title: Q4 Revenue by Region
 * unit: $k
 * data: North America=142, Europe=98, APAC=84, LATAM=46
 */
export function parseChartBlockSpec(raw: string): StudioChartSpec {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return {
      type: 'bar',
      title: 'Sample Performance',
      labels: ['Q1', 'Q2', 'Q3', 'Q4'],
      values: [42, 68, 84, 115],
    };
  }
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      return {
        type: parsed.type || 'bar',
        title: parsed.title,
        subtitle: parsed.subtitle,
        unit: parsed.unit || '',
        labels: Array.isArray(parsed.labels) ? parsed.labels.map(String) : ['A', 'B', 'C'],
        values: Array.isArray(parsed.values) ? parsed.values.map((v: any) => Number(v) || 0) : [30, 60, 90],
        colors: Array.isArray(parsed.colors) ? parsed.colors : undefined,
        height: Number(parsed.height) || undefined,
      };
    } catch {
      // Fall through to line parser
    }
  }

  const spec: StudioChartSpec = {
    type: 'bar',
    labels: [],
    values: [],
  };

  for (const rawLine of trimmed.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) continue;
    const key = line.slice(0, colonIdx).trim().toLowerCase();
    const val = line.slice(colonIdx + 1).trim();

    if (key === 'type') {
      const t = val.toLowerCase();
      if (t === 'bar' || t === 'line' || t === 'donut' || t === 'sparkline') {
        spec.type = t;
      }
    } else if (key === 'title') {
      spec.title = val;
    } else if (key === 'subtitle') {
      spec.subtitle = val;
    } else if (key === 'unit') {
      spec.unit = val;
    } else if (key === 'labels') {
      spec.labels = val.split(',').map((s) => s.trim()).filter(Boolean);
    } else if (key === 'values') {
      spec.values = val.split(',').map((s) => Number(s.trim()) || 0);
    } else if (key === 'data') {
      const pairs = val.split(',');
      for (const pair of pairs) {
        const eqIdx = pair.indexOf('=');
        if (eqIdx > 0) {
          spec.labels!.push(pair.slice(0, eqIdx).trim());
          spec.values!.push(Number(pair.slice(eqIdx + 1).trim()) || 0);
        }
      }
    } else {
      const num = Number(val);
      if (!Number.isNaN(num)) {
        spec.labels!.push(line.slice(0, colonIdx).trim());
        spec.values!.push(num);
      }
    }
  }

  if (!spec.labels || spec.labels.length === 0) {
    spec.labels = ['Q1', 'Q2', 'Q3', 'Q4'];
    spec.values = [48, 72, 91, 124];
  }
  return spec;
}

export function renderChartSvg(input: StudioChartSpec | string): string {
  const spec = typeof input === 'string' ? parseChartBlockSpec(input) : input;
  const chartType: StudioChartType = spec.type || 'bar';
  const labels = spec.labels && spec.labels.length > 0 ? spec.labels : ['Q1', 'Q2', 'Q3', 'Q4'];
  const values =
    spec.values && spec.values.length > 0
      ? spec.values.map((n) => (Number.isFinite(Number(n)) ? Number(n) : 0))
      : [40, 65, 85, 110];
  const unit = spec.unit || '';
  const colors = spec.colors && spec.colors.length > 0 ? spec.colors : DEFAULT_PALETTE;
  const maxVal = Math.max(1, ...values.map((v) => Math.abs(v)));

  if (chartType === 'sparkline') {
    const w = 260;
    const h = spec.height || 54;
    const padX = 8;
    const padY = 8;
    const minVal = Math.min(...values);
    const span = Math.max(1, maxVal - minVal);
    const pts = values.map((v, idx) => {
      const x = padX + (idx / Math.max(1, values.length - 1)) * (w - padX * 2);
      const y = padY + (1 - (v - minVal) / span) * (h - padY * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const areaPts = `${padX},${h - padY} ${pts.join(' ')} ${w - padX},${h - padY}`;
    const lastVal = values[values.length - 1] ?? 0;

    return `<div class="studio-chart-wrapper" data-testid="studio-vector-chart" style="display:inline-flex;align-items:center;gap:12px;padding:8px 12px;border:1px solid #e2e8f0;border-radius:8px;background:#ffffff;break-inside:avoid;">
      <div>
        ${spec.title ? `<div style="font-size:9pt;font-weight:700;color:#475569;">${escapeXml(spec.title)}</div>` : ''}
        <div style="font-size:14pt;font-weight:800;color:#0f172a;font-variant-numeric:tabular-nums;">${escapeXml(`${lastVal}${unit}`)}</div>
      </div>
      <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(spec.title || 'Sparkline')}">
        <polygon points="${areaPts}" fill="${colors[0]}" fill-opacity="0.12" />
        <polyline fill="none" stroke="${colors[0]}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${pts.join(' ')}" />
      </svg>
    </div>`;
  }

  const width = 620;
  const height = spec.height || 250;
  const headerH = spec.title ? 44 : 18;

  if (chartType === 'donut') {
    const total = Math.max(1, values.reduce((acc, v) => acc + Math.max(0, v), 0));
    const cx = 155;
    const cy = headerH + (height - headerH) / 2;
    const r = 64;
    const strokeW = 24;
    const circum = 2 * Math.PI * r;
    let offsetAccum = 0;

    const segments = values
      .map((val, idx) => {
        const frac = Math.max(0, val) / total;
        const dash = frac * circum;
        const gap = Math.max(0, circum - dash);
        const color = colors[idx % colors.length];
        const circle = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="transparent" stroke="${color}" stroke-width="${strokeW}" stroke-dasharray="${dash.toFixed(2)} ${gap.toFixed(2)}" stroke-dashoffset="${(-offsetAccum).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`;
        offsetAccum += dash;
        return circle;
      })
      .join('\n');

    const legendItems = labels
      .map((lbl, idx) => {
        const val = values[idx] ?? 0;
        const pct = ((Math.max(0, val) / total) * 100).toFixed(1);
        const ly = headerH + 26 + idx * 24;
        const color = colors[idx % colors.length];
        return `<g transform="translate(285, ${ly})">
          <rect x="0" y="-9" width="10" height="10" rx="2" fill="${color}" />
          <text x="18" y="0" font-family="sans-serif" font-size="11" fill="#334155" font-weight="600">${escapeXml(lbl)}</text>
          <text x="290" y="0" text-anchor="end" font-family="monospace" font-size="11" fill="#0f172a" font-weight="700">${escapeXml(`${val}${unit} (${pct}%)`)}</text>
        </g>`;
      })
      .join('\n');

    return `<div class="studio-chart-wrapper" data-testid="studio-vector-chart" style="margin:14px 0;padding:12px 16px;border:1px solid #cbd5e1;border-radius:10px;background:#ffffff;break-inside:avoid;">
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(spec.title || 'Donut Chart')}">
        ${spec.title ? `<text x="16" y="24" font-family="sans-serif" font-size="14" font-weight="700" fill="#0f172a">${escapeXml(spec.title)}</text>` : ''}
        ${spec.subtitle ? `<text x="16" y="40" font-family="sans-serif" font-size="10.5" fill="#64748b">${escapeXml(spec.subtitle)}</text>` : ''}
        ${segments}
        <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="monospace" font-size="13" font-weight="800" fill="#0f172a">${escapeXml(`${total}${unit}`)}</text>
        ${legendItems}
      </svg>
    </div>`;
  }

  const padLeft = 54;
  const padRight = 24;
  const padBottom = 36;
  const plotW = width - padLeft - padRight;
  const plotH = height - headerH - padBottom;

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((step) => {
      const y = headerH + plotH - step * plotH;
      const gVal = Math.round(step * maxVal);
      return `<g>
        <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-dasharray="${step === 0 ? 'none' : '3,3'}" stroke-width="1" />
        <text x="${padLeft - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-family="monospace" font-size="9.5" fill="#64748b">${escapeXml(`${gVal}${unit}`)}</text>
      </g>`;
    })
    .join('\n');

  if (chartType === 'line') {
    const coords = values.map((v, idx) => {
      const x = padLeft + (idx / Math.max(1, values.length - 1)) * plotW;
      const y = headerH + plotH - (Math.max(0, v) / maxVal) * plotH;
      return { x, y, v, label: labels[idx] || `#${idx + 1}` };
    });
    const polyPts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPts = `${coords[0]?.x.toFixed(1) || padLeft},${headerH + plotH} ${polyPts} ${coords[coords.length - 1]?.x.toFixed(1) || width - padRight},${headerH + plotH}`;

    const dots = coords
      .map(
        (c) => `<g>
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="4" fill="#ffffff" stroke="${colors[0]}" stroke-width="2.5" />
        <text x="${c.x.toFixed(1)}" y="${(c.y - 9).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="700" fill="#0f172a">${escapeXml(`${c.v}${unit}`)}</text>
        <text x="${c.x.toFixed(1)}" y="${headerH + plotH + 18}" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#475569">${escapeXml(c.label)}</text>
      </g>`
      )
      .join('\n');

    return `<div class="studio-chart-wrapper" data-testid="studio-vector-chart" style="margin:14px 0;padding:12px 16px;border:1px solid #cbd5e1;border-radius:10px;background:#ffffff;break-inside:avoid;">
      <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(spec.title || 'Line Chart')}">
        ${spec.title ? `<text x="16" y="22" font-family="sans-serif" font-size="14" font-weight="700" fill="#0f172a">${escapeXml(spec.title)}</text>` : ''}
        ${gridLines}
        <polygon points="${areaPts}" fill="${colors[0]}" fill-opacity="0.1" />
        <polyline fill="none" stroke="${colors[0]}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${polyPts}" />
        ${dots}
      </svg>
    </div>`;
  }

  // Default: Bar Chart
  const slotW = plotW / Math.max(1, values.length);
  const barW = Math.min(48, Math.max(14, slotW * 0.58));

  const bars = values
    .map((v, idx) => {
      const barH = Math.max(2, (Math.max(0, v) / maxVal) * plotH);
      const x = padLeft + idx * slotW + (slotW - barW) / 2;
      const y = headerH + plotH - barH;
      const color = colors[idx % colors.length];
      const lbl = labels[idx] || `#${idx + 1}`;
      return `<g>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" rx="4" fill="${color}" />
        <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="700" fill="#0f172a">${escapeXml(`${v}${unit}`)}</text>
        <text x="${(x + barW / 2).toFixed(1)}" y="${headerH + plotH + 18}" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#475569">${escapeXml(lbl)}</text>
      </g>`;
    })
    .join('\n');

  return `<div class="studio-chart-wrapper" data-testid="studio-vector-chart" style="margin:14px 0;padding:12px 16px;border:1px solid #cbd5e1;border-radius:10px;background:#ffffff;break-inside:avoid;">
    <svg viewBox="0 0 ${width} ${height}" width="100%" height="${height}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(spec.title || 'Bar Chart')}">
      ${spec.title ? `<text x="16" y="22" font-family="sans-serif" font-size="14" font-weight="700" fill="#0f172a">${escapeXml(spec.title)}</text>` : ''}
      ${gridLines}
      ${bars}
    </svg>
  </div>`;
}

// Authentic Code 128-B 11-module patterns for ASCII 32..126 + Start B (104) + Stop (106)
const CODE128_PATTERNS: string[] = [
  '11011001100', '11001101100', '11001100110', '10010011000', '10010001100', '10001001100', '10011001000', '10011000100',
  '10001100100', '11001001000', '11001000100', '11000100100', '10110011100', '10011011100', '10011001110', '10111001100',
  '10011101100', '10011100110', '11001110010', '11001011100', '11001001110', '11011100100', '11001110100', '11101101110',
  '11101001100', '11100101100', '11100100110', '11101100100', '11100110100', '11100110010', '11011011000', '11011000110',
  '11000110110', '10100011000', '10001011000', '10001000110', '10110001000', '10001101000', '10001100010', '11010001000',
  '11000101000', '11000100010', '10110111000', '10110001110', '10001101110', '10111011000', '10111000110', '10001110110',
  '11101110110', '11010001110', '11000101110', '11011101000', '11011100010', '11011101110', '11101011000', '11101000110',
  '11100010110', '11101101000', '11101100010', '11100011010', '11101111010', '11001000010', '11110001010', '10100110000',
  '10100001100', '10010110000', '10010000110', '10000101100', '10000100110', '10110010000', '10110000100', '10011010000',
  '10011000010', '10000110100', '10000110010', '11000010010', '11001010000', '11110111010', '11000010100', '10001111010',
  '10100111100', '10010111100', '10010011110', '10111100100', '10011110100', '10011110010', '11110100100', '11110010100',
  '11110010010', '11011011110', '11011110110', '11110110110', '10101111000', '10100011110', '10001011110', '10111101000',
  '10111100010', '11110101000', '11110100010', '10111011110', '10111101110', '11101011110', '11110101110', '11010000100',
  '11010010000', '11010011100', '1100011101011',
];

export function encodeCode128BitString(rawValue: string): string {
  const clean = String(rawValue || 'STUDIO-2026').replace(/[^\x20-\x7E]/g, '');
  const value = clean.length > 0 ? clean : 'STUDIO-2026';
  let checksum = 104; // Start Code B
  const parts: string[] = [CODE128_PATTERNS[104]];

  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i) - 32;
    const idx = Math.max(0, Math.min(94, code));
    parts.push(CODE128_PATTERNS[idx]);
    checksum += idx * (i + 1);
  }
  const checkIdx = checksum % 103;
  parts.push(CODE128_PATTERNS[checkIdx]);
  parts.push(CODE128_PATTERNS[106]); // Stop pattern
  return parts.join('');
}

function deterministicHashBits(input: string, totalCells: number): boolean[] {
  const str = String(input || 'STUDIO');
  const out: boolean[] = [];
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    h1 ^= str.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= str.charCodeAt(i) * (i + 1);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  for (let c = 0; c < totalCells; c++) {
    const mix = Math.imul(h1 ^ (c * 0x45d9f3b), 0x27d4eb2d) ^ Math.imul(h2 + c, 0x165667b1);
    out.push((mix & 1) === 1);
  }
  return out;
}

export function renderBarcodeSvg(spec: StudioBarcodeSpec): string {
  const bType: StudioBarcodeType = (spec.type || 'code128').toLowerCase() as StudioBarcodeType;
  const val = String(spec.value || 'STUDIO-001').trim() || 'STUDIO-001';
  const label = spec.label !== undefined ? spec.label : val;
  const fg = spec.color || '#0f172a';

  if (bType === 'datamatrix' || bType === 'qr') {
    const gridN = bType === 'qr' ? 21 : 16;
    const size = spec.width || 112;
    const cell = size / (gridN + 2);
    const bits = deterministicHashBits(`${bType}:${val}`, gridN * gridN);
    const rects: string[] = [];

    const isQrFinder = (r: number, c: number) => {
      const inBox = (r0: number, c0: number) => r >= r0 && r < r0 + 7 && c >= c0 && c < c0 + 7;
      const finderCell = (r0: number, c0: number) => {
        const dr = r - r0;
        const dc = c - c0;
        if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
        if (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4) return true;
        return false;
      };
      if (inBox(0, 0)) return { reserved: true, on: finderCell(0, 0) };
      if (inBox(0, gridN - 7)) return { reserved: true, on: finderCell(0, gridN - 7) };
      if (inBox(gridN - 7, 0)) return { reserved: true, on: finderCell(gridN - 7, 0) };
      return { reserved: false, on: false };
    };

    for (let r = 0; r < gridN; r++) {
      for (let c = 0; c < gridN; c++) {
        let on = false;
        if (bType === 'datamatrix') {
          if (c === 0 || r === gridN - 1) on = true; // Solid L-finder
          else if (r === 0) on = c % 2 === 0; // Top clock track
          else if (c === gridN - 1) on = r % 2 === 1; // Right clock track
          else on = bits[r * gridN + c];
        } else {
          const qrF = isQrFinder(r, c);
          if (qrF.reserved) on = qrF.on;
          else if (r === 6 || c === 6) on = (r + c) % 2 === 0;
          else on = bits[r * gridN + c];
        }
        if (on) {
          const x = (c + 1) * cell;
          const y = (r + 1) * cell;
          rects.push(
            `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(cell + 0.15).toFixed(2)}" height="${(cell + 0.15).toFixed(2)}" fill="${fg}" />`
          );
        }
      }
    }

    const totalH = label ? size + 18 : size;
    return `<div class="studio-barcode-wrapper" data-testid="studio-vector-barcode" style="display:inline-flex;flex-direction:column;align-items:center;padding:8px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#ffffff;break-inside:avoid;">
      <svg viewBox="0 0 ${size} ${totalH}" width="${size}" height="${totalH}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(`${bType.toUpperCase()} ${val}`)}">
        <rect x="0" y="0" width="${size}" height="${totalH}" fill="#ffffff" />
        ${rects.join('')}
        ${label ? `<text x="${size / 2}" y="${size + 13}" text-anchor="middle" font-family="monospace" font-size="9.5" font-weight="700" fill="${fg}">${escapeXml(label)}</text>` : ''}
      </svg>
    </div>`;
  }

  // 1D Barcode (Code128 or EAN-13)
  const bits = encodeCode128BitString(bType === 'ean13' ? val.replace(/\D/g, '').padEnd(13, '0').slice(0, 13) : val);
  const w = spec.width || 240;
  const barH = spec.height || 52;
  const totalH = label ? barH + 20 : barH + 8;
  const padX = 10;
  const modW = (w - padX * 2) / Math.max(1, bits.length);

  const rects: string[] = [];
  let i = 0;
  while (i < bits.length) {
    if (bits[i] === '1') {
      let run = 1;
      while (i + run < bits.length && bits[i + run] === '1') run++;
      const x = padX + i * modW;
      const bw = run * modW;
      rects.push(`<rect x="${x.toFixed(2)}" y="4" width="${bw.toFixed(2)}" height="${barH}" fill="${fg}" />`);
      i += run;
    } else {
      i++;
    }
  }

  return `<div class="studio-barcode-wrapper" data-testid="studio-vector-barcode" style="display:inline-flex;flex-direction:column;align-items:center;padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;background:#ffffff;break-inside:avoid;">
    <svg viewBox="0 0 ${w} ${totalH}" width="${w}" height="${totalH}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(`${bType.toUpperCase()} ${val}`)}">
      <rect x="0" y="0" width="${w}" height="${totalH}" fill="#ffffff" />
      ${rects.join('')}
      ${label ? `<text x="${w / 2}" y="${barH + 16}" text-anchor="middle" font-family="monospace" font-size="10.5" font-weight="700" letter-spacing="1.2" fill="${fg}">${escapeXml(label)}</text>` : ''}
    </svg>
  </div>`;
}

/**
 * Transforms inline HTML/MDX directives:
 * - <Chart type="bar" title="..." labels="Q1,Q2" values="10,20" unit="$" />
 * - <div data-chart='{"type":"bar",...}'></div>
 * - <Barcode type="code128" value="INV-2026-089" />
 * - <div data-barcode='{"type":"code128","value":"..."}'></div>
 */
export function hydrateChartsAndBarcodesInHtml(html: string): string {
  if (!html) return html;
  let out = html;

  // <Chart ... />
  out = out.replace(/<Chart\s+([^>]*?)\/?>/gi, (_m, attrs) => {
    const getAttr = (name: string) => {
      const match = new RegExp(`${name}=["']([^"']*)["']`, 'i').exec(attrs);
      return match ? match[1] : undefined;
    };
    const type = (getAttr('type') as StudioChartType) || 'bar';
    const title = getAttr('title');
    const subtitle = getAttr('subtitle');
    const unit = getAttr('unit') || '';
    const labels = (getAttr('labels') || 'Q1,Q2,Q3,Q4').split(',').map((s) => s.trim());
    const values = (getAttr('values') || '45,68,82,110').split(',').map((s) => Number(s.trim()) || 0);
    return renderChartSvg({ type, title, subtitle, unit, labels, values });
  });

  // <div data-chart='...'></div>
  out = out.replace(/<div[^>]*\sdata-chart=(["'])([\s\S]*?)\1[^>]*>[\s\S]*?<\/div>/gi, (_m, _q, specStr) => {
    const unescaped = specStr
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&');
    return renderChartSvg(unescaped);
  });

  // <Barcode ... />
  out = out.replace(/<Barcode\s+([^>]*?)\/?>/gi, (_m, attrs) => {
    const getAttr = (name: string) => {
      const match = new RegExp(`${name}=["']([^"']*)["']`, 'i').exec(attrs);
      return match ? match[1] : undefined;
    };
    const type = (getAttr('type') as StudioBarcodeType) || 'code128';
    const value = getAttr('value') || 'STUDIO-2026';
    const label = getAttr('label');
    return renderBarcodeSvg({ type, value, label });
  });

  // <div data-barcode='...'></div>
  out = out.replace(/<div[^>]*\sdata-barcode=(["'])([\s\S]*?)\1[^>]*>[\s\S]*?<\/div>/gi, (_m, _q, specStr) => {
    try {
      const unescaped = specStr
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');
      const parsed = JSON.parse(unescaped);
      return renderBarcodeSvg(parsed);
    } catch {
      return renderBarcodeSvg({ type: 'code128', value: specStr });
    }
  });

  return out;
}
