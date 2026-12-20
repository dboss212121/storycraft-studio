import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const OPENMOJI_JSON = path.join(ROOT, 'node_modules/openmoji/data/openmoji.json');
const SVG_SRC_DIR = path.join(ROOT, 'node_modules/openmoji/color/svg');
const SVG_OUT_DIR = path.join(ROOT, 'public/stickers/openmoji');
const CATALOG_OUT = path.join(ROOT, 'src/data/openmojiCatalog.json');

const SYNONYMS = {
  dog: ['puppy', 'pup', 'hound', 'pet', 'canine', 'bark', 'woof'],
  puppy: ['dog', 'pet', 'cute'],
  cat: ['kitty', 'kitten', 'feline', 'pet', 'meow'],
  bear: ['teddy', 'grizzly', 'forest', 'woods', 'cub'],
  fox: ['forest', 'woods', 'sly', 'orange', 'animal'],
  wolf: ['forest', 'howl', 'pack', 'wild'],
  lion: ['king', 'safari', 'jungle', 'roar', 'mane'],
  tiger: ['jungle', 'stripes', 'safari', 'roar'],
  rabbit: ['bunny', 'hare', 'hop', 'easter', 'pet'],
  turtle: ['tortoise', 'shell', 'slow', 'ocean', 'reptile'],
  frog: ['toad', 'pond', 'jump', 'green', 'ribbit'],
  dinosaur: ['dino', 'prehistoric', 'jurassic', 'fossil', 'monster'],
  t_rex: ['dino', 'dinosaur', 'trex', 'jurassic'],
  sauropod: ['dino', 'dinosaur', 'brontosaurus', 'jurassic'],
  dragon: ['fantasy', 'magic', 'fire', 'castle', 'knight', 'myth'],
  unicorn: ['fantasy', 'magic', 'rainbow', 'horse', 'sparkle', 'myth'],
  bird: ['fly', 'wings', 'feather', 'sky', 'chirp'],
  owl: ['night', 'wise', 'forest', 'bird', 'hoot'],
  eagle: ['hawk', 'sky', 'fly', 'bird', 'mountain'],
  duck: ['pond', 'quack', 'bird', 'water'],
  penguin: ['snow', 'ice', 'arctic', 'winter', 'bird'],
  butterfly: ['bug', 'insect', 'wings', 'garden', 'spring', 'pretty'],
  bee: ['honey', 'buzz', 'bug', 'insect', 'flower'],
  lady: ['ladybug', 'beetle', 'bug', 'insect', 'red'],
  fish: ['ocean', 'sea', 'swim', 'water', 'underwater'],
  whale: ['ocean', 'sea', 'giant', 'splash', 'underwater'],
  dolphin: ['ocean', 'sea', 'swim', 'smart', 'underwater'],
  shark: ['ocean', 'sea', 'fin', 'underwater'],
  octopus: ['ocean', 'sea', 'tentacles', 'underwater'],
  horse: ['pony', 'farm', 'gallop', 'ride', 'stallion'],
  cow: ['farm', 'milk', 'moo', 'pasture'],
  pig: ['farm', 'oink', 'pink', 'mud'],
  sheep: ['farm', 'wool', 'lamb', 'baa', 'fluffy'],
  tree: ['forest', 'woods', 'nature', 'park', 'green', 'leaf'],
  pine: ['forest', 'evergreen', 'christmas', 'woods', 'mountain'],
  flower: ['garden', 'blossom', 'petal', 'spring', 'plant'],
  rose: ['flower', 'garden', 'red', 'love'],
  sunflower: ['flower', 'yellow', 'summer', 'garden'],
  sun: ['sunny', 'bright', 'sky', 'day', 'warm', 'weather'],
  moon: ['night', 'space', 'sleep', 'sky', 'lunar'],
  cloud: ['sky', 'fluffy', 'weather', 'day'],
  rain: ['weather', 'storm', 'wet', 'drop', 'sky'],
  snow: ['winter', 'cold', 'ice', 'frost', 'weather'],
  rainbow: ['sky', 'colorful', 'magic', 'weather', 'arc'],
  lightning: ['storm', 'thunder', 'zap', 'bolt', 'weather'],
  mountain: ['peak', 'hill', 'climb', 'nature', 'hike', 'snow'],
  volcano: ['lava', 'mountain', 'eruption', 'fire', 'nature'],
  car: ['auto', 'automobile', 'drive', 'road', 'vehicle', 'sedan'],
  automobile: ['car', 'auto', 'drive', 'road', 'vehicle'],
  taxi: ['cab', 'car', 'city', 'ride'],
  bus: ['school', 'transit', 'city', 'ride', 'vehicle'],
  truck: ['pickup', 'cargo', 'drive', 'road', 'big'],
  fire: ['firetruck', 'emergency', 'rescue', 'siren'],
  police: ['cop', 'emergency', 'patrol', 'siren'],
  ambulance: ['hospital', 'emergency', 'rescue', 'medical'],
  train: ['railroad', 'locomotive', 'choo', 'tracks', 'travel'],
  locomotive: ['train', 'steam', 'railroad', 'tracks'],
  airplane: ['plane', 'jet', 'fly', 'sky', 'travel', 'airport'],
  helicopter: ['chopper', 'fly', 'sky', 'rescue'],
  rocket: ['space', 'blast', 'astronaut', 'moon', 'ship', 'launch'],
  ship: ['boat', 'ocean', 'sail', 'sea', 'cruise'],
  sailboat: ['boat', 'sail', 'ocean', 'sea', 'wind', 'lake'],
  bicycle: ['bike', 'cycle', 'ride', 'park', 'pedal'],
  scooter: ['ride', 'wheels', 'street', 'park'],
  tractor: ['farm', 'field', 'truck', 'harvest'],
  house: ['home', 'cottage', 'family', 'roof', 'building'],
  castle: ['palace', 'kingdom', 'royal', 'knight', 'princess', 'dragon', 'medieval'],
  school: ['classroom', 'learn', 'teacher', 'study', 'kids'],
  hospital: ['doctor', 'nurse', 'clinic', 'health'],
  tent: ['camp', 'camping', 'forest', 'nature', 'outdoor'],
  lighthouse: ['ocean', 'beach', 'coast', 'tower', 'light'],
  bridge: ['river', 'city', 'cross', 'road'],
  city: ['skyline', 'town', 'buildings', 'urban', 'night'],
  hut: ['cabin', 'woods', 'cottage', 'village'],
  wizard: ['mage', 'magic', 'spell', 'fantasy', 'wand'],
  fairy: ['magic', 'wings', 'fantasy', 'pixie', 'sparkle'],
  superhero: ['hero', 'cape', 'comic', 'power', 'save'],
  supervillain: ['villain', 'comic', 'cape', 'power'],
  astronaut: ['space', 'moon', 'rocket', 'stars', 'helmet'],
  robot: ['bot', 'sci-fi', 'future', 'machine', 'tech'],
  ghost: ['spooky', 'halloween', 'boo', 'cute'],
  pirate: ['ship', 'treasure', 'sea', 'ocean', 'adventure'],
  prince: ['royal', 'castle', 'crown', 'kingdom'],
  princess: ['royal', 'castle', 'crown', 'kingdom'],
  mermaid: ['ocean', 'sea', 'fantasy', 'underwater'],
  elf: ['fantasy', 'magic', 'forest', 'ears'],
  genie: ['magic', 'lamp', 'wish', 'fantasy'],
  vampire: ['halloween', 'spooky', 'fantasy', 'bat'],
  detective: ['mystery', 'clue', 'sleuth', 'spy'],
  crown: ['king', 'queen', 'royal', 'princess', 'gold'],
  sword: ['knight', 'castle', 'battle', 'fantasy'],
  shield: ['knight', 'castle', 'protect', 'armor'],
  book: ['read', 'story', 'library', 'school'],
  balloon: ['party', 'birthday', 'float', 'sky'],
  gift: ['present', 'birthday', 'party', 'box'],
  cake: ['birthday', 'party', 'dessert', 'sweet'],
  pizza: ['food', 'cheese', 'slice', 'dinner'],
  picnic: ['basket', 'park', 'outdoor', 'food'],
  apple: ['fruit', 'red', 'food', 'school', 'snack'],
  guitar: ['music', 'rock', 'instrument', 'play'],
  star: ['sky', 'night', 'sparkle', 'shape', 'gold'],
  heart: ['love', 'cute', 'shape', 'red'],
  arrow: ['direction', 'point', 'move', 'sign', 'next'],
  sparkle: ['magic', 'shine', 'twinkle', 'glitter', 'star'],
  telescope: ['space', 'stars', 'moon', 'science'],
  map: ['treasure', 'travel', 'adventure', 'explore'],
  compass: ['explore', 'direction', 'adventure', 'map'],
  key: ['lock', 'secret', 'door', 'treasure'],
  lamp: ['light', 'home', 'glow', 'magic'],
  camera: ['photo', 'picture', 'snap'],
  trophy: ['win', 'prize', 'award', 'champion'],
  umbrella: ['rain', 'weather', 'beach', 'shade'],
};

const SKIP_SUBGROUPS = new Set([
  'hair-style',
  'skin-tone',
  'country-flag',
  'subdivision-flag',
  'regional-indicator',
  'keycap',
  'currency',
  'gender',
  'brand',
  'queer-symbols',
  'ui-element',
  'alphanum',
  'av-symbol',
  'religion',
  'zodiac',
  'math',
  'time',
  'flags',
  'healthcare',
  'medical',
  'office',
  'phone',
  'interaction',
  'symbol-other',
  'symbols',
  'other-symbol',
  'hand-fingers-closed',
  'hand-fingers-partial',
  'hand-single-finger',
  'person-symbol',
  'body-parts',
]);

function mapCategory(entry) {
  const { group, subgroups, annotation = '' } = entry;
  const lower = annotation.toLowerCase();

  if (group === 'flags' || group === 'component' || group === 'extras-unicode') {
    return null;
  }
  if (SKIP_SUBGROUPS.has(subgroups)) return null;

  // Animals
  if (group === 'animals-nature' && subgroups.startsWith('animal-')) {
    return { category: 'animals', subcategory: subgroups.replace('animal-', '') };
  }
  if (group === 'extras-openmoji' && subgroups === 'animals-nature') {
    if (/(tree|plant|leaf|flower|seed|garden|sprout|grass|forest)/.test(lower)) {
      return { category: 'nature', subcategory: 'plants' };
    }
    return { category: 'animals', subcategory: 'wildlife' };
  }

  // Nature & Weather
  if (group === 'animals-nature' && subgroups.startsWith('plant-')) {
    return { category: 'nature', subcategory: subgroups.replace('plant-', '') };
  }
  if (
    group === 'travel-places' &&
    (subgroups === 'sky-weather' || subgroups === 'place-geographic')
  ) {
    return { category: 'nature', subcategory: subgroups === 'sky-weather' ? 'sky & weather' : 'landscapes' };
  }
  if (group === 'extras-openmoji' && subgroups === 'gardening') {
    return { category: 'nature', subcategory: 'garden' };
  }

  // Vehicles
  if (
    group === 'travel-places' &&
    (subgroups === 'transport-ground' ||
      subgroups === 'transport-air' ||
      subgroups === 'transport-water')
  ) {
    return { category: 'vehicles', subcategory: subgroups.replace('transport-', '') };
  }

  // Buildings & Places
  if (
    group === 'travel-places' &&
    (subgroups === 'place-building' ||
      subgroups === 'place-other' ||
      subgroups === 'hotel' ||
      subgroups === 'place-map')
  ) {
    return { category: 'buildings', subcategory: subgroups.replace('place-', '') };
  }

  // Characters & Expressions
  if (group === 'people-body') {
    if (
      subgroups === 'person-fantasy' ||
      subgroups === 'person' ||
      subgroups === 'family' ||
      subgroups === 'person-resting' ||
      subgroups === 'person-gesture'
    ) {
      return { category: 'characters', subcategory: subgroups.replace('person-', '') };
    }
    if (subgroups === 'person-role') {
      // Keep iconic storybook roles without overwhelming with gender variants
      if (/\b(man|woman)\b/.test(lower) && !/(old|super|mer|fairy|vamp|wizard|genie|zombie)/.test(lower)) {
        return null;
      }
      return { category: 'characters', subcategory: 'roles' };
    }
    if (subgroups === 'person-sport' || subgroups === 'person-activity') {
      if (/\b(man|woman)\b/.test(lower)) return null;
      return { category: 'characters', subcategory: 'activities' };
    }
  }
  if (group === 'smileys-emotion') {
    if (
      subgroups === 'face-smiling' ||
      subgroups === 'face-affection' ||
      subgroups === 'face-costume' ||
      subgroups === 'face-hat' ||
      subgroups === 'face-glasses' ||
      subgroups === 'face-sleepy' ||
      subgroups === 'face-tongue' ||
      subgroups === 'cat-face' ||
      subgroups === 'monkey-face'
    ) {
      return { category: 'characters', subcategory: 'expressions' };
    }
    if (subgroups === 'heart' || subgroups === 'emotion') {
      return { category: 'arrows-shapes', subcategory: subgroups };
    }
  }

  // Arrows & Shapes
  if (
    group === 'symbols' &&
    (subgroups === 'arrow' ||
      subgroups === 'geometric' ||
      subgroups === 'punctuation' ||
      subgroups === 'transport-sign' ||
      subgroups === 'warning')
  ) {
    return { category: 'arrows-shapes', subcategory: subgroups };
  }

  // Items (food, toys, tools, music, clothing, sports, books, household)
  if (group === 'activities') {
    return { category: 'items', subcategory: subgroups };
  }
  if (group === 'objects') {
    if (
      subgroups === 'book-paper' ||
      subgroups === 'clothing' ||
      subgroups === 'household' ||
      subgroups === 'light-video' ||
      subgroups === 'lock' ||
      subgroups === 'mail' ||
      subgroups === 'money' ||
      subgroups === 'music' ||
      subgroups === 'musical-instrument' ||
      subgroups === 'other-object' ||
      subgroups === 'science' ||
      subgroups === 'sound' ||
      subgroups === 'tool' ||
      subgroups === 'writing' ||
      subgroups === 'computer'
    ) {
      return { category: 'items', subcategory: subgroups };
    }
  }
  if (group === 'food-drink') {
    if (
      subgroups === 'food-fruit' ||
      subgroups === 'food-vegetable' ||
      subgroups === 'food-sweet' ||
      subgroups === 'drink' ||
      subgroups === 'food-prepared' ||
      subgroups === 'dishware'
    ) {
      return { category: 'items', subcategory: 'food & drink' };
    }
  }

  return null;
}

function buildTags(entry, category, subcategory) {
  const tagSet = new Set();
  const addPhrase = (str) => {
    if (!str) return;
    const cleaned = String(str)
      .toLowerCase()
      .replace(/[^\w\s-]/g, ' ')
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2 && t !== 'and' && t !== 'the' && t !== 'with' && t !== 'for');
    for (const token of cleaned) {
      tagSet.add(token);
    }
  };

  addPhrase(entry.annotation);
  addPhrase(entry.tags);
  addPhrase(entry.openmoji_tags);
  addPhrase(category);
  addPhrase(subcategory);

  // Add synonyms for matching keywords
  for (const tag of Array.from(tagSet)) {
    const syns = SYNONYMS[tag];
    if (syns) {
      for (const s of syns) tagSet.add(s);
    }
  }

  // Handle multi-word special names
  const lowerAnn = (entry.annotation || '').toLowerCase();
  if (lowerAnn.includes('t-rex')) {
    SYNONYMS.t_rex.forEach((s) => tagSet.add(s));
  }
  if (lowerAnn.includes('fire engine')) {
    ['firetruck', 'fire', 'truck', 'rescue', 'emergency', 'vehicle'].forEach((s) => tagSet.add(s));
  }
  if (lowerAnn.includes('school bus')) {
    ['school', 'bus', 'kids', 'vehicle'].forEach((s) => tagSet.add(s));
  }

  return Array.from(tagSet).sort();
}

function titleCase(str) {
  if (!str) return '';
  return str
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function main() {
  const raw = JSON.parse(fs.readFileSync(OPENMOJI_JSON, 'utf8'));
  fs.mkdirSync(SVG_OUT_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(CATALOG_OUT), { recursive: true });

  // Clean output directory for idempotent rebuilds
  for (const f of fs.readdirSync(SVG_OUT_DIR)) {
    if (f.endsWith('.svg')) {
      fs.unlinkSync(path.join(SVG_OUT_DIR, f));
    }
  }

  const seenHex = new Set();
  const catalog = [];

  for (const entry of raw) {
    // Skip skin tone / hair variants & duplicates
    if (entry.skintone) continue;
    if (!entry.hexcode) continue;
    if (entry.hexcode.includes('200D-2640') || entry.hexcode.includes('200D-2642')) continue;
    if (seenHex.has(entry.hexcode)) continue;

    // Exclude obscure arrow variants & clutter
    const ann = (entry.annotation || '').toLowerCase();
    if (ann.startsWith('regional indicator')) continue;
    if (ann.includes('button') && entry.group === 'symbols') continue;
    if (ann.includes('clockwise') || ann.includes('counterclockwise')) continue;
    if (entry.subgroups === 'sky-weather' && /o’clock|thirty/.test(ann)) continue;
    if (entry.group === 'smileys-emotion' && ann.includes('kiss mark')) continue;
    if (entry.subgroups === 'arrow' && /end arrow|soon arrow|on! arrow|top arrow|back arrow/.test(ann)) {
      // keep those fun comic sign arrows
    }

    const mapped = mapCategory(entry);
    if (!mapped) continue;

    // Skip overly dense duplicate vehicle/food entries if any
    const svgSrc = path.join(SVG_SRC_DIR, `${entry.hexcode}.svg`);
    if (!fs.existsSync(svgSrc)) continue;

    seenHex.add(entry.hexcode);
    fs.copyFileSync(svgSrc, path.join(SVG_OUT_DIR, `${entry.hexcode}.svg`));

    catalog.push({
      id: `om-${entry.hexcode.toLowerCase()}`,
      hexcode: entry.hexcode,
      name: titleCase(entry.annotation),
      category: mapped.category,
      subcategory: titleCase(mapped.subcategory),
      tags: buildTags(entry, mapped.category, mapped.subcategory),
      src: `/stickers/openmoji/${entry.hexcode}.svg`,
    });
  }

  // Sort nicely by category, then name
  const order = {
    animals: 0,
    nature: 1,
    characters: 2,
    vehicles: 3,
    buildings: 4,
    items: 5,
    'arrows-shapes': 6,
  };
  catalog.sort((a, b) => {
    const diff = (order[a.category] ?? 99) - (order[b.category] ?? 99);
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name);
  });

  fs.writeFileSync(CATALOG_OUT, JSON.stringify(catalog, null, 2));

  // Emit a single minified SVG bundle so the app loads all stickers in 1 request
  // instead of firing hundreds of concurrent SVG requests (avoids proxy 403 throttling).
  const bundle = {};
  for (const item of catalog) {
    const rawSvg = fs.readFileSync(path.join(SVG_OUT_DIR, `${item.hexcode}.svg`), 'utf8');
    bundle[item.hexcode] = rawSvg
      .replace(/<\?xml[^>]*\?>/g, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\s+/g, ' ')
      .replace(/>\s+</g, '><')
      .trim();
  }
  const bundleOut = path.join(ROOT, 'public/stickers/openmoji-bundle.json');
  fs.writeFileSync(bundleOut, JSON.stringify(bundle));

  // Print summary
  const counts = {};
  for (const item of catalog) {
    counts[item.category] = (counts[item.category] || 0) + 1;
  }
  console.log(`Generated ${catalog.length} curated OpenMoji stickers + single bundle:`);
  for (const [cat, count] of Object.entries(counts)) {
    console.log(`  - ${cat}: ${count}`);
  }
  console.log(`Bundle size: ${(fs.statSync(bundleOut).size / 1024 / 1024).toFixed(2)} MB raw`);
}

main();
