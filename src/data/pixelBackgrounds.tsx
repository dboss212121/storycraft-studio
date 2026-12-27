import type { BackgroundScene } from './backgroundsCatalog';

/**
 * 12 crisp 8-bit / 16-bit pixel art backgrounds built on a 160x120 pixel grid.
 * Uses solid hex bands with shapeRendering="crispEdges" so EVERY sky, hill,
 * brick, tree, water, and lava color can be individually edited or randomized!
 */
export const PIXEL_BACKGROUND_SCENES: BackgroundScene[] = [
  {
    id: 'pixel-overworld',
    name: '8-Bit Overworld',
    category: 'pixel',
    tags: ['pixel', '8-bit', 'retro', 'rpg', 'meadow', 'hills', 'sky', 'sun', 'day', 'outdoor'],
    previewBg: 'linear-gradient(180deg, #38BDF8 0%, #7DD3FC 55%, #22C55E 55%, #15803D 100%)',
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="scene-svg">
        {/* Sky bands */}
        <rect width="160" height="72" fill="#38BDF8" />
        <rect y="36" width="160" height="22" fill="#7DD3FC" />
        <rect y="58" width="160" height="16" fill="#BAE6FD" />
        {/* Pixel Sun */}
        <rect x="122" y="12" width="16" height="16" fill="#FACC15" />
        <rect x="120" y="14" width="20" height="12" fill="#FACC15" />
        <rect x="124" y="10" width="12" height="20" fill="#FACC15" />
        <rect x="126" y="14" width="8" height="8" fill="#FEF08A" />
        {/* Blocky clouds */}
        <g fill="#FFFFFF">
          <rect x="16" y="18" width="26" height="6" />
          <rect x="20" y="14" width="16" height="4" />
          <rect x="24" y="10" width="8" height="4" />
          <rect x="68" y="26" width="24" height="5" />
          <rect x="74" y="22" width="12" height="4" />
        </g>
        {/* Distant pixel mountains */}
        <g fill="#16A34A">
          <rect x="6" y="62" width="38" height="12" />
          <rect x="12" y="56" width="26" height="6" />
          <rect x="18" y="52" width="14" height="4" />
          <rect x="86" y="60" width="44" height="14" />
          <rect x="94" y="54" width="28" height="6" />
          <rect x="102" y="50" width="12" height="4" />
        </g>
        {/* Ground & grass */}
        <rect y="72" width="160" height="48" fill="#22C55E" />
        <rect y="72" width="160" height="5" fill="#4ADE80" />
        <rect y="94" width="160" height="26" fill="#15803D" />
        {/* Dirt quest path */}
        <g fill="#D97706">
          <rect x="66" y="72" width="18" height="8" />
          <rect x="62" y="80" width="24" height="10" />
          <rect x="58" y="90" width="30" height="12" />
          <rect x="52" y="102" width="38" height="18" />
        </g>
        <g fill="#FBBF24">
          <rect x="70" y="74" width="10" height="4" />
          <rect x="66" y="82" width="14" height="6" />
          <rect x="62" y="94" width="18" height="6" />
          <rect x="58" y="106" width="22" height="8" />
        </g>
        {/* Blocky trees */}
        <g fill="#78350F">
          <rect x="14" y="70" width="4" height="12" />
          <rect x="36" y="66" width="4" height="12" />
          <rect x="134" y="68" width="4" height="14" />
        </g>
        <g fill="#166534">
          <rect x="8" y="58" width="16" height="12" />
          <rect x="11" y="52" width="10" height="6" />
          <rect x="30" y="54" width="16" height="12" />
          <rect x="33" y="48" width="10" height="6" />
          <rect x="128" y="54" width="16" height="14" />
          <rect x="131" y="48" width="10" height="6" />
        </g>
        {/* Tiny pixel flowers */}
        <g fill="#EF4444">
          <rect x="24" y="86" width="3" height="3" />
          <rect x="114" y="84" width="3" height="3" />
          <rect x="102" y="104" width="3" height="3" />
        </g>
        <g fill="#FFFFFF">
          <rect x="32" y="102" width="3" height="3" />
          <rect x="138" y="98" width="3" height="3" />
        </g>
      </svg>
    ),
  },
  {
    id: 'pixel-dungeon',
    name: '8-Bit Dungeon',
    category: 'pixel',
    tags: ['pixel', '8-bit', '16-bit', 'dungeon', 'castle', 'rpg', 'torch', 'stone', 'cave', 'dark'],
    previewBg: 'linear-gradient(180deg, #1E293B 0%, #334155 60%, #0F172A 100%)',
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="scene-svg">
        {/* Back wall */}
        <rect width="160" height="80" fill="#1E293B" />
        {/* Stone bricks */}
        <g fill="#334155">
          <rect x="2" y="2" width="22" height="10" /><rect x="28" y="2" width="22" height="10" /><rect x="54" y="2" width="22" height="10" /><rect x="80" y="2" width="22" height="10" /><rect x="106" y="2" width="22" height="10" /><rect x="132" y="2" width="26" height="10" />
          <rect x="14" y="16" width="22" height="10" /><rect x="40" y="16" width="22" height="10" /><rect x="66" y="16" width="22" height="10" /><rect x="92" y="16" width="22" height="10" /><rect x="118" y="16" width="22" height="10" /><rect x="144" y="16" width="16" height="10" />
          <rect x="2" y="30" width="22" height="10" /><rect x="28" y="30" width="22" height="10" /><rect x="54" y="30" width="22" height="10" /><rect x="80" y="30" width="22" height="10" /><rect x="106" y="30" width="22" height="10" /><rect x="132" y="30" width="26" height="10" />
          <rect x="14" y="44" width="22" height="10" /><rect x="40" y="44" width="22" height="10" /><rect x="66" y="44" width="22" height="10" /><rect x="92" y="44" width="22" height="10" /><rect x="118" y="44" width="22" height="10" /><rect x="144" y="44" width="16" height="10" />
          <rect x="2" y="58" width="22" height="10" /><rect x="28" y="58" width="22" height="10" /><rect x="54" y="58" width="22" height="10" /><rect x="80" y="58" width="22" height="10" /><rect x="106" y="58" width="22" height="10" /><rect x="132" y="58" width="26" height="10" />
        </g>
        {/* Dungeon Arch Door */}
        <rect x="62" y="34" width="36" height="46" fill="#0F172A" />
        <rect x="66" y="28" width="28" height="6" fill="#0F172A" />
        <rect x="58" y="34" width="4" height="46" fill="#475569" />
        <rect x="98" y="34" width="4" height="46" fill="#475569" />
        <rect x="62" y="24" width="36" height="4" fill="#475569" />
        {/* Iron bars */}
        <g fill="#64748B">
          <rect x="68" y="32" width="2" height="48" />
          <rect x="76" y="30" width="2" height="50" />
          <rect x="84" y="30" width="2" height="50" />
          <rect x="92" y="32" width="2" height="48" />
          <rect x="62" y="50" width="36" height="2" />
        </g>
        {/* Banners */}
        <rect x="20" y="18" width="14" height="32" fill="#B91C1C" />
        <rect x="23" y="22" width="8" height="16" fill="#FACC15" />
        <rect x="20" y="50" width="4" height="6" fill="#B91C1C" />
        <rect x="30" y="50" width="4" height="6" fill="#B91C1C" />
        <rect x="126" y="18" width="14" height="32" fill="#B91C1C" />
        <rect x="129" y="22" width="8" height="16" fill="#FACC15" />
        <rect x="126" y="50" width="4" height="6" fill="#B91C1C" />
        <rect x="136" y="50" width="4" height="6" fill="#B91C1C" />
        {/* Torches */}
        <g>
          <rect x="46" y="42" width="4" height="12" fill="#78350F" />
          <rect x="44" y="34" width="8" height="8" fill="#F97316" />
          <rect x="46" y="32" width="4" height="6" fill="#FACC15" />
          <rect x="110" y="42" width="4" height="12" fill="#78350F" />
          <rect x="108" y="34" width="8" height="8" fill="#F97316" />
          <rect x="110" y="32" width="4" height="6" fill="#FACC15" />
        </g>
        {/* Floor flagstones */}
        <rect y="80" width="160" height="40" fill="#0F172A" />
        <g fill="#475569">
          <rect x="2" y="82" width="28" height="12" /><rect x="34" y="82" width="28" height="12" /><rect x="66" y="82" width="28" height="12" /><rect x="98" y="82" width="28" height="12" /><rect x="130" y="82" width="28" height="12" />
          <rect x="16" y="98" width="28" height="12" /><rect x="48" y="98" width="28" height="12" /><rect x="80" y="98" width="28" height="12" /><rect x="112" y="98" width="28" height="12" /><rect x="144" y="98" width="14" height="12" />
          <rect x="2" y="112" width="32" height="8" /><rect x="38" y="112" width="32" height="8" /><rect x="74" y="112" width="32" height="8" /><rect x="110" y="112" width="32" height="8" /><rect x="146" y="112" width="14" height="8" />
        </g>
      </svg>
    ),
  },
  {
    id: 'pixel-castle-night',
    name: '8-Bit Starry Castle',
    category: 'pixel',
    tags: ['pixel', '8-bit', 'castle', 'night', 'stars', 'moon', 'rpg', 'fantasy', 'kingdom'],
    previewBg: 'linear-gradient(180deg, #0B1026 0%, #1E293B 65%, #14532D 100%)',
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="scene-svg">
        <rect width="160" height="120" fill="#0B1026" />
        <rect y="52" width="160" height="38" fill="#172554" />
        {/* Pixel Moon */}
        <rect x="118" y="12" width="18" height="18" fill="#FEF08A" />
        <rect x="116" y="15" width="22" height="12" fill="#FEF08A" />
        <rect x="121" y="10" width="12" height="22" fill="#FEF08A" />
        <rect x="128" y="14" width="10" height="10" fill="#0B1026" />
        {/* Stars */}
        <g fill="#FFFFFF">
          <rect x="12" y="10" width="2" height="2" /><rect x="34" y="22" width="2" height="2" />
          <rect x="58" y="12" width="2" height="2" /><rect x="86" y="20" width="2" height="2" />
          <rect x="18" y="38" width="2" height="2" /><rect x="148" y="34" width="2" height="2" />
          <rect x="100" y="8" width="2" height="2" /><rect x="44" y="42" width="2" height="2" />
        </g>
        {/* Distant Castle Silhouette */}
        <g fill="#334155">
          <rect x="44" y="48" width="72" height="44" />
          <rect x="38" y="34" width="16" height="58" />
          <rect x="106" y="34" width="16" height="58" />
          <rect x="68" y="26" width="24" height="66" />
          {/* Crenellations */}
          <rect x="36" y="30" width="4" height="4" /><rect x="44" y="30" width="4" height="4" /><rect x="52" y="30" width="4" height="4" />
          <rect x="104" y="30" width="4" height="4" /><rect x="112" y="30" width="4" height="4" /><rect x="120" y="30" width="4" height="4" />
        </g>
        {/* Castle roofs */}
        <g fill="#DC2626">
          <rect x="66" y="22" width="28" height="4" />
          <rect x="70" y="18" width="20" height="4" />
          <rect x="74" y="14" width="12" height="4" />
          <rect x="78" y="10" width="4" height="4" />
        </g>
        {/* Glowing windows */}
        <g fill="#FACC15">
          <rect x="44" y="42" width="4" height="6" />
          <rect x="112" y="42" width="4" height="6" />
          <rect x="74" y="38" width="4" height="8" />
          <rect x="82" y="38" width="4" height="8" />
          <rect x="56" y="60" width="4" height="6" />
          <rect x="100" y="60" width="4" height="6" />
        </g>
        {/* Gate */}
        <rect x="72" y="70" width="16" height="22" fill="#0F172A" />
        {/* Ground */}
        <rect y="88" width="160" height="32" fill="#14532D" />
        <rect y="88" width="160" height="4" fill="#16A34A" />
        <rect x="70" y="92" width="20" height="28" fill="#64748B" />
      </svg>
    ),
  },
  {
    id: 'pixel-lava-volcano',
    name: '8-Bit Lava Volcano',
    category: 'pixel',
    tags: ['pixel', '8-bit', 'lava', 'volcano', 'fire', 'boss', 'dragon', 'rpg', 'cave'],
    previewBg: 'linear-gradient(180deg, #450A0A 0%, #991B1B 60%, #F97316 100%)',
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="scene-svg">
        <rect width="160" height="120" fill="#450A0A" />
        <rect y="36" width="160" height="34" fill="#7F1D1D" />
        <rect y="64" width="160" height="24" fill="#B91C1C" />
        {/* Volcano peak */}
        <g fill="#1C1917">
          <rect x="34" y="62" width="92" height="30" />
          <rect x="46" y="48" width="68" height="14" />
          <rect x="58" y="34" width="44" height="14" />
          <rect x="64" y="24" width="32" height="10" />
        </g>
        {/* Lava flow */}
        <g fill="#F97316">
          <rect x="68" y="24" width="24" height="6" />
          <rect x="74" y="30" width="12" height="24" />
          <rect x="70" y="54" width="18" height="18" />
          <rect x="78" y="72" width="14" height="18" />
        </g>
        <g fill="#FACC15">
          <rect x="74" y="24" width="12" height="4" />
          <rect x="78" y="34" width="4" height="20" />
          <rect x="74" y="58" width="6" height="10" />
        </g>
        {/* Foreground lava river & obsidian ground */}
        <rect y="88" width="160" height="32" fill="#292524" />
        <rect y="98" width="160" height="12" fill="#F97316" />
        <rect y="102" width="160" height="4" fill="#FACC15" />
        {/* Stepping stones */}
        <g fill="#44403C">
          <rect x="20" y="96" width="20" height="16" />
          <rect x="68" y="94" width="24" height="18" />
          <rect x="118" y="96" width="22" height="16" />
        </g>
      </svg>
    ),
  },
  {
    id: 'pixel-village',
    name: '8-Bit Pixel Village',
    category: 'pixel',
    tags: ['pixel', '8-bit', 'village', 'town', 'house', 'rpg', 'day', 'cozy', 'outdoor'],
    previewBg: 'linear-gradient(180deg, #60A5FA 0%, #BAE6FD 60%, #4ADE80 60%, #16A34A 100%)',
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="scene-svg">
        <rect width="160" height="78" fill="#60A5FA" />
        <rect y="48" width="160" height="30" fill="#BAE6FD" />
        {/* Clouds */}
        <g fill="#FFFFFF">
          <rect x="20" y="14" width="26" height="6" /><rect x="26" y="10" width="14" height="4" />
          <rect x="110" y="20" width="30" height="6" /><rect x="118" y="16" width="16" height="4" />
        </g>
        {/* Ground & cobblestone road */}
        <rect y="76" width="160" height="44" fill="#22C55E" />
        <rect y="94" width="160" height="18" fill="#CBD5E1" />
        <rect y="96" width="160" height="2" fill="#94A3B8" />
        {/* House 1 */}
        <rect x="16" y="54" width="40" height="28" fill="#FEF3C7" />
        <rect x="12" y="48" width="48" height="6" fill="#DC2626" />
        <rect x="18" y="42" width="36" height="6" fill="#DC2626" />
        <rect x="24" y="38" width="24" height="4" fill="#DC2626" />
        <rect x="30" y="64" width="12" height="18" fill="#78350F" />
        <rect x="20" y="60" width="6" height="6" fill="#38BDF8" />
        <rect x="46" y="60" width="6" height="6" fill="#38BDF8" />
        {/* House 2 */}
        <rect x="92" y="50" width="46" height="32" fill="#FDE68A" />
        <rect x="88" y="44" width="54" height="6" fill="#2563EB" />
        <rect x="94" y="38" width="42" height="6" fill="#2563EB" />
        <rect x="102" y="34" width="26" height="4" fill="#2563EB" />
        <rect x="110" y="62" width="12" height="20" fill="#92400E" />
        <rect x="96" y="56" width="8" height="8" fill="#38BDF8" />
        <rect x="126" y="56" width="8" height="8" fill="#38BDF8" />
        {/* Fence */}
        <g fill="#D97706">
          <rect x="60" y="72" width="26" height="3" />
          <rect x="62" y="68" width="3" height="12" />
          <rect x="70" y="68" width="3" height="12" />
          <rect x="78" y="68" width="3" height="12" />
        </g>
      </svg>
    ),
  },
  {
    id: 'pixel-forest',
    name: '8-Bit Deep Woods',
    category: 'pixel',
    tags: ['pixel', '8-bit', 'forest', 'woods', 'trees', 'nature', 'rpg', 'green', 'outdoor'],
    previewBg: 'linear-gradient(180deg, #064E3B 0%, #166534 55%, #14532D 100%)',
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="scene-svg">
        <rect width="160" height="120" fill="#064E3B" />
        <rect y="36" width="160" height="48" fill="#065F46" />
        {/* Light shafts */}
        <g fill="#10B981" opacity="0.35">
          <rect x="30" y="0" width="18" height="90" />
          <rect x="96" y="0" width="22" height="90" />
        </g>
        {/* Tree trunks */}
        <g fill="#78350F">
          <rect x="10" y="34" width="12" height="58" />
          <rect x="52" y="28" width="14" height="64" />
          <rect x="102" y="32" width="12" height="60" />
          <rect x="138" y="26" width="14" height="66" />
        </g>
        {/* Canopy blocks */}
        <g fill="#16A34A">
          <rect width="160" height="24" />
          <rect x="0" y="24" width="42" height="16" />
          <rect x="48" y="24" width="46" height="14" />
          <rect x="108" y="24" width="52" height="18" />
        </g>
        <g fill="#4ADE80">
          <rect x="8" y="8" width="26" height="10" />
          <rect x="60" y="6" width="32" height="12" />
          <rect x="116" y="8" width="30" height="10" />
        </g>
        {/* Mossy floor */}
        <rect y="86" width="160" height="34" fill="#14532D" />
        <rect y="86" width="160" height="6" fill="#22C55E" />
        {/* Pixel mushrooms */}
        <g fill="#EF4444">
          <rect x="36" y="92" width="8" height="4" />
          <rect x="122" y="96" width="10" height="5" />
        </g>
        <g fill="#FEF3C7">
          <rect x="38" y="96" width="4" height="4" />
          <rect x="125" y="101" width="4" height="4" />
        </g>
      </svg>
    ),
  },
  {
    id: 'pixel-snow-peaks',
    name: '8-Bit Snow Peaks',
    category: 'pixel',
    tags: ['pixel', '8-bit', 'snow', 'ice', 'winter', 'mountain', 'cold', 'rpg', 'outdoor'],
    previewBg: 'linear-gradient(180deg, #1E3A8A 0%, #60A5FA 55%, #F8FAFC 100%)',
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="scene-svg">
        <rect width="160" height="80" fill="#3B82F6" />
        <rect y="40" width="160" height="40" fill="#93C5FD" />
        {/* Mountains */}
        <g fill="#64748B">
          <rect x="8" y="54" width="60" height="36" />
          <rect x="20" y="40" width="36" height="14" />
          <rect x="28" y="28" width="20" height="12" />
          <rect x="82" y="48" width="70" height="42" />
          <rect x="96" y="34" width="42" height="14" />
          <rect x="108" y="20" width="18" height="14" />
        </g>
        {/* Snow caps */}
        <g fill="#FFFFFF">
          <rect x="28" y="28" width="20" height="10" />
          <rect x="24" y="38" width="28" height="6" />
          <rect x="108" y="20" width="18" height="10" />
          <rect x="102" y="30" width="30" height="8" />
        </g>
        {/* Snow ground */}
        <rect y="82" width="160" height="38" fill="#F8FAFC" />
        <rect y="98" width="160" height="22" fill="#BAE6FD" />
        {/* Falling pixel snow */}
        <g fill="#FFFFFF">
          <rect x="14" y="14" width="3" height="3" /><rect x="64" y="24" width="3" height="3" />
          <rect x="88" y="10" width="3" height="3" /><rect x="144" y="26" width="3" height="3" />
          <rect x="46" y="64" width="3" height="3" /><rect x="128" y="60" width="3" height="3" />
        </g>
      </svg>
    ),
  },
  {
    id: 'pixel-space-arcade',
    name: '8-Bit Starfield',
    category: 'pixel',
    tags: ['pixel', '8-bit', 'space', 'arcade', 'stars', 'planet', 'sci-fi', 'rocket', 'night'],
    previewBg: 'linear-gradient(180deg, #020617 0%, #0F172A 65%, #1E1B4B 100%)',
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="scene-svg">
        <rect width="160" height="120" fill="#020617" />
        {/* Nebula blocks */}
        <g fill="#1E293B">
          <rect x="16" y="18" width="44" height="18" />
          <rect x="96" y="64" width="48" height="22" />
        </g>
        {/* Stars */}
        <g fill="#FFFFFF">
          <rect x="10" y="12" width="2" height="2" /><rect x="34" y="28" width="2" height="2" />
          <rect x="72" y="14" width="2" height="2" /><rect x="114" y="10" width="2" height="2" />
          <rect x="146" y="22" width="2" height="2" /><rect x="24" y="76" width="2" height="2" />
          <rect x="64" y="88" width="2" height="2" /><rect x="132" y="96" width="2" height="2" />
          <rect x="100" y="42" width="2" height="2" /><rect x="46" y="54" width="2" height="2" />
        </g>
        <g fill="#38BDF8">
          <rect x="86" y="26" width="3" height="3" /><rect x="20" y="98" width="3" height="3" />
          <rect x="142" y="58" width="3" height="3" />
        </g>
        {/* Ringed Pixel Planet */}
        <rect x="108" y="18" width="26" height="26" fill="#F97316" />
        <rect x="104" y="22" width="34" height="18" fill="#F97316" />
        <rect x="112" y="22" width="16" height="6" fill="#FACC15" />
        <rect x="96" y="30" width="50" height="4" fill="#FDE68A" />
        {/* Moon surface */}
        <rect y="94" width="160" height="26" fill="#475569" />
        <rect y="94" width="160" height="4" fill="#94A3B8" />
        <g fill="#334155">
          <rect x="22" y="102" width="16" height="6" />
          <rect x="92" y="106" width="22" height="6" />
          <rect x="134" y="100" width="14" height="5" />
        </g>
      </svg>
    ),
  },
  {
    id: 'pixel-ocean-quest',
    name: '8-Bit Ocean Quest',
    category: 'pixel',
    tags: ['pixel', '8-bit', 'ocean', 'beach', 'sea', 'water', 'island', 'rpg', 'day'],
    previewBg: 'linear-gradient(180deg, #38BDF8 0%, #0284C7 62%, #FDE047 100%)',
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="scene-svg">
        <rect width="160" height="58" fill="#38BDF8" />
        <rect y="36" width="160" height="22" fill="#7DD3FC" />
        {/* Pixel Sun */}
        <rect x="24" y="12" width="16" height="16" fill="#FACC15" />
        <rect x="26" y="14" width="12" height="12" fill="#FEF08A" />
        {/* Ocean waves */}
        <rect y="58" width="160" height="40" fill="#0284C7" />
        <g fill="#38BDF8">
          <rect x="10" y="64" width="18" height="3" /><rect x="64" y="68" width="22" height="3" />
          <rect x="118" y="62" width="20" height="3" /><rect x="34" y="80" width="24" height="3" />
          <rect x="92" y="84" width="20" height="3" />
        </g>
        {/* Sandy island / beach */}
        <rect y="94" width="160" height="26" fill="#FACC15" />
        <rect y="94" width="160" height="4" fill="#FEF08A" />
        <rect x="104" y="48" width="38" height="14" fill="#FDE047" />
        {/* Palm tree on island */}
        <rect x="120" y="28" width="4" height="22" fill="#92400E" />
        <g fill="#16A34A">
          <rect x="110" y="24" width="24" height="6" />
          <rect x="106" y="28" width="8" height="4" />
          <rect x="130" y="28" width="8" height="4" />
        </g>
      </svg>
    ),
  },
  {
    id: 'pixel-desert-ruins',
    name: '8-Bit Desert Ruins',
    category: 'pixel',
    tags: ['pixel', '8-bit', 'desert', 'sand', 'pyramid', 'ruins', 'sun', 'rpg', 'adventure'],
    previewBg: 'linear-gradient(180deg, #F59E0B 0%, #FDE68A 58%, #D97706 100%)',
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="scene-svg">
        <rect width="160" height="72" fill="#F59E0B" />
        <rect y="34" width="160" height="38" fill="#FDE68A" />
        <rect x="120" y="14" width="18" height="18" fill="#FFFBEB" />
        {/* Pixel Pyramids */}
        <g fill="#D97706">
          <rect x="16" y="64" width="60" height="14" />
          <rect x="26" y="52" width="40" height="12" />
          <rect x="36" y="40" width="20" height="12" />
          <rect x="42" y="34" width="8" height="6" />
        </g>
        <g fill="#B45309">
          <rect x="92" y="66" width="46" height="12" />
          <rect x="100" y="56" width="30" height="10" />
          <rect x="108" y="48" width="14" height="8" />
        </g>
        {/* Dunes */}
        <rect y="76" width="160" height="44" fill="#FBBF24" />
        <rect y="94" width="160" height="26" fill="#D97706" />
        {/* Cactus */}
        <g fill="#15803D">
          <rect x="138" y="68" width="6" height="26" />
          <rect x="132" y="76" width="6" height="4" />
          <rect x="132" y="70" width="4" height="6" />
          <rect x="144" y="78" width="6" height="4" />
          <rect x="146" y="72" width="4" height="6" />
        </g>
      </svg>
    ),
  },
  {
    id: 'pixel-cyber-city',
    name: '8-Bit Retro City',
    category: 'pixel',
    tags: ['pixel', '8-bit', 'city', 'night', 'neon', 'arcade', 'street', 'cars', 'buildings'],
    previewBg: 'linear-gradient(180deg, #0F172A 0%, #1E293B 62%, #334155 100%)',
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="scene-svg">
        <rect width="160" height="88" fill="#0F172A" />
        <rect y="48" width="160" height="40" fill="#1E293B" />
        {/* Skyline buildings */}
        <rect x="6" y="34" width="24" height="54" fill="#334155" />
        <rect x="34" y="18" width="28" height="70" fill="#475569" />
        <rect x="68" y="42" width="26" height="46" fill="#334155" />
        <rect x="100" y="24" width="30" height="64" fill="#475569" />
        <rect x="134" y="36" width="22" height="52" fill="#334155" />
        {/* Lit pixel windows */}
        <g fill="#FACC15">
          <rect x="10" y="40" width="4" height="4" /><rect x="20" y="40" width="4" height="4" />
          <rect x="10" y="54" width="4" height="4" /><rect x="20" y="64" width="4" height="4" />
          <rect x="40" y="24" width="4" height="4" /><rect x="52" y="34" width="4" height="4" />
          <rect x="40" y="48" width="4" height="4" /><rect x="52" y="58" width="4" height="4" />
          <rect x="106" y="32" width="4" height="4" /><rect x="118" y="44" width="4" height="4" />
        </g>
        <g fill="#22D3EE">
          <rect x="74" y="50" width="4" height="4" /><rect x="84" y="60" width="4" height="4" />
          <rect x="140" y="44" width="4" height="4" /><rect x="140" y="60" width="4" height="4" />
        </g>
        {/* Pixel Road */}
        <rect y="88" width="160" height="32" fill="#1E293B" />
        <rect y="88" width="160" height="4" fill="#94A3B8" />
        <g fill="#FACC15">
          <rect x="8" y="104" width="16" height="3" />
          <rect x="42" y="104" width="16" height="3" />
          <rect x="76" y="104" width="16" height="3" />
          <rect x="110" y="104" width="16" height="3" />
          <rect x="142" y="104" width="16" height="3" />
        </g>
      </svg>
    ),
  },
  {
    id: 'pixel-tavern',
    name: '8-Bit Cozy Inn',
    category: 'pixel',
    tags: ['pixel', '8-bit', 'indoor', 'inn', 'tavern', 'cozy', 'wood', 'rpg', 'home', 'room'],
    previewBg: 'linear-gradient(180deg, #78350F 0%, #92400E 65%, #451A03 100%)',
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges" className="scene-svg">
        {/* Wood wall */}
        <rect width="160" height="82" fill="#92400E" />
        <g fill="#78350F">
          <rect y="18" width="160" height="2" />
          <rect y="38" width="160" height="2" />
          <rect y="58" width="160" height="2" />
          <rect x="0" y="0" width="8" height="82" />
          <rect x="152" y="0" width="8" height="82" />
        </g>
        {/* Night window */}
        <rect x="26" y="20" width="28" height="28" fill="#1E3A8A" />
        <rect x="24" y="18" width="32" height="3" fill="#451A03" />
        <rect x="24" y="48" width="32" height="3" fill="#451A03" />
        <rect x="39" y="20" width="2" height="28" fill="#451A03" />
        <rect x="26" y="33" width="28" height="2" fill="#451A03" />
        <rect x="44" y="24" width="4" height="4" fill="#FEF08A" />
        {/* Fireplace */}
        <rect x="104" y="42" width="36" height="40" fill="#64748B" />
        <rect x="112" y="56" width="20" height="26" fill="#1C1917" />
        <rect x="116" y="64" width="12" height="12" fill="#F97316" />
        <rect x="119" y="66" width="6" height="8" fill="#FACC15" />
        {/* Plank floor */}
        <rect y="82" width="160" height="38" fill="#B45309" />
        <g fill="#78350F">
          <rect y="94" width="160" height="2" />
          <rect y="106" width="160" height="2" />
        </g>
        {/* Cozy red rug */}
        <rect x="40" y="90" width="80" height="20" fill="#B91C1C" />
        <rect x="46" y="94" width="68" height="12" fill="#EF4444" />
      </svg>
    ),
  },
];
