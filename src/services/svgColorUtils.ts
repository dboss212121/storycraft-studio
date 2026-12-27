import { renderToStaticMarkup } from 'react-dom/server';
import { BACKGROUND_SCENE_MAP } from '../data/backgroundsCatalog';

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

const COLOR_ATTR_RE = /\b(fill|stroke|stop-color)\s*=\s*(["'])([^"']+)\2/gi;
const STYLE_ATTR_RE = /\bstyle\s*=\s*(["'])([^"']*)\1/gi;
const STYLE_PROP_RE = /\b(fill|stroke|stop-color)\s*:\s*([^;]+)/gi;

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
 * colors (e.g. red -> blue and blue -> red) never clobbers itself.
 */
export function applyColorOverridesToSvgMarkup(
  markup: string,
  overrides?: Record<string, string>,
): string {
  if (!overrides) return markup;
  const entries = Object.entries(overrides).filter(([, v]) => Boolean(v));
  if (entries.length === 0) return markup;

  const lookup = new Map<string, string>();
  for (const [orig, next] of entries) {
    const origNorm = normalizeToHex6(orig);
    const nextNorm = normalizeToHex6(next);
    if (origNorm && nextNorm && origNorm !== nextNorm) {
      lookup.set(origNorm, nextNorm);
    }
  }
  if (lookup.size === 0) return markup;

  const mapValue = (raw: string): string => {
    const hex = normalizeToHex6(raw);
    if (!hex) return raw;
    const replacement = lookup.get(hex);
    if (!replacement) return raw;
    // Preserve 8-digit hex alpha suffix if present
    const alpha = raw.trim().match(HEX_ALPHA_RE);
    if (alpha) return `${replacement}${alpha[2].toUpperCase()}`;
    return replacement;
  };

  let result = markup.replace(
    COLOR_ATTR_RE,
    (_full, attr: string, quote: string, val: string) => {
      return `${attr}=${quote}${mapValue(val)}${quote}`;
    },
  );

  result = result.replace(
    STYLE_ATTR_RE,
    (_full, quote: string, body: string) => {
      const updatedBody = body.replace(
        STYLE_PROP_RE,
        (_pf, prop: string, val: string) => `${prop}:${mapValue(val)}`,
      );
      return `style=${quote}${updatedBody}${quote}`;
    },
  );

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

export function hasActiveColorOverrides(overrides?: Record<string, string>): boolean {
  if (!overrides) return false;
  return Object.entries(overrides).some(([orig, next]) => {
    const o = normalizeToHex6(orig);
    const n = normalizeToHex6(next);
    return Boolean(o && n && o !== n);
  });
}

const WACKY_COLOR_POOL: string[] = [
  '#EF4444', '#F43F5E', '#FB7185', '#EC4899', '#D946EF', '#A855F7',
  '#7C3AED', '#6366F1', '#3B82F6', '#0EA5E9', '#06B6D4', '#22D3EE',
  '#14B8A6', '#10B981', '#22C55E', '#84CC16', '#A3E635', '#FACC15',
  '#FBBF24', '#F59E0B', '#F97316', '#EA580C', '#FF6B6B', '#4ECDC4',
  '#FFE66D', '#FF9F1C', '#2EC4B6', '#38BDF8', '#C084FC', '#FDE047',
  '#1E293B', '#FEF3C7',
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
 * Generate a fun, wacky, high-contrast random color mapping for every unique
 * original SVG hex color while keeping distinct slots readable.
 */
export function generateRandomColorOverrides(colors: string[]): Record<string, string> {
  const pool = [...WACKY_COLOR_POOL];
  // Fisher-Yates shuffle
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
