import type { ReactNode } from 'react';

export interface ForegroundOverlay {
  id: string;
  name: string;
  tags: string[];
  render: () => ReactNode;
}

export const FOREGROUND_OVERLAYS: ForegroundOverlay[] = [
  {
    id: 'meadow-grass',
    name: 'Meadow Grass & Flowers',
    tags: ['grass', 'flowers', 'nature', 'meadow', 'spring', 'garden'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" className="scene-svg">
        <g fill="#2F855A">
          <path d="M-10 600 L10 530 L32 600 Z" />
          <path d="M22 600 L48 518 L70 600 Z" fill="#38A169" />
          <path d="M58 600 L78 542 L98 600 Z" />
          <path d="M120 600 L145 535 L168 600 Z" fill="#38A169" />
          <path d="M220 600 L242 548 L266 600 Z" />
          <path d="M350 600 L372 546 L396 600 Z" fill="#38A169" />
          <path d="M500 600 L525 538 L552 600 Z" />
          <path d="M620 600 L648 525 L678 600 Z" fill="#38A169" />
          <path d="M695 600 L722 515 L750 600 Z" />
          <path d="M740 600 L770 528 L810 600 Z" fill="#276749" />
          <rect x="0" y="572" width="800" height="28" fill="#276749" />
        </g>
        <g>
          <circle cx="52" cy="542" r="9" fill="#FFFFFF" /><circle cx="52" cy="542" r="4" fill="#FACC15" />
          <circle cx="152" cy="554" r="8" fill="#FBCFE8" /><circle cx="152" cy="554" r="3.5" fill="#F59E0B" />
          <circle cx="645" cy="545" r="9" fill="#FEF08A" /><circle cx="645" cy="545" r="4" fill="#F97316" />
          <circle cx="728" cy="536" r="8" fill="#FFFFFF" /><circle cx="728" cy="536" r="3.5" fill="#FACC15" />
        </g>
      </svg>
    ),
  },
  {
    id: 'forest-canopy',
    name: 'Forest Canopy Frame',
    tags: ['leaves', 'forest', 'trees', 'woods', 'nature', 'frame'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="none" className="scene-svg">
        <g fill="#1E5631">
          <circle cx="10" cy="10" r="95" />
          <circle cx="115" cy="-10" r="78" fill="#2E7D4F" />
          <circle cx="790" cy="10" r="98" />
          <circle cx="680" cy="-12" r="75" fill="#2E7D4F" />
          <circle cx="-18" cy="135" r="65" fill="#256B3E" />
          <circle cx="818" cy="135" r="68" fill="#256B3E" />
        </g>
        <g fill="#4C956C" opacity="0.88">
          <circle cx="55" cy="68" r="24" />
          <circle cx="745" cy="62" r="26" />
        </g>
      </svg>
    ),
  },
  {
    id: 'corner-clouds',
    name: 'Fluffy Corner Clouds',
    tags: ['clouds', 'sky', 'soft', 'dreamy', 'frame', 'weather'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="none" className="scene-svg">
        <g fill="#FFFFFF" opacity="0.88">
          <circle cx="35" cy="595" r="80" />
          <circle cx="120" cy="605" r="64" />
          <circle cx="205" cy="615" r="46" />
          <circle cx="770" cy="595" r="84" />
          <circle cx="680" cy="605" r="62" />
          <circle cx="595" cy="615" r="44" />
          <circle cx="40" cy="-15" r="56" opacity="0.7" />
          <circle cx="765" cy="-15" r="58" opacity="0.7" />
        </g>
      </svg>
    ),
  },
  {
    id: 'ocean-waves',
    name: 'Ocean Waves',
    tags: ['waves', 'ocean', 'sea', 'water', 'beach', 'boat'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" className="scene-svg">
        <path d="M0 540 Q100 505 200 540 T400 540 T600 540 T800 540 V600 H0 Z" fill="#0284C7" opacity="0.85" />
        <path d="M0 562 Q100 532 200 562 T400 562 T600 562 T800 562 V600 H0 Z" fill="#38BDF8" opacity="0.92" />
        <path d="M0 542 Q100 507 200 542 T400 542 T600 542 T800 542" fill="none" stroke="#FFFFFF" strokeWidth="5" opacity="0.75" />
      </svg>
    ),
  },
  {
    id: 'falling-snow',
    name: 'Falling Snow',
    tags: ['snow', 'winter', 'cold', 'weather', 'flakes', 'holiday'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <g fill="#FFFFFF" opacity="0.9">
          {[
            [60, 70, 5], [140, 145, 7], [220, 60, 4], [310, 190, 6], [420, 85, 5],
            [510, 155, 8], [600, 70, 5], [710, 130, 6], [95, 290, 6], [190, 355, 4],
            [295, 285, 7], [440, 330, 5], [565, 295, 6], [670, 360, 7], [755, 270, 4],
            [55, 445, 5], [160, 495, 7], [345, 460, 5], [490, 515, 6], [630, 470, 5], [735, 505, 6],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} />
          ))}
        </g>
      </svg>
    ),
  },
  {
    id: 'gentle-rain',
    name: 'Gentle Rain',
    tags: ['rain', 'weather', 'storm', 'drops', 'water'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <g stroke="#BAE6FD" strokeWidth="3" strokeLinecap="round" opacity="0.72">
          {[
            [50, 40], [120, 90], [190, 20], [270, 120], [350, 50], [430, 110], [520, 35],
            [610, 95], [700, 45], [760, 130], [80, 230], [160, 290], [250, 220], [330, 310],
            [420, 240], [510, 300], [600, 215], [685, 285], [745, 250], [100, 420],
            [220, 450], [360, 410], [490, 460], [630, 430], [720, 470],
          ].map(([x, y], i) => (
            <line key={i} x1={x} y1={y} x2={x - 16} y2={y + 42} />
          ))}
        </g>
      </svg>
    ),
  },
  {
    id: 'theater-curtains',
    name: 'Theater Curtains',
    tags: ['curtain', 'stage', 'theater', 'red', 'show', 'frame'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="none" className="scene-svg">
        <path d="M0 0 H155 Q120 190 95 340 Q65 490 0 600 Z" fill="#991B1B" />
        <path d="M800 0 H645 Q680 190 705 340 Q735 490 800 600 Z" fill="#991B1B" />
        <path d="M0 0 Q100 68 200 18 Q300 68 400 18 Q500 68 600 18 Q700 68 800 0 Z" fill="#B91C1C" />
        <path d="M0 0 Q100 72 200 22 Q300 72 400 22 Q500 72 600 22 Q700 72 800 0" fill="none" stroke="#FACC15" strokeWidth="4" />
      </svg>
    ),
  },
  {
    id: 'magic-sparkles',
    name: 'Magic Sparkles',
    tags: ['sparkle', 'magic', 'stars', 'glitter', 'fairy', 'shine'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <g fill="#FEF08A">
          {[
            [95, 95, 20], [690, 110, 22], [140, 480, 16], [665, 465, 19],
            [400, 62, 14], [240, 155, 11], [575, 195, 12], [725, 310, 14], [72, 290, 13],
          ].map(([cx, cy, s], i) => (
            <path
              key={i}
              d={`M${cx} ${cy - s} L${cx + s * 0.24} ${cy - s * 0.24} L${cx + s} ${cy} L${cx + s * 0.24} ${cy + s * 0.24} L${cx} ${cy + s} L${cx - s * 0.24} ${cy + s * 0.24} L${cx - s} ${cy} L${cx - s * 0.24} ${cy - s * 0.24} Z`}
              opacity={0.9}
            />
          ))}
        </g>
      </svg>
    ),
  },
  {
    id: 'fairy-lights',
    name: 'Fairy String Lights',
    tags: ['lights', 'party', 'cozy', 'night', 'glow', 'celebrate'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="none" className="scene-svg">
        <path d="M-10 25 Q200 110 400 35 T810 45" fill="none" stroke="#3F3F46" strokeWidth="3" />
        {[
          [60, 49], [140, 66], [220, 69], [300, 58], [380, 39],
          [460, 22], [540, 14], [620, 18], [700, 29], [760, 39],
        ].map(([cx, cy], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy + 8} r="18" fill="#FEF08A" opacity="0.28" />
            <circle cx={cx} cy={cy + 8} r="7" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="1.5" />
          </g>
        ))}
      </svg>
    ),
  },
  {
    id: 'autumn-leaves',
    name: 'Autumn Leaves Border',
    tags: ['autumn', 'fall', 'leaves', 'orange', 'frame', 'nature'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        {[
          [48, 52, '#EA580C', -25], [115, 28, '#F59E0B', 20], [740, 58, '#DC2626', 30],
          [675, 28, '#D97706', -18], [55, 535, '#F59E0B', 15], [130, 565, '#C2410C', -35],
          [735, 530, '#EA580C', -20], [665, 562, '#DC2626', 25],
          [260, 115, '#F59E0B', 42], [555, 140, '#EA580C', -48],
        ].map(([x, y, fill, rot], i) => (
          <g key={i} transform={`translate(${x} ${y}) rotate(${rot})`}>
            <path d="M0 -18 C14 -6 14 10 0 20 C-14 10 -14 -6 0 -18 Z" fill={String(fill)} opacity="0.92" />
            <line x1="0" y1="-12" x2="0" y2="24" stroke="#78350F" strokeWidth="1.5" />
          </g>
        ))}
      </svg>
    ),
  },
  {
    id: 'storybook-frame',
    name: 'Classic Storybook Frame',
    tags: ['frame', 'border', 'classic', 'gold', 'cover', 'storybook'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="none" className="scene-svg">
        <rect x="18" y="18" width="764" height="564" rx="18" fill="none" stroke="#FFFDF5" strokeWidth="10" opacity="0.92" />
        <rect x="30" y="30" width="740" height="540" rx="12" fill="none" stroke="#D97706" strokeWidth="3" opacity="0.88" />
        <circle cx="30" cy="30" r="8" fill="#F59E0B" />
        <circle cx="770" cy="30" r="8" fill="#F59E0B" />
        <circle cx="30" cy="570" r="8" fill="#F59E0B" />
        <circle cx="770" cy="570" r="8" fill="#F59E0B" />
      </svg>
    ),
  },
  {
    id: 'comic-border',
    name: 'Comic Ink Border',
    tags: ['comic', 'border', 'frame', 'black', 'action', 'ink'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="none" className="scene-svg">
        <rect x="12" y="12" width="776" height="576" fill="none" stroke="#18181B" strokeWidth="14" />
        <rect x="24" y="24" width="752" height="552" fill="none" stroke="#FFFFFF" strokeWidth="3" />
      </svg>
    ),
  },
  {
    id: 'spotlight-vignette',
    name: 'Warm Vignette',
    tags: ['vignette', 'shadow', 'frame', 'focus', 'dramatic', 'cozy'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="none" className="scene-svg">
        <defs>
          <radialGradient id="fg-vig" cx="50%" cy="50%" r="65%">
            <stop offset="55%" stopColor="#1C1917" stopOpacity="0" />
            <stop offset="100%" stopColor="#1C1917" stopOpacity="0.62" />
          </radialGradient>
        </defs>
        <rect width="800" height="600" fill="url(#fg-vig)" />
      </svg>
    ),
  },
  {
    id: 'window-frame',
    name: 'Cozy Window View',
    tags: ['window', 'indoor', 'room', 'frame', 'house'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="none" className="scene-svg">
        <path
          d="M0 0 H800 V600 H0 Z M48 42 V540 H752 V42 Z"
          fill="#6B4423"
          fillRule="evenodd"
        />
        <rect x="392" y="42" width="16" height="498" fill="#6B4423" />
        <rect x="48" y="285" width="704" height="16" fill="#6B4423" />
        <rect x="36" y="535" width="728" height="28" rx="6" fill="#8B5A2B" />
      </svg>
    ),
  },
  {
    id: 'castle-arch',
    name: 'Castle Stone Arch',
    tags: ['castle', 'arch', 'stone', 'knight', 'medieval', 'frame'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="none" className="scene-svg">
        <path
          d="M0 0 H800 V600 H720 V290 C720 115 585 45 400 45 C215 45 80 115 80 290 V600 H0 Z"
          fill="#57534E"
        />
        <path
          d="M80 600 V290 C80 115 215 45 400 45 C585 45 720 115 720 290 V600"
          fill="none"
          stroke="#A8A29E"
          strokeWidth="12"
        />
      </svg>
    ),
  },
  {
    id: 'grassy-silhouette',
    name: 'Sunset Grass Silhouette',
    tags: ['grass', 'silhouette', 'night', 'sunset', 'dramatic'],
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" className="scene-svg">
        <path
          d="M0 600 L0 545 L25 568 L50 520 L74 565 L110 530 L135 565 L175 538 L210 570 L255 545 L290 568 L345 538 L380 570 L430 540 L470 568 L520 535 L560 566 L615 528 L655 564 L705 520 L745 562 L780 532 L800 555 V600 Z"
          fill="#1C1917"
          opacity="0.88"
        />
      </svg>
    ),
  },
  {
    id: 'pixel-rpg-frame',
    name: '8-Bit RPG Quest Frame',
    tags: ['pixel', '8-bit', 'rpg', 'retro', 'frame', 'border', 'arcade'],
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="none" shapeRendering="crispEdges" className="scene-svg">
        <rect x="0" y="0" width="160" height="4" fill="#0F172A" />
        <rect x="0" y="116" width="160" height="4" fill="#0F172A" />
        <rect x="0" y="0" width="4" height="120" fill="#0F172A" />
        <rect x="156" y="0" width="4" height="120" fill="#0F172A" />
        <rect x="3" y="3" width="154" height="2" fill="#FFFFFF" />
        <rect x="3" y="115" width="154" height="2" fill="#FFFFFF" />
        <rect x="3" y="3" width="2" height="114" fill="#FFFFFF" />
        <rect x="155" y="3" width="2" height="114" fill="#FFFFFF" />
        {/* Corner pixel gems */}
        <g fill="#FACC15">
          <rect x="2" y="2" width="4" height="4" />
          <rect x="154" y="2" width="4" height="4" />
          <rect x="2" y="114" width="4" height="4" />
          <rect x="154" y="114" width="4" height="4" />
        </g>
      </svg>
    ),
  },
  {
    id: 'pixel-crt-scanlines',
    name: 'Retro Arcade Scanlines',
    tags: ['pixel', '8-bit', 'crt', 'scanlines', 'retro', 'arcade', 'screen'],
    render: () => (
      <svg viewBox="0 0 160 120" preserveAspectRatio="none" shapeRendering="crispEdges" className="scene-svg">
        <g fill="#020617" opacity="0.16">
          {Array.from({ length: 30 }).map((_, i) => (
            <rect key={i} x="0" y={i * 4} width="160" height="1" />
          ))}
        </g>
        <g fill="#22D3EE" opacity="0.7">
          <rect x="4" y="4" width="10" height="2" /><rect x="4" y="4" width="2" height="10" />
          <rect x="146" y="4" width="10" height="2" /><rect x="154" y="4" width="2" height="10" />
          <rect x="4" y="114" width="10" height="2" /><rect x="4" y="106" width="2" height="10" />
          <rect x="146" y="114" width="10" height="2" /><rect x="154" y="106" width="2" height="10" />
        </g>
      </svg>
    ),
  },
];

export const FOREGROUND_OVERLAY_MAP: Record<string, ForegroundOverlay> = Object.fromEntries(
  FOREGROUND_OVERLAYS.map((f) => [f.id, f]),
);
