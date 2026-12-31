export type StudioTheme = 'warm' | 'dark' | 'playful';

export type BookType =
  | 'picture-book'
  | 'read-along'
  | 'visual-novel'
  | 'comic-book'
  | 'retro-rpg';

export type ComicPanelLayout =
  | 'single'
  | 'split-h'
  | 'split-v'
  | 'three-strip'
  | 'three-columns'
  | 'three-hero'
  | 'three-hero-bottom'
  | 'four-grid';

export type LayerBand = 'back' | 'mid' | 'front';

export type PageRole = 'front-cover' | 'story' | 'back-cover';

export type StickerCategory =
  | 'animals'
  | 'nature'
  | 'characters'
  | 'clothes'
  | 'vehicles'
  | 'buildings'
  | 'items'
  | 'arrows-shapes';

export type PatternKind =
  | 'polka-dots'
  | 'checkerboard'
  | 'stripes-v'
  | 'stripes-h'
  | 'stripes-diag'
  | 'zigzag'
  | 'stars'
  | 'hearts'
  | 'plaid'
  | 'honeycomb';

export type FillPaint =
  | { kind: 'solid'; color: string }
  | { kind: 'gradient'; from: string; to: string; angle: number }
  | {
      kind: 'pattern';
      pattern: PatternKind;
      baseColor: string;
      patternColor: string;
      /** Pattern size factor (1–5, default 2) */
      scale: number;
    };

export type ColorOverrideValue = string | FillPaint;

export interface StickerCatalogEntry {
  id: string;
  hexcode: string;
  name: string;
  category: StickerCategory;
  subcategory: string;
  tags: string[];
  style?: 'vector' | 'pixel';
  src: string;
}

/**
 * V2 Animation-Ready Track placeholder.
 * Every CanvasItem carries an `animations` array (empty in V1) so future
 * motion paths, fades, and bounces drop straight in without migrating books.
 */
export interface AnimationTrack {
  id: string;
  type: 'path' | 'fade-in' | 'fade-out' | 'bounce';
  durationMs: number;
  delayMs: number;
  easing?: 'linear' | 'ease-in' | 'ease-out' | 'ease-in-out';
  pathPoints?: Array<[number, number]>;
}

export interface CanvasItemBase {
  id: string;
  kind: 'sticker' | 'shape' | 'dialogue' | 'wordart' | 'drawing';
  /** Optional user-assigned friendly name shown in the right Inspector list */
  customLabel?: string;
  /** Optional group ID shared by objects grouped together */
  groupId?: string;
  /** Optional friendly name for the group */
  groupName?: string;
  /** Center X position as 0–100% of canvas width */
  x: number;
  /** Center Y position as 0–100% of canvas height */
  y: number;
  /** Width as % of canvas width */
  width: number;
  /** Height as % of canvas height */
  height: number;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  opacity: number;
  layerBand: LayerBand;
  zIndex: number;
  animations: AnimationTrack[];
}

export interface StickerItem extends CanvasItemBase {
  kind: 'sticker';
  src: string;
  name: string;
  assetId?: string;
  isCustomUpload?: boolean;
  /** Map of original uppercase SVG hex color -> replacement hex color or FillPaint (gradient/pattern) */
  colorOverrides?: Record<string, ColorOverrideValue>;
}

export type ShapeType =
  | 'rect'
  | 'rounded-rect'
  | 'ellipse'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'diamond'
  | 'hexagon'
  | 'cloud'
  | 'burst'
  | 'arrow-right'
  | 'arrow-double'
  | 'arrow-curved'
  | 'line'
  | 'line-arrow'
  | 'line-double-arrow';

export type StrokeStyle = 'solid' | 'dashed' | 'dotted';

export interface ShapeItem extends CanvasItemBase {
  kind: 'shape';
  shapeType: ShapeType;
  fillColor: string;
  fillPaint?: FillPaint;
  strokeColor: string;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  label?: string;
  labelColor?: string;
}

export type BubbleStyle =
  | 'speech'
  | 'thought'
  | 'shout'
  | 'whisper'
  | 'narration-box';

export type TailDirection =
  | 'bottom-left'
  | 'bottom-right'
  | 'top-left'
  | 'top-right'
  | 'left'
  | 'right'
  | 'none';

export interface DialogueItem extends CanvasItemBase {
  kind: 'dialogue';
  bubbleStyle: BubbleStyle;
  tailDirection: TailDirection;
  text: string;
  fontFamily: string;
  fontSize: number;
  textColor: string;
  fillColor: string;
  strokeColor: string;
}

export type WordArtPreset =
  | 'comic-pop'
  | 'rainbow-arc'
  | 'storybook-gold'
  | 'neon-glow'
  | 'woodblock'
  | 'chalk-banner'
  | 'bold-outline'
  | 'pixel-arcade';

export interface WordArtItem extends CanvasItemBase {
  kind: 'wordart';
  text: string;
  preset: WordArtPreset;
  fontFamily: string;
  fontSize: number;
  fillColor: string;
  strokeColor: string;
  curveAmount: number;
}

export type BrushStyle = 'marker' | 'crayon' | 'ink';

export interface DrawingItem extends CanvasItemBase {
  kind: 'drawing';
  /** Normalized 0–100 coordinates inside the item's own bounding box */
  points: Array<[number, number]>;
  closed: boolean;
  strokeColor: string;
  strokePaint?: FillPaint;
  strokeWidth: number;
  fillColor: string;
  fillPaint?: FillPaint;
  brushStyle: BrushStyle;
}

export type CanvasItem =
  | StickerItem
  | ShapeItem
  | DialogueItem
  | WordArtItem
  | DrawingItem;

export interface PageBackground {
  type: 'scene' | 'solid' | 'gradient' | 'image';
  sceneId?: string;
  color?: string;
  gradientFrom?: string;
  gradientTo?: string;
  gradientAngle?: number;
  imageDataUrl?: string;
  /** Map of original uppercase SVG hex color -> replacement hex color or FillPaint for scene backgrounds */
  colorOverrides?: Record<string, ColorOverrideValue>;
}

export interface CoverMeta {
  title: string;
  subtitle: string;
  author: string;
  textColor: string;
  position: 'top' | 'center' | 'bottom';
  showBadge: boolean;
}

export interface BackCoverMeta {
  blurb: string;
  authorCredit: string;
  showTheEndStamp: boolean;
  showBarcode: boolean;
  textColor: string;
}

export type PageFlowMode = 'continue' | 'choices' | 'ending';

export type EndingType = 'good' | 'spooky' | 'silly' | 'neutral';

export type ChoiceButtonStyle = 'primary' | 'brave' | 'danger' | 'mystery';

export type ChoiceButtonTheme =
  | 'storybook'
  | 'retro-rpg'
  | 'comic'
  | 'visual-novel'
  | 'modern';

export interface PageChoice {
  id: string;
  label: string;
  targetPageId: string | null;
  style?: ChoiceButtonStyle;
}

export interface StoryPage {
  id: string;
  role: PageRole;
  /** Optional short label used in Page Logic, Story Map, and 100-page filmstrip */
  pageTitle?: string;
  /** CYOA page flow behavior (ignored on linear books) */
  flowMode?: PageFlowMode;
  /** Explicit next page for continue mode (supports converging branches & jumps) */
  nextPageId?: string | null;
  /** Up to 4 branching choices when flowMode === 'choices' */
  choices?: PageChoice[];
  /** Ending mood badge when flowMode === 'ending' */
  endingType?: EndingType;
  /** Optional saved Story Map coordinates */
  mapPos?: { x: number; y: number };
  background: PageBackground;
  panelLayout?: ComicPanelLayout;
  panelBackgrounds?: Record<number, PageBackground>;
  foregroundId: string | null;
  foregroundOpacity: number;
  items: CanvasItem[];
  narration: string;
  speakerName?: string;
  coverMeta?: CoverMeta;
  backCoverMeta?: BackCoverMeta;
}

export interface StoryBook {
  id: string;
  title: string;
  author: string;
  bookType: BookType;
  /** Set at creation: true = Branching CYOA (up to 100 pages), false/undefined = Linear (up to 20 pages) */
  isCyoa?: boolean;
  /** Modifiable anytime regardless of bookType */
  choiceButtonTheme?: ChoiceButtonTheme;
  schemaVersion: 1;
  createdAt: string;
  updatedAt: string;
  pages: StoryPage[];
}

export interface CustomAsset {
  id: string;
  kind: 'sticker' | 'background';
  name: string;
  dataUrl: string;
  tags: string[];
  createdAt: string;
}

export interface DrawSettings {
  active: boolean;
  brushStyle: BrushStyle;
  strokeColor: string;
  strokePaint?: FillPaint;
  strokeWidth: number;
  fillColor: string;
  fillPaint?: FillPaint;
  autoClose: boolean;
}

export const MAX_PAGES = 20;
export const MAX_INTERIOR_PAGES = 18;
export const MAX_CYOA_PAGES = 100;
export const MAX_CYOA_INTERIOR_PAGES = 98;
export const MAX_CHOICES_PER_PAGE = 4;
export const MAX_ITEMS_PER_PAGE = 35;
