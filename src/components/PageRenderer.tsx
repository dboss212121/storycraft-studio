import { useId } from 'react';
import type {
  BookType,
  CanvasItem,
  DialogueItem,
  DrawingItem,
  LayerBand,
  PageBackground,
  ShapeItem,
  StoryPage,
  WordArtItem,
} from '../types/storybook';
import { BACKGROUND_SCENE_MAP } from '../data/backgroundsCatalog';
import { FOREGROUND_OVERLAY_MAP } from '../data/foregroundsCatalog';
import { BOOK_TYPES, getComicLayout } from '../data/bookTypes';
import {
  applyColorOverridesToSvgMarkup,
  buildSvgPaintDefMarkup,
  getSceneSvgMarkup,
  hasActiveColorOverrides,
} from '../services/svgColorUtils';
import { StickerImage } from './StickerImage';

const BAND_ORDER: Record<LayerBand, number> = {
  back: 0,
  mid: 1,
  front: 2,
};

export function sortCanvasItems(items: CanvasItem[]): CanvasItem[] {
  return [...items].sort((a, b) => {
    const bd = BAND_ORDER[a.layerBand] - BAND_ORDER[b.layerBand];
    if (bd !== 0) return bd;
    return a.zIndex - b.zIndex;
  });
}

export function getItemDisplayName(item: CanvasItem): string {
  if (item.kind === 'sticker') return item.name;
  if (item.customLabel && item.customLabel.trim()) return item.customLabel.trim();
  if (item.kind === 'dialogue') return `💬 ${item.text.slice(0, 14) || 'Bubble'}`;
  if (item.kind === 'wordart') return `✨ ${item.text.slice(0, 14) || 'WordArt'}`;
  if (item.kind === 'drawing') return '🖌 Sketch';
  return `Shape: ${item.shapeType}`;
}

export type CoverEditField =
  | 'cover-title'
  | 'cover-subtitle'
  | 'cover-author'
  | 'back-blurb'
  | 'back-credit'
  | 'back-end';

export function getStoryPageNumber(pages: StoryPage[], index: number): number {
  let count = 0;
  for (let i = 0; i <= index && i < pages.length; i++) {
    if (pages[i].role === 'story') count++;
  }
  return Math.max(1, count);
}

export function getTotalStoryPages(pages: StoryPage[]): number {
  return pages.reduce((acc, p) => acc + (p.role === 'story' ? 1 : 0), 0);
}

export function getPageDisplayLabel(
  pages: StoryPage[],
  index: number,
  opts?: { short?: boolean; includeTotal?: boolean },
): string {
  const page = pages[index];
  if (!page) return 'Page';
  if (page.role === 'front-cover') return opts?.short ? 'Cover' : 'Front Cover';
  if (page.role === 'back-cover') return opts?.short ? 'Back' : 'Back Cover';
  const num = getStoryPageNumber(pages, index);
  if (opts?.includeTotal) {
    const total = getTotalStoryPages(pages);
    return `Page ${num} of ${total}`;
  }
  return `Page ${num}`;
}

function renderBackgroundNode(bg: PageBackground | undefined, uid: string) {
  if (!bg) {
    return <div style={{ width: '100%', height: '100%', background: '#FFFDF8' }} />;
  }
  if (bg.type === 'solid') {
    return <div style={{ width: '100%', height: '100%', background: bg.color || '#FFFDF8' }} />;
  }
  if (bg.type === 'gradient') {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: `linear-gradient(${bg.gradientAngle ?? 180}deg, ${bg.gradientFrom || '#7DD3FC'}, ${bg.gradientTo || '#FEF08A'})`,
        }}
      />
    );
  }
  if (bg.type === 'image' && bg.imageDataUrl) {
    return (
      <img
        src={bg.imageDataUrl}
        alt=""
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        draggable={false}
      />
    );
  }
  const sceneId = bg.sceneId || 'warm-paper';
  if (hasActiveColorOverrides(bg.colorOverrides)) {
    const raw = getSceneSvgMarkup(sceneId, uid);
    if (raw) {
      const recolored = applyColorOverridesToSvgMarkup(raw, bg.colorOverrides, `${uid}-ov`);
      return (
        <div
          className="scene-recolor-wrap"
          style={{ width: '100%', height: '100%' }}
          dangerouslySetInnerHTML={{ __html: recolored }}
        />
      );
    }
  }
  const scene = BACKGROUND_SCENE_MAP[sceneId];
  if (scene) {
    return scene.render(uid);
  }
  return <div style={{ width: '100%', height: '100%', background: '#FFFDF8' }} />;
}

export function renderShapeSvg(item: ShapeItem, uid: string) {
  const dash =
    item.strokeStyle === 'dashed'
      ? `${Math.max(4, item.strokeWidth * 2.5)} ${Math.max(3, item.strokeWidth * 1.6)}`
      : item.strokeStyle === 'dotted'
        ? `0.1 ${Math.max(4, item.strokeWidth * 2.1)}`
        : undefined;
  const fillDefId = `${uid}-sfill`;
  const hasFillPaint =
    item.fillColor !== 'transparent' &&
    item.fillPaint &&
    item.fillPaint.kind !== 'solid';
  const fillDefMarkup = hasFillPaint
    ? buildSvgPaintDefMarkup(fillDefId, item.fillPaint!, 100)
    : '';
  const fill =
    item.fillColor === 'transparent'
      ? 'none'
      : hasFillPaint
        ? `url(#${fillDefId})`
        : item.fillPaint?.kind === 'solid'
          ? item.fillPaint.color
          : item.fillColor;
  const stroke = item.strokeColor;
  const sw = item.strokeWidth;
  const linecap = item.strokeStyle === 'dotted' ? 'round' : 'round';
  const arrowId = `${uid}-arr`;

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ width: '100%', height: '100%', overflow: 'visible', display: 'block' }}
    >
      <defs
        dangerouslySetInnerHTML={{
          __html: `<marker id="${arrowId}" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto-start-reverse"><path d="M0,0 L6,3 L0,6 Z" fill="${stroke}" /></marker>${fillDefMarkup}`,
        }}
      />
      {item.shapeType === 'rect' && (
        <rect x="4" y="4" width="92" height="92" fill={fill} stroke={stroke} strokeWidth={sw} strokeDasharray={dash} vectorEffect="non-scaling-stroke" />
      )}
      {item.shapeType === 'rounded-rect' && (
        <rect x="4" y="4" width="92" height="92" rx="16" fill={fill} stroke={stroke} strokeWidth={sw} strokeDasharray={dash} vectorEffect="non-scaling-stroke" />
      )}
      {item.shapeType === 'ellipse' && (
        <ellipse cx="50" cy="50" rx="46" ry="46" fill={fill} stroke={stroke} strokeWidth={sw} strokeDasharray={dash} vectorEffect="non-scaling-stroke" />
      )}
      {item.shapeType === 'triangle' && (
        <polygon points="50,5 95,94 5,94" fill={fill} stroke={stroke} strokeWidth={sw} strokeDasharray={dash} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      )}
      {item.shapeType === 'diamond' && (
        <polygon points="50,4 96,50 50,96 4,50" fill={fill} stroke={stroke} strokeWidth={sw} strokeDasharray={dash} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      )}
      {item.shapeType === 'hexagon' && (
        <polygon points="26,5 74,5 96,50 74,95 26,95 4,50" fill={fill} stroke={stroke} strokeWidth={sw} strokeDasharray={dash} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      )}
      {item.shapeType === 'star' && (
        <polygon
          points="50,4 63,34 96,37 71,59 78,92 50,75 22,92 29,59 4,37 37,34"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          strokeDasharray={dash}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {item.shapeType === 'heart' && (
        <path
          d="M50 90 C18 68 5 48 5 29 C5 14 17 5 30 5 C39 5 46 11 50 19 C54 11 61 5 70 5 C83 5 95 14 95 29 C95 48 82 68 50 90 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          strokeDasharray={dash}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {item.shapeType === 'cloud' && (
        <path
          d="M24 82 C10 82 4 72 4 60 C4 49 12 40 23 39 C26 22 40 12 56 12 C73 12 87 24 89 41 C95 45 97 52 97 60 C97 73 87 82 74 82 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          strokeDasharray={dash}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {item.shapeType === 'burst' && (
        <polygon
          points="50,2 60,22 82,9 75,31 98,32 79,48 96,68 72,68 75,92 54,77 42,97 36,74 12,84 22,62 2,50 22,38 11,16 35,26 39,3"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          strokeDasharray={dash}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {item.shapeType === 'arrow-right' && (
        <polygon
          points="4,28 60,28 60,6 96,50 60,94 60,72 4,72"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          strokeDasharray={dash}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {item.shapeType === 'arrow-double' && (
        <polygon
          points="4,50 30,10 30,30 70,30 70,10 96,50 70,90 70,70 30,70 30,90"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
          strokeDasharray={dash}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
      {item.shapeType === 'arrow-curved' && (
        <path
          d="M10 82 Q28 18 86 30"
          fill="none"
          stroke={stroke}
          strokeWidth={Math.max(2.5, sw)}
          strokeDasharray={dash}
          strokeLinecap="round"
          markerEnd={`url(#${arrowId})`}
          vectorEffect="non-scaling-stroke"
        />
      )}
      {item.shapeType === 'line' && (
        <line
          x1="4"
          y1="50"
          x2="96"
          y2="50"
          stroke={stroke}
          strokeWidth={Math.max(2, sw)}
          strokeDasharray={dash}
          strokeLinecap={linecap}
          vectorEffect="non-scaling-stroke"
        />
      )}
      {item.shapeType === 'line-arrow' && (
        <line
          x1="4"
          y1="50"
          x2="90"
          y2="50"
          stroke={stroke}
          strokeWidth={Math.max(2, sw)}
          strokeDasharray={dash}
          strokeLinecap={linecap}
          markerEnd={`url(#${arrowId})`}
          vectorEffect="non-scaling-stroke"
        />
      )}
      {item.shapeType === 'line-double-arrow' && (
        <line
          x1="10"
          y1="50"
          x2="90"
          y2="50"
          stroke={stroke}
          strokeWidth={Math.max(2, sw)}
          strokeDasharray={dash}
          strokeLinecap={linecap}
          markerStart={`url(#${arrowId})`}
          markerEnd={`url(#${arrowId})`}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}

function buildSmoothSvgPath(points: Array<[number, number]>, closed: boolean): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const [x, y] = points[0];
    return `M ${x} ${y} L ${x + 0.1} ${y + 0.1}`;
  }
  let d = `M ${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i][0] + points[i + 1][0]) / 2;
    const midY = (points[i][1] + points[i + 1][1]) / 2;
    d += ` Q ${points[i][0].toFixed(2)} ${points[i][1].toFixed(2)} ${midX.toFixed(2)} ${midY.toFixed(2)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last[0].toFixed(2)} ${last[1].toFixed(2)}`;
  if (closed && points.length > 2) {
    d += ' Z';
  }
  return d;
}

function renderDrawingNode(item: DrawingItem, uid: string) {
  const path = buildSmoothSvgPath(item.points, item.closed);
  const fillDefId = `${uid}-dfill`;
  const strokeDefId = `${uid}-dstrk`;
  const hasFillPaint =
    item.fillColor !== 'transparent' &&
    item.fillPaint &&
    item.fillPaint.kind !== 'solid';
  const hasStrokePaint = Boolean(item.strokePaint && item.strokePaint.kind !== 'solid');
  const defsMarkup = [
    hasFillPaint ? buildSvgPaintDefMarkup(fillDefId, item.fillPaint!, 100) : '',
    hasStrokePaint ? buildSvgPaintDefMarkup(strokeDefId, item.strokePaint!, 100) : '',
  ].join('');
  const fill =
    item.fillColor === 'transparent'
      ? 'none'
      : hasFillPaint
        ? `url(#${fillDefId})`
        : item.fillPaint?.kind === 'solid'
          ? item.fillPaint.color
          : item.fillColor;
  const stroke = hasStrokePaint
    ? `url(#${strokeDefId})`
    : item.strokePaint?.kind === 'solid'
      ? item.strokePaint.color
      : item.strokeColor;
  const dash = item.brushStyle === 'crayon' ? '0.6 0.5' : undefined;
  const opacityMod = item.brushStyle === 'crayon' ? 0.85 : item.brushStyle === 'marker' ? 0.92 : 1;

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ width: '100%', height: '100%', overflow: 'visible', display: 'block', opacity: opacityMod }}
    >
      {defsMarkup && <defs dangerouslySetInnerHTML={{ __html: defsMarkup }} />}
      <path
        d={path}
        fill={fill}
        stroke={stroke}
        strokeWidth={item.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dash}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function renderDialogueNode(item: DialogueItem) {
  const { bubbleStyle, tailDirection, fillColor, strokeColor, text, fontFamily, fontSize, textColor } = item;

  const isCaption = bubbleStyle === 'narration-box';
  const isShout = bubbleStyle === 'shout';
  const isThought = bubbleStyle === 'thought';
  const isWhisper = bubbleStyle === 'whisper';

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <svg
        viewBox="0 0 200 120"
        preserveAspectRatio="none"
        style={{ width: '100%', height: '100%', overflow: 'visible', display: 'block' }}
      >
        {isCaption && (
          <rect
            x="4"
            y="4"
            width="192"
            height="112"
            rx="6"
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth="4"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {isShout && (
          <polygon
            points="100,2 118,22 146,6 149,28 184,18 172,44 198,58 174,72 192,98 158,92 150,118 122,98 100,118 78,98 50,118 42,92 8,98 26,72 2,58 28,44 16,18 51,28 54,6 82,22"
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        )}
        {(bubbleStyle === 'speech' || isWhisper) && (
          <g>
            <rect
              x="6"
              y="8"
              width="188"
              height="86"
              rx="28"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="3.5"
              strokeDasharray={isWhisper ? '7 5' : undefined}
              vectorEffect="non-scaling-stroke"
            />
            {tailDirection === 'bottom-left' && (
              <polygon points="44,91 26,118 74,91" fill={fillColor} stroke={strokeColor} strokeWidth="3.5" strokeLinejoin="round" strokeDasharray={isWhisper ? '7 5' : undefined} vectorEffect="non-scaling-stroke" />
            )}
            {tailDirection === 'bottom-right' && (
              <polygon points="126,91 174,118 156,91" fill={fillColor} stroke={strokeColor} strokeWidth="3.5" strokeLinejoin="round" strokeDasharray={isWhisper ? '7 5' : undefined} vectorEffect="non-scaling-stroke" />
            )}
            {tailDirection === 'top-left' && (
              <polygon points="44,10 26,-16 74,10" fill={fillColor} stroke={strokeColor} strokeWidth="3.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            )}
            {tailDirection === 'top-right' && (
              <polygon points="126,10 174,-16 156,10" fill={fillColor} stroke={strokeColor} strokeWidth="3.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            )}
            {tailDirection === 'left' && (
              <polygon points="8,36 -18,52 8,66" fill={fillColor} stroke={strokeColor} strokeWidth="3.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            )}
            {tailDirection === 'right' && (
              <polygon points="192,36 218,52 192,66" fill={fillColor} stroke={strokeColor} strokeWidth="3.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            )}
            {/* Mask seam line between bubble and tail */}
            {tailDirection === 'bottom-left' && <rect x="46" y="87" width="26" height="8" fill={fillColor} />}
            {tailDirection === 'bottom-right' && <rect x="128" y="87" width="26" height="8" fill={fillColor} />}
            {tailDirection === 'top-left' && <rect x="46" y="6" width="26" height="8" fill={fillColor} />}
            {tailDirection === 'top-right' && <rect x="128" y="6" width="26" height="8" fill={fillColor} />}
            {tailDirection === 'left' && <rect x="5" y="38" width="8" height="26" fill={fillColor} />}
            {tailDirection === 'right' && <rect x="187" y="38" width="8" height="26" fill={fillColor} />}
          </g>
        )}
        {isThought && (
          <g>
            <path
              d="M36 92 C16 92 6 80 6 65 C6 54 14 44 25 41 C28 21 44 8 66 8 C79 8 91 13 98 22 C107 12 121 7 136 8 C158 9 175 23 178 42 C189 46 196 56 195 68 C194 82 182 92 165 92 Z"
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth="3.2"
              vectorEffect="non-scaling-stroke"
            />
            {tailDirection !== 'none' && (
              <>
                <circle
                  cx={tailDirection.includes('right') ? 148 : 52}
                  cy={tailDirection.includes('top') ? -2 : 103}
                  r="8"
                  fill={fillColor}
                  stroke={strokeColor}
                  strokeWidth="2.8"
                  vectorEffect="non-scaling-stroke"
                />
                <circle
                  cx={tailDirection.includes('right') ? 162 : 38}
                  cy={tailDirection.includes('top') ? -14 : 116}
                  r="4.5"
                  fill={fillColor}
                  stroke={strokeColor}
                  strokeWidth="2.4"
                  vectorEffect="non-scaling-stroke"
                />
              </>
            )}
          </g>
        )}
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: isShout ? '20% 18%' : isCaption ? '10% 8%' : '12% 10% 24% 10%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          fontFamily,
          fontSize: `${fontSize}px`,
          lineHeight: 1.2,
          fontWeight: isShout ? 400 : 600,
          color: textColor,
          overflow: 'hidden',
          wordBreak: 'break-word',
        }}
      >
        {text || 'Double-click to edit'}
      </div>
    </div>
  );
}

function renderWordArtNode(item: WordArtItem, uid: string) {
  const { text, preset, fontFamily, fillColor, strokeColor, curveAmount } = item;
  const pathId = `${uid}-curve`;

  const displayText = text || 'STORY';

  let fillStyle: string = fillColor;
  let extraShadow = '0 3px 0 rgba(0,0,0,0.35)';
  let useGradient = false;

  if (preset === 'rainbow-arc') {
    useGradient = true;
    fillStyle = `url(#${uid}-rainbow)`;
    extraShadow = '0 3px 6px rgba(0,0,0,0.28)';
  } else if (preset === 'comic-pop') {
    extraShadow = '4px 4px 0 #111827';
  } else if (preset === 'neon-glow') {
    extraShadow = `0 0 10px ${fillColor}, 0 2px 0 ${strokeColor}`;
  } else if (preset === 'storybook-gold') {
    extraShadow = '0 3px 0 #451A03, 0 6px 12px rgba(0,0,0,0.24)';
  } else if (preset === 'woodblock') {
    extraShadow = `3px 3px 0 ${strokeColor}, 5px 5px 0 rgba(0,0,0,0.22)`;
  } else if (preset === 'pixel-arcade') {
    extraShadow = `4px 4px 0 ${strokeColor}`;
  }

  const curveOffset = 52 - curveAmount * 0.9;
  const d = `M 12 68 Q 150 ${curveOffset} 288 68`;

  const baseFontSize = Math.min(64, Math.max(24, Math.round(280 / Math.max(5, displayText.length * 0.72))));
  const fontSize = preset === 'pixel-arcade' ? Math.max(16, Math.round(baseFontSize * 0.62)) : baseFontSize;

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {preset === 'chalk-banner' && (
        <div
          style={{
            position: 'absolute',
            inset: '14% 4%',
            background: '#2A211B',
            borderRadius: 10,
            border: '2px dashed rgba(255,253,249,0.55)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.28)',
          }}
        />
      )}
      <svg
        viewBox="0 0 300 100"
        preserveAspectRatio="xMidYMid meet"
        style={{
          width: '100%',
          height: '100%',
          overflow: 'visible',
          display: 'block',
          filter: `drop-shadow(${extraShadow.split(',')[0]})`,
        }}
      >
        <defs>
          <path id={pathId} d={d} />
          {useGradient && (
            <linearGradient id={`${uid}-rainbow`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#EF4444" />
              <stop offset="28%" stopColor="#F59E0B" />
              <stop offset="55%" stopColor="#22C55E" />
              <stop offset="80%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          )}
        </defs>
        <text
          fontFamily={fontFamily}
          fontSize={fontSize}
          fontWeight={preset === 'comic-pop' || preset === 'neon-glow' ? 400 : 800}
          fill={fillStyle}
          stroke={strokeColor}
          strokeWidth={preset === 'chalk-banner' ? 1 : 6}
          paintOrder="stroke fill"
          strokeLinejoin="round"
          letterSpacing={preset === 'comic-pop' ? '2px' : '0.5px'}
        >
          {Math.abs(curveAmount) > 2 ? (
            <textPath href={`#${pathId}`} startOffset="50%" textAnchor="middle">
              {displayText}
            </textPath>
          ) : (
            <tspan x="150" y="64" textAnchor="middle">
              {displayText}
            </tspan>
          )}
        </text>
      </svg>
    </div>
  );
}

interface PageRendererProps {
  page: StoryPage;
  bookType: BookType;
  mode?: 'editor' | 'thumbnail' | 'reader' | 'print';
  activeWordIndex?: number | null;
  className?: string;
  onEditCoverField?: (field: CoverEditField) => void;
}

export function PageRenderer({
  page,
  bookType,
  mode = 'reader',
  activeWordIndex = null,
  className = '',
  onEditCoverField,
}: PageRendererProps) {
  const uid = useId().replace(/:/g, '');
  const config = BOOK_TYPES[bookType];
  const sortedItems = sortCanvasItems(page.items);
  const isComicMulti =
    bookType === 'comic-book' &&
    page.role === 'story' &&
    page.panelLayout &&
    page.panelLayout !== 'single';
  const comicLayout = isComicMulti ? getComicLayout(page.panelLayout) : null;
  const fg = page.foregroundId ? FOREGROUND_OVERLAY_MAP[page.foregroundId] : null;
  const showVnOverlay =
    bookType === 'visual-novel' &&
    page.role === 'story' &&
    (mode === 'reader' || mode === 'print') &&
    (page.narration.trim().length > 0 || (page.speakerName && page.speakerName.trim().length > 0));

  return (
    <div
      className={`page-renderer ${className}`}
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: config.aspectRatio,
        overflow: 'hidden',
        background: '#18181B',
      }}
    >
      {/* Layer 0: Background (single or Comic multi-panel grid) */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 1 }}>
        {comicLayout ? (
          <div style={{ position: 'relative', width: '100%', height: '100%', background: '#18181B' }}>
            {comicLayout.panels.map((panel) => {
              const panelBg = page.panelBackgrounds?.[panel.index] ?? page.background;
              return (
                <div
                  key={panel.index}
                  style={{
                    position: 'absolute',
                    left: `${panel.x}%`,
                    top: `${panel.y}%`,
                    width: `${panel.w}%`,
                    height: `${panel.h}%`,
                    overflow: 'hidden',
                    border: mode === 'thumbnail' ? '1.5px solid #111827' : '3px solid #111827',
                    background: '#FFFDF8',
                  }}
                >
                  {renderBackgroundNode(panelBg, `${uid}-p${panel.index}`)}
                </div>
              );
            })}
          </div>
        ) : (
          renderBackgroundNode(page.background, `${uid}-bg`)
        )}
      </div>

      {/* Layers 1–3: Canvas Items */}
      <div style={{ position: 'absolute', inset: 0, zIndex: 10 }}>
        {sortedItems.map((item) => {
          const sx = item.flipX ? -1 : 1;
          const sy = item.flipY ? -1 : 1;
          return (
            <div
              key={item.id}
              style={{
                position: 'absolute',
                left: `${item.x}%`,
                top: `${item.y}%`,
                width: `${item.width}%`,
                height: `${item.height}%`,
                transform: `translate(-50%, -50%) rotate(${item.rotation}deg) scale(${sx}, ${sy})`,
                opacity: item.opacity,
                pointerEvents: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {item.kind === 'sticker' && (
                <StickerImage
                  src={item.src}
                  alt={item.name}
                  colorOverrides={item.colorOverrides}
                  draggable={false}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                />
              )}
              {item.kind === 'shape' && (
                <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                  {renderShapeSvg(item, `${uid}-${item.id}`)}
                  {item.label && (
                    <div
                      style={{
                        position: 'absolute',
                        inset: '12%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                        fontWeight: 700,
                        fontSize: mode === 'thumbnail' ? '6px' : '13px',
                        color: item.labelColor || '#1F2937',
                        transform: `scale(${sx}, ${sy})`,
                        lineHeight: 1.15,
                      }}
                    >
                      {item.label}
                    </div>
                  )}
                </div>
              )}
              {item.kind === 'dialogue' && renderDialogueNode(item)}
              {item.kind === 'wordart' && renderWordArtNode(item, `${uid}-${item.id}`)}
              {item.kind === 'drawing' && renderDrawingNode(item, `${uid}-${item.id}`)}
            </div>
          );
        })}
      </div>

      {/* Layer 4: Foreground Overlay */}
      {fg && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 15,
            opacity: page.foregroundOpacity ?? 1,
            pointerEvents: 'none',
          }}
        >
          {fg.render()}
        </div>
      )}

      {/* Layer 5: Front Cover Overlay */}
      {page.role === 'front-cover' && page.coverMeta && (() => {
        const editable = mode === 'editor' && Boolean(onEditCoverField);
        const editProps = (field: CoverEditField) =>
          editable
            ? {
                title: 'Click to edit',
                onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
                onDoubleClick: (e: React.MouseEvent) => e.stopPropagation(),
                onClick: (e: React.MouseEvent) => {
                  e.stopPropagation();
                  onEditCoverField?.(field);
                },
              }
            : {};
        return (
          <div className={`cover-overlay pos-${page.coverMeta.position || 'top'}`}>
            {page.coverMeta.showBadge && mode !== 'thumbnail' && (
              <div
                style={{
                  display: 'inline-block',
                  margin: '0 auto 8px',
                  padding: '2px 10px',
                  borderRadius: 999,
                  background: 'rgba(201, 86, 47, 0.92)',
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                {config.label}
              </div>
            )}
            <h3
              className={`cover-title-text ${editable ? 'cover-editable-text' : ''}`}
              style={{
                color: page.coverMeta.textColor || '#2A211B',
                fontSize: mode === 'thumbnail' ? '8px' : 'clamp(22px, 3.6vw, 40px)',
                alignSelf: 'center',
              }}
              {...editProps('cover-title')}
            >
              {page.coverMeta.title || 'Untitled Storybook'}
            </h3>
            {page.coverMeta.subtitle && mode !== 'thumbnail' && (
              <p
                className={`cover-subtitle-text ${editable ? 'cover-editable-text' : ''}`}
                style={{
                  color: page.coverMeta.textColor || '#2A211B',
                  fontSize: 'clamp(12px, 1.5vw, 17px)',
                  alignSelf: 'center',
                }}
                {...editProps('cover-subtitle')}
              >
                {page.coverMeta.subtitle}
              </p>
            )}
            {page.coverMeta.author && mode !== 'thumbnail' && (
              <span
                className={`cover-author-pill ${editable ? 'cover-editable-text' : ''}`}
                style={{ fontSize: 'clamp(10px, 1.1vw, 13px)' }}
                {...editProps('cover-author')}
              >
                by {page.coverMeta.author}
              </span>
            )}
          </div>
        );
      })()}

      {/* Layer 5: Back Cover Overlay */}
      {page.role === 'back-cover' && page.backCoverMeta && (() => {
        const editable = mode === 'editor' && Boolean(onEditCoverField);
        const editProps = (field: CoverEditField) =>
          editable
            ? {
                title: 'Click to edit',
                onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
                onDoubleClick: (e: React.MouseEvent) => e.stopPropagation(),
                onClick: (e: React.MouseEvent) => {
                  e.stopPropagation();
                  onEditCoverField?.(field);
                },
              }
            : {};
        return (
          <div className="back-cover-overlay">
            {page.backCoverMeta.showTheEndStamp && (
              <div
                className={editable ? 'cover-editable-text' : undefined}
                style={{
                  fontFamily: "'Fraunces', Georgia, serif",
                  fontWeight: 700,
                  fontSize: mode === 'thumbnail' ? '8px' : 'clamp(20px, 3vw, 34px)',
                  color: page.backCoverMeta.textColor || '#2A211B',
                  letterSpacing: '0.04em',
                }}
                {...editProps('back-end')}
              >
                The End
              </div>
            )}
            {page.backCoverMeta.blurb && mode !== 'thumbnail' && (
              <p
                className={editable ? 'cover-editable-text' : undefined}
                style={{
                  margin: 0,
                  maxWidth: '78%',
                  fontFamily: "'Literata', Georgia, serif",
                  fontSize: 'clamp(11px, 1.3vw, 15px)',
                  lineHeight: 1.5,
                  color: page.backCoverMeta.textColor || '#2A211B',
                  background:
                    page.backCoverMeta.textColor === '#2A211B'
                      ? 'rgba(255,253,248,0.68)'
                      : 'rgba(15,23,42,0.48)',
                  padding: '10px 14px',
                  borderRadius: 12,
                }}
                {...editProps('back-blurb')}
              >
                {page.backCoverMeta.blurb}
              </p>
            )}
            {mode !== 'thumbnail' && (
              <div
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'space-between',
                  marginTop: 8,
                }}
              >
                <span
                  className={editable ? 'cover-editable-text' : undefined}
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: page.backCoverMeta.textColor || '#2A211B',
                  }}
                  {...editProps('back-credit')}
                >
                  {page.backCoverMeta.authorCredit}
                </span>
                {page.backCoverMeta.showBarcode && (
                  <div
                    style={{
                      background: '#fff',
                      padding: '4px 6px',
                      borderRadius: 4,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 2,
                      boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
                    }}
                  >
                    <div style={{ display: 'flex', gap: 1.5, height: 18 }}>
                      {[2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1].map((w, i) => (
                        <div key={i} style={{ width: w, background: '#111827', height: '100%' }} />
                      ))}
                    </div>
                    <span style={{ fontSize: 6.5, color: '#374151', fontFamily: 'monospace' }}>
                      STORYCRAFT-V1
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* Layer 5: Visual Novel in-scene dialogue overlay (Reader & Print) */}
      {showVnOverlay && (
        <div className="vn-dialogue-overlay">
          {page.speakerName && (
            <span className="vn-speaker-plate">{page.speakerName}</span>
          )}
          <p style={{ margin: 0, fontSize: 'clamp(13px, 1.5vw, 17px)', lineHeight: 1.5 }}>
            {activeWordIndex !== null
              ? page.narration.split(/(\s+)/).map((tok, i) => {
                  const wordIdx = Math.floor(i / 2);
                  const isWord = tok.trim().length > 0;
                  return isWord ? (
                    <span
                      key={i}
                      className={`tts-word ${wordIdx === activeWordIndex ? 'active' : ''}`}
                    >
                      {tok}
                    </span>
                  ) : (
                    <span key={i}>{tok}</span>
                  );
                })
              : page.narration}
          </p>
        </div>
      )}
    </div>
  );
}
