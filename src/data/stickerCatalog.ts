import openmojiData from './openmojiCatalog.json';
import pixelData from './pixelCatalog.json';
import type { StickerCatalogEntry } from '../types/storybook';

export const VECTOR_STICKERS: StickerCatalogEntry[] = (openmojiData as StickerCatalogEntry[]).map(
  (entry) => ({
    ...entry,
    style: 'vector',
  }),
);

export const PIXEL_STICKERS: StickerCatalogEntry[] = (pixelData as StickerCatalogEntry[]).map(
  (entry) => ({
    ...entry,
    style: 'pixel',
  }),
);

export const ALL_STICKERS: StickerCatalogEntry[] = [...PIXEL_STICKERS, ...VECTOR_STICKERS];
