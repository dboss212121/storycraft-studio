import type { BookType, ComicPanelLayout } from '../types/storybook';

export interface BookTypeConfig {
  id: BookType;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
  aspectRatio: string;
  aspectNumeric: number;
  narrationFont: string;
  narrationSizeClass: 'normal' | 'large' | 'compact';
  narrationStyle: 'classic' | 'read-along' | 'visual-novel' | 'comic' | 'retro-rpg';
  defaultBgId: string;
  accentHex: string;
  features: string[];
}

export const BOOK_TYPES: Record<BookType, BookTypeConfig> = {
  'picture-book': {
    id: 'picture-book',
    label: 'Picture Book',
    shortLabel: 'Picture',
    tagline: 'Classic illustrated story',
    description:
      'Full 4:3 art canvas with warm serif narration nestled cleanly below each page.',
    aspectRatio: '4 / 3',
    aspectNumeric: 4 / 3,
    narrationFont: "'Literata', Georgia, serif",
    narrationSizeClass: 'normal',
    narrationStyle: 'classic',
    defaultBgId: 'sunny-meadow',
    accentHex: '#C9562F',
    features: ['4:3 full-bleed art', 'Serif story text', 'Classic storybook feel'],
  },
  'read-along': {
    id: 'read-along',
    label: "Children's Read-Along",
    shortLabel: 'Read-Along',
    tagline: 'Big text + read-aloud',
    description:
      'Large, friendly rounded typography designed for early readers with live Read-Aloud word highlighting.',
    aspectRatio: '4 / 3',
    aspectNumeric: 4 / 3,
    narrationFont: "'Nunito', system-ui, sans-serif",
    narrationSizeClass: 'large',
    narrationStyle: 'read-along',
    defaultBgId: 'rainbow-hills',
    accentHex: '#3A7D5C',
    features: ['Extra-large rounded text', 'Read-Aloud highlight', 'Kid-friendly pacing'],
  },
  'visual-novel': {
    id: 'visual-novel',
    label: 'Visual Novel',
    shortLabel: 'Visual Novel',
    tagline: 'Widescreen character scenes',
    description:
      '16:9 widescreen framing with character speaker nameplates and translucent dialogue overlay in Reader mode.',
    aspectRatio: '16 / 9',
    aspectNumeric: 16 / 9,
    narrationFont: "'Plus Jakarta Sans', system-ui, sans-serif",
    narrationSizeClass: 'normal',
    narrationStyle: 'visual-novel',
    defaultBgId: 'starry-night',
    accentHex: '#2C7DA0',
    features: ['16:9 widescreen stage', 'Speaker nameplate', 'Overlay dialogue box'],
  },
  'comic-book': {
    id: 'comic-book',
    label: 'Comic Book',
    shortLabel: 'Comic',
    tagline: 'Multi-panel action layouts',
    description:
      'Switchable multi-panel grids with crisp ink gutters, per-panel backgrounds, speech bubbles, and bold comic captions.',
    aspectRatio: '4 / 4.2',
    aspectNumeric: 4 / 4.2,
    narrationFont: "'Fredoka', system-ui, sans-serif",
    narrationSizeClass: 'compact',
    narrationStyle: 'comic',
    defaultBgId: 'comic-burst',
    accentHex: '#D97706',
    features: ['Multi-panel grids', 'Per-panel backgrounds', 'Bold comic captions'],
  },
  'retro-rpg': {
    id: 'retro-rpg',
    label: 'Retro 8-Bit RPG',
    shortLabel: '8-Bit RPG',
    tagline: 'Pixel sprites & quest dialogue',
    description:
      'Classic 8-bit & 16-bit pixel art storybook with recolorable retro sprites, pixel worlds, and an authentic RPG dialogue box.',
    aspectRatio: '4 / 3',
    aspectNumeric: 4 / 3,
    narrationFont: "'Silkscreen', 'Press Start 2P', monospace",
    narrationSizeClass: 'normal',
    narrationStyle: 'retro-rpg',
    defaultBgId: 'pixel-overworld',
    accentHex: '#2563EB',
    features: ['8-bit & 16-bit sprites', 'Classic RPG text box', 'Recolorable pixel worlds'],
  },
};

export const BOOK_TYPE_LIST: BookTypeConfig[] = [
  BOOK_TYPES['picture-book'],
  BOOK_TYPES['read-along'],
  BOOK_TYPES['visual-novel'],
  BOOK_TYPES['comic-book'],
  BOOK_TYPES['retro-rpg'],
];

export interface ComicPanelRect {
  index: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ComicLayoutDefinition {
  id: ComicPanelLayout;
  label: string;
  panels: ComicPanelRect[];
}

export const COMIC_PANEL_LAYOUTS: ComicLayoutDefinition[] = [
  {
    id: 'single',
    label: '1 Full',
    panels: [{ index: 0, x: 2, y: 2, w: 96, h: 96 }],
  },
  {
    id: 'split-h',
    label: '2 Stacked',
    panels: [
      { index: 0, x: 2, y: 2, w: 96, h: 46.5 },
      { index: 1, x: 2, y: 51.5, w: 96, h: 46.5 },
    ],
  },
  {
    id: 'split-v',
    label: '2 Side',
    panels: [
      { index: 0, x: 2, y: 2, w: 46.5, h: 96 },
      { index: 1, x: 51.5, y: 2, w: 46.5, h: 96 },
    ],
  },
  {
    id: 'three-strip',
    label: '3 Rows',
    panels: [
      { index: 0, x: 2, y: 2, w: 96, h: 30 },
      { index: 1, x: 2, y: 35, w: 96, h: 30 },
      { index: 2, x: 2, y: 68, w: 96, h: 30 },
    ],
  },
  {
    id: 'three-columns',
    label: '3 Side',
    panels: [
      { index: 0, x: 2, y: 2, w: 30, h: 96 },
      { index: 1, x: 35, y: 2, w: 30, h: 96 },
      { index: 2, x: 68, y: 2, w: 30, h: 96 },
    ],
  },
  {
    id: 'three-hero',
    label: 'Hero + 2',
    panels: [
      { index: 0, x: 2, y: 2, w: 96, h: 52 },
      { index: 1, x: 2, y: 57, w: 46.5, h: 41 },
      { index: 2, x: 51.5, y: 57, w: 46.5, h: 41 },
    ],
  },
  {
    id: 'three-hero-bottom',
    label: '2 + Hero',
    panels: [
      { index: 0, x: 2, y: 2, w: 46.5, h: 41 },
      { index: 1, x: 51.5, y: 2, w: 46.5, h: 41 },
      { index: 2, x: 2, y: 46, w: 96, h: 52 },
    ],
  },
  {
    id: 'four-grid',
    label: '4 Grid',
    panels: [
      { index: 0, x: 2, y: 2, w: 46.5, h: 46.5 },
      { index: 1, x: 51.5, y: 2, w: 46.5, h: 46.5 },
      { index: 2, x: 2, y: 51.5, w: 46.5, h: 46.5 },
      { index: 3, x: 51.5, y: 51.5, w: 46.5, h: 46.5 },
    ],
  },
];

export function getComicLayout(layout: ComicPanelLayout = 'single'): ComicLayoutDefinition {
  return COMIC_PANEL_LAYOUTS.find((l) => l.id === layout) ?? COMIC_PANEL_LAYOUTS[0];
}
