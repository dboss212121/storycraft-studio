import { ALL_STICKERS as STICKER_CATALOG } from '../data/stickerCatalog';
import { BACKGROUND_SCENES } from '../data/backgroundsCatalog';
import { BOOK_TYPES } from '../data/bookTypes';
import { makeId } from './exportService';
import { computeAutoLayout, getDefaultChoiceButtonTheme } from './cyoaGraph';
import type {
  BookType,
  CanvasItem,
  ChoiceButtonTheme,
  ComicPanelLayout,
  StickerCatalogEntry,
  StickerCategory,
  StoryBook,
  StoryPage,
  WordArtPreset,
} from '../types/storybook';

export type StoryArcId =
  | 'adventure'
  | 'rescue'
  | 'celebration'
  | 'bedtime'
  | 'mystery'
  | 'silly';

export interface TypoFix {
  original: string;
  suggestion: string;
  kind: 'bookType' | 'scene' | 'sticker' | 'arc';
}

export interface StoryBlueprint {
  bookType: BookType;
  bookTypeAutoDetected: boolean;
  arc: StoryArcId;
  scenes: string[];
  foregroundId: string | null;
  hero: StickerCatalogEntry;
  sidekick: StickerCatalogEntry | null;
  props: StickerCatalogEntry[];
  matchedHero: boolean;
  matchedScene: boolean;
  matchedProp: boolean;
  title: string;
  author: string;
  interiorPages: number;
  isCyoa?: boolean;
  choiceButtonTheme?: ChoiceButtonTheme;
  /** Compact ~8-token blueprint string ready for a future 10-token AI router */
  compactCode: string;
}

export interface PromptAnalysis {
  rawPrompt: string;
  typoFixes: TypoFix[];
  blueprint: StoryBlueprint;
  missingHints: {
    needsHero: boolean;
    needsScene: boolean;
    needsProp: boolean;
  };
}

export const ARC_OPTIONS: Array<{ id: StoryArcId; label: string; emoji: string }> = [
  { id: 'adventure', label: 'Adventure', emoji: '🧭' },
  { id: 'rescue', label: 'Rescue', emoji: '🚨' },
  { id: 'celebration', label: 'Party / Picnic', emoji: '🎉' },
  { id: 'bedtime', label: 'Bedtime', emoji: '🌙' },
  { id: 'mystery', label: 'Mystery', emoji: '🔍' },
  { id: 'silly', label: 'Silly', emoji: '🤪' },
];

export const SAMPLE_PROMPTS: string[] = [
  'A comic book about a brave dinosaur and a robot flying a rocket to a castle',
  "A picture book about a fox and a rabbit having a birthday picnic in the forest",
  'A children read-along about a sleepy bear under the starry night moon',
  'A visual novel about a detective cat solving a mystery on a tropical beach',
  'A silly comic about a pirate penguin chasing pizza on a sailboat',
  'A rescue story with a fire engine and a puppy in the snowy mountains',
  'An 8-bit RPG quest with a horned knight and blue wizard exploring a dungeon for treasure',
  'A retro pixel adventure with a goblin and dragon at a lava volcano',
];

export const HERO_CHIPS = ['fox', 'dinosaur', 'dragon', 'cat', 'puppy', 'robot', 'astronaut', 'unicorn', 'wizard', 'penguin'];
export const SCENE_CHIPS = ['forest', 'space', 'beach', 'castle', 'city', 'snow', 'underwater', 'meadow', 'night', 'desert'];
export const PROP_CHIPS = ['rocket', 'castle', 'treasure', 'cake', 'sailboat', 'fire engine', 'bicycle', 'rainbow', 'guitar', 'pizza'];

/**
 * Common kid & fast-typing phonetic misspellings mapped to clean catalog terms.
 */
const COMMON_TYPO_MAP: Record<string, string> = {
  // Book types & arcs
  pixl: 'pixel',
  pixle: 'pixel',
  dungen: 'dungeon',
  dungon: 'dungeon',
  knite: 'knight',
  gobln: 'goblin',
  arcad: 'arcade',
  comik: 'comic',
  commic: 'comic',
  comix: 'comic',
  comick: 'comic',
  pictur: 'picture',
  picter: 'picture',
  picher: 'picture',
  novl: 'novel',
  novle: 'novel',
  visuel: 'visual',
  redalong: 'read-along',
  adventer: 'adventure',
  adventur: 'adventure',
  advanture: 'adventure',
  resque: 'rescue',
  rescu: 'rescue',
  reskue: 'rescue',
  mistery: 'mystery',
  mystry: 'mystery',
  mysterie: 'mystery',
  birtday: 'birthday',
  birhtday: 'birthday',
  berthday: 'birthday',
  piknic: 'picnic',
  picnik: 'picnic',
  partee: 'party',
  sily: 'silly',
  funy: 'funny',
  slepy: 'sleepy',
  bedtim: 'bedtime',
  // Animals & fantasy characters
  dinosor: 'dinosaur',
  dinasor: 'dinosaur',
  dinosour: 'dinosaur',
  dinasaur: 'dinosaur',
  dynosaur: 'dinosaur',
  dinozour: 'dinosaur',
  dragen: 'dragon',
  draggon: 'dragon',
  dragn: 'dragon',
  dragin: 'dragon',
  unicron: 'unicorn',
  unacorn: 'unicorn',
  unikorn: 'unicorn',
  astronot: 'astronaut',
  astronaught: 'astronaut',
  astronut: 'astronaut',
  astrnaut: 'astronaut',
  robit: 'robot',
  robott: 'robot',
  pirat: 'pirate',
  pyrate: 'pirate',
  piret: 'pirate',
  wizerd: 'wizard',
  wizzard: 'wizard',
  wisard: 'wizard',
  princes: 'princess',
  princcess: 'princess',
  prinses: 'princess',
  suprhero: 'superhero',
  superheroe: 'superhero',
  mermad: 'mermaid',
  mermaide: 'mermaid',
  gost: 'ghost',
  ghosst: 'ghost',
  elefant: 'elephant',
  eliphant: 'elephant',
  elephent: 'elephant',
  rabit: 'rabbit',
  rabbitt: 'rabbit',
  buni: 'bunny',
  pupy: 'puppy',
  puppie: 'puppy',
  kity: 'kitty',
  kiten: 'kitten',
  giraf: 'giraffe',
  girafe: 'giraffe',
  jraffe: 'giraffe',
  pengwin: 'penguin',
  pengin: 'penguin',
  pengun: 'penguin',
  monky: 'monkey',
  munkee: 'monkey',
  turtel: 'turtle',
  turtl: 'turtle',
  buterfly: 'butterfly',
  butterflie: 'butterfly',
  dolfin: 'dolphin',
  dolphen: 'dolphin',
  shurk: 'shark',
  whal: 'whale',
  wail: 'whale',
  foks: 'fox',
  frox: 'fox',
  bair: 'bear',
  baer: 'bear',
  lyon: 'lion',
  tigr: 'tiger',
  horce: 'horse',
  hors: 'horse',
  // Vehicles & buildings
  roket: 'rocket',
  rockit: 'rocket',
  rockett: 'rocket',
  rokket: 'rocket',
  caslte: 'castle',
  casle: 'castle',
  cassel: 'castle',
  castel: 'castle',
  castl: 'castle',
  firetruk: 'fire engine',
  firtruck: 'fire engine',
  truk: 'truck',
  airplne: 'airplane',
  airplan: 'airplane',
  arplane: 'airplane',
  helekopter: 'helicopter',
  helicpter: 'helicopter',
  helicoptor: 'helicopter',
  bycycle: 'bicycle',
  bicykle: 'bicycle',
  trane: 'train',
  trayne: 'train',
  sailbote: 'sailboat',
  bote: 'boat',
  submareen: 'submarine',
  howse: 'house',
  hous: 'house',
  skool: 'school',
  scool: 'school',
  lighthous: 'lighthouse',
  citty: 'city',
  sity: 'city',
  // Nature & scenes
  forrest: 'forest',
  forst: 'forest',
  beech: 'beach',
  bech: 'beach',
  spase: 'space',
  spaec: 'space',
  oshun: 'ocean',
  ocen: 'ocean',
  osean: 'ocean',
  muntain: 'mountain',
  mountin: 'mountain',
  mountan: 'mountain',
  snowie: 'snowy',
  medow: 'meadow',
  meddow: 'meadow',
  ranbow: 'rainbow',
  rainbo: 'rainbow',
  dezzert: 'desert',
  desrt: 'desert',
  jungl: 'jungle',
  jungel: 'jungle',
  undrwater: 'underwater',
  underwatter: 'underwater',
  autum: 'autumn',
  volkano: 'volcano',
  volcanno: 'volcano',
  // Items & general
  tresure: 'treasure',
  trezure: 'treasure',
  tresur: 'treasure',
  piza: 'pizza',
  pitsa: 'pizza',
  baloon: 'balloon',
  ballon: 'balloon',
  freind: 'friend',
  frend: 'friend',
  gittar: 'guitar',
  gitar: 'guitar',
  teleskop: 'telescope',
  compas: 'compass',
  umprella: 'umbrella',
  umbrela: 'umbrella',
  diomand: 'diamond',
  dimond: 'diamond',
  kake: 'cake',
  cooky: 'cookie',
  choklate: 'chocolate',
  chocolat: 'chocolate',
  swrd: 'sword',
  sheild: 'shield',
  krown: 'crown',
  magik: 'magic',
  majic: 'magic',
};

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'of', 'for', 'with',
  'by', 'from', 'into', 'onto', 'over', 'under', 'near', 'about', 'that', 'this',
  'who', 'what', 'when', 'where', 'how', 'is', 'are', 'was', 'were', 'be', 'been',
  'has', 'have', 'had', 'can', 'will', 'would', 'they', 'them', 'their', 'his',
  'her', 'our', 'my', 'your', 'its', 'it', 'we', 'me', 'you', 'i', 'go', 'goes',
  'going', 'went', 'find', 'finds', 'finding', 'get', 'gets', 'make', 'makes',
  'want', 'wants', 'story', 'book', 'tale', 'page', 'pages', 'very', 'little',
  'big', 'tiny', 'giant', 'brave', 'happy', 'cute', 'good', 'great', 'best', 'new',
  'old', 'all', 'some', 'one', 'two', 'three', 'four', 'five', 'six', 'seven',
  'eight', 'flying', 'chasing', 'solving', 'having', 'living', 'playing', 'looking',
  'trying', 'learning', 'save', 'saving', 'saves', 'ride', 'riding', 'fly', 'drive',
  'visit', 'visiting', 'children', 'childrens', 'kids', 'kid', 'read', 'along',
  'named', 'called', 'there', 'here', 'just', 'like', 'real', 'super', 'cool',
]);

const DARK_SCENES = new Set([
  'outer-space',
  'moon-surface',
  'starry-night',
  'night-city',
  'underwater-reef',
  'deep-sea-night',
]);

const SCENE_PROGRESSION: Record<string, string[]> = {
  'sunny-meadow': ['sunny-meadow', 'enchanted-forest', 'rainbow-hills', 'starry-night'],
  'enchanted-forest': ['enchanted-forest', 'sunny-meadow', 'autumn-woods', 'starry-night'],
  'starry-night': ['starry-night', 'cozy-bedroom', 'outer-space', 'starry-night'],
  'tropical-beach': ['tropical-beach', 'pirate-deck', 'underwater-reef', 'deep-sea-night'],
  'snowy-peaks': ['snowy-peaks', 'fluffy-sky', 'enchanted-forest', 'starry-night'],
  'desert-dunes': ['desert-dunes', 'sunny-meadow', 'deep-sea-night', 'starry-night'],
  'underwater-reef': ['underwater-reef', 'tropical-beach', 'pirate-deck', 'deep-sea-night'],
  'autumn-woods': ['autumn-woods', 'enchanted-forest', 'cozy-village', 'starry-night'],
  'rainbow-hills': ['rainbow-hills', 'sunny-meadow', 'candy-land', 'fluffy-sky'],
  'fluffy-sky': ['fluffy-sky', 'rainbow-hills', 'outer-space', 'deep-sea-night'],
  'cozy-village': ['cozy-village', 'park-playground', 'sunny-meadow', 'starry-night'],
  'city-skyline': ['city-skyline', 'park-playground', 'night-city', 'cozy-village'],
  'night-city': ['night-city', 'city-skyline', 'comic-cyan-burst', 'starry-night'],
  'castle-courtyard': ['castle-courtyard', 'enchanted-forest', 'sunny-meadow', 'starry-night'],
  'cozy-bedroom': ['cozy-bedroom', 'starry-night', 'rainbow-hills', 'sunny-meadow'],
  'classroom': ['classroom', 'park-playground', 'cozy-village', 'sunny-meadow'],
  'outer-space': ['outer-space', 'moon-surface', 'comic-cyan-burst', 'starry-night'],
  'moon-surface': ['moon-surface', 'outer-space', 'comic-burst', 'starry-night'],
  'pirate-deck': ['pirate-deck', 'tropical-beach', 'underwater-reef', 'deep-sea-night'],
  'candy-land': ['candy-land', 'rainbow-hills', 'fluffy-sky', 'sunny-meadow'],
  'park-playground': ['park-playground', 'sunny-meadow', 'cozy-village', 'rainbow-hills'],
  'deep-sea-night': ['deep-sea-night', 'tropical-beach', 'pirate-deck', 'starry-night'],
  'comic-burst': ['comic-burst', 'city-skyline', 'comic-cyan-burst', 'night-city'],
  'comic-cyan-burst': ['comic-cyan-burst', 'outer-space', 'moon-surface', 'city-skyline'],
  'warm-paper': ['warm-paper', 'sunny-meadow', 'enchanted-forest', 'starry-night'],
  'watercolor-wash': ['watercolor-wash', 'sunny-meadow', 'rainbow-hills', 'starry-night'],
};

const SCENE_KEYWORDS: Array<{ sceneId: string; keywords: string[]; fgId: string | null }> = [
  { sceneId: 'outer-space', keywords: ['space', 'galaxy', 'planet', 'planets', 'stars', 'nebula', 'sci-fi', 'alien', 'ufo', 'astronaut', 'spaceship', 'rocket'], fgId: 'magic-sparkles' },
  { sceneId: 'moon-surface', keywords: ['moon', 'crater', 'craters', 'lunar'], fgId: 'magic-sparkles' },
  { sceneId: 'underwater-reef', keywords: ['underwater', 'reef', 'coral', 'submarine', 'mermaid', 'octopus', 'whale', 'dolphin', 'shark', 'fish', 'sea'], fgId: 'ocean-waves' },
  { sceneId: 'tropical-beach', keywords: ['beach', 'island', 'ocean', 'sand', 'surf', 'tropical', 'sunny', 'shell', 'crab', 'summer'], fgId: 'ocean-waves' },
  { sceneId: 'pirate-deck', keywords: ['pirate', 'ship', 'sailboat', 'boat', 'sail', 'deck', 'treasure'], fgId: 'ocean-waves' },
  { sceneId: 'castle-courtyard', keywords: ['castle', 'kingdom', 'palace', 'knight', 'princess', 'prince', 'royal', 'king', 'queen', 'dragon', 'medieval', 'wizard'], fgId: 'storybook-frame' },
  { sceneId: 'snowy-peaks', keywords: ['snow', 'snowy', 'winter', 'ice', 'icy', 'mountain', 'mountains', 'peaks', 'arctic', 'sled', 'penguin', 'polar'], fgId: 'falling-snow' },
  { sceneId: 'desert-dunes', keywords: ['desert', 'dune', 'dunes', 'camel', 'cactus', 'pyramid', 'egypt'], fgId: 'spotlight-vignette' },
  { sceneId: 'autumn-woods', keywords: ['autumn', 'fall', 'leaf', 'leaves', 'pumpkin', 'halloween'], fgId: 'autumn-leaves' },
  { sceneId: 'enchanted-forest', keywords: ['forest', 'woods', 'jungle', 'tree', 'trees', 'fairy', 'elf', 'magic', 'mushroom', 'camping', 'camp'], fgId: 'forest-canopy' },
  { sceneId: 'candy-land', keywords: ['candy', 'sweet', 'lollipop', 'cupcake', 'dessert', 'sugar'], fgId: 'magic-sparkles' },
  { sceneId: 'rainbow-hills', keywords: ['rainbow', 'unicorn', 'cheerful', 'butterfly', 'spring'], fgId: 'meadow-grass' },
  { sceneId: 'fluffy-sky', keywords: ['sky', 'cloud', 'clouds', 'airplane', 'plane', 'helicopter', 'balloon', 'fly', 'flying'], fgId: 'corner-clouds' },
  { sceneId: 'night-city', keywords: ['superhero', 'hero', 'villain', 'gotham', 'midnight'], fgId: 'comic-border' },
  { sceneId: 'city-skyline', keywords: ['city', 'town', 'skyscraper', 'downtown', 'police', 'taxi', 'bus', 'ambulance', 'traffic', 'fire'], fgId: null },
  { sceneId: 'cozy-village', keywords: ['village', 'street', 'neighborhood', 'house', 'home', 'cottage', 'car', 'truck', 'road', 'bicycle', 'bike'], fgId: null },
  { sceneId: 'classroom', keywords: ['school', 'classroom', 'teacher', 'study', 'chalkboard', 'homework', 'learn'], fgId: null },
  { sceneId: 'cozy-bedroom', keywords: ['bedroom', 'bed', 'room', 'pajama', 'pillow', 'nap', 'indoor'], fgId: 'fairy-lights' },
  { sceneId: 'starry-night', keywords: ['night', 'bedtime', 'sleep', 'sleepy', 'dream', 'stars', 'starry', 'owl', 'firefly', 'lullaby', 'goodnight'], fgId: 'magic-sparkles' },
  { sceneId: 'park-playground', keywords: ['park', 'playground', 'picnic', 'bench', 'ball', 'soccer', 'kite', 'dog', 'puppy'], fgId: 'meadow-grass' },
  { sceneId: 'sunny-meadow', keywords: ['meadow', 'field', 'grass', 'farm', 'flower', 'flowers', 'garden', 'hills', 'bunny', 'rabbit', 'butterfly'], fgId: 'meadow-grass' },
];

const ARC_KEYWORDS: Array<{ arc: StoryArcId; keywords: string[] }> = [
  { arc: 'rescue', keywords: ['rescue', 'save', 'saved', 'saving', 'emergency', 'help', 'fire', 'hero', 'brave', 'trapped', 'lost', 'stuck', 'doctor', 'police', 'ambulance'] },
  { arc: 'celebration', keywords: ['party', 'birthday', 'picnic', 'cake', 'celebrate', 'festival', 'wedding', 'gift', 'balloon', 'holiday', 'feast', 'snack', 'music', 'dance'] },
  { arc: 'bedtime', keywords: ['bedtime', 'sleep', 'sleepy', 'nap', 'goodnight', 'dream', 'lullaby', 'cozy', 'moon', 'tired', 'pajama', 'night'] },
  { arc: 'mystery', keywords: ['mystery', 'clue', 'clues', 'detective', 'secret', 'hidden', 'spooky', 'ghost', 'solve', 'missing', 'puzzle', 'map', 'treasure'] },
  { arc: 'silly', keywords: ['silly', 'funny', 'goofy', 'wacky', 'pizza', 'poop', 'burp', 'clown', 'dance', 'chaotic', 'laugh', 'giggle', 'crazy'] },
  { arc: 'adventure', keywords: ['adventure', 'quest', 'journey', 'explore', 'treasure', 'island', 'mountain', 'space', 'rocket', 'castle', 'pirate', 'dragon', 'magic'] },
];

interface VocabEntry {
  word: string;
  kind: TypoFix['kind'];
  weight: number;
}

let cachedVocab: VocabEntry[] | null = null;
let cachedVocabSet: Set<string> | null = null;
let cachedStickerLookup: Map<string, StickerCatalogEntry> | null = null;

function buildVocabIndex(): {
  vocab: VocabEntry[];
  vocabSet: Set<string>;
  stickerLookup: Map<string, StickerCatalogEntry>;
} {
  if (cachedVocab && cachedVocabSet && cachedStickerLookup) {
    return { vocab: cachedVocab, vocabSet: cachedVocabSet, stickerLookup: cachedStickerLookup };
  }

  const bestKind = new Map<string, VocabEntry>();
  const addWord = (raw: string, kind: TypoFix['kind'], weight: number) => {
    const word = raw.toLowerCase().trim();
    if (word.length < 3 || !/^[a-z-]+$/.test(word)) return;
    if (STOP_WORDS.has(word)) return;
    const prev = bestKind.get(word);
    if (!prev || weight > prev.weight) {
      bestKind.set(word, { word, kind, weight });
    }
  };

  for (const w of ['comic', 'picture', 'read-along', 'visual', 'novel']) {
    addWord(w, 'bookType', 10);
  }
  for (const group of ARC_KEYWORDS) {
    for (const kw of group.keywords) {
      addWord(kw, 'arc', 7);
    }
  }
  for (const s of BACKGROUND_SCENES) {
    s.name.split(/\s+/).forEach((w) => addWord(w, 'scene', 8));
    s.tags.forEach((t) => addWord(t, 'scene', 6));
  }
  for (const sk of SCENE_KEYWORDS) {
    sk.keywords.forEach((k) => addWord(k, 'scene', 8));
  }

  const stickerLookup = new Map<string, StickerCatalogEntry>();
  const catWeight: Record<StickerCategory, number> = {
    animals: 9,
    characters: 9,
    clothes: 7,
    vehicles: 8,
    buildings: 8,
    nature: 7,
    items: 6,
    'arrows-shapes': 4,
  };

  for (const entry of STICKER_CATALOG) {
    const cw = catWeight[entry.category] ?? 5;
    const nameLower = entry.name.toLowerCase();
    // Map exact sticker name tokens for instant hero/prop lookup
    if (!stickerLookup.has(nameLower) || cw > (catWeight[stickerLookup.get(nameLower)!.category] ?? 0)) {
      stickerLookup.set(nameLower, entry);
    }
    nameLower.split(/\s+/).forEach((w) => {
      addWord(w, 'sticker', cw + 1);
      if (!stickerLookup.has(w) && w.length >= 3) {
        stickerLookup.set(w, entry);
      }
    });
    for (const tag of entry.tags) {
      addWord(tag, 'sticker', cw - 1);
    }
  }

  const vocab = Array.from(bestKind.values());
  const vocabSet = new Set(vocab.map((v) => v.word));
  cachedVocab = vocab;
  cachedVocabSet = vocabSet;
  cachedStickerLookup = stickerLookup;
  return { vocab, vocabSet, stickerLookup };
}

/**
 * Damerau-Levenshtein distance (treats adjacent letter swaps like `caslte` -> `castle` as 1 edit).
 */
export function damerauLevenshtein(a: string, b: string): number {
  const al = a.length;
  const bl = b.length;
  if (al === 0) return bl;
  if (bl === 0) return al;
  const dp: number[][] = Array.from({ length: al + 1 }, () => new Array(bl + 1).fill(0));
  for (let i = 0; i <= al; i++) dp[i][0] = i;
  for (let j = 0; j <= bl; j++) dp[0][j] = j;

  for (let i = 1; i <= al; i++) {
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = best;
    }
  }
  return dp[al][bl];
}

function getBestFuzzyMatch(rawWord: string): { entry: VocabEntry; dist: number; fromAlias: boolean } | null {
  const word = rawWord.toLowerCase().replace(/[^a-z-]/g, '');
  if (word.length < 3 || STOP_WORDS.has(word)) return null;

  const { vocab, vocabSet } = buildVocabIndex();
  if (vocabSet.has(word)) return null;

  // Check alias map first for instant kid-spelling catches
  const alias = COMMON_TYPO_MAP[word];
  if (alias) {
    const primary = alias.split(/\s+/)[0];
    const match = vocab.find((v) => v.word === primary);
    return {
      entry: match ?? { word: alias, kind: 'sticker', weight: 10 },
      dist: 0,
      fromAlias: true,
    };
  }

  // Only fuzzy-match words of length 4+ to avoid noisy fixes on short words
  if (word.length < 4) return null;

  const maxDist = word.length <= 5 ? 1 : word.length <= 8 ? 2 : 3;
  let best: { entry: VocabEntry; dist: number; score: number } | null = null;

  for (const entry of vocab) {
    if (Math.abs(entry.word.length - word.length) > maxDist) continue;
    const dist = damerauLevenshtein(word, entry.word);
    if (dist === 0 || dist > maxDist) continue;
    const sameFirst = entry.word[0] === word[0] ? 1.5 : 0;
    const score = dist * 4 - entry.weight * 0.28 - sameFirst;
    if (!best || score < best.score) {
      best = { entry, dist, score };
    }
  }

  return best ? { entry: best.entry, dist: best.dist, fromAlias: false } : null;
}

/**
 * Return up to `maxResults` fuzzy word suggestions for a misspelled search term.
 */
export function findFuzzyWordSuggestions(rawWord: string, maxResults = 5): string[] {
  const word = rawWord.toLowerCase().trim().replace(/[^a-z-]/g, '');
  if (word.length < 3) return [];

  const { vocab } = buildVocabIndex();
  const results: Array<{ word: string; score: number }> = [];
  const seen = new Set<string>();

  const alias = COMMON_TYPO_MAP[word];
  if (alias) {
    results.push({ word: alias, score: -10 });
    seen.add(alias);
  }

  const maxDist = word.length <= 5 ? 1 : word.length <= 8 ? 2 : 3;
  for (const entry of vocab) {
    if (seen.has(entry.word)) continue;
    if (entry.word === word) continue;
    if (Math.abs(entry.word.length - word.length) > maxDist) continue;
    const dist = damerauLevenshtein(word, entry.word);
    if (dist > maxDist) continue;
    const sameFirst = entry.word[0] === word[0] ? 1.2 : 0;
    results.push({
      word: entry.word,
      score: dist * 4 - entry.weight * 0.25 - sameFirst,
    });
    seen.add(entry.word);
  }

  results.sort((a, b) => a.score - b.score || a.word.localeCompare(b.word));
  return results.slice(0, maxResults).map((r) => r.word);
}

/**
 * Return live prefix autocomplete suggestions for the word currently being typed.
 */
export function getAutocompleteSuggestions(partialRaw: string, maxResults = 6): string[] {
  const partial = partialRaw.toLowerCase().trim().replace(/[^a-z-]/g, '');
  if (partial.length < 2) return [];

  const { vocab } = buildVocabIndex();
  const matches = vocab
    .filter((v) => v.word.startsWith(partial) && v.word !== partial && v.weight >= 6)
    .sort((a, b) => b.weight - a.weight || a.word.length - b.word.length || a.word.localeCompare(b.word));

  return matches.slice(0, maxResults).map((m) => m.word);
}

const BOOK_META_WORDS = new Set([
  'comic', 'comics', 'picture', 'novel', 'visual', 'read', 'along', 'read-along',
  'adventure', 'rescue', 'mystery', 'bedtime', 'party', 'silly', 'funny', 'brave',
  'pixel', '8-bit', '8bit', '16-bit', '16bit', 'rpg', 'retro', 'dungeon', 'arcade', 'quest',
]);

const PIXEL_SCENE_MAP: Record<string, string> = {
  'sunny-meadow': 'pixel-overworld',
  'rainbow-hills': 'pixel-overworld',
  'forest-clearing': 'pixel-forest',
  'deep-woods': 'pixel-forest',
  'enchanted-forest': 'pixel-forest',
  'castle-courtyard': 'pixel-dungeon',
  'starry-night': 'pixel-castle-night',
  'outer-space': 'pixel-space-arcade',
  'moon-surface': 'pixel-space-arcade',
  'tropical-beach': 'pixel-ocean-quest',
  'ocean-underwater': 'pixel-ocean-quest',
  'pirate-deck': 'pixel-ocean-quest',
  'snowy-mountain': 'pixel-snow-peaks',
  'winter-forest': 'pixel-snow-peaks',
  'city-skyline': 'pixel-cyber-city',
  'city-street': 'pixel-cyber-city',
  'cozy-bedroom': 'pixel-tavern',
  'library': 'pixel-tavern',
  'desert-dunes': 'pixel-desert-ruins',
  'volcano-lava': 'pixel-lava-volcano',
};

function findStickerByToken(
  token: string,
  allowedCategories: StickerCategory[],
  excludeIds: Set<string>,
  preferPixel = false,
): StickerCatalogEntry | null {
  const lower = token.toLowerCase();
  if (lower.length < 3 || STOP_WORDS.has(lower) || BOOK_META_WORDS.has(lower)) return null;

  let best: { entry: StickerCatalogEntry; score: number } | null = null;
  for (const entry of STICKER_CATALOG) {
    if (excludeIds.has(entry.id)) continue;
    if (!allowedCategories.includes(entry.category)) continue;

    const nameLower = entry.name.toLowerCase();
    let score = 0;

    if (nameLower === lower) score = 50;
    else if (nameLower.split(/\s+/).includes(lower)) score = 38;
    else if (lower === 'dinosaur' && (nameLower === 't-rex' || nameLower === 'sauropod')) score = 46;
    else if (lower === 'puppy' && nameLower === 'dog') score = 44;
    else if (lower === 'kitty' && nameLower === 'cat') score = 44;
    else if (lower === 'bunny' && nameLower === 'rabbit') score = 44;
    else if (lower === 'treasure' && (nameLower.includes('chest') || nameLower.includes('gem') || nameLower.includes('crown') || nameLower.includes('coin'))) score = 36;
    else if (nameLower.startsWith(lower)) score = 26;
    else if (entry.tags.includes(lower)) score = 20;
    else continue;

    // Slight boost for cleaner iconic storybook categories
    if (entry.category === 'animals') score += 6;
    if (entry.category === 'characters') score += 5;
    if (entry.category === 'vehicles' || entry.category === 'buildings') score += 4;
    // Strongly prefer pixel sprites for retro-rpg books (or slightly vector otherwise)
    if (preferPixel && entry.style === 'pixel') score += 28;
    if (!preferPixel && entry.style === 'pixel') score -= 18;
    // Penalize emoji faces when user says hero words unless exact match
    if (entry.subcategory === 'Expressions' && score < 38) score -= 12;

    if (!best || score > best.score) {
      best = { entry, score };
    }
  }
  return best ? best.entry : null;
}

function defaultStickerByName(name: string): StickerCatalogEntry {
  const found = STICKER_CATALOG.find((s) => s.name.toLowerCase() === name.toLowerCase());
  return found ?? STICKER_CATALOG[0];
}

function titleCase(str: string): string {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Analyze a free-text prompt with zero tokens:
 * detects typos, suggests fixes, matches stickers/scenes/book type/arc,
 * and returns a ready-to-build StoryBlueprint.
 */
export function analyzeStoryPrompt(
  rawPrompt: string,
  overrides?: {
    bookType?: BookType;
    arc?: StoryArcId;
    interiorPages?: number;
    author?: string;
    title?: string;
    isCyoa?: boolean;
    choiceButtonTheme?: ChoiceButtonTheme;
  },
): PromptAnalysis {
  const rawTokens = rawPrompt
    .split(/\s+/)
    .map((t) => t.replace(/^[^a-zA-Z0-9-]+|[^a-zA-Z0-9-]+$/g, ''))
    .filter(Boolean);

  const typoFixes: TypoFix[] = [];
  const seenTypo = new Set<string>();
  const normalizedTokens: string[] = [];

  for (const rawTok of rawTokens) {
    const lower = rawTok.toLowerCase();
    // Keep numbers for page-count detection
    if (/^\d+$/.test(lower)) {
      normalizedTokens.push(lower);
      continue;
    }
    const alias = COMMON_TYPO_MAP[lower];
    if (alias) {
      if (!seenTypo.has(lower)) {
        const fuzzyInfo = getBestFuzzyMatch(lower);
        typoFixes.push({
          original: rawTok,
          suggestion: alias,
          kind: fuzzyInfo?.entry.kind ?? 'sticker',
        });
        seenTypo.add(lower);
      }
      normalizedTokens.push(...alias.split(/\s+/));
      continue;
    }

    const fuzzy = getBestFuzzyMatch(lower);
    if (fuzzy && fuzzy.entry.weight >= 6 && lower.length >= 4) {
      if (!seenTypo.has(lower)) {
        typoFixes.push({
          original: rawTok,
          suggestion: fuzzy.entry.word,
          kind: fuzzy.entry.kind,
        });
        seenTypo.add(lower);
      }
      normalizedTokens.push(fuzzy.entry.word);
      continue;
    }

    normalizedTokens.push(lower);
  }

  const normalizedText = normalizedTokens.join(' ');
  const tokenSet = new Set(normalizedTokens);

  // 1. Detect Book Type
  let detectedType: BookType | null = null;
  if (
    tokenSet.has('pixel') ||
    tokenSet.has('8-bit') ||
    tokenSet.has('8bit') ||
    tokenSet.has('16-bit') ||
    tokenSet.has('16bit') ||
    tokenSet.has('rpg') ||
    tokenSet.has('retro') ||
    tokenSet.has('dungeon') ||
    tokenSet.has('arcade')
  ) {
    detectedType = 'retro-rpg';
  } else if (tokenSet.has('comic') || tokenSet.has('superhero') || tokenSet.has('manga')) {
    detectedType = 'comic-book';
  } else if (
    normalizedText.includes('visual novel') ||
    tokenSet.has('novel') ||
    tokenSet.has('anime')
  ) {
    detectedType = 'visual-novel';
  } else if (
    normalizedText.includes('read-along') ||
    normalizedText.includes('read along') ||
    tokenSet.has('bedtime') ||
    tokenSet.has('toddler')
  ) {
    detectedType = 'read-along';
  } else if (tokenSet.has('picture')) {
    detectedType = 'picture-book';
  }

  const bookType: BookType = overrides?.bookType ?? detectedType ?? 'picture-book';
  const isRetroRpg = bookType === 'retro-rpg';

  // 2. Detect Interior Page Count
  let detectedPages: number | null = null;
  const pageMatch = normalizedText.match(/(\d{1,2})\s*(?:page|pages)/);
  if (pageMatch) {
    const n = Number(pageMatch[1]);
    if (n >= 2 && n <= 18) detectedPages = n;
  }
  const interiorPages = overrides?.interiorPages ?? detectedPages ?? 4;

  // 3. Detect Story Arc
  let detectedArc: StoryArcId = 'adventure';
  let bestArcScore = 0;
  for (const candidate of ARC_KEYWORDS) {
    let score = 0;
    for (const kw of candidate.keywords) {
      if (tokenSet.has(kw)) score += 2;
    }
    if (score > bestArcScore) {
      bestArcScore = score;
      detectedArc = candidate.arc;
    }
  }
  const arc: StoryArcId = overrides?.arc ?? detectedArc;

  // 4. Detect Scene & Foreground
  let bestScene: { sceneId: string; fgId: string | null; score: number } | null = null;
  for (const sc of SCENE_KEYWORDS) {
    let score = 0;
    for (const kw of sc.keywords) {
      if (tokenSet.has(kw)) score += sc.keywords.indexOf(kw) === 0 ? 5 : 3;
    }
    if (score > 0 && (!bestScene || score > bestScene.score)) {
      bestScene = { sceneId: sc.sceneId, fgId: sc.fgId, score };
    }
  }
  const matchedScene = Boolean(bestScene) || (isRetroRpg && (tokenSet.has('dungeon') || tokenSet.has('volcano') || tokenSet.has('lava')));
  let primaryScene =
    bestScene?.sceneId ??
    (arc === 'bedtime'
      ? 'starry-night'
      : bookType === 'comic-book'
        ? 'city-skyline'
        : bookType === 'visual-novel'
          ? 'starry-night'
          : isRetroRpg
            ? 'pixel-overworld'
            : 'sunny-meadow');

  if (isRetroRpg) {
    if (tokenSet.has('volcano') || tokenSet.has('lava') || tokenSet.has('fire')) {
      primaryScene = 'pixel-lava-volcano';
    } else if (tokenSet.has('dungeon')) {
      primaryScene = 'pixel-dungeon';
    } else if (PIXEL_SCENE_MAP[primaryScene]) {
      primaryScene = PIXEL_SCENE_MAP[primaryScene];
    } else if (!primaryScene.startsWith('pixel-')) {
      primaryScene = 'pixel-overworld';
    }
  }

  const foregroundId =
    bookType === 'comic-book'
      ? null
      : isRetroRpg
        ? 'pixel-rpg-frame'
        : (bestScene?.fgId ?? (arc === 'bedtime' ? 'magic-sparkles' : 'storybook-frame'));
  const scenes = isRetroRpg
    ? Array.from(new Set([primaryScene, 'pixel-overworld', 'pixel-dungeon', 'pixel-castle-night']))
    : (SCENE_PROGRESSION[primaryScene] ?? [primaryScene, 'sunny-meadow', 'rainbow-hills', 'starry-night']);

  // 5. Match Cast (Hero + Sidekick) & Props (Vehicles / Buildings / Items)
  const usedIds = new Set<string>();
  const consumedCastWords = new Set<string>();
  const genericNameWords = new Set(['8-bit', '16-bit', 'pixel', 'the', 'and', 'with', 'red', 'blue', 'green', 'yellow', 'gold', 'golden', 'big', 'tiny', 'little']);
  const castMatches: StickerCatalogEntry[] = [];
  const propMatches: StickerCatalogEntry[] = [];

  for (const tok of normalizedTokens) {
    if (genericNameWords.has(tok)) continue;
    if (consumedCastWords.has(tok)) continue;
    const hit = findStickerByToken(
      tok,
      ['animals', 'characters', 'vehicles', 'buildings', 'items', 'nature'],
      usedIds,
      isRetroRpg,
    );
    if (!hit) continue;
    const isCast = hit.category === 'animals' || hit.category === 'characters';
    if (isCast && castMatches.length < 2) {
      const hitWords = hit.name
        .toLowerCase()
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !genericNameWords.has(w));
      if (hitWords.some((w) => consumedCastWords.has(w))) continue;
      usedIds.add(hit.id);
      castMatches.push(hit);
      for (const w of hitWords) consumedCastWords.add(w);
    } else if (!isCast && propMatches.length < 3) {
      usedIds.add(hit.id);
      propMatches.push(hit);
    }
  }

  const matchedHero = castMatches.length > 0;
  const hero =
    castMatches[0] ??
    (isRetroRpg
      ? defaultStickerByName('8-Bit Horned Knight')
      : bookType === 'comic-book'
        ? defaultStickerByName('Astronaut')
        : defaultStickerByName('Fox'));
  if (!usedIds.has(hero.id)) usedIds.add(hero.id);

  const sidekick = castMatches[1] ?? null;
  if (sidekick) usedIds.add(sidekick.id);

  const matchedProp = propMatches.length > 0;
  if (propMatches.length === 0) {
    if (isRetroRpg) {
      propMatches.push(defaultStickerByName('8-Bit Treasure Chest'));
    } else if (arc === 'celebration') {
      propMatches.push(defaultStickerByName('Birthday Cake'));
    } else if (arc === 'rescue') {
      propMatches.push(defaultStickerByName('Fire Engine'));
    } else if (primaryScene === 'outer-space' || primaryScene === 'moon-surface') {
      propMatches.push(defaultStickerByName('Rocket'));
    } else if (primaryScene === 'tropical-beach' || primaryScene === 'pirate-deck') {
      propMatches.push(defaultStickerByName('Sailboat'));
    } else if (primaryScene === 'castle-courtyard') {
      propMatches.push(defaultStickerByName('Castle'));
    } else {
      propMatches.push(defaultStickerByName('Sparkles'));
    }
  }

  // 6. Generate Smart Title
  const heroShort = hero.name;
  const sidekickShort = sidekick?.name;
  const propShort = propMatches[0]?.name;
  const arcTitleWord: Record<StoryArcId, string> = {
    adventure: 'Adventure',
    rescue: 'Rescue',
    celebration: 'Party',
    bedtime: 'Bedtime Story',
    mystery: 'Mystery',
    silly: 'Silly Day',
  };
  let generatedTitle = sidekickShort
    ? `${heroShort} & ${sidekickShort}'s ${arcTitleWord[arc]}`
    : propShort && propShort !== 'Sparkles'
      ? `${heroShort} & the ${propShort} ${arcTitleWord[arc]}`
      : `${heroShort}'s Great ${arcTitleWord[arc]}`;
  if (bookType === 'comic-book') {
    generatedTitle = titleCase(generatedTitle);
  }
  const title = overrides?.title?.trim() || generatedTitle;

  const typeCodeMap: Record<BookType, string> = {
    'picture-book': 'pb',
    'read-along': 'ra',
    'visual-novel': 'vn',
    'comic-book': 'cb',
    'retro-rpg': 'rp',
  };
  const castCodes = [hero.name, ...(sidekick ? [sidekick.name] : []), ...propMatches.slice(0, 2).map((p) => p.name)]
    .map((n) => n.toLowerCase().replace(/\s+/g, '-'))
    .join(',');
  const isCyoa = Boolean(overrides?.isCyoa);
  const choiceButtonTheme: ChoiceButtonTheme =
    overrides?.choiceButtonTheme ?? getDefaultChoiceButtonTheme(bookType);
  const compactCode = `${typeCodeMap[bookType]}${isCyoa ? '+cyoa' : ''}|${primaryScene}|${castCodes}|${arc}`;

  return {
    rawPrompt,
    typoFixes,
    blueprint: {
      bookType,
      bookTypeAutoDetected: Boolean(detectedType),
      arc,
      scenes,
      foregroundId,
      hero,
      sidekick,
      props: propMatches,
      matchedHero,
      matchedScene,
      matchedProp,
      title,
      author: overrides?.author?.trim() || 'Young Author',
      interiorPages: isCyoa ? 7 : Math.max(2, Math.min(18, interiorPages)),
      isCyoa,
      choiceButtonTheme,
      compactCode,
    },
    missingHints: {
      needsHero: !matchedHero && rawPrompt.trim().length > 0,
      needsScene: !matchedScene && rawPrompt.trim().length > 0,
      needsProp: !matchedProp && rawPrompt.trim().length > 0,
    },
  };
}

function makeStickerItem(
  entry: StickerCatalogEntry,
  x: number,
  y: number,
  size: number,
  opts?: { flipX?: boolean; rotation?: number; layerBand?: 'back' | 'mid' | 'front'; zIndex?: number },
): CanvasItem {
  return {
    id: makeId('stk'),
    kind: 'sticker',
    src: entry.src,
    name: entry.name,
    assetId: entry.id,
    x,
    y,
    width: size,
    height: size,
    rotation: opts?.rotation ?? 0,
    flipX: opts?.flipX ?? false,
    flipY: false,
    opacity: 1,
    layerBand: opts?.layerBand ?? 'mid',
    zIndex: opts?.zIndex ?? 1,
    animations: [],
  };
}

function makeBubbleItem(
  text: string,
  x: number,
  y: number,
  style: 'speech' | 'shout' | 'thought' = 'speech',
  tail: 'bottom-left' | 'bottom-right' = 'bottom-left',
): CanvasItem {
  return {
    id: makeId('bub'),
    kind: 'dialogue',
    bubbleStyle: style,
    tailDirection: tail,
    text,
    fontFamily: style === 'shout' ? "'Bangers', Impact, sans-serif" : "'Fredoka', system-ui, sans-serif",
    fontSize: style === 'shout' ? 16 : 14,
    textColor: style === 'shout' ? '#7F1D1D' : '#1F2937',
    fillColor: style === 'shout' ? '#FEF08A' : '#FFFFFF',
    strokeColor: style === 'shout' ? '#DC2626' : '#231F20',
    x,
    y,
    width: 34,
    height: 19,
    rotation: style === 'shout' ? -3 : 0,
    flipX: false,
    flipY: false,
    opacity: 1,
    layerBand: 'front',
    zIndex: 8,
    animations: [],
  };
}

function makeWordArtItem(text: string, preset: WordArtPreset, x: number, y: number): CanvasItem {
  const palette: Record<WordArtPreset, { font: string; fill: string; stroke: string; curve: number }> = {
    'comic-pop': { font: "'Bangers', Impact, sans-serif", fill: '#FACC15', stroke: '#111827', curve: 0 },
    'rainbow-arc': { font: "'Fredoka', system-ui, sans-serif", fill: '#FF6B6B', stroke: '#FFFFFF', curve: 22 },
    'storybook-gold': { font: "'Fraunces', Georgia, serif", fill: '#F59E0B', stroke: '#451A03', curve: 0 },
    'neon-glow': { font: "'Bangers', Impact, sans-serif", fill: '#38BDF8', stroke: '#0F172A', curve: 0 },
    woodblock: { font: "'Fredoka', system-ui, sans-serif", fill: '#10B981', stroke: '#064E3B', curve: 0 },
    'chalk-banner': { font: "'Permanent Marker', cursive", fill: '#FFFDF9', stroke: '#2A211B', curve: 0 },
    'bold-outline': { font: "'Fredoka', system-ui, sans-serif", fill: '#FB923C', stroke: '#FFFFFF', curve: -12 },
    'pixel-arcade': { font: "'Press Start 2P', monospace", fill: '#FACC15', stroke: '#1E1B4B', curve: 0 },
  };
  const cfg = palette[preset];
  return {
    id: makeId('wa'),
    kind: 'wordart',
    text,
    preset,
    fontFamily: cfg.font,
    fontSize: 36,
    fillColor: cfg.fill,
    strokeColor: cfg.stroke,
    curveAmount: cfg.curve,
    x,
    y,
    width: 44,
    height: 16,
    rotation: preset === 'comic-pop' ? -4 : 0,
    flipX: false,
    flipY: false,
    opacity: 1,
    layerBand: 'front',
    zIndex: 9,
    animations: [],
  };
}

function getArcBeats(bp: StoryBlueprint): Array<{ narration: string; bubble: string; wordArt: string; wordArtPreset: WordArtPreset }> {
  const h = bp.hero.name;
  const f = bp.sidekick?.name;
  const team = f ? `${h} and ${f}` : h;
  const prop = bp.props[0]?.name ?? 'Sparkles';
  const sceneName = BACKGROUND_SCENES.find((s) => s.id === bp.scenes[0])?.name ?? 'the meadow';

  switch (bp.arc) {
    case 'rescue':
      return [
        {
          narration: `Every morning in ${sceneName}, ${team} stood ready to help anyone in trouble. Suddenly, a bright signal flashed nearby!`,
          bubble: 'Time to help!',
          wordArt: 'ALERT!',
          wordArtPreset: 'comic-pop',
        },
        {
          narration: `Grabbing the ${prop.toLowerCase()}, ${team} hurried across the winding trail as fast as they could go.`,
          bubble: 'Hold on, buddy!',
          wordArt: 'ZOOM!',
          wordArtPreset: 'neon-glow',
        },
        {
          narration: `With clever teamwork and one brave leap, ${team} saved the day right before sundown!`,
          bubble: 'We did it!',
          wordArt: 'SAVED!',
          wordArtPreset: 'comic-pop',
        },
        {
          narration: `Everyone cheered for ${team} and the amazing ${prop.toLowerCase()}. What a heroic day!`,
          bubble: 'Hooray!',
          wordArt: 'HEROES!',
          wordArtPreset: 'rainbow-arc',
        },
      ];
    case 'celebration':
      return [
        {
          narration: `It was the happiest morning in ${sceneName}! ${team} set out the ${prop.toLowerCase()} for a surprise celebration.`,
          bubble: 'Party time!',
          wordArt: 'YAY!',
          wordArtPreset: 'rainbow-arc',
        },
        {
          narration: `Friends arrived from near and far, laughing and sharing stories beneath the sunny sky.`,
          bubble: 'So fun!',
          wordArt: 'MUSIC!',
          wordArtPreset: 'bold-outline',
        },
        {
          narration: `Just as the music began, the ${prop.toLowerCase()} sparkled brighter than anyone had ever seen!`,
          bubble: 'Make a wish!',
          wordArt: 'HOORAY!',
          wordArtPreset: 'comic-pop',
        },
        {
          narration: `Under twinkling lights, ${team} smiled wide. The best parties are always shared with good friends.`,
          bubble: 'Best day ever!',
          wordArt: 'THE END',
          wordArtPreset: 'storybook-gold',
        },
      ];
    case 'bedtime':
      return [
        {
          narration: `As the sun drifted low over ${sceneName}, ${team} began to yawn a very big yawn.`,
          bubble: 'Getting sleepy…',
          wordArt: 'YAWN…',
          wordArtPreset: 'storybook-gold',
        },
        {
          narration: `They tucked the ${prop.toLowerCase()} safely beside them and listened to the gentle evening breeze.`,
          bubble: 'Goodnight, sky.',
          wordArt: 'SO COZY',
          wordArtPreset: 'chalk-banner',
        },
        {
          narration: `Soft silver stars appeared one by one, lighting up dreams of happy adventures.`,
          bubble: 'Sweet dreams…',
          wordArt: 'Zzz…',
          wordArtPreset: 'neon-glow',
        },
        {
          narration: `Everything grew peaceful and quiet. Goodnight, ${team}. See you in the morning!`,
          bubble: 'Goodnight!',
          wordArt: 'GOODNIGHT',
          wordArtPreset: 'storybook-gold',
        },
      ];
    case 'mystery':
      return [
        {
          narration: `Something curious happened in ${sceneName}. ${team} spotted a clue right next to the ${prop.toLowerCase()}!`,
          bubble: 'Look closely!',
          wordArt: 'HMMM…',
          wordArtPreset: 'chalk-banner',
        },
        {
          narration: `Step by step, they followed the mysterious trail past towering landmarks and hidden corners.`,
          bubble: 'Aha! A clue!',
          wordArt: 'SEARCHING',
          wordArtPreset: 'neon-glow',
        },
        {
          narration: `Behind the final turn, the big secret was waiting—and it was even cooler than they guessed!`,
          bubble: 'We solved it!',
          wordArt: 'FOUND IT!',
          wordArtPreset: 'comic-pop',
        },
        {
          narration: `${team} celebrated their clever discovery. No mystery is too tricky for curious minds!`,
          bubble: 'Case closed!',
          wordArt: 'SOLVED!',
          wordArtPreset: 'rainbow-arc',
        },
      ];
    case 'silly':
      return [
        {
          narration: `One wacky afternoon in ${sceneName}, ${team} woke up ready to do the silliest thing imaginable with a ${prop.toLowerCase()}.`,
          bubble: 'Wait… what?!',
          wordArt: 'BOING!',
          wordArtPreset: 'comic-pop',
        },
        {
          narration: `Everything wobbled, bounced, and spun in circles until everyone started giggling nonstop!`,
          bubble: 'Watch out!',
          wordArt: 'SPLAT!',
          wordArtPreset: 'bold-outline',
        },
        {
          narration: `With one gigantic goofy twist, the ${prop.toLowerCase()} flew right up into the air!`,
          bubble: 'WHOA!!',
          wordArt: 'OOPS!',
          wordArtPreset: 'comic-pop',
        },
        {
          narration: `${team} rolled around laughing until their tummies hurt. Tomorrow they might try it all again!`,
          bubble: 'Haha, again!',
          wordArt: 'SO SILLY',
          wordArtPreset: 'rainbow-arc',
        },
      ];
    case 'adventure':
    default:
      return [
        {
          narration: `One bright morning in ${sceneName}, ${team} spotted the ${prop.toLowerCase()} and knew a grand adventure was beginning.`,
          bubble: "Let's explore!",
          wordArt: 'OFF WE GO!',
          wordArtPreset: 'rainbow-arc',
        },
        {
          narration: `Across winding paths and wide horizons, ${team} discovered something wonderful around every bend.`,
          bubble: 'Look over there!',
          wordArt: 'WHOOSH!',
          wordArtPreset: 'neon-glow',
        },
        {
          narration: `Suddenly, the biggest moment of the whole journey arrived—and ${team} jumped right in together!`,
          bubble: 'We made it!',
          wordArt: 'WHOA!',
          wordArtPreset: 'comic-pop',
        },
        {
          narration: `As the sky glowed warmly above them, ${team} smiled with pride. What an unforgettable adventure!`,
          bubble: 'Best trip ever!',
          wordArt: 'THE END',
          wordArtPreset: 'storybook-gold',
        },
      ];
  }
}

/**
 * Expand a compact StoryBlueprint into a full editable StoryBook
 * (Front Cover + N story pages + Back Cover).
 */
export function buildStoryBookFromBlueprint(bp: StoryBlueprint): StoryBook {
  const now = new Date().toISOString();
  const coverScene = bp.scenes[0] || 'sunny-meadow';
  const isRetroRpg = bp.bookType === 'retro-rpg';
  const coverIsDark =
    DARK_SCENES.has(coverScene) ||
    ['pixel-dungeon', 'pixel-castle-night', 'pixel-lava-volcano', 'pixel-space-arcade', 'pixel-cyber-city', 'pixel-forest', 'pixel-tavern'].includes(coverScene);
  const coverTextColor = coverIsDark || isRetroRpg ? '#FEF9C3' : '#2A211B';
  const typeCfg = BOOK_TYPES[bp.bookType];
  const beats = getArcBeats(bp);

  const comicLayouts: ComicPanelLayout[] = ['three-hero', 'split-v', 'three-hero-bottom', 'three-columns'];

  const coverItems: CanvasItem[] = [
    makeStickerItem(bp.hero, bp.sidekick ? 34 : 44, 65, bp.bookType === 'visual-novel' ? 24 : 27, {
      rotation: isRetroRpg ? 0 : -3,
      zIndex: 2,
    }),
  ];
  if (bp.sidekick) {
    coverItems.push(
      makeStickerItem(bp.sidekick, 66, 67, bp.bookType === 'visual-novel' ? 22 : 24, {
        flipX: true,
        rotation: isRetroRpg ? 0 : 4,
        zIndex: 3,
      }),
    );
  }
  if (bp.props[0]) {
    coverItems.push(
      makeStickerItem(bp.props[0], bp.sidekick ? 50 : 68, 72, 18, {
        layerBand: 'front',
        zIndex: 4,
      }),
    );
  }

  const cover: StoryPage = {
    id: makeId('cover'),
    role: 'front-cover',
    background: { type: 'scene', sceneId: coverScene },
    foregroundId:
      bp.bookType === 'comic-book'
        ? 'comic-border'
        : isRetroRpg
          ? 'pixel-rpg-frame'
          : 'storybook-frame',
    foregroundOpacity: 0.95,
    items: coverItems,
    narration: '',
    coverMeta: {
      title: bp.title,
      subtitle: `${typeCfg.tagline} · Built with Story Starter`,
      author: bp.author,
      textColor: coverTextColor,
      position: 'top',
      showBadge: true,
    },
  };

  const storyPages: StoryPage[] = Array.from({ length: bp.interiorPages }).map((_, idx) => {
    const beat = beats[Math.min(beats.length - 1, Math.floor((idx / Math.max(1, bp.interiorPages)) * beats.length))];
    const sceneId = bp.scenes[idx % bp.scenes.length] ?? coverScene;
    const nextSceneId = bp.scenes[(idx + 1) % bp.scenes.length] ?? sceneId;
    const isClimax = idx === bp.interiorPages - 2 || (bp.interiorPages <= 2 && idx === 1);
    const items: CanvasItem[] = [];

    const panelLayout =
      bp.bookType === 'comic-book' ? comicLayouts[idx % comicLayouts.length] : undefined;

    // Position characters/props cleanly inside panels when using comic multi-panel layouts
    const isHeroTop = panelLayout === 'three-hero';
    const isHeroBottom = panelLayout === 'three-hero-bottom';
    const isThreeCols = panelLayout === 'three-columns';

    const heroX = isHeroTop ? 25 : isHeroBottom ? 25 : isThreeCols ? 17 : idx % 2 === 0 ? 30 : 34;
    const heroY = isHeroTop ? 77 : isHeroBottom ? 24 : isThreeCols ? 60 : bp.bookType === 'visual-novel' ? 54 : 64;
    items.push(
      makeStickerItem(bp.hero, heroX, heroY, bp.bookType === 'visual-novel' ? 22 : isThreeCols ? 19 : 23, {
        zIndex: 2,
      }),
    );

    if (bp.sidekick) {
      const sideX = isHeroTop ? 75 : isHeroBottom ? 75 : isThreeCols ? 83 : idx % 2 === 0 ? 70 : 65;
      const sideY = isHeroTop ? 77 : isHeroBottom ? 24 : isThreeCols ? 60 : heroY + 2;
      items.push(
        makeStickerItem(bp.sidekick, sideX, sideY, bp.bookType === 'visual-novel' ? 20 : isThreeCols ? 18 : 21, {
          flipX: true,
          zIndex: 3,
        }),
      );
    }

    const propForPage = bp.props[idx % bp.props.length];
    if (propForPage) {
      const propX = isHeroTop ? 78 : isHeroBottom ? 50 : isThreeCols ? 50 : bp.sidekick ? 50 : 66;
      const propY = isHeroTop ? 33 : isHeroBottom ? 72 : isThreeCols ? 64 : bp.bookType === 'visual-novel' ? 56 : 68;
      items.push(
        makeStickerItem(
          propForPage,
          propX,
          propY,
          isThreeCols ? 16 : 17,
          { layerBand: idx === 1 ? 'mid' : 'front', zIndex: 4 },
        ),
      );
    }

    // Add a speech bubble or climax WordArt
    if (isClimax || bp.bookType === 'comic-book') {
      items.push(
        makeWordArtItem(
          isRetroRpg ? 'LEVEL UP!' : beat.wordArt,
          isRetroRpg ? 'pixel-arcade' : beat.wordArtPreset,
          isHeroTop ? 38 : 50,
          isHeroBottom ? 58 : 22,
        ),
      );
    }
    if (idx === 0 || isClimax || idx === bp.interiorPages - 1) {
      items.push(
        makeBubbleItem(
          beat.bubble,
          isHeroTop ? 40 : idx % 2 === 0 ? 54 : 46,
          isHeroTop ? 40 : isHeroBottom ? 80 : bp.bookType === 'comic-book' ? 38 : 34,
          isClimax && bp.bookType === 'comic-book' ? 'shout' : 'speech',
          'bottom-left',
        ),
      );
    }

    return {
      id: makeId('page'),
      role: 'story',
      background: { type: 'scene', sceneId },
      ...(panelLayout
        ? {
            panelLayout,
            panelBackgrounds: {
              0: { type: 'scene', sceneId },
              1: { type: 'scene', sceneId: nextSceneId },
              2: { type: 'scene', sceneId: idx % 2 === 0 ? 'comic-burst' : 'comic-cyan-burst' },
            },
          }
        : {}),
      foregroundId: bp.bookType === 'comic-book' ? null : bp.foregroundId,
      foregroundOpacity: 0.9,
      items,
      narration: beat.narration,
      speakerName: bp.bookType === 'visual-novel' || isRetroRpg ? bp.hero.name : undefined,
    };
  });

  const back: StoryPage = {
    id: makeId('back'),
    role: 'back-cover',
    background: {
      type: 'scene',
      sceneId: isRetroRpg ? 'pixel-castle-night' : coverIsDark ? coverScene : 'warm-paper',
    },
    foregroundId:
      bp.bookType === 'comic-book'
        ? 'comic-border'
        : isRetroRpg
          ? 'pixel-rpg-frame'
          : 'storybook-frame',
    foregroundOpacity: 0.95,
    items: [makeStickerItem(bp.hero, 50, 24, 17, { zIndex: 2 })],
    narration: '',
    backCoverMeta: {
      blurb: bp.sidekick
        ? `Join ${bp.hero.name} and ${bp.sidekick.name} on an unforgettable ${bp.arc} full of imagination and teamwork!`
        : `Join ${bp.hero.name} on an unforgettable ${bp.arc} built to customize and make your own!`,
      authorCredit: `By ${bp.author}`,
      showTheEndStamp: true,
      showBarcode: true,
      textColor: coverIsDark || isRetroRpg ? '#FEF9C3' : '#2A211B',
    },
  };

  if (bp.isCyoa) {
    const p1Id = makeId('page');
    const p2aId = makeId('page');
    const p2bId = makeId('page');
    const p3Id = makeId('page');
    const endGoodId = makeId('page');
    const endSillyId = makeId('page');
    const endSecretId = makeId('page');

    const sceneA = bp.scenes[0] ?? coverScene;
    const sceneB = bp.scenes[1] ?? sceneA;
    const sceneC = bp.scenes[2] ?? sceneB;
    const sceneD = bp.scenes[3] ?? sceneA;
    const heroName = bp.hero.name;
    const propName = bp.props[0]?.name ?? 'Sparkles';

    const makeCyoaPage = (opts: {
      id: string;
      pageTitle: string;
      sceneId: string;
      narration: string;
      bubble?: string;
      wordArt?: string;
      wordArtPreset?: WordArtPreset;
      flowMode: 'continue' | 'choices' | 'ending';
      choices?: StoryPage['choices'];
      nextPageId?: string | null;
      endingType?: StoryPage['endingType'];
      flipHero?: boolean;
    }): StoryPage => {
      const items: CanvasItem[] = [
        makeStickerItem(bp.hero, opts.flipHero ? 66 : 32, 64, bp.bookType === 'visual-novel' ? 22 : 24, {
          flipX: opts.flipHero,
          zIndex: 2,
        }),
      ];
      if (bp.sidekick) {
        items.push(
          makeStickerItem(bp.sidekick, opts.flipHero ? 34 : 68, 66, 21, {
            flipX: !opts.flipHero,
            zIndex: 3,
          }),
        );
      }
      if (bp.props[0]) {
        items.push(
          makeStickerItem(bp.props[0], 50, 70, 17, { layerBand: 'front', zIndex: 4 }),
        );
      }
      if (opts.wordArt) {
        items.push(
          makeWordArtItem(
            isRetroRpg ? opts.wordArt : opts.wordArt,
            isRetroRpg ? 'pixel-arcade' : (opts.wordArtPreset ?? 'comic-pop'),
            50,
            22,
          ),
        );
      }
      if (opts.bubble) {
        items.push(makeBubbleItem(opts.bubble, 52, 36, 'speech', 'bottom-left'));
      }
      return {
        id: opts.id,
        role: 'story',
        pageTitle: opts.pageTitle,
        background: { type: 'scene', sceneId: opts.sceneId },
        foregroundId: bp.bookType === 'comic-book' ? null : bp.foregroundId,
        foregroundOpacity: 0.9,
        items,
        narration: opts.narration,
        speakerName: bp.bookType === 'visual-novel' || isRetroRpg ? heroName : undefined,
        flowMode: opts.flowMode,
        ...(opts.choices ? { choices: opts.choices } : {}),
        ...(opts.nextPageId !== undefined ? { nextPageId: opts.nextPageId } : {}),
        ...(opts.endingType ? { endingType: opts.endingType } : {}),
      };
    };

    const cyoaPages: StoryPage[] = [
      makeCyoaPage({
        id: p1Id,
        pageTitle: 'The Crossroads',
        sceneId: sceneA,
        narration: beats[0].narration + ' Two paths open ahead—which way should you go?',
        bubble: 'Which way?',
        flowMode: 'choices',
        choices: [
          { id: makeId('ch'), label: `Follow the ${propName.toLowerCase()} trail`, targetPageId: p2aId, style: 'primary' },
          { id: makeId('ch'), label: 'Take the secret shortcut', targetPageId: p2bId, style: 'mystery' },
        ],
      }),
      makeCyoaPage({
        id: p2aId,
        pageTitle: 'Main Trail',
        sceneId: sceneB,
        narration: beats[1].narration + ' A shimmering gate stands right in front of you.',
        bubble: 'Look ahead!',
        flowMode: 'choices',
        choices: [
          { id: makeId('ch'), label: 'Team up at the bridge', targetPageId: p3Id, style: 'brave' },
          { id: makeId('ch'), label: 'Try a goofy trick', targetPageId: endSillyId, style: 'primary' },
        ],
      }),
      makeCyoaPage({
        id: p2bId,
        pageTitle: 'Secret Shortcut',
        sceneId: sceneC,
        narration: `Down the shortcut, ${heroName} spotted glowing footprints leading back to the bridge—and a mysterious hidden alcove.`,
        bubble: 'Whoa, hidden!',
        flipHero: true,
        flowMode: 'choices',
        choices: [
          { id: makeId('ch'), label: 'Meet at the bridge', targetPageId: p3Id, style: 'primary' },
          { id: makeId('ch'), label: 'Open the hidden alcove', targetPageId: endSecretId, style: 'mystery' },
        ],
      }),
      makeCyoaPage({
        id: p3Id,
        pageTitle: 'The Big Moment',
        sceneId: sceneD,
        narration: beats[2].narration + ' Both trails converged right here!',
        wordArt: isRetroRpg ? 'BOSS TIME!' : 'WHOA!',
        wordArtPreset: 'comic-pop',
        bubble: 'Ready?',
        flowMode: 'choices',
        choices: [
          { id: makeId('ch'), label: 'Celebrate the victory!', targetPageId: endGoodId, style: 'brave' },
          { id: makeId('ch'), label: 'Loop back to start', targetPageId: p1Id, style: 'danger' },
        ],
      }),
      makeCyoaPage({
        id: endGoodId,
        pageTitle: 'Heroic Victory',
        sceneId: sceneA,
        narration: beats[3].narration,
        wordArt: 'GOOD END!',
        wordArtPreset: 'rainbow-arc',
        bubble: 'We did it!',
        flowMode: 'ending',
        endingType: 'good',
      }),
      makeCyoaPage({
        id: endSillyId,
        pageTitle: 'Giggle Chaos',
        sceneId: sceneB,
        narration: `The goofy trick bounced the ${propName.toLowerCase()} high into the sky and made everyone laugh until bedtime!`,
        wordArt: 'BOING!',
        wordArtPreset: 'bold-outline',
        bubble: 'Haha, oops!',
        flowMode: 'ending',
        endingType: 'silly',
      }),
      makeCyoaPage({
        id: endSecretId,
        pageTitle: 'Hidden Discovery',
        sceneId: sceneC,
        narration: `Inside the hidden alcove, ${heroName} uncovered a secret map to even bigger adventures!`,
        wordArt: 'SECRET!',
        wordArtPreset: 'neon-glow',
        bubble: 'Found it!',
        flowMode: 'ending',
        endingType: 'neutral',
      }),
    ];

    cover.coverMeta = {
      ...cover.coverMeta!,
      subtitle: `${typeCfg.tagline} · Choose Your Own Adventure`,
    };
    const allCyoaPages: StoryPage[] = [cover, ...cyoaPages, back];
    const layout = computeAutoLayout(allCyoaPages);
    const positioned = allCyoaPages.map((p) => ({
      ...p,
      mapPos: layout[p.id],
    }));

    return {
      id: makeId('book'),
      title: bp.title,
      author: bp.author,
      bookType: bp.bookType,
      isCyoa: true,
      choiceButtonTheme: bp.choiceButtonTheme ?? getDefaultChoiceButtonTheme(bp.bookType),
      schemaVersion: 1,
      createdAt: now,
      updatedAt: now,
      pages: positioned,
    };
  }

  return {
    id: makeId('book'),
    title: bp.title,
    author: bp.author,
    bookType: bp.bookType,
    isCyoa: false,
    schemaVersion: 1,
    createdAt: now,
    updatedAt: now,
    pages: [cover, ...storyPages, back],
  };
}
