import {
  applyColorOverridesToSvgMarkup,
  extractColorsFromSvgMarkup,
  hasActiveColorOverrides,
  serializeColorOverrides,
} from './svgColorUtils';
import type { ColorOverrideValue } from '../types/storybook';

/**
 * Single-request SVG bundle loader & cache for OpenMoji vector stickers,
 * Pixel Art sprites, and the dedicated Vector + Pixel Clothes pack.
 * Resolves any sticker path to an instant data URL, optionally applying isolated
 * per-sticker SVG solid, gradient, or pattern overrides.
 */

type BundleMap = Record<string, string>;

let openmojiBundle: BundleMap | null = null;
let pixelBundle: BundleMap | null = null;
let clothesBundle: BundleMap | null = null;
const dataUrlCache = new Map<string, string>();
const paletteCache = new Map<string, string[]>();
let loadPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

export function ensureStickerBundleLoaded(): Promise<void> {
  if (openmojiBundle && pixelBundle && clothesBundle) return Promise.resolve();
  if (!loadPromise) {
    const base = import.meta.env.BASE_URL;
    const fetchJson = (path: string): Promise<BundleMap> =>
      fetch(`${base}${path}`)
        .then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json() as Promise<BundleMap>;
        })
        .catch(() => ({}));

    loadPromise = Promise.all([
      fetchJson('stickers/openmoji-bundle.json'),
      fetchJson('stickers/pixel-bundle.json'),
      fetchJson('stickers/clothes-bundle.json'),
    ]).then(([om, px, cl]) => {
      openmojiBundle = om;
      pixelBundle = px;
      clothesBundle = cl;
      listeners.forEach((cb) => cb());
    });
  }
  return loadPromise;
}

export function subscribeStickerBundle(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function isStickerBundleReady(): boolean {
  return openmojiBundle !== null && pixelBundle !== null && clothesBundle !== null;
}

const OPENMOJI_PATH_RE = /\/stickers\/openmoji\/([^/?#]+)\.svg/i;
const PIXEL_PATH_RE = /\/stickers\/pixel\/([^/?#]+)\.svg/i;
const CLOTHES_PATH_RE = /\/stickers\/clothes\/([^/?#]+)\.svg/i;

function parseStickerRef(
  src: string,
): { kind: 'openmoji' | 'pixel' | 'clothes'; key: string } | null {
  const cl = src.match(CLOTHES_PATH_RE);
  if (cl) return { kind: 'clothes', key: cl[1] };
  const px = src.match(PIXEL_PATH_RE);
  if (px) return { kind: 'pixel', key: px[1] };
  const om = src.match(OPENMOJI_PATH_RE);
  if (om) return { kind: 'openmoji', key: om[1] };
  return null;
}

function getRawMarkup(ref: { kind: 'openmoji' | 'pixel' | 'clothes'; key: string }): string | null {
  if (ref.kind === 'clothes') {
    if (!clothesBundle) return null;
    return clothesBundle[ref.key] ?? clothesBundle[ref.key.toLowerCase()] ?? null;
  }
  if (ref.kind === 'pixel') {
    if (!pixelBundle) return null;
    return pixelBundle[ref.key] ?? pixelBundle[ref.key.toLowerCase()] ?? null;
  }
  if (!openmojiBundle) return null;
  return openmojiBundle[ref.key] ?? openmojiBundle[ref.key.toUpperCase()] ?? null;
}

/**
 * Extract unique editable colors from any built-in OpenMoji, Pixel, or Clothes sticker SVG.
 */
export function getStickerColors(src: string): string[] {
  const ref = parseStickerRef(src);
  if (!ref) return [];
  const cacheKey = `${ref.kind}:${ref.key}`;
  const cached = paletteCache.get(cacheKey);
  if (cached) return cached;
  const raw = getRawMarkup(ref);
  if (!raw) return [];
  const colors = extractColorsFromSvgMarkup(raw, 24);
  paletteCache.set(cacheKey, colors);
  return colors;
}

export function isPixelStickerSrc(src: string): boolean {
  return PIXEL_PATH_RE.test(src) || /\/stickers\/clothes\/clo-px-/i.test(src);
}

export function resolveStickerSrc(
  src: string,
  colorOverrides?: Record<string, ColorOverrideValue>,
): string | null {
  if (!src) return null;
  if (src.startsWith('data:')) return src;

  const ref = parseStickerRef(src);
  if (!ref) return src;

  if (ref.kind === 'clothes' && !clothesBundle) return null;
  if (ref.kind === 'pixel' && !pixelBundle) return null;
  if (ref.kind === 'openmoji' && !openmojiBundle) return null;

  const hasOverrides = hasActiveColorOverrides(colorOverrides);
  const baseKey = `${ref.kind}:${ref.key}`;
  const cacheKey = hasOverrides
    ? `${baseKey}::${serializeColorOverrides(colorOverrides)}`
    : baseKey;

  const cached = dataUrlCache.get(cacheKey);
  if (cached) return cached;

  const svgMarkup = getRawMarkup(ref);
  if (!svgMarkup) {
    return `${import.meta.env.BASE_URL}stickers/${ref.kind}/${ref.key}.svg`;
  }

  const finalMarkup = hasOverrides
    ? applyColorOverridesToSvgMarkup(svgMarkup, colorOverrides)
    : svgMarkup;

  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(finalMarkup)}`;
  if (dataUrlCache.size > 2400) {
    dataUrlCache.clear();
  }
  dataUrlCache.set(cacheKey, dataUrl);
  return dataUrl;
}
