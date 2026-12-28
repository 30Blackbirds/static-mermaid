import type { Theme } from './theme.js';
import { escapeXml, hash } from '../util/text.js';
import { lighten, darken } from '../util/color.js';

// ── Helpers ─────────────────────────────────────────────────────────────────

function attrs(a: Record<string, string | number | undefined>): string {
  return Object.entries(a)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}="${String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')}"`)
    .join(' ');
}

// ── Shapes ──────────────────────────────────────────────────────────────────

export interface ShapeOpts {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  cssClass?: string;
  rx?: number;
  ry?: number;
  filter?: string;
}

export function rect(x: number, y: number, w: number, h: number, opts: ShapeOpts = {}): string {
  return `<rect ${attrs({ x, y, width: w, height: h, fill: opts.fill ?? 'none', stroke: opts.stroke ?? '#333', 'stroke-width': opts.strokeWidth ?? 1, 'stroke-dasharray': opts.strokeDasharray, rx: opts.rx, ry: opts.ry, filter: opts.filter, class: opts.cssClass })}/>`;
}

export function roundRect(x: number, y: number, w: number, h: number, r: number, opts: ShapeOpts = {}): string {
  return rect(x, y, w, h, { ...opts, rx: r, ry: r });
}

export function circle(cx: number, cy: number, r: number, opts: ShapeOpts = {}): string {
  return `<circle ${attrs({ cx, cy, r, fill: opts.fill ?? 'none', stroke: opts.stroke ?? '#333', 'stroke-width': opts.strokeWidth ?? 1, filter: opts.filter, class: opts.cssClass })}/>`;
}

export function polygon(points: [number, number][], opts: ShapeOpts = {}): string {
  const pts = points.map(([x, y]) => `${x},${y}`).join(' ');
  return `<polygon ${attrs({ points: pts, fill: opts.fill ?? 'none', stroke: opts.stroke ?? '#333', 'stroke-width': opts.strokeWidth ?? 1, 'stroke-dasharray': opts.strokeDasharray, filter: opts.filter, class: opts.cssClass })}/>`;
}

export function diamond(cx: number, cy: number, w: number, h: number, opts: ShapeOpts = {}): string {
  const hw = w / 2, hh = h / 2;
  return polygon([[cx, cy - hh], [cx + hw, cy], [cx, cy + hh], [cx - hw, cy]], opts);
}

export function hexagon(cx: number, cy: number, w: number, h: number, opts: ShapeOpts = {}): string {
  const hw = w / 2, hh = h / 2, inset = w * 0.15;
  return polygon([
    [cx - hw + inset, cy - hh], [cx + hw - inset, cy - hh], [cx + hw, cy],
    [cx + hw - inset, cy + hh], [cx - hw + inset, cy + hh], [cx - hw, cy],
  ], opts);
}

export function stadium(x: number, y: number, w: number, h: number, opts: ShapeOpts = {}): string {
  return roundRect(x, y, w, h, h / 2, opts);
}

// ── Text ────────────────────────────────────────────────────────────────────

export interface TextOpts {
  fill?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string;
  textAnchor?: 'start' | 'middle' | 'end';
  dominantBaseline?: string;
  cssClass?: string;
}

export function text(x: number, y: number, content: string, opts: TextOpts = {}): string {
  const fontSize = opts.fontSize ?? 14;
  const baseAttrs = { fill: opts.fill ?? '#333', 'font-size': fontSize, 'font-family': opts.fontFamily, 'font-weight': opts.fontWeight, 'text-anchor': opts.textAnchor ?? 'middle', 'dominant-baseline': opts.dominantBaseline ?? 'central', class: opts.cssClass };

  const lines = content.split('\n');
  if (lines.length === 1) {
    return `<text ${attrs({ x, y, ...baseAttrs })}>${escapeXml(content)}</text>`;
  }

  // Multiline: center the block vertically around y using <tspan> elements
  const lineHeight = fontSize * 1.4;
  const startY = y - (lineHeight * (lines.length - 1)) / 2;
  const tspans = lines.map((line, i) =>
    `<tspan x="${x}"${i > 0 ? ` dy="${lineHeight}"` : ''}>${escapeXml(line)}</tspan>`,
  ).join('');
  return `<text ${attrs({ x, y: startY, ...baseAttrs })}>${tspans}</text>`;
}

// ── Lines & paths ───────────────────────────────────────────────────────────

export interface LineOpts {
  stroke?: string;
  strokeWidth?: number;
  strokeDasharray?: string;
  markerEnd?: string;
  markerStart?: string;
  cssClass?: string;
}

export function line(x1: number, y1: number, x2: number, y2: number, opts: LineOpts = {}): string {
  return `<line ${attrs({ x1, y1, x2, y2, stroke: opts.stroke ?? '#333', 'stroke-width': opts.strokeWidth ?? 1, 'stroke-dasharray': opts.strokeDasharray, 'stroke-linecap': 'round', 'marker-end': opts.markerEnd, 'marker-start': opts.markerStart, class: opts.cssClass })}/>`;
}

export function path(d: string, opts: LineOpts & { fill?: string } = {}): string {
  return `<path ${attrs({ d, fill: opts.fill ?? 'none', stroke: opts.stroke ?? '#333', 'stroke-width': opts.strokeWidth ?? 1, 'stroke-dasharray': opts.strokeDasharray, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'marker-end': opts.markerEnd, 'marker-start': opts.markerStart, class: opts.cssClass })}/>`;
}

// ── Structural ──────────────────────────────────────────────────────────────

export function defs(content: string): string { return `<defs>\n${content}\n</defs>`; }

/** What a screen reader says about a diagram. The id is for the description. */
export interface SpokenText {
  title: string;
  description?: string;
  id: string;
}

export function wrap(content: string, width: number, height: number, spoken: SpokenText, fontFamily: string, styleBlock?: string, padding = 20): string {
  const w = width + padding * 2, h = height + padding * 2;
  const { title, description, id } = spoken;
  const parts = [
    `<svg ${attrs({ xmlns: 'http://www.w3.org/2000/svg', viewBox: `0 0 ${w} ${h}`, width: w, height: h, 'font-family': fontFamily, role: 'img', 'aria-label': title, 'aria-describedby': description && id })}>`,
  ];
  // Not a <title>, as browsers show that one as a tooltip over the whole diagram
  if (description) parts.push(`<desc id="${escapeXml(id)}">${escapeXml(description)}</desc>`);
  if (styleBlock) parts.push(`<style>${styleBlock}</style>`);
  parts.push(
    `<g transform="translate(${padding},${padding})">`,
    content,
    '</g>',
    '</svg>',
  );
  return parts.join('\n');
}

// ── Shadow filter ───────────────────────────────────────────────────────────

export function shadowFilter(): string {
  return `<filter id="shadow" x="-6%" y="-6%" width="116%" height="128%"><feDropShadow dx="0" dy="2" stdDeviation="3" flood-color="rgba(0,0,0,0.10)"/></filter>`;
}

// ── Gradient helpers ────────────────────────────────────────────────────────

export function gradientDef(id: string, topColor: string, bottomColor: string): string {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop ${attrs({ offset: '0%', 'stop-color': topColor })}/><stop ${attrs({ offset: '100%', 'stop-color': bottomColor })}/></linearGradient>`;
}

/** `grad-e6f5f0` for a hex color, and a short name for others, such as `var(--brand)` */
function gradientId(color: string): string {
  return `grad-${/^#\w+$/.test(color) ? color.slice(1) : hash(color)}`;
}

/** Generate gradient defs for a set of fill colors. A color that is not hex stays the same all the way. */
export function nodeGradientDefs(colors: string[]): string {
  const unique = [...new Set(colors)];
  return unique.map((c) => gradientDef(gradientId(c), lighten(c, 14), darken(c, 10))).join('\n');
}

/** Returns `url(#grad-…)` for use as a fill attribute. */
export function gradientFill(color: string): string {
  return `url(#${gradientId(color)})`;
}

// ── Arrow markers ───────────────────────────────────────────────────────────

export function arrowDefs(theme: Theme): string {
  const c = escapeXml(theme.arrowColor);
  return [
    `<marker id="arrow-normal" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${c}" class="vp-d-arrow-filled"/></marker>`,
    `<marker id="arrow-open" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10" fill="none" stroke="${c}" stroke-width="1.5" class="vp-d-arrow-stroke"/></marker>`,
    `<marker id="arrow-cross" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 2 2 L 8 8 M 8 2 L 2 8" fill="none" stroke="${c}" stroke-width="1.5" class="vp-d-arrow-stroke"/></marker>`,
    `<marker id="arrow-circle" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><circle cx="5" cy="5" r="4" fill="${c}" class="vp-d-arrow-filled"/></marker>`,
    `<marker id="arrow-diamond-filled" viewBox="0 0 12 12" refX="12" refY="6" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M 0 6 L 6 0 L 12 6 L 6 12 z" fill="${c}" class="vp-d-arrow-filled"/></marker>`,
    `<marker id="arrow-diamond-open" viewBox="0 0 12 12" refX="12" refY="6" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M 0 6 L 6 0 L 12 6 L 6 12 z" fill="white" stroke="${c}" class="vp-d-arrow-open"/></marker>`,
    `<marker id="arrow-triangle-open" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="white" stroke="${c}" class="vp-d-arrow-open"/></marker>`,
  ].join('\n');
}
