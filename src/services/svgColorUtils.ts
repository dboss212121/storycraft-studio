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
