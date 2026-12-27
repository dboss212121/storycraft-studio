import { MAX_CYOA_PAGES, MAX_ITEMS_PER_PAGE, MAX_PAGES, type StoryBook } from '../types/storybook';

export function makeId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function slugifyFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'storybook'
  );
}

export function exportBookToJson(book: StoryBook): void {
  const payload = JSON.stringify(book, null, 2);
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugifyFilename(book.title)}.storybook.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importBookFromJson(
  file: File,
  existingIds: Set<string>,
): Promise<StoryBook> {
  const text = await file.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid storybook file structure.');
  }

  const candidate = parsed as Partial<StoryBook>;
  if (!candidate.title || !Array.isArray(candidate.pages) || candidate.pages.length < 2) {
    throw new Error('Storybook file must include a title and at least a Front and Back cover.');
  }

  const validTypes = new Set(['picture-book', 'read-along', 'visual-novel', 'comic-book', 'retro-rpg']);
  const bookType =
    candidate.bookType && validTypes.has(candidate.bookType)
      ? candidate.bookType
      : 'picture-book';

  const isCyoa = Boolean(candidate.isCyoa);
  const maxAllowed = isCyoa ? MAX_CYOA_PAGES : MAX_PAGES;

  const pages = candidate.pages.slice(0, maxAllowed).map((p, idx) => ({
    ...p,
    id: p.id || makeId(`page${idx}`),
    items: Array.isArray(p.items)
      ? p.items.slice(0, MAX_ITEMS_PER_PAGE).map((it) => ({
          ...it,
          animations: Array.isArray(it.animations) ? it.animations : [],
        }))
      : [],
    narration: typeof p.narration === 'string' ? p.narration : '',
    foregroundId: p.foregroundId ?? null,
    foregroundOpacity: typeof p.foregroundOpacity === 'number' ? p.foregroundOpacity : 1,
    background: p.background ?? { type: 'scene', sceneId: 'warm-paper' },
  }));

  const now = new Date().toISOString();
  const id = !candidate.id || existingIds.has(candidate.id) ? makeId('book') : candidate.id;

  return {
    id,
    title: String(candidate.title),
    author: typeof candidate.author === 'string' ? candidate.author : 'StoryCraft Author',
    bookType,
    ...(isCyoa ? { isCyoa: true } : {}),
    ...(candidate.choiceButtonTheme ? { choiceButtonTheme: candidate.choiceButtonTheme } : {}),
    schemaVersion: 1,
    createdAt: candidate.createdAt || now,
    updatedAt: now,
    pages,
  };
}
