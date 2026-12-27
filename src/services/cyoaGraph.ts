import {
  MAX_CYOA_PAGES,
  MAX_PAGES,
  type BookType,
  type ChoiceButtonStyle,
  type ChoiceButtonTheme,
  type EndingType,
  type StoryBook,
  type StoryPage,
} from '../types/storybook';
import { getPageDisplayLabel } from '../components/PageRenderer';

export interface CyoaEdge {
  fromId: string;
  toId: string;
  kind: 'continue' | 'choice';
  choiceId?: string;
  label?: string;
  style?: ChoiceButtonStyle;
  isBackEdge?: boolean;
}

export interface CyoaGraphAnalysis {
  startPageId: string | null;
  depthMap: Map<string, number>;
  reachableIds: Set<string>;
  orphanPageIds: Set<string>;
  brokenChoicePageIds: Set<string>;
  incomingMap: Map<string, Array<{ fromId: string; label: string }>>;
  endingPageIds: string[];
  edges: CyoaEdge[];
}

export const CHOICE_BUTTON_THEMES: Array<{
  id: ChoiceButtonTheme;
  label: string;
  desc: string;
}> = [
  { id: 'storybook', label: 'Storybook', desc: 'Warm curved ribbons' },
  { id: 'retro-rpg', label: 'Retro RPG', desc: 'Crisp pixel menu box' },
  { id: 'comic', label: 'Comic', desc: 'Bold inked action cards' },
  { id: 'visual-novel', label: 'Visual Novel', desc: 'Sleek translucent bars' },
  { id: 'modern', label: 'Modern', desc: 'Clean rounded pills' },
];

export const ENDING_META: Record<EndingType, { label: string; emoji: string; color: string }> = {
  good: { label: 'Good Ending', emoji: '🏆', color: '#16A34A' },
  silly: { label: 'Silly Ending', emoji: '🎉', color: '#D97706' },
  spooky: { label: 'Spooky Ending', emoji: '👻', color: '#475569' },
  neutral: { label: 'Secret Ending', emoji: '🧭', color: '#2563EB' },
};

export function getMaxPagesForBook(book: Pick<StoryBook, 'isCyoa'>): number {
  return book.isCyoa ? MAX_CYOA_PAGES : MAX_PAGES;
}

export function getDefaultChoiceButtonTheme(bookType: BookType): ChoiceButtonTheme {
  if (bookType === 'retro-rpg') return 'retro-rpg';
  if (bookType === 'comic-book') return 'comic';
  if (bookType === 'visual-novel') return 'visual-novel';
  return 'storybook';
}

export function getEffectiveChoiceButtonTheme(book: StoryBook): ChoiceButtonTheme {
  return book.choiceButtonTheme ?? getDefaultChoiceButtonTheme(book.bookType);
}

export function getPageEffectiveTitle(pages: StoryPage[], index: number): string {
  const page = pages[index];
  if (!page) return 'Page';
  const custom = page.pageTitle?.trim();
  if (custom) return custom;
  return getPageDisplayLabel(pages, index);
}

export function getPageLabelWithTitle(pages: StoryPage[], pageId: string): string {
  const idx = pages.findIndex((p) => p.id === pageId);
  if (idx === -1) return 'Missing Page';
  const base = getPageDisplayLabel(pages, idx, { short: true });
  const custom = pages[idx].pageTitle?.trim();
  return custom ? `${base}: ${custom}` : base;
}

export function getEffectiveNextPageId(pages: StoryPage[], pageId: string): string | null {
  const idx = pages.findIndex((p) => p.id === pageId);
  if (idx === -1) return null;
  const page = pages[idx];
  const validIds = new Set(pages.map((p) => p.id));

  if (page.role === 'front-cover') {
    const firstStory = pages.find((p) => p.role === 'story');
    return firstStory?.id ?? pages[1]?.id ?? null;
  }
  if (page.role === 'back-cover') return null;

  const flow = page.flowMode ?? 'continue';
  if (flow === 'ending' || flow === 'choices') return null;

  if (page.nextPageId !== undefined) {
    if (page.nextPageId && validIds.has(page.nextPageId)) {
      return page.nextPageId;
    }
    return null;
  }

  // Default sequential fallthrough stops before back-cover
  const next = pages[idx + 1];
  if (!next || next.role === 'back-cover') return null;
  return next.id;
}

export function getOutgoingEdges(pages: StoryPage[]): CyoaEdge[] {
  const validIds = new Set(pages.map((p) => p.id));
  const edges: CyoaEdge[] = [];

  for (const page of pages) {
    if (page.role === 'back-cover') continue;
    if (page.role === 'front-cover') {
      const target = getEffectiveNextPageId(pages, page.id);
      if (target && validIds.has(target)) {
        edges.push({ fromId: page.id, toId: target, kind: 'continue', label: 'Start' });
      }
      continue;
    }

    const flow = page.flowMode ?? 'continue';
    if (flow === 'ending') continue;

    if (flow === 'choices') {
      for (const ch of page.choices ?? []) {
        if (ch.targetPageId && validIds.has(ch.targetPageId)) {
          edges.push({
            fromId: page.id,
            toId: ch.targetPageId,
            kind: 'choice',
            choiceId: ch.id,
            label: ch.label || 'Choice',
            style: ch.style ?? 'primary',
          });
        }
      }
      continue;
    }

    const nextId = getEffectiveNextPageId(pages, page.id);
    if (nextId && validIds.has(nextId)) {
      edges.push({ fromId: page.id, toId: nextId, kind: 'continue' });
    }
  }

  return edges;
}

export function analyzeCyoaGraph(pages: StoryPage[]): CyoaGraphAnalysis {
  const validIds = new Set(pages.map((p) => p.id));
  const startPage = pages[0] ?? null;
  const startPageId = startPage?.id ?? null;

  const edges = getOutgoingEdges(pages);
  const adj = new Map<string, CyoaEdge[]>();
  const incomingMap = new Map<string, Array<{ fromId: string; label: string }>>();

  for (const p of pages) {
    adj.set(p.id, []);
    incomingMap.set(p.id, []);
  }
  for (const e of edges) {
    adj.get(e.fromId)?.push(e);
    incomingMap.get(e.toId)?.push({
      fromId: e.fromId,
      label: e.kind === 'choice' ? e.label || 'Choice' : 'Continue',
    });
  }

  // Cycle-safe BFS from start page
  const depthMap = new Map<string, number>();
  const reachableIds = new Set<string>();
  if (startPageId) {
    const queue: Array<{ id: string; depth: number }> = [{ id: startPageId, depth: 0 }];
    depthMap.set(startPageId, 0);
    reachableIds.add(startPageId);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const e of adj.get(cur.id) ?? []) {
        if (!reachableIds.has(e.toId)) {
          reachableIds.add(e.toId);
          depthMap.set(e.toId, cur.depth + 1);
          queue.push({ id: e.toId, depth: cur.depth + 1 });
        }
      }
    }
  }

  // Mark back-edges (loops / jumps to earlier depth)
  for (const e of edges) {
    const fd = depthMap.get(e.fromId);
    const td = depthMap.get(e.toId);
    if (fd !== undefined && td !== undefined && td <= fd) {
      e.isBackEdge = true;
    }
  }

  const orphanPageIds = new Set<string>();
  const brokenChoicePageIds = new Set<string>();
  const endingPageIds: string[] = [];

  for (const p of pages) {
    if (p.role === 'story' && !reachableIds.has(p.id)) {
      orphanPageIds.add(p.id);
    }
    if (p.role === 'story' && p.flowMode === 'ending') {
      endingPageIds.push(p.id);
    }
    if (p.role === 'story' && p.flowMode === 'choices') {
      const chs = p.choices ?? [];
      if (chs.length === 0 || chs.some((c) => !c.targetPageId || !validIds.has(c.targetPageId))) {
        brokenChoicePageIds.add(p.id);
      }
    }
  }

  return {
    startPageId,
    depthMap,
    reachableIds,
    orphanPageIds,
    brokenChoicePageIds,
    incomingMap,
    endingPageIds,
    edges,
  };
}

export const MAP_CARD_W = 220;
export const MAP_CARD_H = 128;
const COL_GAP = 95;
const ROW_GAP = 42;
const MARGIN_X = 48;
const MARGIN_Y = 48;

export function computeAutoLayout(pages: StoryPage[]): Record<string, { x: number; y: number }> {
  const analysis = analyzeCyoaGraph(pages);
  const tiers = new Map<number, StoryPage[]>();
  const orphans: StoryPage[] = [];
  const backCovers: StoryPage[] = [];

  let maxDepth = 0;
  for (const p of pages) {
    if (p.role === 'back-cover') {
      backCovers.push(p);
      continue;
    }
    const d = analysis.depthMap.get(p.id);
    if (d === undefined) {
      orphans.push(p);
    } else {
      maxDepth = Math.max(maxDepth, d);
      const list = tiers.get(d) ?? [];
      list.push(p);
      tiers.set(d, list);
    }
  }

  const positions: Record<string, { x: number; y: number }> = {};

  // Center each depth column vertically relative to tallest column
  let maxRows = 1;
  tiers.forEach((list) => {
    if (list.length > maxRows) maxRows = list.length;
  });
  const totalHeight = maxRows * MAP_CARD_H + (maxRows - 1) * ROW_GAP;

  for (let d = 0; d <= maxDepth; d++) {
    const list = tiers.get(d) ?? [];
    if (list.length === 0) continue;
    const colH = list.length * MAP_CARD_H + (list.length - 1) * ROW_GAP;
    const startY = MARGIN_Y + Math.max(0, (totalHeight - colH) / 2);
    list.forEach((p, idx) => {
      positions[p.id] = {
        x: Math.round(MARGIN_X + d * (MAP_CARD_W + COL_GAP)),
        y: Math.round(startY + idx * (MAP_CARD_H + ROW_GAP)),
      };
    });
  }

  // Place back cover(s) neatly in the rightmost tier
  backCovers.forEach((p, idx) => {
    const col = maxDepth + 1;
    positions[p.id] = {
      x: Math.round(MARGIN_X + col * (MAP_CARD_W + COL_GAP)),
      y: Math.round(MARGIN_Y + Math.max(0, totalHeight / 2 - MAP_CARD_H / 2) + idx * (MAP_CARD_H + ROW_GAP)),
    };
  });

  // Place orphans in a dedicated bottom row so they're clearly visible to link up
  if (orphans.length > 0) {
    const orphanY = Math.round(MARGIN_Y + totalHeight + ROW_GAP * 2.2);
    orphans.forEach((p, idx) => {
      positions[p.id] = {
        x: Math.round(MARGIN_X + idx * (MAP_CARD_W + 40)),
        y: orphanY,
      };
    });
  }

  return positions;
}
