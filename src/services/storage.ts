import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { CustomAsset, StoryBook, StudioTheme } from '../types/storybook';
import { SAMPLE_BOOKS } from '../data/sampleBooks';

interface StoryCraftDB extends DBSchema {
  books: {
    key: string;
    value: StoryBook;
  };
  customAssets: {
    key: string;
    value: CustomAsset;
  };
}

const DB_NAME = 'storycraft-studio-v1';
const DB_VERSION = 1;
const SEEDED_KEY = 'storycraft_seeded_v1';
const THEME_KEY = 'storycraft_theme_v1';
const RECENT_STICKERS_KEY = 'storycraft_recent_stickers_v1';

let dbPromise: Promise<IDBPDatabase<StoryCraftDB>> | null = null;

function getDb(): Promise<IDBPDatabase<StoryCraftDB>> {
  if (!dbPromise) {
    dbPromise = openDB<StoryCraftDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('books')) {
          db.createObjectStore('books', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('customAssets')) {
          db.createObjectStore('customAssets', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function loadBooks(): Promise<StoryBook[]> {
  const db = await getDb();
  const seeded = localStorage.getItem(SEEDED_KEY);
  let books = await db.getAll('books');

  if (!seeded && books.length === 0) {
    const tx = db.transaction('books', 'readwrite');
    for (const book of SAMPLE_BOOKS) {
      await tx.store.put(book);
    }
    await tx.done;
    localStorage.setItem(SEEDED_KEY, 'true');
    books = [...SAMPLE_BOOKS];
  } else if (!seeded) {
    localStorage.setItem(SEEDED_KEY, 'true');
  }

  return books.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveBook(book: StoryBook): Promise<void> {
  const db = await getDb();
  await db.put('books', book);
}

export async function deleteBook(bookId: string): Promise<void> {
  const db = await getDb();
  await db.delete('books', bookId);
}

export async function loadCustomAssets(): Promise<CustomAsset[]> {
  const db = await getDb();
  const assets = await db.getAll('customAssets');
  return assets.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveCustomAsset(asset: CustomAsset): Promise<void> {
  const db = await getDb();
  await db.put('customAssets', asset);
}

export async function deleteCustomAsset(assetId: string): Promise<void> {
  const db = await getDb();
  await db.delete('customAssets', assetId);
}

export function compressImageFile(file: File, maxDim = 900): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      // Keep SVG data URLs crisp and uncompressed
      if (file.type === 'image/svg+xml' || dataUrl.startsWith('data:image/svg')) {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const { width, height } = img;
        if (width <= maxDim && height <= maxDim) {
          resolve(dataUrl);
          return;
        }
        const scale = maxDim / Math.max(width, height);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const mime = file.type === 'image/png' || file.type === 'image/webp' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, 0.85));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function getStudioTheme(): StudioTheme {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'warm' || saved === 'dark' || saved === 'playful') {
    return saved;
  }
  return 'warm';
}

export function setStudioTheme(theme: StudioTheme): void {
  localStorage.setItem(THEME_KEY, theme);
  document.documentElement.setAttribute('data-theme', theme);
}

export function getRecentStickerIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_STICKERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
}

export function recordRecentSticker(id: string): string[] {
  const prev = getRecentStickerIds().filter((x) => x !== id);
  const next = [id, ...prev].slice(0, 8);
  try {
    localStorage.setItem(RECENT_STICKERS_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}
