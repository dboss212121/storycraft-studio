import openmojiData from './openmojiCatalog.json';
import pixelData from './pixelCatalog.json';
import clothesData from './clothesCatalog.json';
import type { StickerCatalogEntry } from '../types/storybook';

const clothesEntries = clothesData as StickerCatalogEntry[];
const clothesVector = clothesEntries.filter((e) => e.style === 'vector');
const clothesPixel = clothesEntries.filter((e) => e.style === 'pixel');

export const VECTOR_STICKERS: StickerCatalogEntry[] = [
  ...clothesVector,
  ...(openmojiData as StickerCatalogEntry[]).map((entry) => ({
    ...entry,
    style: 'vector' as const,
  })),
];

export const PIXEL_STICKERS: StickerCatalogEntry[] = [
  ...clothesPixel,
  ...(pixelData as StickerCatalogEntry[]).map((entry) => ({
    ...entry,
    style: 'pixel' as const,
  })),
];

export const ALL_STICKERS: StickerCatalogEntry[] = [...PIXEL_STICKERS, ...VECTOR_STICKERS];
