import type { BookType, CanvasItem, StoryBook, StoryPage } from '../types/storybook';
import { computeAutoLayout } from '../services/cyoaGraph';
import { makeId } from '../services/exportService';

export type CyoaTemplateId = 'dungeon' | 'lighthouse' | 'starship';

export interface CyoaTemplateEntry {
  id: CyoaTemplateId;
  title: string;
  emoji: string;
  bookType: BookType;
  badge: string;
  tagline: string;
  pageCount: number;
  endingsCount: number;
  book: StoryBook;
}

function stk(
  id: string,
  src: string,
  name: string,
  x: number,
  y: number,
  size: number,
  extra?: Partial<Extract<CanvasItem, { kind: 'sticker' }>>,
): CanvasItem {
  return {
    id,
    kind: 'sticker',
    src,
    name,
    x,
    y,
    width: size,
    height: size,
    rotation: 0,
    flipX: false,
    flipY: false,
    opacity: 1,
    layerBand: 'mid',
    zIndex: 2,
    animations: [],
    ...extra,
  };
}

function withAutoLayout(book: StoryBook): StoryBook {
  const layout = computeAutoLayout(book.pages);
  return {
    ...book,
    pages: book.pages.map((p) => ({
      ...p,
      mapPos: layout[p.id] ?? p.mapPos,
    })),
  };
}

const DUNGEON_PAGES: StoryPage[] = [
  {
    id: 'td-cover',
    role: 'front-cover',
    pageTitle: 'Front Cover',
    background: { type: 'scene', sceneId: 'pixel-overworld' },
    foregroundId: 'pixel-rpg-frame',
    foregroundOpacity: 1,
    narration: '',
    coverMeta: {
      title: 'The Dungeon of Two Doors',
      subtitle: 'Choose Your Own Adventure · 3 Endings',
      author: 'StoryCraft Arcade',
      textColor: '#1E293B',
      position: 'top',
      showBadge: true,
    },
    items: [
      stk('td-c1', '/stickers/pixel/px8-horned-knight.svg', 'Sir Pixel', 34, 66, 24),
      stk('td-c2', '/stickers/pixel/px8-blue-wizard.svg', 'Merlin 8-Bit', 66, 67, 22, { flipX: true, zIndex: 3 }),
    ],
  },
  {
    id: 'td-gate',
    role: 'story',
    pageTitle: 'Dungeon Gate',
    flowMode: 'choices',
    background: { type: 'scene', sceneId: 'pixel-dungeon' },
    foregroundId: 'pixel-rpg-frame',
    foregroundOpacity: 1,
    speakerName: 'SIR PIXEL',
    narration: 'Two doors rumble in the torchlight. An iron door clanks left, and a mossy tunnel hums right. Which way?',
    choices: [
      { id: 'td-ch1', label: 'Open the Iron Door', targetPageId: 'td-torch', style: 'danger' },
      { id: 'td-ch2', label: 'Crawl the Mossy Tunnel', targetPageId: 'td-tunnel', style: 'brave' },
    ],
    items: [
      stk('td-g1', '/stickers/pixel/px8-horned-knight.svg', 'Sir Pixel', 28, 68, 23),
      stk('td-g2', '/stickers/pixel/px8-blue-wizard.svg', 'Merlin 8-Bit', 72, 68, 21, { flipX: true, zIndex: 3 }),
    ],
  },
  {
    id: 'td-torch',
    role: 'story',
    pageTitle: 'Torch Hall',
    flowMode: 'choices',
    background: { type: 'scene', sceneId: 'pixel-dungeon' },
    foregroundId: 'pixel-rpg-frame',
    foregroundOpacity: 1,
    speakerName: 'SLIME BUDDY',
    narration: 'A bouncy Slime Buddy blocks the hall! Do you share your red potion or sprint toward the glowing cavern?',
    choices: [
      { id: 'td-ch3', label: 'Share the Red Potion', targetPageId: 'td-end-slime', style: 'brave' },
      { id: 'td-ch4', label: 'Dash to Dragon Cavern', targetPageId: 'td-dragon', style: 'danger' },
    ],
    items: [
      stk('td-t1', '/stickers/pixel/px8-horned-knight.svg', 'Sir Pixel', 24, 68, 22),
      stk('td-t2', '/stickers/pixel/px8-slime.svg', 'Slime Buddy', 58, 75, 17, { zIndex: 3 }),
      stk('td-t3', '/stickers/pixel/px16-flask-big-red.svg', 'Red Potion', 78, 74, 13, { layerBand: 'front', zIndex: 4 }),
    ],
  },
  {
    id: 'td-tunnel',
    role: 'story',
    pageTitle: 'Secret Tunnel',
    flowMode: 'choices',
    background: { type: 'scene', sceneId: 'pixel-forest' },
    foregroundId: 'pixel-rpg-frame',
    foregroundOpacity: 1,
    speakerName: 'MERLIN 8-BIT',
    narration: 'Glowing mushrooms line the secret tunnel! A stone stair leads to the Dragon Cavern, or pull the brass lever?',
    choices: [
      { id: 'td-ch5', label: 'Climb to Dragon Cavern', targetPageId: 'td-dragon', style: 'primary' },
      { id: 'td-ch6', label: 'Pull the Brass Lever', targetPageId: 'td-end-trap', style: 'mystery' },
    ],
    items: [
      stk('td-tn1', '/stickers/pixel/px8-blue-wizard.svg', 'Merlin 8-Bit', 30, 68, 22),
      stk('td-tn2', '/stickers/pixel/px8-treasure-chest.svg', 'Old Chest', 72, 74, 18, { zIndex: 3 }),
    ],
  },
  {
    id: 'td-dragon',
    role: 'story',
    pageTitle: 'Dragon Cavern',
    flowMode: 'choices',
    background: { type: 'scene', sceneId: 'pixel-lava-volcano' },
    foregroundId: 'pixel-rpg-frame',
    foregroundOpacity: 1,
    speakerName: 'BOSS DRAGON',
    narration: 'Both paths converge in the fiery cavern! The Red Dragon guards a shiny crown. Your final move?',
    choices: [
      { id: 'td-ch7', label: 'Offer to Share the Crown', targetPageId: 'td-end-gold', style: 'brave' },
      { id: 'td-ch8', label: 'Bounce Back Out the Trapdoor', targetPageId: 'td-end-trap', style: 'mystery' },
    ],
    items: [
      stk('td-d1', '/stickers/pixel/px8-horned-knight.svg', 'Sir Pixel', 24, 68, 22),
      stk('td-d2', '/stickers/pixel/px8-dragon.svg', 'Boss Dragon', 72, 58, 28, { flipX: true, zIndex: 3 }),
      stk('td-d3', '/stickers/pixel/px8-crown.svg', 'Shiny Crown', 48, 74, 14, { layerBand: 'front', zIndex: 4 }),
    ],
  },
  {
    id: 'td-end-gold',
    role: 'story',
    pageTitle: 'Royal Treasure',
    flowMode: 'ending',
    endingType: 'good',
    background: { type: 'scene', sceneId: 'pixel-castle-night' },
    foregroundId: 'pixel-rpg-frame',
    foregroundOpacity: 1,
    speakerName: 'NARRATOR',
    narration: 'The Dragon laughs happily and crowns you Honorary Keeper of the Pixel Chest! You win the Royal Ending!',
    items: [
      stk('td-eg1', '/stickers/pixel/px8-horned-knight.svg', 'Sir Pixel', 30, 68, 23),
      stk('td-eg2', '/stickers/pixel/px8-treasure-chest.svg', 'Golden Chest', 54, 74, 18, { zIndex: 3 }),
      stk('td-eg3', '/stickers/pixel/px8-crown.svg', 'Crown', 30, 44, 13, { layerBand: 'front', zIndex: 4 }),
    ],
  },
  {
    id: 'td-end-slime',
    role: 'story',
    pageTitle: 'Slime Best Friend',
    flowMode: 'ending',
    endingType: 'silly',
    background: { type: 'scene', sceneId: 'pixel-village' },
    foregroundId: 'pixel-rpg-frame',
    foregroundOpacity: 1,
    speakerName: 'SLIME BUDDY',
    narration: 'Boing! The Slime loves the berry potion so much it joins your party and opens a Pixel Lemonade Stand!',
    items: [
      stk('td-es1', '/stickers/pixel/px8-horned-knight.svg', 'Sir Pixel', 34, 68, 22),
      stk('td-es2', '/stickers/pixel/px8-slime.svg', 'Slime Buddy', 66, 72, 20, { zIndex: 3 }),
    ],
  },
  {
    id: 'td-end-trap',
    role: 'story',
    pageTitle: 'Trapdoor Escape',
    flowMode: 'ending',
    endingType: 'neutral',
    background: { type: 'scene', sceneId: 'pixel-ocean-quest' },
    foregroundId: 'pixel-rpg-frame',
    foregroundOpacity: 1,
    speakerName: 'MERLIN 8-BIT',
    narration: 'WHOOSH! A secret slide drops you straight onto a sunny island beach with a pirate ship waiting to explore!',
    items: [
      stk('td-et1', '/stickers/pixel/px8-blue-wizard.svg', 'Merlin 8-Bit', 28, 70, 21),
      stk('td-et2', '/stickers/pixel/px8-pirate-ship.svg', 'Pixel Ship', 68, 66, 26, { zIndex: 3 }),
    ],
  },
  {
    id: 'td-back',
    role: 'back-cover',
    pageTitle: 'Back Cover',
    background: { type: 'scene', sceneId: 'pixel-castle-night' },
    foregroundId: 'pixel-rpg-frame',
    foregroundOpacity: 1,
    narration: '',
    backCoverMeta: {
      blurb: 'A Choose Your Own Adventure template with converging branches and 3 endings. Remix any choice or add up to 100 pages!',
      authorCredit: 'StoryCraft CYOA Template',
      showTheEndStamp: true,
      showBarcode: true,
      textColor: '#FFFDF8',
    },
    items: [stk('td-bc1', '/stickers/pixel/px8-treasure-chest.svg', 'Golden Chest', 50, 28, 18)],
  },
];

const LIGHTHOUSE_PAGES: StoryPage[] = [
  {
    id: 'lh-cover',
    role: 'front-cover',
    pageTitle: 'Front Cover',
    background: { type: 'scene', sceneId: 'starry-night' },
    foregroundId: 'storybook-frame',
    foregroundOpacity: 0.95,
    narration: '',
    coverMeta: {
      title: 'Mystery of the Haunted Lighthouse',
      subtitle: 'Choose Your Own Adventure · 3 Endings',
      author: 'StoryCraft Press',
      textColor: '#FEF9C3',
      position: 'top',
      showBadge: true,
    },
    items: [
      stk('lh-c1', '/stickers/pixel/px8-lighthouse.svg', 'Old Lighthouse', 50, 62, 26),
      stk('lh-c2', '/stickers/openmoji/1F98A.svg', 'Fiona Fox', 26, 72, 20, { zIndex: 3 }),
      stk('lh-c3', '/stickers/openmoji/1F989.svg', 'Oliver Owl', 74, 48, 17, { zIndex: 3 }),
    ],
  },
  {
    id: 'lh-shore',
    role: 'story',
    pageTitle: 'Stormy Shore',
    flowMode: 'choices',
    background: { type: 'scene', sceneId: 'starry-night' },
    foregroundId: 'storybook-frame',
    foregroundOpacity: 0.9,
    narration: 'The lighthouse beacon flickers out during the storm! Fiona Fox hears music inside and spots glowing footprints near the rocks.',
    choices: [
      { id: 'lh-ch1', label: 'Knock on the Lighthouse Door', targetPageId: 'lh-stairs', style: 'brave' },
      { id: 'lh-ch2', label: 'Follow Footprints to the Cove', targetPageId: 'lh-cove', style: 'mystery' },
    ],
    items: [
      stk('lh-s1', '/stickers/openmoji/1F98A.svg', 'Fiona Fox', 28, 70, 22),
      stk('lh-s2', '/stickers/pixel/px8-lighthouse.svg', 'Lighthouse', 70, 56, 26, { zIndex: 3 }),
    ],
  },
  {
    id: 'lh-stairs',
    role: 'story',
    pageTitle: 'Spiral Stairs',
    flowMode: 'choices',
    background: { type: 'scene', sceneId: 'castle-courtyard' },
    foregroundId: 'storybook-frame',
    foregroundOpacity: 0.9,
    narration: 'Inside, a friendly Ghost hums along to a dusty piano. It points upstairs toward the Lantern Room.',
    choices: [
      { id: 'lh-ch3', label: 'Climb to the Lantern Room', targetPageId: 'lh-lantern', style: 'primary' },
      { id: 'lh-ch4', label: 'Jam with the Ghost Band!', targetPageId: 'lh-end-band', style: 'brave' },
    ],
    items: [
      stk('lh-st1', '/stickers/openmoji/1F98A.svg', 'Fiona Fox', 30, 68, 22),
      stk('lh-st2', '/stickers/openmoji/1F47B.svg', 'Friendly Ghost', 68, 62, 21, { zIndex: 3 }),
      stk('lh-st3', '/stickers/openmoji/1F3B5.svg', 'Music', 50, 38, 13, { layerBand: 'front', zIndex: 4 }),
    ],
  },
  {
    id: 'lh-cove',
    role: 'story',
    pageTitle: "Smuggler's Cove",
    flowMode: 'choices',
    background: { type: 'scene', sceneId: 'tropical-beach' },
    foregroundId: 'storybook-frame',
    foregroundOpacity: 0.9,
    narration: 'Down by the cove sits a tucked-away wooden chest beside a secret stone staircase back up to the Lantern Room.',
    choices: [
      { id: 'lh-ch5', label: 'Take Stairs to Lantern Room', targetPageId: 'lh-lantern', style: 'primary' },
      { id: 'lh-ch6', label: 'Peek Inside the Wooden Chest', targetPageId: 'lh-end-map', style: 'mystery' },
    ],
    items: [
      stk('lh-cv1', '/stickers/openmoji/1F98A.svg', 'Fiona Fox', 28, 68, 21),
      stk('lh-cv2', '/stickers/pixel/px8-treasure-chest.svg', 'Wooden Chest', 68, 72, 19, { zIndex: 3 }),
    ],
  },
  {
    id: 'lh-lantern',
    role: 'story',
    pageTitle: 'Lantern Room',
    flowMode: 'choices',
    background: { type: 'scene', sceneId: 'starry-night' },
    foregroundId: 'magic-sparkles',
    foregroundOpacity: 0.85,
    narration: 'Both trails lead to the sparkling glass top of the lighthouse! Oliver Owl waits beside the giant brass switch.',
    choices: [
      { id: 'lh-ch7', label: 'Switch On the Golden Beacon', targetPageId: 'lh-end-hero', style: 'brave' },
      { id: 'lh-ch8', label: 'Follow the Hidden Map Instead', targetPageId: 'lh-end-map', style: 'mystery' },
    ],
    items: [
      stk('lh-l1', '/stickers/openmoji/1F98A.svg', 'Fiona Fox', 30, 68, 22),
      stk('lh-l2', '/stickers/openmoji/1F989.svg', 'Oliver Owl', 70, 56, 20, { flipX: true, zIndex: 3 }),
      stk('lh-l3', '/stickers/openmoji/2728.svg', 'Beacon Spark', 50, 36, 16, { layerBand: 'front', zIndex: 4 }),
    ],
  },
  {
    id: 'lh-end-hero',
    role: 'story',
    pageTitle: 'Hero of the Harbor',
    flowMode: 'ending',
    endingType: 'good',
    background: { type: 'scene', sceneId: 'sunny-meadow' },
    foregroundId: 'storybook-frame',
    foregroundOpacity: 0.9,
    narration: 'WHOOSH! A warm beam lights the sea and guides every ship safely home. The town cheers for Fiona and Oliver!',
    items: [
      stk('lh-eh1', '/stickers/openmoji/1F98A.svg', 'Fiona Fox', 34, 68, 22),
      stk('lh-eh2', '/stickers/openmoji/1F3C6.svg', 'Harbor Trophy', 66, 68, 19, { zIndex: 3 }),
    ],
  },
  {
    id: 'lh-end-band',
    role: 'story',
    pageTitle: 'Ghost Band Concert',
    flowMode: 'ending',
    endingType: 'silly',
    background: { type: 'scene', sceneId: 'rainbow-hills' },
    foregroundId: 'magic-sparkles',
    foregroundOpacity: 0.9,
    narration: 'The Ghost wasn’t spooky at all—it just needed a drummer! Every Friday night the lighthouse hosts the silliest concert at sea.',
    items: [
      stk('lh-eb1', '/stickers/openmoji/1F47B.svg', 'Ghost Singer', 36, 66, 21),
      stk('lh-eb2', '/stickers/openmoji/1F98A.svg', 'Fiona Fox', 66, 68, 21, { flipX: true, zIndex: 3 }),
    ],
  },
  {
    id: 'lh-end-map',
    role: 'story',
    pageTitle: 'Secret Treasure Map',
    flowMode: 'ending',
    endingType: 'neutral',
    background: { type: 'scene', sceneId: 'tropical-beach' },
    foregroundId: 'storybook-frame',
    foregroundOpacity: 0.9,
    narration: 'Inside was a map to a glittering sea cave—and a tiny brass compass. Looks like tomorrow brings a brand-new adventure!',
    items: [
      stk('lh-em1', '/stickers/openmoji/1F98A.svg', 'Fiona Fox', 30, 68, 21),
      stk('lh-em2', '/stickers/pixel/px8-pirate-ship.svg', 'Harbor Ship', 68, 64, 24, { zIndex: 3 }),
    ],
  },
  {
    id: 'lh-back',
    role: 'back-cover',
    pageTitle: 'Back Cover',
    background: { type: 'scene', sceneId: 'starry-night' },
    foregroundId: 'storybook-frame',
    foregroundOpacity: 0.95,
    narration: '',
    backCoverMeta: {
      blurb: 'A cozy Choose Your Own Adventure mystery with converging trails and 3 endings. Edit any scene, button style, or branch!',
      authorCredit: 'StoryCraft CYOA Template',
      showTheEndStamp: true,
      showBarcode: true,
      textColor: '#FEF9C3',
    },
    items: [stk('lh-bc1', '/stickers/pixel/px8-lighthouse.svg', 'Lighthouse', 50, 26, 18)],
  },
];

const STARSHIP_PAGES: StoryPage[] = [
  {
    id: 'ss-cover',
    role: 'front-cover',
    pageTitle: 'Front Cover',
    background: { type: 'scene', sceneId: 'outer-space' },
    foregroundId: 'comic-border',
    foregroundOpacity: 0.95,
    narration: '',
    coverMeta: {
      title: 'Starship Rescue Mission',
      subtitle: 'Choose Your Own Adventure · 3 Endings',
      author: 'StoryCraft Comics',
      textColor: '#FEF9C3',
      position: 'top',
      showBadge: true,
    },
    items: [
      stk('ss-c1', '/stickers/openmoji/1F9D1-200D-1F680.svg', 'Capt. Nova', 30, 68, 23),
      stk('ss-c2', '/stickers/openmoji/1F680.svg', 'Rocket', 54, 62, 22, { rotation: 18, zIndex: 3 }),
      stk('ss-c3', '/stickers/openmoji/1F916.svg', 'Beep-Boop', 74, 70, 20, { zIndex: 3 }),
    ],
  },
  {
    id: 'ss-signal',
    role: 'story',
    pageTitle: 'Distress Signal!',
    flowMode: 'choices',
    background: { type: 'scene', sceneId: 'outer-space' },
    panelLayout: 'split-v',
    panelBackgrounds: {
      0: { type: 'scene', sceneId: 'outer-space' },
      1: { type: 'scene', sceneId: 'comic-burst' },
    },
    foregroundId: null,
    foregroundOpacity: 1,
    narration: 'BEEP! A distress call blasts across the cockpit. Do you warp through the Asteroid Belt or scan the Moon Base first?',
    choices: [
      { id: 'ss-ch1', label: 'Warp to the Asteroid Belt', targetPageId: 'ss-asteroid', style: 'danger' },
      { id: 'ss-ch2', label: 'Scan the Moon Base', targetPageId: 'ss-moon', style: 'primary' },
    ],
    items: [
      stk('ss-sg1', '/stickers/openmoji/1F9D1-200D-1F680.svg', 'Capt. Nova', 26, 60, 24),
      stk('ss-sg2', '/stickers/openmoji/1F916.svg', 'Beep-Boop', 74, 60, 24, { zIndex: 3 }),
    ],
  },
  {
    id: 'ss-asteroid',
    role: 'story',
    pageTitle: 'Asteroid Belt',
    flowMode: 'choices',
    background: { type: 'scene', sceneId: 'comic-burst' },
    foregroundId: 'comic-border',
    foregroundOpacity: 0.9,
    narration: 'WHOOSH! Dodge floating space rocks! The Alien Mothership dead ahead—or detour to a glowing Moon Crater?',
    choices: [
      { id: 'ss-ch3', label: 'Fly Straight to Mothership', targetPageId: 'ss-ship', style: 'danger' },
      { id: 'ss-ch4', label: 'Detour to Moon Crater', targetPageId: 'ss-end-moon', style: 'mystery' },
    ],
    items: [
      stk('ss-a1', '/stickers/openmoji/1F680.svg', 'Rocket', 32, 58, 26, { rotation: 25 }),
      stk('ss-a2', '/stickers/openmoji/1F47D.svg', 'Signal Ping', 72, 58, 20, { zIndex: 3 }),
    ],
  },
  {
    id: 'ss-moon',
    role: 'story',
    pageTitle: 'Moon Base',
    flowMode: 'choices',
    background: { type: 'scene', sceneId: 'moon-surface' },
    foregroundId: 'comic-border',
    foregroundOpacity: 0.9,
    narration: 'Beep-Boop finds a fresh slice of space pizza and a warp gate pointing straight to the Alien Mothership!',
    choices: [
      { id: 'ss-ch5', label: 'Warp to Alien Mothership', targetPageId: 'ss-ship', style: 'brave' },
      { id: 'ss-ch6', label: 'Stay & Explore Moon Base', targetPageId: 'ss-end-moon', style: 'primary' },
    ],
    items: [
      stk('ss-m1', '/stickers/openmoji/1F916.svg', 'Beep-Boop', 30, 64, 22),
      stk('ss-m2', '/stickers/openmoji/1F355.svg', 'Space Pizza', 70, 68, 18, { zIndex: 3 }),
    ],
  },
  {
    id: 'ss-ship',
    role: 'story',
    pageTitle: 'Alien Mothership',
    flowMode: 'choices',
    background: { type: 'scene', sceneId: 'comic-cyan-burst' },
    foregroundId: 'comic-border',
    foregroundOpacity: 0.9,
    narration: 'Both routes converge at the Alien Mothership! The alien captain looks hungry—and very grumpy.',
    choices: [
      { id: 'ss-ch7', label: 'Free the Ship with Hero Beams', targetPageId: 'ss-end-hero', style: 'brave' },
      { id: 'ss-ch8', label: 'Share Hot Space Pizza!', targetPageId: 'ss-end-pizza', style: 'primary' },
    ],
    items: [
      stk('ss-sh1', '/stickers/openmoji/1F9D1-200D-1F680.svg', 'Capt. Nova', 26, 62, 23),
      stk('ss-sh2', '/stickers/openmoji/1F47D.svg', 'Alien Captain', 72, 60, 24, { zIndex: 3 }),
    ],
  },
  {
    id: 'ss-end-hero',
    role: 'story',
    pageTitle: 'Galactic Hero Rescue',
    flowMode: 'ending',
    endingType: 'good',
    background: { type: 'scene', sceneId: 'outer-space' },
    foregroundId: 'comic-border',
    foregroundOpacity: 0.95,
    narration: 'KABOOM—of kindness! Nova frees the trapped crew and earns the shiny Star Medal of the Galaxy!',
    items: [
      stk('ss-eh1', '/stickers/openmoji/1F9D1-200D-1F680.svg', 'Capt. Nova', 34, 66, 23),
      stk('ss-eh2', '/stickers/openmoji/1F3C6.svg', 'Star Medal', 66, 64, 20, { zIndex: 3 }),
    ],
  },
  {
    id: 'ss-end-pizza',
    role: 'story',
    pageTitle: 'Pizza Party Ending',
    flowMode: 'ending',
    endingType: 'silly',
    background: { type: 'scene', sceneId: 'comic-burst' },
    foregroundId: 'comic-border',
    foregroundOpacity: 0.95,
    narration: 'The alien wasn’t a villain—it just forgot lunch! Now the whole galaxy throws a zero-gravity pizza party!',
    items: [
      stk('ss-ep1', '/stickers/openmoji/1F47D.svg', 'Alien Buddy', 30, 64, 21),
      stk('ss-ep2', '/stickers/openmoji/1F355.svg', 'Space Pizza', 52, 66, 18, { zIndex: 3 }),
      stk('ss-ep3', '/stickers/openmoji/1F916.svg', 'Beep-Boop', 74, 64, 21, { zIndex: 3 }),
    ],
  },
  {
    id: 'ss-end-moon',
    role: 'story',
    pageTitle: 'Moon Detour Ending',
    flowMode: 'ending',
    endingType: 'neutral',
    background: { type: 'scene', sceneId: 'moon-surface' },
    foregroundId: 'comic-border',
    foregroundOpacity: 0.95,
    narration: 'You discover a bouncing crater playground on the Moon. Mission paused—let’s come back after one more jump!',
    items: [
      stk('ss-em1', '/stickers/openmoji/1F9D1-200D-1F680.svg', 'Capt. Nova', 32, 62, 22),
      stk('ss-em2', '/stickers/openmoji/1F680.svg', 'Rocket', 68, 60, 22, { zIndex: 3 }),
    ],
  },
  {
    id: 'ss-back',
    role: 'back-cover',
    pageTitle: 'Back Cover',
    background: { type: 'scene', sceneId: 'outer-space' },
    foregroundId: 'comic-border',
    foregroundOpacity: 0.95,
    narration: '',
    backCoverMeta: {
      blurb: 'A cosmic Choose Your Own Adventure comic with converging panels and 3 wild endings. Swap buttons or expand up to 100 pages!',
      authorCredit: 'StoryCraft CYOA Template',
      showTheEndStamp: true,
      showBarcode: true,
      textColor: '#FEF9C3',
    },
    items: [stk('ss-bc1', '/stickers/openmoji/1F680.svg', 'Rocket', 50, 28, 18)],
  },
];

export const CYOA_TEMPLATES: CyoaTemplateEntry[] = [
  {
    id: 'dungeon',
    title: 'The Dungeon of Two Doors',
    emoji: '🏰',
    bookType: 'retro-rpg',
    badge: 'Choose Your Own Adventure',
    tagline: 'Retro 8-Bit RPG · Converging dungeon paths & 3 endings',
    pageCount: DUNGEON_PAGES.length,
    endingsCount: 3,
    book: withAutoLayout({
      id: 'tpl-cyoa-dungeon',
      title: 'The Dungeon of Two Doors',
      author: 'StoryCraft Arcade',
      bookType: 'retro-rpg',
      isCyoa: true,
      choiceButtonTheme: 'retro-rpg',
      schemaVersion: 1,
      createdAt: '2026-12-27T00:00:00.000Z',
      updatedAt: '2026-12-27T00:00:00.000Z',
      pages: DUNGEON_PAGES,
    }),
  },
  {
    id: 'lighthouse',
    title: 'Mystery of the Haunted Lighthouse',
    emoji: '🏮',
    bookType: 'picture-book',
    badge: 'Choose Your Own Adventure',
    tagline: 'Picture Book · Haunted seaside mystery & 3 endings',
    pageCount: LIGHTHOUSE_PAGES.length,
    endingsCount: 3,
    book: withAutoLayout({
      id: 'tpl-cyoa-lighthouse',
      title: 'Mystery of the Haunted Lighthouse',
      author: 'StoryCraft Press',
      bookType: 'picture-book',
      isCyoa: true,
      choiceButtonTheme: 'storybook',
      schemaVersion: 1,
      createdAt: '2026-12-27T00:00:00.000Z',
      updatedAt: '2026-12-27T00:00:00.000Z',
      pages: LIGHTHOUSE_PAGES,
    }),
  },
  {
    id: 'starship',
    title: 'Starship Rescue Mission',
    emoji: '🚀',
    bookType: 'comic-book',
    badge: 'Choose Your Own Adventure',
    tagline: 'Comic Book · Space rescue mission & 3 wild endings',
    pageCount: STARSHIP_PAGES.length,
    endingsCount: 3,
    book: withAutoLayout({
      id: 'tpl-cyoa-starship',
      title: 'Starship Rescue Mission',
      author: 'StoryCraft Comics',
      bookType: 'comic-book',
      isCyoa: true,
      choiceButtonTheme: 'comic',
      schemaVersion: 1,
      createdAt: '2026-12-27T00:00:00.000Z',
      updatedAt: '2026-12-27T00:00:00.000Z',
      pages: STARSHIP_PAGES,
    }),
  },
];

export function cloneTemplateBook(templateId: CyoaTemplateId): StoryBook {
  const entry = CYOA_TEMPLATES.find((t) => t.id === templateId) ?? CYOA_TEMPLATES[0];
  const now = new Date().toISOString();
  const cloned = JSON.parse(JSON.stringify(entry.book)) as StoryBook;
  cloned.id = makeId('cyoa');
  cloned.createdAt = now;
  cloned.updatedAt = now;
  return cloned;
}
