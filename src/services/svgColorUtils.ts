import { renderToStaticMarkup } from 'react-dom/server';
import { BACKGROUND_SCENE_MAP } from '../data/backgroundsCatalog';
import type { ColorOverrideValue, FillPaint, PatternKind } from '../types/storybook';

const HEX_SHORT_RE = /^#([0-9a-f]{3})$/i;
const HEX_FULL_RE = /^#([0-9a-f]{6})$/i;
const HEX_ALPHA_RE = /^#([0-9a-f]{6})([0-9a-f]{2})$/i;
const RGB_RE = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i;

/**
 * Normalize a CSS color string to uppercase #RRGGBB, or null if non-solid (none, url(...), etc.).
 */
export function normalizeToHex6(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === 'none' || lower === 'transparent' || lower === 'currentcolor' || lower.startsWith('url(')) {
    return null;
  }
  if (lower === 'white') return '#FFFFFF';
  if (lower === 'black') return '#000000';

  const short = trimmed.match(HEX_SHORT_RE);
  if (short) {
    const [r, g, b] = short[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const full = trimmed.match(HEX_FULL_RE);
  if (full) {
    return `#${full[1]}`.toUpperCase();
  }
  const alpha = trimmed.match(HEX_ALPHA_RE);
  if (alpha) {
    return `#${alpha[1]}`.toUpperCase();
  }
  const rgb = trimmed.match(RGB_RE);
  if (rgb) {
    const toHex = (n: string) =>
      Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
    return `#${toHex(rgb[1])}${toHex(rgb[2])}${toHex(rgb[3])}`.toUpperCase();
  }
  return null;
}

export function isFillPaintObject(val: ColorOverrideValue | undefined): val is FillPaint {
  return Boolean(val && typeof val === 'object' && 'kind' in val);
}

/**
 * Extract the fallback solid color for a ColorOverrideValue (used for chips, stop-color, etc.).
 */
export function getOverrideFallbackHex(val: ColorOverrideValue | undefined, origHex: string): string {
  if (!val) return origHex;
  if (typeof val === 'string') return normalizeToHex6(val) ?? origHex;
  if (val.kind === 'solid') return normalizeToHex6(val.color) ?? origHex;
  if (val.kind === 'gradient') return normalizeToHex6(val.from) ?? origHex;
  return normalizeToHex6(val.baseColor) ?? origHex;
}

/**
 * Convert a FillPaint (or solid string) to a CSS background preview string for color chips.
 */
export function getPaintCssPreview(val: ColorOverrideValue | undefined, origHex: string): string {
  if (!val) return origHex;
  if (typeof val === 'string') return normalizeToHex6(val) ?? origHex;
  if (val.kind === 'solid') return normalizeToHex6(val.color) ?? origHex;
  if (val.kind === 'gradient') {
    return `linear-gradient(${val.angle ?? 135}deg, ${val.from}, ${val.to})`;
  }
  const b = val.baseColor;
  const p = val.patternColor;
  switch (val.pattern) {
    case 'polka-dots':
      return `radial-gradient(${p} 28%, transparent 30%) 0 0 / 8px 8px, ${b}`;
    case 'checkerboard':
      return `conic-gradient(${p} 90deg, ${b} 90deg 180deg, ${p} 180deg 270deg, ${b} 270deg) 0 0 / 10px 10px`;
    case 'stripes-v':
      return `repeating-linear-gradient(90deg, ${b} 0 4px, ${p} 4px 8px)`;
    case 'stripes-h':
      return `repeating-linear-gradient(0deg, ${b} 0 4px, ${p} 4px 8px)`;
    case 'stripes-diag':
      return `repeating-linear-gradient(45deg, ${b} 0 4px, ${p} 4px 8px)`;
    case 'plaid':
      return `repeating-linear-gradient(90deg, ${p}88 0 3px, transparent 3px 9px), repeating-linear-gradient(0deg, ${p}88 0 3px, ${b} 3px 9px)`;
    default:
      return `linear-gradient(135deg, ${b} 50%, ${p} 50%)`;
  }
}

/**
 * Compute tile size in SVG user units based on viewBox dimension and user scale (1-5).
 */
export function getPatternTileSize(viewBoxSize: number, scale: number): number {
  const clamped = Math.max(1, Math.min(5, scale || 2));
  const base = viewBoxSize <= 20 ? 2 : viewBoxSize <= 36 ? 4 : Math.max(6, viewBoxSize * 0.11);
  return Number((base * (0.65 + clamped * 0.35)).toFixed(2));
}

/**
 * Generate raw SVG <linearGradient> or <pattern> markup for any FillPaint.
 */
export function buildSvgPaintDefMarkup(
  id: string,
  paint: FillPaint,
  viewBoxSize = 72,
): string {
  if (paint.kind === 'solid') return '';

  if (paint.kind === 'gradient') {
    const angle = Number.isFinite(paint.angle) ? paint.angle : 135;
    const rad = ((angle - 90) * Math.PI) / 180;
    const x1 = (0.5 - Math.cos(rad) * 0.5).toFixed(3);
    const y1 = (0.5 - Math.sin(rad) * 0.5).toFixed(3);
    const x2 = (0.5 + Math.cos(rad) * 0.5).toFixed(3);
    const y2 = (0.5 + Math.sin(rad) * 0.5).toFixed(3);
    return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0%" stop-color="${paint.from}"/><stop offset="100%" stop-color="${paint.to}"/></linearGradient>`;
  }

  const s = getPatternTileSize(viewBoxSize, paint.scale);
  const b = paint.baseColor;
  const p = paint.patternColor;
  const h = (s / 2).toFixed(2);
  const q = (s / 4).toFixed(2);
  const q3 = ((s * 3) / 4).toFixed(2);

  let body = `<rect width="${s}" height="${s}" fill="${b}"/>`;
  switch (paint.pattern) {
    case 'polka-dots': {
      const r = (s * 0.18).toFixed(2);
      body += `<circle cx="${q}" cy="${q}" r="${r}" fill="${p}"/><circle cx="${q3}" cy="${q3}" r="${r}" fill="${p}"/>`;
      break;
    }
    case 'checkerboard': {
      body += `<rect x="0" y="0" width="${h}" height="${h}" fill="${p}"/><rect x="${h}" y="${h}" width="${h}" height="${h}" fill="${p}"/>`;
      break;
    }
    case 'stripes-v': {
      body += `<rect x="0" y="0" width="${h}" height="${s}" fill="${p}"/>`;
      break;
    }
    case 'stripes-h': {
      body += `<rect x="0" y="0" width="${s}" height="${h}" fill="${p}"/>`;
      break;
    }
    case 'stripes-diag': {
      const sw = (s * 0.34).toFixed(2);
      body += `<path d="M-${h},${h} L${h},-${h} M0,${s} L${s},0 M${h},${(s * 1.5).toFixed(2)} L${(s * 1.5).toFixed(2)},${h}" stroke="${p}" stroke-width="${sw}" stroke-linecap="square"/>`;
      break;
    }
    case 'zigzag': {
      const sw = (s * 0.18).toFixed(2);
      body += `<path d="M0,${q3} L${h},${q} L${s},${q3}" fill="none" stroke="${p}" stroke-width="${sw}" stroke-linejoin="miter" stroke-linecap="square"/>`;
      break;
    }
    case 'stars': {
      body += `<g transform="translate(${(s * 0.5).toFixed(2)},${(s * 0.5).toFixed(2)}) scale(${(s / 16).toFixed(3)})"><polygon points="0,-5 1.4,-1.6 5,-1.2 2.2,1.2 3,4.8 0,2.8 -3,4.8 -2.2,1.2 -5,-1.2 -1.4,-1.6" fill="${p}"/></g>`;
      break;
    }
    case 'hearts': {
      body += `<g transform="translate(${(s * 0.5).toFixed(2)},${(s * 0.5).toFixed(2)}) scale(${(s / 16).toFixed(3)})"><path d="M0,4.5 C-3.2,2.2 -5,0 -5,-2 C-5,-3.8 -3.6,-5 -2,-5 C-0.9,-5 -0.2,-4.4 0,-3.6 C0.2,-4.4 0.9,-5 2,-5 C3.6,-5 5,-3.8 5,-2 C5,0 3.2,2.2 0,4.5 Z" fill="${p}"/></g>`;
      break;
    }
    case 'plaid': {
      const t1 = (s * 0.24).toFixed(2);
      const t2 = (s * 0.12).toFixed(2);
      body += `<rect x="0" y="0" width="${t1}" height="${s}" fill="${p}" fill-opacity="0.55"/><rect x="0" y="0" width="${s}" height="${t1}" fill="${p}" fill-opacity="0.55"/><rect x="${h}" y="0" width="${t2}" height="${s}" fill="${p}" fill-opacity="0.45"/><rect x="0" y="${h}" width="${s}" height="${t2}" fill="${p}" fill-opacity="0.45"/>`;
      break;
    }
    case 'honeycomb': {
      const sw = (s * 0.1).toFixed(2);
      const pts = `M${q},0 L${q3},0 L${s},${h} L${q3},${s} L${q},${s} L0,${h} Z`;
      body += `<path d="${pts}" fill="none" stroke="${p}" stroke-width="${sw}"/>`;
      break;
    }
  }

  return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s}" height="${s}" shape-rendering="geometricPrecision">${body}</pattern>`;
}

const COLOR_ATTR_RE = /\b(fill|stroke|stop-color)\s*=\s*(["'])([^"']+)\2/gi;
const STYLE_ATTR_RE = /\bstyle\s*=\s*(["'])([^"']*)\1/gi;
const STYLE_PROP_RE = /\b(fill|stroke|stop-color)\s*:\s*([^;]+)/gi;
const VIEWBOX_RE = /viewBox\s*=\s*["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)\s*["']/i;

function collectColorsFromMarkup(markup: string): Map<string, number> {
  const counts = new Map<string, number>();
  const bump = (raw: string) => {
    const hex = normalizeToHex6(raw);
    if (!hex) return;
    counts.set(hex, (counts.get(hex) ?? 0) + 1);
  };

  let match: RegExpExecArray | null;
  COLOR_ATTR_RE.lastIndex = 0;
  while ((match = COLOR_ATTR_RE.exec(markup)) !== null) {
    bump(match[3]);
  }

  STYLE_ATTR_RE.lastIndex = 0;
  while ((match = STYLE_ATTR_RE.exec(markup)) !== null) {
    const styleBody = match[2];
    let propMatch: RegExpExecArray | null;
    STYLE_PROP_RE.lastIndex = 0;
    while ((propMatch = STYLE_PROP_RE.exec(styleBody)) !== null) {
      bump(propMatch[2]);
    }
  }
  return counts;
}

/**
 * Extract unique solid colors from an SVG markup string, ordered most-used first.
 */
export function extractColorsFromSvgMarkup(markup: string, maxColors = 24): string[] {
  const counts = collectColorsFromMarkup(markup);
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxColors)
    .map(([hex]) => hex);
}

/**
 * Rewrite fill, stroke, and stop-color values in a single pass so swapping
 * colors never clobbers itself. Supports solid hex strings, gradients, and patterns.
 */
export function applyColorOverridesToSvgMarkup(
  markup: string,
  overrides?: Record<string, ColorOverrideValue>,
  idPrefix = 'sc-ov',
): string {
  if (!overrides) return markup;
  const entries = Object.entries(overrides).filter(([, v]) => Boolean(v));
  if (entries.length === 0) return markup;

  const vbMatch = markup.match(VIEWBOX_RE);
  const viewBoxSize = vbMatch ? Math.max(Number(vbMatch[1]), Number(vbMatch[2])) : 72;

  const solidLookup = new Map<string, string>();
  const paintLookup = new Map<string, { url: string; fallback: string }>();
  const defs: string[] = [];
  let defIdx = 0;

  for (const [orig, next] of entries) {
    const origNorm = normalizeToHex6(orig);
    if (!origNorm) continue;

    if (typeof next === 'string') {
      const nextNorm = normalizeToHex6(next);
      if (nextNorm && nextNorm !== origNorm) {
        solidLookup.set(origNorm, nextNorm);
      }
    } else if (next.kind === 'solid') {
      const nextNorm = normalizeToHex6(next.color);
      if (nextNorm && nextNorm !== origNorm) {
        solidLookup.set(origNorm, nextNorm);
      }
    } else {
      const defId = `${idPrefix}-${defIdx++}`;
      const defMarkup = buildSvgPaintDefMarkup(defId, next, viewBoxSize);
      if (defMarkup) {
        defs.push(defMarkup);
        paintLookup.set(origNorm, {
          url: `url(#${defId})`,
          fallback: next.kind === 'gradient' ? next.from : next.baseColor,
        });
      }
    }
  }

  if (solidLookup.size === 0 && paintLookup.size === 0) return markup;

  const mapValue = (prop: string, raw: string): string => {
    const hex = normalizeToHex6(raw);
    if (!hex) return raw;
    const paint = paintLookup.get(hex);
    if (paint) {
      return prop.toLowerCase() === 'stop-color' ? paint.fallback : paint.url;
    }
    const replacement = solidLookup.get(hex);
    if (!replacement) return raw;
    const alpha = raw.trim().match(HEX_ALPHA_RE);
    if (alpha) return `${replacement}${alpha[2].toUpperCase()}`;
    return replacement;
  };

  let result = markup.replace(
    COLOR_ATTR_RE,
    (_full, attr: string, quote: string, val: string) => {
      return `${attr}=${quote}${mapValue(attr, val)}${quote}`;
    },
  );

  result = result.replace(
    STYLE_ATTR_RE,
    (_full, quote: string, body: string) => {
      const updatedBody = body.replace(
        STYLE_PROP_RE,
        (_pf, prop: string, val: string) => `${prop}:${mapValue(prop, val)}`,
      );
      return `style=${quote}${updatedBody}${quote}`;
    },
  );

  if (defs.length > 0) {
    const defsBlock = `<defs>${defs.join('')}</defs>`;
    const openSvgEnd = result.indexOf('>');
    if (openSvgEnd !== -1) {
      result = `${result.slice(0, openSvgEnd + 1)}${defsBlock}${result.slice(openSvgEnd + 1)}`;
    }
  }

  return result;
}

const scenePaletteCache = new Map<string, string[]>();

/**
 * Render a registered scene background to static SVG markup with the given uid.
 */
export function getSceneSvgMarkup(sceneId: string, uid: string): string | null {
  const scene = BACKGROUND_SCENE_MAP[sceneId];
  if (!scene) return null;
  try {
    return renderToStaticMarkup(scene.render(uid));
  } catch {
    return null;
  }
}

/**
 * Cached list of unique editable colors in a background scene.
 */
export function getSceneColors(sceneId: string): string[] {
  const cached = scenePaletteCache.get(sceneId);
  if (cached) return cached;
  const markup = getSceneSvgMarkup(sceneId, 'pal');
  if (!markup) return [];
  const colors = extractColorsFromSvgMarkup(markup, 24);
  scenePaletteCache.set(sceneId, colors);
  return colors;
}

export function hasActiveColorOverrides(
  overrides?: Record<string, ColorOverrideValue>,
): boolean {
  if (!overrides) return false;
  return Object.entries(overrides).some(([orig, next]) => {
    const o = normalizeToHex6(orig);
    if (!o) return false;
    if (isFillPaintObject(next)) {
      if (next.kind === 'gradient' || next.kind === 'pattern') return true;
      const n = normalizeToHex6(next.color);
      return Boolean(n && n !== o);
    }
    const n = normalizeToHex6(next);
    return Boolean(n && n !== o);
  });
}

export function serializeColorOverrides(
  overrides?: Record<string, ColorOverrideValue>,
): string {
  if (!overrides) return '';
  return Object.keys(overrides)
    .sort()
    .map((k) => {
      const v = overrides[k];
      if (!v) return '';
      if (typeof v === 'string') return `${k}=${v}`;
      if (v.kind === 'solid') return `${k}=s:${v.color}`;
      if (v.kind === 'gradient') return `${k}=g:${v.from}:${v.to}:${v.angle}`;
      return `${k}=p:${v.pattern}:${v.baseColor}:${v.patternColor}:${v.scale}`;
    })
    .filter(Boolean)
    .join('|');
}

const WACKY_COLOR_POOL: string[] = [
  '#EF4444', '#F43F5E', '#FB7185', '#EC4899', '#D946EF', '#A855F7',
  '#7C3AED', '#6366F1', '#3B82F6', '#0EA5E9', '#06B6D4', '#22D3EE',
  '#14B8A6', '#10B981', '#22C55E', '#84CC16', '#A3E635', '#FACC15',
  '#FBBF24', '#F59E0B', '#F97316', '#EA580C', '#FF6B6B', '#4ECDC4',
  '#FFE66D', '#FF9F1C', '#2EC4B6', '#38BDF8', '#C084FC', '#FDE047',
  '#1E293B', '#FEF3C7',
];

const PATTERN_LIST: PatternKind[] = [
  'polka-dots',
  'checkerboard',
  'stripes-v',
  'stripes-h',
  'stripes-diag',
  'zigzag',
  'stars',
  'hearts',
  'plaid',
  'honeycomb',
];

function randomBrightHex(): string {
  const h = Math.floor(Math.random() * 360);
  const s = 68 + Math.floor(Math.random() * 28);
  const l = 38 + Math.floor(Math.random() * 34);
  const c = (1 - Math.abs((2 * l) / 100 - 1)) * (s / 100);
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l / 100 - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Generate a fun, wacky, high-contrast random solid color mapping for every unique
 * original SVG hex color while keeping distinct slots readable.
 */
export function generateRandomColorOverrides(colors: string[]): Record<string, string> {
  const pool = [...WACKY_COLOR_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const used = new Set<string>();
  const overrides: Record<string, string> = {};
  let poolIdx = 0;

  for (const raw of colors) {
    const orig = normalizeToHex6(raw);
    if (!orig || orig in overrides) continue;

    let pick: string | null = null;
    while (poolIdx < pool.length) {
      const candidate = pool[poolIdx++];
      if (candidate !== orig && !used.has(candidate)) {
        pick = candidate;
        break;
      }
    }
    if (!pick) {
      for (let tries = 0; tries < 10; tries++) {
        const candidate = randomBrightHex();
        if (candidate !== orig && !used.has(candidate)) {
          pick = candidate;
          break;
        }
      }
    }
    const finalHex = pick ?? randomBrightHex();
    used.add(finalHex);
    overrides[orig] = finalHex;
  }

  return overrides;
}

function hexRelativeLuminance(hex: string): number {
  const norm = normalizeToHex6(hex);
  if (!norm) return 0.5;
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/**
 * Pick a single random vibrant hex color, excluding any specified colors.
 */
export function pickRandomHex(exclude: string[] = []): string {
  const blocked = new Set(
    exclude.map((c) => normalizeToHex6(c)).filter((c): c is string => Boolean(c)),
  );
  const candidates = WACKY_COLOR_POOL.filter((c) => !blocked.has(c.toUpperCase()));
  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)].toUpperCase();
  }
  for (let i = 0; i < 10; i++) {
    const pick = randomBrightHex();
    if (!blocked.has(pick)) return pick;
  }
  return randomBrightHex();
}

/**
 * Pick two distinct, high-contrast random hex colors (great for fill + outline/border or gradients).
 */
export function pickRandomColorPair(
  exclude: string[] = [],
): { primary: string; secondary: string } {
  const primary = pickRandomHex(exclude);
  const pLum = hexRelativeLuminance(primary);
  const blocked = new Set([
    ...exclude.map((c) => normalizeToHex6(c)).filter((c): c is string => Boolean(c)),
    primary,
  ]);
  const highContrast = WACKY_COLOR_POOL.filter((c) => {
    const norm = c.toUpperCase();
    if (blocked.has(norm)) return false;
    return Math.abs(hexRelativeLuminance(norm) - pLum) >= 0.28;
  });
  const secondary =
    highContrast.length > 0
      ? highContrast[Math.floor(Math.random() * highContrast.length)].toUpperCase()
      : pickRandomHex([...exclude, primary]);
  return { primary, secondary };
}

/**
 * Pick a fun random bubble fill, bold contrasting border, and legible text color.
 */
export function pickRandomDialogueColors(): {
  fillColor: string;
  strokeColor: string;
  textColor: string;
} {
  const { primary: fillColor, secondary: strokeColor } = pickRandomColorPair();
  const lum = hexRelativeLuminance(fillColor);
  const textColor = lum > 0.45 ? '#111827' : '#FFFDF8';
  return { fillColor, strokeColor, textColor };
}

/**
 * Generate a fun random FillPaint (solid, gradient, or pattern).
 */
export function pickRandomFillPaint(
  mode: 'any' | 'solid' | 'gradient' | 'pattern' = 'any',
): FillPaint {
  const chosen =
    mode === 'any'
      ? (['pattern', 'pattern', 'gradient', 'solid'] as const)[Math.floor(Math.random() * 4)]
      : mode;

  if (chosen === 'solid') {
    return { kind: 'solid', color: pickRandomHex() };
  }
  const pair = pickRandomColorPair();
  if (chosen === 'gradient') {
    const angles = [0, 45, 90, 135, 180, 225, 270, 315];
    return {
      kind: 'gradient',
      from: pair.primary,
      to: pair.secondary,
      angle: angles[Math.floor(Math.random() * angles.length)],
    };
  }
  return {
    kind: 'pattern',
    pattern: PATTERN_LIST[Math.floor(Math.random() * PATTERN_LIST.length)],
    baseColor: pair.primary,
    patternColor: pair.secondary,
    scale: 1 + Math.floor(Math.random() * 3),
  };
}

/**
 * Generate fun pattern & gradient overrides across every color slot of a sticker!
 */
export function generateRandomPatternOverrides(
  colors: string[],
): Record<string, ColorOverrideValue> {
  const overrides: Record<string, ColorOverrideValue> = {};
  for (const raw of colors) {
    const orig = normalizeToHex6(raw);
    if (!orig || orig in overrides) continue;
    // Keep pure black outlines crisp so sticker shapes stay readable
    if (orig === '#000000' || orig === '#1E293B' || orig === '#231F20') {
      overrides[orig] = orig;
      continue;
    }
    overrides[orig] = pickRandomFillPaint(Math.random() < 0.7 ? 'pattern' : 'gradient');
  }
  return overrides;
}
