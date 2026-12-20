import {
  applyColorOverridesToSvgMarkup,
  extractColorsFromSvgMarkup,
  hasActiveColorOverrides,
} from './svgColorUtils';

/**
 * Single-request OpenMoji SVG bundle loader & cache.
 * Loads `/stickers/openmoji-bundle.json` once and resolves any OpenMoji
 * sticker path (`/stickers/openmoji/<HEX>.svg`) to an instant data URL,
 * optionally applying isolated per-sticker vector color overrides.
 */

type BundleMap = Record<string, string>;

let bundleMap: BundleMap | null = null;
const dataUrlCache = new Map<string, string>();
const paletteCache = new Map<string, string[]>();
let loadPromise: Promise<BundleMap> | null = null;
const listeners = new Set<() => void>();

export function ensureStickerBundleLoaded(): Promise<BundleMap> {
  if (bundleMap) return Promise.resolve(bundleMap);
  if (!loadPromise) {
    const bundleUrl = `${import.meta.env.BASE_URL}stickers/openmoji-bundle.json`;
    loadPromise = fetch(bundleUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<BundleMap>;
      })
      .then((data) => {
        bundleMap = data;
        listeners.forEach((cb) => cb());
        return data;
      })
      .catch(() => {
        bundleMap = {};
        listeners.forEach((cb) => cb());
        return {};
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
  return bundleMap !== null;
}

const OPENMOJI_PATH_RE = /\/stickers\/openmoji\/([^/?#]+)\.svg/i;

function getOpenMojiHex(src: string): string | null {
  const match = src.match(OPENMOJI_PATH_RE);
  return match ? match[1] : null;
}

function getRawMarkup(src: string): string | null {
  if (!bundleMap) return null;
  const hex = getOpenMojiHex(src);
  if (!hex) return null;
  return bundleMap[hex] ?? bundleMap[hex.toUpperCase()] ?? null;
}

/**
 * Extract unique editable colors from an OpenMoji sticker SVG.
 */
export function getStickerColors(src: string): string[] {
  const hex = getOpenMojiHex(src);
  if (!hex) return [];
  const cached = paletteCache.get(hex);
  if (cached) return cached;
  const raw = getRawMarkup(src);
  if (!raw) return [];
  const colors = extractColorsFromSvgMarkup(raw, 20);
  paletteCache.set(hex, colors);
  return colors;
}

export function resolveStickerSrc(
  src: string,
  colorOverrides?: Record<string, string>,
): string | null {
  if (!src) return null;
  if (src.startsWith('data:')) return src;

  const hex = getOpenMojiHex(src);
  if (!hex) return src;

  if (!bundleMap) return null;

  const hasOverrides = hasActiveColorOverrides(colorOverrides);
  const cacheKey = hasOverrides
    ? `${hex}::${Object.keys(colorOverrides!)
        .sort()
        .map((k) => `${k}=${colorOverrides![k]}`)
        .join('|')}`
    : hex;

  const cached = dataUrlCache.get(cacheKey);
  if (cached) return cached;

  const svgMarkup = bundleMap[hex] ?? bundleMap[hex.toUpperCase()];
  if (!svgMarkup) return `${import.meta.env.BASE_URL}stickers/openmoji/${hex}.svg`;

  const finalMarkup = hasOverrides
    ? applyColorOverridesToSvgMarkup(svgMarkup, colorOverrides)
    : svgMarkup;

  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(finalMarkup)}`;
  // Keep cache bounded when user drags color pickers continuously
  if (dataUrlCache.size > 2400) {
    dataUrlCache.clear();
  }
  dataUrlCache.set(cacheKey, dataUrl);
  return dataUrl;
}
