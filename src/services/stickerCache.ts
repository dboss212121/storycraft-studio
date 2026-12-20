/**
 * Single-request OpenMoji SVG bundle loader & cache.
 * Loads `/stickers/openmoji-bundle.json` once and resolves any OpenMoji
 * sticker path (`/stickers/openmoji/<HEX>.svg`) to an instant data URL.
 * This eliminates hundreds of concurrent HTTP requests and prevents proxy
 * throttling/403 errors.
 */

type BundleMap = Record<string, string>;

let bundleMap: BundleMap | null = null;
const dataUrlCache = new Map<string, string>();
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

export function resolveStickerSrc(src: string): string | null {
  if (!src) return null;
  if (src.startsWith('data:')) return src;

  const match = src.match(OPENMOJI_PATH_RE);
  if (!match) return src;

  if (!bundleMap) return null;

  const hex = match[1];
  const cached = dataUrlCache.get(hex);
  if (cached) return cached;

  const svgMarkup = bundleMap[hex] ?? bundleMap[hex.toUpperCase()];
  if (!svgMarkup) return `${import.meta.env.BASE_URL}stickers/openmoji/${hex}.svg`;

  const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
  dataUrlCache.set(hex, dataUrl);
  return dataUrl;
}
