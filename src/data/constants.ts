import type {
  BubbleStyle,
  PatternKind,
  ShapeType,
  StickerCategory,
  TailDirection,
  WordArtPreset,
} from '../types/storybook';

export const STICKER_CATEGORIES: Array<{ id: StickerCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'animals', label: 'Animals' },
  { id: 'nature', label: 'Nature' },
  { id: 'characters', label: 'Characters' },
  { id: 'clothes', label: 'Clothes' },
  { id: 'vehicles', label: 'Vehicles' },
  { id: 'buildings', label: 'Buildings' },
  { id: 'items', label: 'Items' },
  { id: 'arrows-shapes', label: 'Arrows & Shapes' },
];

export const QUICK_TAGS_BY_CATEGORY: Record<StickerCategory | 'all', string[]> = {
  all: ['dog', 'cat', 'bear', 'dino', 'forest', 'rocket', 'hat', 'firefighter', 'pirate', 'castle', 'food', 'star'],
  animals: ['dog', 'cat', 'bear', 'fox', 'dino', 'bird', 'ocean', 'farm', 'bug', 'dragon'],
  nature: ['tree', 'flower', 'sun', 'moon', 'rain', 'snow', 'rainbow', 'mountain', 'cloud', 'garden'],
  characters: ['wizard', 'fairy', 'robot', 'astronaut', 'superhero', 'ghost', 'pirate', 'royal', 'smile', 'family'],
  clothes: ['hat', 'firefighter', 'police', 'pirate', 'labcoat', 'cape', 'crown', 'glasses', 'boots', 'outfit'],
  vehicles: ['car', 'truck', 'train', 'airplane', 'rocket', 'boat', 'bicycle', 'emergency', 'bus', 'tractor'],
  buildings: ['house', 'castle', 'school', 'city', 'tent', 'lighthouse', 'bridge', 'camping', 'night', 'park'],
  items: ['food', 'fruit', 'cake', 'book', 'music', 'tool', 'party', 'sports', 'crown', 'treasure'],
  'arrows-shapes': ['arrow', 'heart', 'star', 'circle', 'square', 'sparkle', 'warning', 'sign', 'love', 'fire'],
};

export const PATTERN_DEFINITIONS: Array<{ id: PatternKind; label: string }> = [
  { id: 'polka-dots', label: 'Polka Dots' },
  { id: 'checkerboard', label: 'Checker' },
  { id: 'stripes-v', label: 'V-Stripes' },
  { id: 'stripes-h', label: 'H-Stripes' },
  { id: 'stripes-diag', label: 'Diagonal' },
  { id: 'zigzag', label: 'Zigzag' },
  { id: 'stars', label: 'Stars' },
  { id: 'hearts', label: 'Hearts' },
  { id: 'plaid', label: 'Plaid' },
  { id: 'honeycomb', label: 'Honeycomb' },
];

export const COLOR_SWATCHES = [
  '#231F20',
  '#FFFFFF',
  '#EF4444',
  '#F97316',
  '#F59E0B',
  '#FACC15',
  '#22C55E',
  '#10B981',
  '#06B6D4',
  '#3B82F6',
  '#6366F1',
  '#EC4899',
  '#92400E',
  '#C9562F',
  '#3A7D5C',
  '#FFF8EB',
];

export const STORY_FONTS: Array<{ id: string; label: string; css: string }> = [
  { id: 'fredoka', label: 'Fredoka (Playful)', css: "'Fredoka', system-ui, sans-serif" },
  { id: 'nunito', label: 'Nunito (Friendly)', css: "'Nunito', system-ui, sans-serif" },
  { id: 'literata', label: 'Literata (Storybook)', css: "'Literata', Georgia, serif" },
  { id: 'fraunces', label: 'Fraunces (Classic)', css: "'Fraunces', Georgia, serif" },
  { id: 'bangers', label: 'Bangers (Comic)', css: "'Bangers', Impact, sans-serif" },
  { id: 'marker', label: 'Permanent Marker', css: "'Permanent Marker', cursive" },
  { id: 'jakarta', label: 'Plus Jakarta Sans', css: "'Plus Jakarta Sans', system-ui, sans-serif" },
  { id: 'silkscreen', label: 'Silkscreen (8-Bit Pixel)', css: "'Silkscreen', 'Press Start 2P', monospace" },
  { id: 'press-start', label: 'Press Start 2P (Arcade)', css: "'Press Start 2P', 'Silkscreen', monospace" },
];

export interface ShapeDefinition {
  id: ShapeType;
  label: string;
  group: 'basic' | 'arrows' | 'lines';
  defaultW: number;
  defaultH: number;
  defaultFill: string;
  defaultStroke: string;
}

export const SHAPE_CATALOG: ShapeDefinition[] = [
  { id: 'rect', label: 'Rectangle', group: 'basic', defaultW: 26, defaultH: 18, defaultFill: '#FDE68A', defaultStroke: '#231F20' },
  { id: 'rounded-rect', label: 'Rounded', group: 'basic', defaultW: 26, defaultH: 18, defaultFill: '#BFDBFE', defaultStroke: '#1E3A8A' },
  { id: 'ellipse', label: 'Circle / Oval', group: 'basic', defaultW: 22, defaultH: 22, defaultFill: '#FBCFE8', defaultStroke: '#9D174D' },
  { id: 'triangle', label: 'Triangle', group: 'basic', defaultW: 22, defaultH: 22, defaultFill: '#BBF7D0', defaultStroke: '#14532D' },
  { id: 'star', label: 'Star', group: 'basic', defaultW: 22, defaultH: 22, defaultFill: '#FACC15', defaultStroke: '#B45309' },
  { id: 'heart', label: 'Heart', group: 'basic', defaultW: 20, defaultH: 20, defaultFill: '#F87171', defaultStroke: '#991B1B' },
  { id: 'diamond', label: 'Diamond', group: 'basic', defaultW: 20, defaultH: 22, defaultFill: '#99F6E4', defaultStroke: '#115E59' },
  { id: 'hexagon', label: 'Hexagon', group: 'basic', defaultW: 22, defaultH: 20, defaultFill: '#FED7AA', defaultStroke: '#9A3412' },
  { id: 'cloud', label: 'Cloud', group: 'basic', defaultW: 28, defaultH: 18, defaultFill: '#FFFFFF', defaultStroke: '#64748B' },
  { id: 'burst', label: 'Action Burst', group: 'basic', defaultW: 26, defaultH: 24, defaultFill: '#FDE047', defaultStroke: '#DC2626' },
  { id: 'arrow-right', label: 'Block Arrow', group: 'arrows', defaultW: 26, defaultH: 14, defaultFill: '#FB923C', defaultStroke: '#7C2D12' },
  { id: 'arrow-double', label: 'Double Arrow', group: 'arrows', defaultW: 30, defaultH: 14, defaultFill: '#60A5FA', defaultStroke: '#1E3A8A' },
  { id: 'arrow-curved', label: 'Curved Arrow', group: 'arrows', defaultW: 26, defaultH: 20, defaultFill: 'transparent', defaultStroke: '#C9562F' },
  { id: 'line', label: 'Line', group: 'lines', defaultW: 28, defaultH: 8, defaultFill: 'transparent', defaultStroke: '#231F20' },
  { id: 'line-arrow', label: 'Arrow Line', group: 'lines', defaultW: 28, defaultH: 10, defaultFill: 'transparent', defaultStroke: '#231F20' },
  { id: 'line-double-arrow', label: '2-Way Line', group: 'lines', defaultW: 28, defaultH: 10, defaultFill: 'transparent', defaultStroke: '#231F20' },
];

export const BUBBLE_STYLES: Array<{
  id: BubbleStyle;
  label: string;
  desc: string;
  defaultFill: string;
  defaultStroke: string;
  defaultText: string;
  defaultFont: string;
}> = [
  { id: 'speech', label: 'Speech Bubble', desc: 'Classic talking bubble', defaultFill: '#FFFFFF', defaultStroke: '#231F20', defaultText: '#1F2937', defaultFont: "'Fredoka', system-ui, sans-serif" },
  { id: 'thought', label: 'Thought Bubble', desc: 'Dreamy cloud thoughts', defaultFill: '#F8FAFC', defaultStroke: '#475569', defaultText: '#334155', defaultFont: "'Nunito', system-ui, sans-serif" },
  { id: 'shout', label: 'Shout / POW!', desc: 'Spiky comic yell', defaultFill: '#FEF08A', defaultStroke: '#DC2626', defaultText: '#7F1D1D', defaultFont: "'Bangers', Impact, sans-serif" },
  { id: 'whisper', label: 'Whisper', desc: 'Soft dashed voice', defaultFill: '#FFFFFF', defaultStroke: '#64748B', defaultText: '#475569', defaultFont: "'Literata', Georgia, serif" },
  { id: 'narration-box', label: 'Caption Box', desc: 'Crisp comic plaque', defaultFill: '#FEF3C7', defaultStroke: '#231F20', defaultText: '#231F20', defaultFont: "'Fredoka', system-ui, sans-serif" },
];

export const TAIL_DIRECTIONS: Array<{ id: TailDirection; label: string }> = [
  { id: 'bottom-left', label: 'Bottom Left' },
  { id: 'bottom-right', label: 'Bottom Right' },
  { id: 'top-left', label: 'Top Left' },
  { id: 'top-right', label: 'Top Right' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'none', label: 'None' },
];

export const WORDART_PRESETS: Array<{
  id: WordArtPreset;
  label: string;
  sampleText: string;
  fontFamily: string;
  fillColor: string;
  strokeColor: string;
  curveAmount: number;
}> = [
  { id: 'comic-pop', label: 'Comic Pop', sampleText: 'POW!', fontFamily: "'Bangers', Impact, sans-serif", fillColor: '#FACC15', strokeColor: '#111827', curveAmount: 0 },
  { id: 'rainbow-arc', label: 'Rainbow Arc', sampleText: 'MAGIC!', fontFamily: "'Fredoka', system-ui, sans-serif", fillColor: '#FF6B6B', strokeColor: '#FFFFFF', curveAmount: 26 },
  { id: 'storybook-gold', label: 'Storybook Gold', sampleText: 'Once Upon', fontFamily: "'Fraunces', Georgia, serif", fillColor: '#F59E0B', strokeColor: '#451A03', curveAmount: 0 },
  { id: 'neon-glow', label: 'Starlight Glow', sampleText: 'ZOOM!', fontFamily: "'Bangers', Impact, sans-serif", fillColor: '#38BDF8', strokeColor: '#0F172A', curveAmount: 0 },
  { id: 'woodblock', label: 'Woodblock', sampleText: 'SPLASH', fontFamily: "'Fredoka', system-ui, sans-serif", fillColor: '#10B981', strokeColor: '#064E3B', curveAmount: 0 },
  { id: 'chalk-banner', label: 'Chalk Ribbon', sampleText: 'CHAPTER 1', fontFamily: "'Permanent Marker', cursive", fillColor: '#FFFDF9', strokeColor: '#2A211B', curveAmount: 0 },
  { id: 'bold-outline', label: 'Bold Outline', sampleText: 'WHOA!', fontFamily: "'Fredoka', system-ui, sans-serif", fillColor: '#FB923C', strokeColor: '#FFFFFF', curveAmount: -14 },
  { id: 'pixel-arcade', label: '8-Bit Arcade', sampleText: 'LEVEL UP!', fontFamily: "'Press Start 2P', monospace", fillColor: '#FACC15', strokeColor: '#1E1B4B', curveAmount: 0 },
];
