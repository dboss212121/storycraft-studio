import type { ReactNode } from 'react';
import { PIXEL_BACKGROUND_SCENES } from './pixelBackgrounds';

export interface BackgroundScene {
  id: string;
  name: string;
  category: 'nature' | 'city' | 'indoor' | 'fantasy' | 'paper' | 'pixel';
  tags: string[];
  /** Simple helper CSS gradient used for tiny chips when needed */
  previewBg: string;
  render: (uid: string) => ReactNode;
}

export const BACKGROUND_SCENES: BackgroundScene[] = [
  {
    id: 'sunny-meadow',
    name: 'Sunny Meadow',
    category: 'nature',
    tags: ['meadow', 'hills', 'sun', 'grass', 'day', 'park', 'outdoor', 'spring'],
    previewBg: 'linear-gradient(180deg, #7DD3FC 0%, #E0F2FE 55%, #86EFAC 55%, #22C55E 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60B8F5" />
            <stop offset="65%" stopColor="#BFE8FF" />
            <stop offset="100%" stopColor="#F5FBC7" />
          </linearGradient>
          <linearGradient id={`${uid}-h1`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#84D47A" />
            <stop offset="100%" stopColor="#4EA854" />
          </linearGradient>
          <linearGradient id={`${uid}-h2`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#68C365" />
            <stop offset="100%" stopColor="#358843" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sky)`} />
        <circle cx="655" cy="105" r="78" fill="#FFF7B2" opacity="0.45" />
        <circle cx="655" cy="105" r="52" fill="#FFE066" />
        <g fill="#FFFFFF" opacity="0.92">
          <path d="M100 130c-18 0-32-12-32-27 0-14 12-25 27-26 6-18 24-31 45-31 24 0 44 17 48 40 16 2 28 13 28 28 0 16-14 29-31 29H100Z" />
          <path d="M350 185c-14 0-25-9-25-21 0-11 9-20 21-21 5-14 19-24 35-24 19 0 34 13 37 31 12 1 22 10 22 22 0 12-11 22-24 22h-66Z" />
        </g>
        <path d="M0 370 Q200 285 430 355 T800 330 V600 H0 Z" fill="#A5E096" />
        <path d="M0 415 Q260 325 520 410 T800 390 V600 H0 Z" fill={`url(#${uid}-h1)`} />
        <path d="M0 480 Q320 420 590 485 T800 455 V600 H0 Z" fill={`url(#${uid}-h2)`} />
        <path d="M310 600 Q370 500 415 450 Q450 415 495 405 Q460 440 435 480 Q410 530 435 600 Z" fill="#F3DEB3" opacity="0.88" />
        <g>
          <circle cx="130" cy="495" r="5" fill="#FFF" />
          <circle cx="130" cy="495" r="2.2" fill="#FACC15" />
          <circle cx="210" cy="535" r="5.5" fill="#FBCFE8" />
          <circle cx="210" cy="535" r="2.4" fill="#F59E0B" />
          <circle cx="620" cy="515" r="5" fill="#FEF08A" />
          <circle cx="690" cy="540" r="5.5" fill="#FFF" />
          <circle cx="690" cy="540" r="2.3" fill="#FACC15" />
          <circle cx="535" cy="555" r="4.5" fill="#FBCFE8" />
        </g>
      </svg>
    ),
  },
  {
    id: 'enchanted-forest',
    name: 'Enchanted Forest',
    category: 'nature',
    tags: ['forest', 'woods', 'trees', 'magic', 'fairy', 'nature', 'green'],
    previewBg: 'linear-gradient(180deg, #A7F3D0 0%, #34D399 45%, #065F46 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D9F99D" />
            <stop offset="45%" stopColor="#65C98E" />
            <stop offset="100%" stopColor="#1D644B" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-bg)`} />
        <g opacity="0.22" fill="#FEF9C3">
          <polygon points="210,0 320,0 160,600 40,600" />
          <polygon points="440,0 560,0 390,600 280,600" />
          <polygon points="620,0 690,0 580,600 490,600" />
        </g>
        {/* Far trees */}
        <g fill="#2C825F" opacity="0.65">
          <rect x="85" y="130" width="24" height="380" rx="6" />
          <rect x="240" y="150" width="20" height="360" rx="6" />
          <rect x="390" y="160" width="28" height="350" rx="6" />
          <rect x="545" y="140" width="22" height="370" rx="6" />
          <rect x="690" y="120" width="26" height="390" rx="6" />
          <circle cx="97" cy="145" r="78" />
          <circle cx="250" cy="155" r="68" />
          <circle cx="404" cy="165" r="82" />
          <circle cx="556" cy="150" r="72" />
          <circle cx="703" cy="135" r="80" />
        </g>
        {/* Ground */}
        <path d="M0 445 Q240 410 460 445 T800 430 V600 H0 Z" fill="#46A164" />
        <path d="M0 505 Q290 460 550 510 T800 485 V600 H0 Z" fill="#2A754A" />
        <path d="M350 600 Q370 500 410 438 Q445 438 470 505 Q495 560 510 600 Z" fill="#D4B483" opacity="0.72" />
        {/* Side Hero Trees */}
        <g>
          <rect x="15" y="110" width="52" height="440" rx="14" fill="#5D3E2B" />
          <rect x="735" y="90" width="54" height="460" rx="14" fill="#5D3E2B" />
          <circle cx="38" cy="115" r="105" fill="#1E5B3E" />
          <circle cx="110" cy="155" r="70" fill="#2E7D4F" />
          <circle cx="758" cy="100" r="110" fill="#1E5B3E" />
          <circle cx="690" cy="145" r="75" fill="#2E7D4F" />
        </g>
        {/* Floating fireflies */}
        <g fill="#FEF08A">
          <circle cx="290" cy="290" r="4.5" opacity="0.9" />
          <circle cx="340" cy="360" r="3" opacity="0.7" />
          <circle cx="515" cy="265" r="4.5" opacity="0.9" />
          <circle cx="485" cy="380" r="3.5" opacity="0.8" />
          <circle cx="180" cy="350" r="3" opacity="0.75" />
          <circle cx="630" cy="330" r="4" opacity="0.85" />
        </g>
      </svg>
    ),
  },
  {
    id: 'starry-night',
    name: 'Starry Night',
    category: 'nature',
    tags: ['night', 'stars', 'moon', 'sleep', 'bedtime', 'sky', 'dark'],
    previewBg: 'linear-gradient(180deg, #0F172A 0%, #1E3A5F 65%, #164E63 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0D1B2A" />
            <stop offset="55%" stopColor="#1B3B5A" />
            <stop offset="100%" stopColor="#32627B" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sky)`} />
        <circle cx="640" cy="120" r="82" fill="#FEF08A" opacity="0.14" />
        <circle cx="640" cy="120" r="48" fill="#FFF3B0" />
        <circle cx="622" cy="110" r="42" fill="#17324D" />
        <g fill="#FFFDF0">
          <circle cx="90" cy="70" r="2.5" /><circle cx="165" cy="130" r="1.8" />
          <circle cx="240" cy="60" r="3" /><circle cx="320" cy="110" r="2" />
          <circle cx="400" cy="50" r="2.5" /><circle cx="470" cy="145" r="2.2" />
          <circle cx="535" cy="75" r="1.8" /><circle cx="720" cy="210" r="2.5" />
          <circle cx="120" cy="220" r="2" /><circle cx="290" cy="200" r="2.8" />
          <circle cx="415" cy="235" r="1.8" /><circle cx="565" cy="225" r="2.4" />
          <circle cx="70" cy="155" r="1.5" /><circle cx="745" cy="95" r="2" />
        </g>
        <path d="M0 435 Q200 360 440 425 T800 395 V600 H0 Z" fill="#172A3A" />
        <path d="M0 495 Q280 430 560 500 T800 470 V600 H0 Z" fill="#0F1F2C" />
        <g fill="#0A141D">
          <polygon points="85,485 110,395 135,485" />
          <polygon points="120,490 148,380 176,490" />
          <polygon points="650,475 680,365 710,475" />
          <polygon points="695,482 722,388 749,482" />
        </g>
      </svg>
    ),
  },
  {
    id: 'tropical-beach',
    name: 'Tropical Beach',
    category: 'nature',
    tags: ['beach', 'ocean', 'sand', 'sea', 'summer', 'island', 'sunny'],
    previewBg: 'linear-gradient(180deg, #38BDF8 0%, #BAE6FD 50%, #0EA5E9 50%, #FDE68A 76%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
          <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#2DD4BF" />
          </linearGradient>
        </defs>
        <rect width="800" height="320" fill={`url(#${uid}-sky)`} />
        <circle cx="145" cy="105" r="46" fill="#FFE066" />
        <rect y="310" width="800" height="160" fill={`url(#${uid}-sea)`} />
        <g fill="#FFFFFF" opacity="0.5">
          <ellipse cx="145" cy="335" rx="68" ry="6" />
          <ellipse cx="145" cy="355" rx="44" ry="4" />
          <ellipse cx="520" cy="365" rx="70" ry="5" />
        </g>
        <path d="M0 430 Q220 390 480 438 T800 415 V455 Q520 475 260 440 T0 465 Z" fill="#FFFFFF" opacity="0.72" />
        <path d="M0 445 Q240 415 510 460 T800 435 V600 H0 Z" fill="#FDE68A" />
        <path d="M0 520 Q300 485 600 530 T800 510 V600 H0 Z" fill="#F5D06B" opacity="0.65" />
      </svg>
    ),
  },
  {
    id: 'snowy-peaks',
    name: 'Snowy Peaks',
    category: 'nature',
    tags: ['snow', 'mountain', 'winter', 'cold', 'ice', 'peaks', 'arctic'],
    previewBg: 'linear-gradient(180deg, #93C5FD 0%, #EFF6FF 65%, #CBD5E1 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sky)`} />
        <circle cx="670" cy="95" r="40" fill="#FEF9C3" />
        <polygon points="-20,460 190,170 400,460" fill="#94A3B8" />
        <polygon points="190,170 280,295 235,305 190,260 148,298 115,282" fill="#FFFFFF" />
        <polygon points="230,465 460,130 690,465" fill="#7D93AE" />
        <polygon points="460,130 555,270 500,285 460,235 415,280 375,260" fill="#FFFFFF" />
        <polygon points="480,470 690,205 860,470" fill="#94A3B8" />
        <polygon points="690,205 760,295 720,305 690,265 655,300 628,288" fill="#FFFFFF" />
        <path d="M0 445 Q240 405 490 445 T800 420 V600 H0 Z" fill="#F1F5F9" />
        <path d="M0 505 Q320 475 610 515 T800 490 V600 H0 Z" fill="#E2E8F0" />
      </svg>
    ),
  },
  {
    id: 'desert-dunes',
    name: 'Desert Dunes',
    category: 'nature',
    tags: ['desert', 'sand', 'dunes', 'sunset', 'warm', 'pyramid', 'camel'],
    previewBg: 'linear-gradient(180deg, #FDBA74 0%, #FEF08A 55%, #D97706 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="55%" stopColor="#FCD34D" />
            <stop offset="100%" stopColor="#FEF3C7" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sky)`} />
        <circle cx="400" cy="315" r="78" fill="#FFF7ED" opacity="0.88" />
        <path d="M0 390 Q210 310 460 395 T800 360 V600 H0 Z" fill="#F59E0B" />
        <path d="M0 455 Q310 365 590 455 T800 425 V600 H0 Z" fill="#D97706" />
        <path d="M0 520 Q220 465 490 525 T800 495 V600 H0 Z" fill="#B45309" />
      </svg>
    ),
  },
  {
    id: 'underwater-reef',
    name: 'Underwater Reef',
    category: 'nature',
    tags: ['ocean', 'underwater', 'sea', 'fish', 'coral', 'water', 'mermaid'],
    previewBg: 'linear-gradient(180deg, #22D3EE 0%, #0284C7 55%, #0C4A6E 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2DD4BF" />
            <stop offset="45%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#082F49" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sea)`} />
        <g fill="#E0F2FE" opacity="0.16">
          <polygon points="120,0 240,0 160,520 20,520" />
          <polygon points="360,0 470,0 380,520 260,520" />
          <polygon points="590,0 710,0 640,520 510,520" />
        </g>
        <path d="M0 500 Q240 465 520 510 T800 485 V600 H0 Z" fill="#FDE68A" opacity="0.88" />
        <g fill="#10B981" opacity="0.75">
          <path d="M70 530 Q55 460 80 410 Q95 450 88 530 Z" />
          <path d="M98 535 Q122 470 105 425 Q90 470 84 535 Z" />
          <path d="M700 525 Q685 455 715 395 Q730 445 718 525 Z" />
        </g>
        <g fill="#FB7185" opacity="0.78">
          <path d="M620 520 C610 475 635 455 645 480 C655 455 680 475 668 520 Z" />
        </g>
        <g fill="none" stroke="#BAE6FD" strokeWidth="2.5" opacity="0.65">
          <circle cx="200" cy="240" r="10" /><circle cx="215" cy="190" r="6" />
          <circle cx="585" cy="275" r="12" /><circle cx="565" cy="220" r="7" />
          <circle cx="420" cy="165" r="8" />
        </g>
      </svg>
    ),
  },
  {
    id: 'autumn-woods',
    name: 'Autumn Woods',
    category: 'nature',
    tags: ['autumn', 'fall', 'leaves', 'orange', 'forest', 'trees', 'cozy'],
    previewBg: 'linear-gradient(180deg, #FED7AA 0%, #FDBA74 55%, #B45309 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="55%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#FED7AA" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sky)`} />
        <g fill="#7C4D2F">
          <rect x="75" y="160" width="28" height="310" rx="6" />
          <rect x="240" y="185" width="24" height="295" rx="6" />
          <rect x="530" y="170" width="26" height="310" rx="6" />
          <rect x="695" y="150" width="30" height="330" rx="6" />
        </g>
        <circle cx="89" cy="165" r="85" fill="#EA580C" />
        <circle cx="252" cy="185" r="70" fill="#F59E0B" />
        <circle cx="543" cy="175" r="80" fill="#DC2626" />
        <circle cx="710" cy="160" r="90" fill="#D97706" />
        <path d="M0 445 Q240 400 500 445 T800 420 V600 H0 Z" fill="#C2410C" />
        <path d="M0 505 Q320 465 590 510 T800 480 V600 H0 Z" fill="#9A3412" />
        <path d="M320 600 Q375 500 420 432 Q450 430 475 500 Q505 565 520 600 Z" fill="#FDE68A" opacity="0.72" />
      </svg>
    ),
  },
  {
    id: 'rainbow-hills',
    name: 'Rainbow Hills',
    category: 'nature',
    tags: ['rainbow', 'happy', 'kids', 'sunny', 'hills', 'bright', 'magic'],
    previewBg: 'linear-gradient(180deg, #BAE6FD 0%, #FDE047 50%, #4ADE80 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sky)`} />
        <g fill="none" strokeWidth="18" opacity="0.78">
          <path d="M80 470 A320 320 0 0 1 720 470" stroke="#F87171" />
          <path d="M98 470 A302 302 0 0 1 702 470" stroke="#FB923C" />
          <path d="M116 470 A284 284 0 0 1 684 470" stroke="#FACC15" />
          <path d="M134 470 A266 266 0 0 1 666 470" stroke="#4ADE80" />
          <path d="M152 470 A248 248 0 0 1 648 470" stroke="#60A5FA" />
          <path d="M170 470 A230 230 0 0 1 630 470" stroke="#A78BFA" />
        </g>
        <path d="M0 435 Q210 355 440 430 T800 400 V600 H0 Z" fill="#86EFAC" />
        <path d="M0 495 Q290 430 580 500 T800 465 V600 H0 Z" fill="#4ADE80" />
        <circle cx="95" cy="435" r="46" fill="#FFFFFF" opacity="0.92" />
        <circle cx="145" cy="445" r="36" fill="#FFFFFF" opacity="0.92" />
        <circle cx="670" cy="425" r="44" fill="#FFFFFF" opacity="0.92" />
        <circle cx="725" cy="435" r="35" fill="#FFFFFF" opacity="0.92" />
      </svg>
    ),
  },
  {
    id: 'fluffy-sky',
    name: 'Cloudy Day Sky',
    category: 'nature',
    tags: ['sky', 'clouds', 'airplane', 'bird', 'fly', 'day', 'sunny'],
    previewBg: 'linear-gradient(180deg, #38BDF8 0%, #E0F2FE 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2E9BE6" />
            <stop offset="100%" stopColor="#C9ECFF" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sky)`} />
        <circle cx="690" cy="110" r="68" fill="#FFF7B2" opacity="0.4" />
        <circle cx="690" cy="110" r="45" fill="#FFE066" />
        <g fill="#FFFFFF" opacity="0.95">
          <path d="M90 215c-24 0-42-16-42-36 0-18 15-33 35-35 9-25 32-42 60-42 32 0 59 23 64 53 21 3 37 18 37 38 0 21-18 38-41 38H90Z" />
          <path d="M460 295c-22 0-40-15-40-33 0-17 14-31 33-32 8-22 30-38 56-38 30 0 54 21 59 49 19 2 34 16 34 34 0 19-16 35-37 35H460Z" />
          <path d="M180 545c-32 0-58-22-58-49 0-25 20-45 48-48 12-33 44-57 82-57 44 0 80 31 87 72 28 3 50 24 50 51 0 28-24 51-54 51H180Z" opacity="0.7" />
        </g>
        <path d="M0 545 Q150 475 300 520 Q470 465 650 515 T800 500 V600 H0 Z" fill="#FFFFFF" opacity="0.88" />
      </svg>
    ),
  },
  {
    id: 'cozy-village',
    name: 'Village Street',
    category: 'city',
    tags: ['village', 'town', 'street', 'road', 'houses', 'car', 'neighborhood'],
    previewBg: 'linear-gradient(180deg, #93C5FD 0%, #86EFAC 62%, #64748B 82%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60B8F5" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
        </defs>
        <rect width="800" height="400" fill={`url(#${uid}-sky)`} />
        <rect y="365" width="800" height="105" fill="#76C876" />
        {/* Cottages */}
        <g>
          <rect x="65" y="295" width="130" height="105" fill="#FEF3C7" stroke="#92400E" strokeWidth="3" />
          <polygon points="50,300 130,235 210,300" fill="#C9562F" />
          <rect x="115" y="340" width="32" height="60" rx="4" fill="#92400E" />
          <rect x="82" y="318" width="24" height="24" rx="3" fill="#BAE6FD" stroke="#78350F" strokeWidth="2.5" />
          <rect x="155" y="318" width="24" height="24" rx="3" fill="#BAE6FD" stroke="#78350F" strokeWidth="2.5" />
        </g>
        <g>
          <rect x="330" y="280" width="150" height="120" fill="#FCE7F3" stroke="#9D174D" strokeWidth="3" />
          <polygon points="315,285 405,215 495,285" fill="#3A7D5C" />
          <rect x="388" y="335" width="34" height="65" rx="4" fill="#78350F" />
          <rect x="350" y="305" width="28" height="28" rx="3" fill="#BAE6FD" stroke="#831843" strokeWidth="2.5" />
          <rect x="432" y="305" width="28" height="28" rx="3" fill="#BAE6FD" stroke="#831843" strokeWidth="2.5" />
        </g>
        <g>
          <rect x="600" y="300" width="135" height="100" fill="#E0F2FE" stroke="#1E3A8A" strokeWidth="3" />
          <polygon points="585,305 667,242 750,305" fill="#D97706" />
          <rect x="652" y="345" width="30" height="55" rx="4" fill="#92400E" />
        </g>
        {/* Road & sidewalk */}
        <rect y="455" width="800" height="20" fill="#E2E8F0" />
        <rect y="475" width="800" height="125" fill="#475569" />
        <g fill="#FACC15">
          <rect x="30" y="532" width="75" height="9" rx="4" />
          <rect x="175" y="532" width="75" height="9" rx="4" />
          <rect x="320" y="532" width="75" height="9" rx="4" />
          <rect x="465" y="532" width="75" height="9" rx="4" />
          <rect x="610" y="532" width="75" height="9" rx="4" />
          <rect x="755" y="532" width="75" height="9" rx="4" />
        </g>
      </svg>
    ),
  },
  {
    id: 'city-skyline',
    name: 'City Skyline',
    category: 'city',
    tags: ['city', 'buildings', 'skyline', 'road', 'car', 'town', 'urban'],
    previewBg: 'linear-gradient(180deg, #FDBA74 0%, #94A3B8 55%, #334155 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="65%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#FDBA74" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sky)`} />
        <circle cx="620" cy="145" r="46" fill="#FFF7ED" opacity="0.82" />
        {/* Buildings */}
        <g fill="#475569">
          <rect x="20" y="210" width="95" height="270" />
          <rect x="130" y="130" width="110" height="350" fill="#334155" />
          <rect x="255" y="245" width="90" height="235" />
          <rect x="360" y="160" width="120" height="320" fill="#1E293B" />
          <rect x="495" y="220" width="95" height="260" />
          <rect x="605" y="140" width="105" height="340" fill="#334155" />
          <rect x="720" y="255" width="80" height="225" />
        </g>
        <g fill="#FEF08A" opacity="0.8">
          <rect x="148" y="155" width="16" height="22" /><rect x="178" y="155" width="16" height="22" /><rect x="208" y="155" width="16" height="22" />
          <rect x="148" y="195" width="16" height="22" /><rect x="208" y="195" width="16" height="22" />
          <rect x="382" y="185" width="18" height="24" /><rect x="412" y="185" width="18" height="24" /><rect x="442" y="185" width="18" height="24" />
          <rect x="382" y="225" width="18" height="24" /><rect x="442" y="225" width="18" height="24" />
          <rect x="625" y="165" width="16" height="22" /><rect x="655" y="165" width="16" height="22" />
        </g>
        <rect y="465" width="800" height="18" fill="#CBD5E1" />
        <rect y="483" width="800" height="117" fill="#334155" />
        <g fill="#FACC15">
          <rect x="40" y="538" width="75" height="8" rx="4" />
          <rect x="195" y="538" width="75" height="8" rx="4" />
          <rect x="350" y="538" width="75" height="8" rx="4" />
          <rect x="505" y="538" width="75" height="8" rx="4" />
          <rect x="660" y="538" width="75" height="8" rx="4" />
        </g>
      </svg>
    ),
  },
  {
    id: 'night-city',
    name: 'Night City',
    category: 'city',
    tags: ['city', 'night', 'lights', 'skyline', 'road', 'comic', 'superhero'],
    previewBg: 'linear-gradient(180deg, #0F172A 0%, #1E293B 65%, #020617 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0B132B" />
            <stop offset="100%" stopColor="#1C2541" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sky)`} />
        <circle cx="150" cy="100" r="38" fill="#FEF3C7" />
        <g fill="#111827">
          <rect x="10" y="200" width="110" height="300" />
          <rect x="135" y="140" width="120" height="360" />
          <rect x="270" y="250" width="100" height="250" />
          <rect x="385" y="110" width="130" height="390" />
          <rect x="530" y="210" width="110" height="290" />
          <rect x="655" y="160" width="145" height="340" />
        </g>
        <g fill="#FBBF24">
          <rect x="155" y="170" width="14" height="18" /><rect x="195" y="170" width="14" height="18" />
          <rect x="155" y="215" width="14" height="18" /><rect x="220" y="215" width="14" height="18" />
          <rect x="405" y="140" width="16" height="22" /><rect x="445" y="140" width="16" height="22" /><rect x="480" y="190" width="16" height="22" />
          <rect x="405" y="240" width="16" height="22" /><rect x="445" y="290" width="16" height="22" />
          <rect x="678" y="185" width="14" height="20" /><rect x="718" y="230" width="14" height="20" />
        </g>
        <rect y="480" width="800" height="120" fill="#0F172A" />
        <line x1="0" y1="538" x2="800" y2="538" stroke="#38BDF8" strokeWidth="4" strokeDasharray="36 28" opacity="0.6" />
      </svg>
    ),
  },
  {
    id: 'castle-courtyard',
    name: 'Castle Courtyard',
    category: 'fantasy',
    tags: ['castle', 'kingdom', 'royal', 'knight', 'princess', 'dragon', 'medieval'],
    previewBg: 'linear-gradient(180deg, #93C5FD 0%, #D6D3D1 60%, #84CC16 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sky)`} />
        <path d="M0 400 Q200 320 400 375 T800 340 V600 H0 Z" fill="#86EFAC" />
        {/* Castle silhouette */}
        <g fill="#E7E5E4" stroke="#78716C" strokeWidth="2.5">
          <rect x="190" y="210" width="420" height="230" />
          <rect x="145" y="160" width="90" height="280" />
          <rect x="565" y="160" width="90" height="280" />
          <rect x="355" y="130" width="90" height="100" />
        </g>
        <g fill="#C9562F">
          <polygon points="135,165 190,85 245,165" />
          <polygon points="555,165 610,85 665,165" />
          <polygon points="345,135 400,55 455,135" />
        </g>
        <path d="M350 440 V350 A50 50 0 0 1 450 350 V440 Z" fill="#78350F" />
        <rect y="435" width="800" height="165" fill="#78C268" />
        <path d="M330 600 Q370 500 370 435 H430 Q430 500 480 600 Z" fill="#E7DEC8" />
      </svg>
    ),
  },
  {
    id: 'cozy-bedroom',
    name: 'Cozy Bedroom',
    category: 'indoor',
    tags: ['bedroom', 'room', 'home', 'indoor', 'bedtime', 'window', 'house'],
    previewBg: 'linear-gradient(180deg, #FEF3C7 0%, #FDE68A 62%, #B45309 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFF7ED" />
            <stop offset="100%" stopColor="#FDE6CC" />
          </linearGradient>
        </defs>
        <rect width="800" height="430" fill={`url(#${uid}-wall)`} />
        <rect y="415" width="800" height="18" fill="#E5CEB3" />
        <rect y="433" width="800" height="167" fill="#C99B6D" />
        {/* Window */}
        <rect x="490" y="95" width="190" height="180" rx="8" fill="#BAE6FD" stroke="#FFFFFF" strokeWidth="10" />
        <line x1="585" y1="95" x2="585" y2="275" stroke="#FFFFFF" strokeWidth="7" />
        <line x1="490" y1="185" x2="680" y2="185" stroke="#FFFFFF" strokeWidth="7" />
        {/* Rug */}
        <ellipse cx="400" cy="525" rx="235" ry="44" fill="#E88B6A" opacity="0.65" />
        <ellipse cx="400" cy="525" rx="185" ry="30" fill="#FDE68A" opacity="0.55" />
        {/* Picture frames */}
        <rect x="135" y="130" width="95" height="75" rx="5" fill="#FFFDF9" stroke="#B07D56" strokeWidth="6" />
        <circle cx="170" cy="160" r="12" fill="#FACC15" />
        <path d="M142 195 L168 170 L195 190 L222 165 V199 H142 Z" fill="#68C365" />
      </svg>
    ),
  },
  {
    id: 'classroom',
    name: 'Sunny Classroom',
    category: 'indoor',
    tags: ['school', 'classroom', 'chalkboard', 'learn', 'teacher', 'kids', 'indoor'],
    previewBg: 'linear-gradient(180deg, #FEF9C3 0%, #14532D 45%, #D9B08C 100%)',
    render: () => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <rect width="800" height="440" fill="#FAF2E1" />
        <rect y="430" width="800" height="170" fill="#D4A97A" />
        <rect x="145" y="85" width="510" height="235" rx="10" fill="#285943" stroke="#9A6638" strokeWidth="14" />
        <rect x="145" y="320" width="510" height="12" rx="4" fill="#7D5029" />
        <g stroke="#F8FAFC" strokeWidth="2.5" opacity="0.5" strokeLinecap="round">
          <line x1="190" y1="140" x2="340" y2="140" />
          <line x1="190" y1="175" x2="290" y2="175" />
          <line x1="480" y1="145" x2="590" y2="145" />
          <line x1="480" y1="185" x2="555" y2="185" />
        </g>
        <g>
          <rect x="85" y="420" width="110" height="16" rx="4" fill="#B07D56" />
          <rect x="605" y="420" width="110" height="16" rx="4" fill="#B07D56" />
        </g>
      </svg>
    ),
  },
  {
    id: 'outer-space',
    name: 'Outer Space',
    category: 'fantasy',
    tags: ['space', 'galaxy', 'stars', 'planet', 'rocket', 'astronaut', 'sci-fi'],
    previewBg: 'linear-gradient(135deg, #090E1A 0%, #162447 55%, #1F4068 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sp`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#070B14" />
            <stop offset="55%" stopColor="#132238" />
            <stop offset="100%" stopColor="#0F3047" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sp)`} />
        <circle cx="190" cy="180" r="145" fill="#0EA5E9" opacity="0.14" />
        <circle cx="620" cy="430" r="175" fill="#F97316" opacity="0.12" />
        {/* Ringed Planet */}
        <g transform="translate(625 165) rotate(-18)">
          <ellipse cx="0" cy="0" rx="108" ry="22" fill="none" stroke="#FCD34D" strokeWidth="10" opacity="0.7" />
          <circle cx="0" cy="0" r="54" fill="#F59E0B" />
          <path d="M-54 0 A54 54 0 0 0 54 0" fill="#B45309" opacity="0.45" />
          <ellipse cx="0" cy="0" rx="108" ry="22" fill="none" stroke="#FEF08A" strokeWidth="6" strokeDasharray="180 260" strokeDashoffset="-170" />
        </g>
        <circle cx="135" cy="470" r="78" fill="#38BDF8" opacity="0.88" />
        <circle cx="115" cy="450" r="16" fill="#BAE6FD" opacity="0.45" />
        <circle cx="160" cy="495" r="22" fill="#0284C7" opacity="0.4" />
        <g fill="#FFFFFF">
          <circle cx="70" cy="70" r="2.5" /><circle cx="210" cy="110" r="2" />
          <circle cx="320" cy="60" r="3" /><circle cx="430" cy="135" r="2" />
          <circle cx="285" cy="275" r="2.5" /><circle cx="470" cy="310" r="1.8" />
          <circle cx="715" cy="330" r="2.8" /><circle cx="525" cy="510" r="2.2" />
          <circle cx="360" cy="490" r="2.5" /><circle cx="80" cy="295" r="2" />
          <circle cx="745" cy="75" r="1.8" /><circle cx="395" cy="220" r="1.6" />
        </g>
      </svg>
    ),
  },
  {
    id: 'moon-surface',
    name: 'Moon Surface',
    category: 'fantasy',
    tags: ['moon', 'space', 'craters', 'astronaut', 'rocket', 'stars', 'sci-fi'],
    previewBg: 'linear-gradient(180deg, #090E1A 0%, #1E293B 58%, #94A3B8 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#050811" />
            <stop offset="100%" stopColor="#162133" />
          </linearGradient>
        </defs>
        <rect width="800" height="430" fill={`url(#${uid}-sky)`} />
        {/* Earth in sky */}
        <circle cx="170" cy="140" r="52" fill="#2563EB" />
        <path d="M138 118 Q165 112 182 135 Q160 155 142 142 Z" fill="#4ADE80" opacity="0.88" />
        <path d="M180 152 Q202 150 206 168 Q188 180 176 166 Z" fill="#4ADE80" opacity="0.88" />
        <g fill="#FFFFFF">
          <circle cx="340" cy="80" r="2" /><circle cx="480" cy="120" r="2.6" />
          <circle cx="620" cy="70" r="2" /><circle cx="710" cy="175" r="2.5" />
          <circle cx="390" cy="215" r="1.8" /><circle cx="570" cy="240" r="2.2" />
        </g>
        <path d="M0 390 Q240 345 500 395 T800 365 V600 H0 Z" fill="#CBD5E1" />
        <path d="M0 445 Q300 405 580 455 T800 430 V600 H0 Z" fill="#94A3B8" />
        <g fill="#64748B" opacity="0.65">
          <ellipse cx="180" cy="510" rx="68" ry="18" />
          <ellipse cx="520" cy="525" rx="84" ry="22" />
          <ellipse cx="680" cy="465" rx="45" ry="12" />
          <ellipse cx="345" cy="470" rx="38" ry="10" />
        </g>
      </svg>
    ),
  },
  {
    id: 'pirate-deck',
    name: 'Pirate Ship Deck',
    category: 'fantasy',
    tags: ['pirate', 'ship', 'ocean', 'sea', 'adventure', 'boat', 'sail'],
    previewBg: 'linear-gradient(180deg, #38BDF8 0%, #0284C7 55%, #78350F 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#FDE68A" />
          </linearGradient>
        </defs>
        <rect width="800" height="330" fill={`url(#${uid}-sky)`} />
        <rect y="315" width="800" height="105" fill="#0284C7" />
        <rect x="375" y="0" width="38" height="440" fill="#5C3418" />
        <path d="M190 40 Q395 10 600 40 Q560 220 395 250 Q230 220 190 40 Z" fill="#FFFDF5" stroke="#D4B483" strokeWidth="4" />
        <rect y="395" width="800" height="22" fill="#78350F" />
        <rect y="417" width="800" height="183" fill="#92400E" />
        <g stroke="#5C2809" strokeWidth="3" opacity="0.55">
          <line x1="0" y1="455" x2="800" y2="455" />
          <line x1="0" y1="495" x2="800" y2="495" />
          <line x1="0" y1="535" x2="800" y2="535" />
          <line x1="0" y1="575" x2="800" y2="575" />
        </g>
      </svg>
    ),
  },
  {
    id: 'candy-land',
    name: 'Candy Hills',
    category: 'fantasy',
    tags: ['candy', 'sweet', 'pink', 'magic', 'kids', 'fantasy', 'pastel'],
    previewBg: 'linear-gradient(180deg, #FCE7F3 0%, #F9A8D4 55%, #FDE68A 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FBCFE8" />
            <stop offset="100%" stopColor="#FEF3C7" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sky)`} />
        <path d="M0 400 Q200 315 410 390 T800 355 V600 H0 Z" fill="#F9A8D4" />
        <path d="M0 470 Q280 410 560 475 T800 445 V600 H0 Z" fill="#FDE68A" />
        <path d="M0 535 Q250 495 520 540 T800 515 V600 H0 Z" fill="#99F6E4" />
        {/* Lollipops */}
        <g>
          <rect x="112" y="340" width="12" height="115" fill="#FFF" />
          <circle cx="118" cy="320" r="42" fill="#F43F5E" />
          <circle cx="118" cy="320" r="28" fill="#FFF" />
          <circle cx="118" cy="320" r="14" fill="#F43F5E" />
        </g>
        <g>
          <rect x="665" y="315" width="12" height="135" fill="#FFF" />
          <circle cx="671" cy="295" r="46" fill="#06B6D4" />
          <circle cx="671" cy="295" r="30" fill="#FFF" />
          <circle cx="671" cy="295" r="15" fill="#FACC15" />
        </g>
      </svg>
    ),
  },
  {
    id: 'comic-burst',
    name: 'Comic Action Burst',
    category: 'paper',
    tags: ['comic', 'action', 'burst', 'pow', 'hero', 'rays', 'yellow'],
    previewBg: 'radial-gradient(circle, #FEF08A 0%, #F59E0B 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <radialGradient id={`${uid}-rad`} cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="65%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#F59E0B" />
          </radialGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-rad)`} />
        <g fill="#EA580C" opacity="0.22">
          {Array.from({ length: 16 }).map((_, i) => {
            const a1 = (i * 22.5 * Math.PI) / 180;
            const a2 = ((i * 22.5 + 10) * Math.PI) / 180;
            const x1 = 400 + Math.cos(a1) * 650;
            const y1 = 300 + Math.sin(a1) * 650;
            const x2 = 400 + Math.cos(a2) * 650;
            const y2 = 300 + Math.sin(a2) * 650;
            return <polygon key={i} points={`400,300 ${x1},${y1} ${x2},${y2}`} />;
          })}
        </g>
      </svg>
    ),
  },
  {
    id: 'comic-cyan-burst',
    name: 'Sky Action Burst',
    category: 'paper',
    tags: ['comic', 'action', 'blue', 'sky', 'speed', 'hero', 'rays'],
    previewBg: 'radial-gradient(circle, #E0F2FE 0%, #38BDF8 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <radialGradient id={`${uid}-rad`} cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#F0F9FF" />
            <stop offset="65%" stopColor="#7DD3FC" />
            <stop offset="100%" stopColor="#0284C7" />
          </radialGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-rad)`} />
        <g fill="#0369A1" opacity="0.18">
          {Array.from({ length: 16 }).map((_, i) => {
            const a1 = (i * 22.5 * Math.PI) / 180;
            const a2 = ((i * 22.5 + 10) * Math.PI) / 180;
            const x1 = 400 + Math.cos(a1) * 650;
            const y1 = 300 + Math.sin(a1) * 650;
            const x2 = 400 + Math.cos(a2) * 650;
            const y2 = 300 + Math.sin(a2) * 650;
            return <polygon key={i} points={`400,300 ${x1},${y1} ${x2},${y2}`} />;
          })}
        </g>
      </svg>
    ),
  },
  {
    id: 'warm-paper',
    name: 'Warm Sketch Paper',
    category: 'paper',
    tags: ['paper', 'cream', 'blank', 'minimal', 'storybook', 'sketch', 'draw'],
    previewBg: 'linear-gradient(180deg, #FFFDF7 0%, #F5EBDA 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <radialGradient id={`${uid}-p`} cx="50%" cy="45%" r="72%">
            <stop offset="0%" stopColor="#FFFDF9" />
            <stop offset="100%" stopColor="#EFE3CE" />
          </radialGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-p)`} />
        <rect x="24" y="24" width="752" height="552" rx="14" fill="none" stroke="#D7C4AA" strokeWidth="2.5" strokeDasharray="10 8" opacity="0.7" />
      </svg>
    ),
  },
  {
    id: 'watercolor-wash',
    name: 'Watercolor Sunset',
    category: 'paper',
    tags: ['watercolor', 'sunset', 'pastel', 'soft', 'paint', 'art', 'dreamy'],
    previewBg: 'linear-gradient(135deg, #FDE68A 0%, #FDBA74 45%, #F9A8D4 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-w`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="48%" stopColor="#FDBA74" />
            <stop offset="100%" stopColor="#FBCFE8" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-w)`} />
        <circle cx="180" cy="140" r="210" fill="#FFFBEB" opacity="0.35" />
        <circle cx="630" cy="430" r="240" fill="#F472B6" opacity="0.18" />
        <circle cx="480" cy="170" r="160" fill="#38BDF8" opacity="0.12" />
      </svg>
    ),
  },
  {
    id: 'park-playground',
    name: 'Park Afternoon',
    category: 'city',
    tags: ['park', 'trees', 'bench', 'sunny', 'outdoor', 'kids', 'grass'],
    previewBg: 'linear-gradient(180deg, #93C5FD 0%, #E0F2FE 55%, #86EFAC 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7DD3FC" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
        </defs>
        <rect width="800" height="600" fill={`url(#${uid}-sky)`} />
        <path d="M0 395 Q240 340 480 390 T800 375 V600 H0 Z" fill="#86EFAC" />
        <rect y="455" width="800" height="145" fill="#4ADE80" />
        <path d="M0 535 Q300 495 550 540 T800 510 V600 H0 Z" fill="#F3DEB3" />
        {/* Fence */}
        <g fill="#FFFDF9" stroke="#CBD5E1" strokeWidth="1.5">
          {Array.from({ length: 18 }).map((_, i) => (
            <rect key={i} x={i * 46 + 8} y={355} width="24" height="70" rx="4" />
          ))}
          <rect x="0" y="375" width="800" height="10" />
          <rect x="0" y="405" width="800" height="10" />
        </g>
        {/* Park trees */}
        <g>
          <rect x="115" y="290" width="24" height="145" fill="#78350F" />
          <circle cx="127" cy="260" r="68" fill="#22C55E" />
          <rect x="650" y="280" width="28" height="160" fill="#78350F" />
          <circle cx="664" cy="245" r="78" fill="#16A34A" />
        </g>
      </svg>
    ),
  },
  {
    id: 'deep-sea-night',
    name: 'Sunset Horizon',
    category: 'nature',
    tags: ['sunset', 'ocean', 'warm', 'evening', 'sky', 'calm', 'beach'],
    previewBg: 'linear-gradient(180deg, #F97316 0%, #FDE047 52%, #1E3A8A 100%)',
    render: (uid) => (
      <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="scene-svg">
        <defs>
          <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EA580C" />
            <stop offset="55%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#FEF08A" />
          </linearGradient>
          <linearGradient id={`${uid}-sea`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
        </defs>
        <rect width="800" height="350" fill={`url(#${uid}-sky)`} />
        <circle cx="400" cy="340" r="76" fill="#FFF7ED" />
        <rect y="345" width="800" height="255" fill={`url(#${uid}-sea)`} />
        <g fill="#FEF08A" opacity="0.72">
          <ellipse cx="400" cy="370" rx="88" ry="8" />
          <ellipse cx="400" cy="402" rx="66" ry="6" />
          <ellipse cx="400" cy="436" rx="46" ry="5" />
          <ellipse cx="400" cy="472" rx="30" ry="4" />
        </g>
      </svg>
    ),
  },
  ...PIXEL_BACKGROUND_SCENES,
];

export const BACKGROUND_SCENE_MAP: Record<string, BackgroundScene> = Object.fromEntries(
  BACKGROUND_SCENES.map((s) => [s.id, s]),
);
