import { useEffect, useRef, useState } from 'react';
import {
  Brush,
  Copy,
  Dices,
  FlipHorizontal2,
  Image as ImageIcon,
  Minus,
  Plus,
  RotateCw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  MAX_ITEMS_PER_PAGE,
  type BookType,
  type CanvasItem,
  type DrawSettings,
  type StoryPage,
} from '../types/storybook';
import { BOOK_TYPES, getComicLayout } from '../data/bookTypes';
import { BACKGROUND_SCENE_MAP } from '../data/backgroundsCatalog';
import { getStickerColors } from '../services/stickerCache';
import {
  generateRandomColorOverrides,
  pickRandomColorPair,
  pickRandomDialogueColors,
  pickRandomHex,
} from '../services/svgColorUtils';
import {
  PageRenderer,
  getItemDisplayName,
  sortCanvasItems,
  type CoverEditField,
} from './PageRenderer';

interface StoryCanvasProps {
  page: StoryPage;
  pageLabel: string;
  bookType: BookType;
  selectedItemId: string | null;
  backgroundSelected?: boolean;
  drawSettings: DrawSettings;
  isMobile?: boolean;
  isTouch?: boolean;
  hideNarration?: boolean;
  onOpenMobileInspector?: () => void;
  onOpenMobileScenes?: () => void;
  onSelectItem: (id: string | null) => void;
  onSelectBackground?: (panelIndex?: number) => void;
  onEditBackground?: (panelIndex?: number) => void;
  onEditCoverField?: (field: CoverEditField) => void;
  onUpdateItem: (id: string, patch: Partial<CanvasItem>, commitHistory?: boolean) => void;
  onCommitHistory: () => void;
  onDeleteItem: (id: string) => void;
  onDuplicateItem: (id: string) => void;
  onDropSticker: (sticker: { id: string; name: string; src: string }, x: number, y: number) => void;
  onAddDrawing: (
    points: Array<[number, number]>,
    bounds: { x: number; y: number; width: number; height: number },
    closed: boolean,
  ) => void;
  onStopDrawMode: () => void;
  onUpdatePageMeta: (patch: Partial<StoryPage>) => void;
}

type DragState =
  | {
      mode: 'move';
      itemId: string;
      pointerId: number;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      rect: DOMRect;
    }
  | {
      mode: 'resize';
      itemId: string;
      itemKind: CanvasItem['kind'];
      pointerId: number;
      handle: 'nw' | 'ne' | 'sw' | 'se';
      startX: number;
      startY: number;
      origW: number;
      origH: number;
      rect: DOMRect;
    }
  | {
      mode: 'rotate';
      itemId: string;
      pointerId: number;
      centerX: number;
      centerY: number;
      startAngle: number;
      origRot: number;
    };

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2.2;
const ZOOM_STEP = 0.1;

export function StoryCanvas({
  page,
  pageLabel,
  bookType,
  selectedItemId,
  backgroundSelected = false,
  drawSettings,
  isMobile = false,
  isTouch = false,
  hideNarration = false,
  onOpenMobileInspector,
  onOpenMobileScenes,
  onSelectItem,
  onSelectBackground,
  onEditBackground,
  onEditCoverField,
  onUpdateItem,
  onCommitHistory,
  onDeleteItem,
  onDuplicateItem,
  onDropSticker,
  onAddDrawing,
  onStopDrawMode,
  onUpdatePageMeta,
}: StoryCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [liveStroke, setLiveStroke] = useState<Array<[number, number]>>([]);
  const [zoom, setZoom] = useState(1);
  const drawingActiveRef = useRef(false);
  const didMoveRef = useRef(false);

  // Two-finger pinch-to-resize tracking
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStateRef = useRef<{
    itemId: string;
    startDist: number;
    origW: number;
    origH: number;
  } | null>(null);

  // Keep latest callbacks in refs so drag listeners attach once per drag
  // and never tear down/re-attach mid-drag during rapid pointermove frames.
  const updateItemRef = useRef(onUpdateItem);
  const commitHistoryRef = useRef(onCommitHistory);
  useEffect(() => {
    updateItemRef.current = onUpdateItem;
  }, [onUpdateItem]);
  useEffect(() => {
    commitHistoryRef.current = onCommitHistory;
  }, [onCommitHistory]);

  // Clear inline text editing whenever selection changes away
  useEffect(() => {
    if (editingItemId && editingItemId !== selectedItemId) {
      setEditingItemId(null);
    }
  }, [selectedItemId, editingItemId]);

  const config = BOOK_TYPES[bookType];
  const sortedItems = sortCanvasItems(page.items);
  const selectedItem = page.items.find((i) => i.id === selectedItemId) ?? null;
  const itemCount = page.items.length;

  useEffect(() => {
    if (!dragState) return;
    didMoveRef.current = false;

    const handleMove = (e: PointerEvent) => {
      if (e.pointerId !== dragState.pointerId) return;
      if (pinchStateRef.current) return;

      if (dragState.mode === 'move') {
        const dxPx = e.clientX - dragState.startX;
        const dyPx = e.clientY - dragState.startY;
        if (!didMoveRef.current && Math.hypot(dxPx, dyPx) < (isTouch ? 5 : 3)) return;
        didMoveRef.current = true;
        const dxPct = (dxPx / dragState.rect.width) * 100;
        const dyPct = (dyPx / dragState.rect.height) * 100;
        const nextX = Math.max(2, Math.min(98, dragState.origX + dxPct));
        const nextY = Math.max(2, Math.min(98, dragState.origY + dyPct));
        updateItemRef.current(dragState.itemId, { x: nextX, y: nextY }, false);
      } else if (dragState.mode === 'resize') {
        const dxPx = e.clientX - dragState.startX;
        const dyPx = e.clientY - dragState.startY;
        if (!didMoveRef.current && Math.hypot(dxPx, dyPx) < 2) return;
        didMoveRef.current = true;
        const dxPct = (dxPx / dragState.rect.width) * 100;
        const dyPct = (dyPx / dragState.rect.height) * 100;
        const sx = dragState.handle.includes('e') ? 1 : -1;
        const sy = dragState.handle.includes('s') ? 1 : -1;
        if (dragState.itemKind === 'sticker') {
          // Proportional corner resize for stickers so touch dragging feels steady & never distorts
          const delta = (dxPct * sx + dyPct * sy);
          const scale = Math.max(0.2, (dragState.origW + delta) / Math.max(1, dragState.origW));
          const nextW = Math.max(6, Math.min(95, dragState.origW * scale));
          const nextH = Math.max(6, Math.min(95, dragState.origH * scale));
          updateItemRef.current(dragState.itemId, { width: nextW, height: nextH }, false);
        } else {
          const nextW = Math.max(6, Math.min(96, dragState.origW + dxPct * sx * 1.6));
          const nextH = Math.max(6, Math.min(96, dragState.origH + dyPct * sy * 1.6));
          updateItemRef.current(dragState.itemId, { width: nextW, height: nextH }, false);
        }
      } else if (dragState.mode === 'rotate') {
        didMoveRef.current = true;
        const curAngle = Math.atan2(
          e.clientY - dragState.centerY,
          e.clientX - dragState.centerX,
        );
        const deg = dragState.origRot + ((curAngle - dragState.startAngle) * 180) / Math.PI;
        updateItemRef.current(dragState.itemId, { rotation: Math.round(deg) }, false);
      }
    };

    const handleUp = (e: PointerEvent) => {
      if (e.pointerId !== dragState.pointerId) return;
      const moved = didMoveRef.current;
      setDragState(null);
      if (moved) {
        commitHistoryRef.current();
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [dragState, isTouch]);

  // Freehand drawing pointer handlers
  const getCanvasPct = (e: React.PointerEvent): [number, number] | null => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    return [x, y];
  };

  const handleDrawDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawSettings.active || itemCount >= MAX_ITEMS_PER_PAGE) return;
    e.preventDefault();
    e.stopPropagation();
    const pt = getCanvasPct(e);
    if (!pt) return;
    drawingActiveRef.current = true;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    setLiveStroke([pt]);
  };

  const handleDrawMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawingActiveRef.current) return;
    const pt = getCanvasPct(e);
    if (!pt) return;
    setLiveStroke((prev) => {
      const last = prev[prev.length - 1];
      if (last && Math.hypot(pt[0] - last[0], pt[1] - last[1]) < 0.8) return prev;
      return [...prev, pt];
    });
  };

  const handleDrawUp = () => {
    if (!drawingActiveRef.current) return;
    drawingActiveRef.current = false;
    if (liveStroke.length >= 2) {
      let minX = 100,
        maxX = 0,
        minY = 100,
        maxY = 0;
      for (const [x, y] of liveStroke) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
      const pad = 2.5;
      minX = Math.max(0, minX - pad);
      minY = Math.max(0, minY - pad);
      maxX = Math.min(100, maxX + pad);
      maxY = Math.min(100, maxY + pad);
      const w = Math.max(6, maxX - minX);
      const h = Math.max(6, maxY - minY);
      const normPoints: Array<[number, number]> = liveStroke.map(([x, y]) => [
        ((x - minX) / w) * 100,
        ((y - minY) / h) * 100,
      ]);
      const first = liveStroke[0];
      const last = liveStroke[liveStroke.length - 1];
      const closeDist = Math.hypot(first[0] - last[0], first[1] - last[1]);
      const closed = drawSettings.autoClose || (liveStroke.length > 5 && closeDist < 8);
      onAddDrawing(
        normPoints,
        { x: minX + w / 2, y: minY + h / 2, width: w, height: h },
        closed,
      );
    }
    setLiveStroke([]);
  };

  const safeCapture = (el: Element | null, pointerId: number) => {
    try {
      el?.setPointerCapture(pointerId);
    } catch {
      // ignore if capture unavailable
    }
  };

  const handleViewportPointerDownCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drawSettings.active || e.pointerType === 'mouse') return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointersRef.current.size === 2 && selectedItem) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (dist > 10) {
        pinchStateRef.current = {
          itemId: selectedItem.id,
          startDist: dist,
          origW: selectedItem.width,
          origH: selectedItem.height,
        };
        setDragState(null);
      }
    }
  };

  const handleViewportPointerMoveCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pinch = pinchStateRef.current;
    if (pinch && activePointersRef.current.size >= 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const scale = Math.max(0.25, Math.min(4, dist / pinch.startDist));
      updateItemRef.current(
        pinch.itemId,
        {
          width: Math.max(6, Math.min(95, pinch.origW * scale)),
          height: Math.max(6, Math.min(95, pinch.origH * scale)),
        },
        false,
      );
    }
  };

  const handleViewportPointerUpCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (pinchStateRef.current && activePointersRef.current.size < 2) {
      pinchStateRef.current = null;
      commitHistoryRef.current();
    }
  };

  const beginMoveDrag = (e: React.PointerEvent, item: CanvasItem) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (editingItemId === item.id) return;
    if (activePointersRef.current.size >= 2) return;
    e.preventDefault();
    e.stopPropagation();
    safeCapture(e.currentTarget as Element, e.pointerId);
    setEditingItemId((curr) => (curr === item.id ? curr : null));
    onSelectItem(item.id);
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    setDragState({
      mode: 'move',
      itemId: item.id,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: item.x,
      origY: item.y,
      rect,
    });
  };

  const scaleSelectedBy = (deltaWidth: number, commit = true) => {
    if (!selectedItem) return;
    const ratio = selectedItem.height / Math.max(1, selectedItem.width);
    const nextW = Math.max(6, Math.min(95, selectedItem.width + deltaWidth));
    onUpdateItem(
      selectedItem.id,
      { width: nextW, height: Math.max(6, Math.min(95, nextW * ratio)) },
      commit,
    );
  };

  const setSelectedWidth = (nextW: number, commit = false) => {
    if (!selectedItem) return;
    const clampedW = Math.max(6, Math.min(95, nextW));
    const ratio = selectedItem.height / Math.max(1, selectedItem.width);
    onUpdateItem(
      selectedItem.id,
      { width: clampedW, height: Math.max(6, Math.min(95, clampedW * ratio)) },
      commit,
    );
  };

  const deselectAll = () => {
    if (editingItemId) {
      setEditingItemId(null);
      onCommitHistory();
    }
    onSelectItem(null);
  };

  const detectComicPanelAtEvent = (e: React.PointerEvent | React.MouseEvent): number | undefined => {
    const isComicMulti =
      bookType === 'comic-book' &&
      page.role === 'story' &&
      page.panelLayout &&
      page.panelLayout !== 'single';
    if (!isComicMulti || !viewportRef.current) return undefined;
    const layout = getComicLayout(page.panelLayout);
    const rect = viewportRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const hit = layout.panels.find(
      (p) => xPct >= p.x && xPct <= p.x + p.w && yPct >= p.y && yPct <= p.y + p.h,
    );
    return hit?.index;
  };

  const handleItemDoubleClick = (item: CanvasItem) => {
    onSelectItem(item.id);
    if (item.kind === 'dialogue' || item.kind === 'wordart' || item.kind === 'shape') {
      setEditingItemId(item.id);
      return;
    }
    if (isMobile) {
      onOpenMobileInspector?.();
    } else {
      window.setTimeout(() => {
        const el = document.getElementById('inspector-item-name') as HTMLInputElement | null;
        if (el) {
          el.focus();
          el.select();
        }
      }, 30);
    }
  };

  const activeBgLabel =
    page.background.type === 'scene'
      ? BACKGROUND_SCENE_MAP[page.background.sceneId || 'warm-paper']?.name ?? 'Scene'
      : page.background.type === 'solid'
        ? `Solid ${page.background.color || '#FFFDF8'}`
        : page.background.type === 'gradient'
          ? '2-Color Gradient'
          : 'Custom Photo';

  const sizingClass =
    bookType === 'comic-book'
      ? 'comic-sizing'
      : bookType === 'visual-novel'
        ? 'vn-sizing'
        : '';

  const roleLabel = pageLabel;

  const editingItem = editingItemId
    ? page.items.find((i) => i.id === editingItemId)
    : null;

  const livePathD =
    liveStroke.length > 1
      ? liveStroke
          .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`)
          .join(' ') + (drawSettings.autoClose && liveStroke.length > 2 ? ' Z' : '')
      : '';

  const setZoomClamped = (val: number) => {
    const rounded = Math.round(val * 100) / 100;
    setZoom(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, rounded)));
  };

  const zoomPercent = Math.round(zoom * 100);

  return (
    <div
      className={`canvas-stage-wrapper ${isMobile ? 'is-mobile' : ''} ${isTouch ? 'is-touch' : ''}`}
    >
      <section
        className={`canvas-stage ${isMobile ? 'is-mobile' : ''}`}
        aria-label="Storybook page art canvas"
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) {
            deselectAll();
          }
        }}
      >
        <div
          className={`canvas-status-bar ${sizingClass}`}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) deselectAll();
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span className="status-pill">{roleLabel}</span>
            <span
              id="canvas-item-count"
              className={`status-pill ${itemCount >= MAX_ITEMS_PER_PAGE ? 'warn' : ''}`}
            >
              {itemCount} / {MAX_ITEMS_PER_PAGE} items
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {drawSettings.active && (
              <button
                type="button"
                className="status-pill draw-active"
                style={{ border: 'none', cursor: 'pointer' }}
                onClick={onStopDrawMode}
              >
                <Brush size={12} />
                {isMobile ? 'Done Drawing' : 'Drawing Mode — Click Done'}
              </button>
            )}
            {!isMobile && (
              <span style={{ fontSize: 11.5, color: 'var(--text-faint)', fontWeight: 600 }}>
                {drawSettings.active
                  ? 'Drag to sketch on canvas'
                  : backgroundSelected && !selectedItem
                    ? 'Background selected · Double-click to edit'
                    : 'Click or drag stickers · Double-click text or background to edit'}
              </span>
            )}
          </div>
        </div>

        {/* Scrollable Zoom Area */}
        <div
          className={`canvas-zoom-scroll ${isMobile ? 'is-mobile' : ''}`}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) deselectAll();
          }}
        >
          {/* Tactile Art Easel Frame — layout width scales with zoom so coords stay exact */}
          <div
            className={`easel-frame ${sizingClass} ${isMobile ? 'is-mobile' : ''}`}
            style={{
              width: zoom === 1 ? undefined : `calc(var(--base-easel-w) * ${zoom})`,
              maxWidth: zoom === 1 ? undefined : 'none',
            }}
            onPointerDown={(e) => {
              if (e.target === e.currentTarget) deselectAll();
            }}
          >
            {/* Inner shell has NO overflow:hidden so handles/quickbar never clip! */}
            <div className="easel-canvas-shell">
              <div
                ref={viewportRef}
                id="story-canvas-viewport"
                className={`canvas-viewport ${dropActive ? 'drop-active' : ''} ${drawSettings.active ? 'draw-mode' : ''} ${backgroundSelected && !selectedItem && !drawSettings.active ? 'bg-selected' : ''}`}
                onPointerDown={(e) => {
                  if (drawSettings.active) return;
                  if (editingItemId) {
                    setEditingItemId(null);
                    onCommitHistory();
                  }
                  const panelIdx = detectComicPanelAtEvent(e);
                  if (onSelectBackground) {
                    onSelectBackground(panelIdx);
                  } else {
                    onSelectItem(null);
                  }
                }}
                onDoubleClick={(e) => {
                  if (drawSettings.active) return;
                  const panelIdx = detectComicPanelAtEvent(e);
                  onEditBackground?.(panelIdx);
                }}
                onPointerDownCapture={handleViewportPointerDownCapture}
                onPointerMoveCapture={handleViewportPointerMoveCapture}
                onPointerUpCapture={handleViewportPointerUpCapture}
                onPointerCancelCapture={handleViewportPointerUpCapture}
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes('application/x-storycraft-sticker')) {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'copy';
                    setDropActive(true);
                  }
                }}
                onDragLeave={() => setDropActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDropActive(false);
                  const raw = e.dataTransfer.getData('application/x-storycraft-sticker');
                  if (!raw || !viewportRef.current) return;
                  try {
                    const sticker = JSON.parse(raw) as { id: string; name: string; src: string };
                    const rect = viewportRef.current.getBoundingClientRect();
                    const x = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
                    const y = Math.max(6, Math.min(94, ((e.clientY - rect.top) / rect.height) * 100));
                    onDropSticker(sticker, x, y);
                  } catch {
                    // ignore bad payload
                  }
                }}
              >
                <PageRenderer
                  page={page}
                  bookType={bookType}
                  mode="editor"
                  onEditCoverField={drawSettings.active ? undefined : onEditCoverField}
                />

                {/* Interactive hit targets for EVERY item (pointer-events: none wrapper so cover text & background stay clickable) */}
                {!drawSettings.active && (
                  <div className="item-hit-layer">
                    {sortedItems.map((item, stackIdx) => (
                      <div
                        key={item.id}
                        data-item-id={item.id}
                        className={`item-hit-target ${selectedItemId === item.id ? 'is-selected' : ''}`}
                        style={{
                          left: `${item.x}%`,
                          top: `${item.y}%`,
                          width: `${item.width}%`,
                          height: `${item.height}%`,
                          zIndex: stackIdx + 1,
                          transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
                        }}
                        onPointerDown={(e) => beginMoveDrag(e, item)}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          handleItemDoubleClick(item);
                        }}
                      />
                    ))}
                  </div>
                )}

                {/* Freehand Drawing Capture Overlay */}
                {drawSettings.active && (
                  <svg
                    id="draw-capture-overlay"
                    className="draw-capture-svg"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    onPointerDown={handleDrawDown}
                    onPointerMove={handleDrawMove}
                    onPointerUp={handleDrawUp}
                  >
                    {livePathD && (
                      <path
                        d={livePathD}
                        fill={
                          drawSettings.fillColor === 'transparent'
                            ? 'none'
                            : drawSettings.fillColor
                        }
                        fillOpacity={0.65}
                        stroke={drawSettings.strokeColor}
                        strokeWidth={drawSettings.strokeWidth}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                  </svg>
                )}
              </div>

              {/* Selected Item Transform Box — rendered OUTSIDE overflow:hidden so handles never clip */}
              {selectedItem && !drawSettings.active && (
                <div className="selection-overlay">
                  <div
                    className="selection-box"
                    style={{
                      left: `${selectedItem.x}%`,
                      top: `${selectedItem.y}%`,
                      width: `${selectedItem.width}%`,
                      height: `${selectedItem.height}%`,
                      transform: `translate(-50%, -50%) rotate(${selectedItem.rotation}deg)`,
                    }}
                    onPointerDown={(e) => beginMoveDrag(e, selectedItem)}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      handleItemDoubleClick(selectedItem);
                    }}
                  >
                    {/* Rotate Handle */}
                    <div className="rotate-stem" />
                    <div
                      className="rotate-handle"
                      title="Drag to rotate"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        safeCapture(e.currentTarget as Element, e.pointerId);
                        const box = e.currentTarget.parentElement?.getBoundingClientRect();
                        if (!box) return;
                        const cx = box.left + box.width / 2;
                        const cy = box.top + box.height / 2;
                        const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
                        setDragState({
                          mode: 'rotate',
                          itemId: selectedItem.id,
                          pointerId: e.pointerId,
                          centerX: cx,
                          centerY: cy,
                          startAngle,
                          origRot: selectedItem.rotation,
                        });
                      }}
                    >
                      <RotateCw size={isTouch ? 12 : 9} />
                    </div>

                    {/* 4 Corner Resize Handles */}
                    {(['nw', 'ne', 'sw', 'se'] as const).map((handle) => (
                      <div
                        key={handle}
                        className={`resize-handle ${handle}`}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          safeCapture(e.currentTarget as Element, e.pointerId);
                          const rect = viewportRef.current?.getBoundingClientRect();
                          if (!rect) return;
                          setDragState({
                            mode: 'resize',
                            itemId: selectedItem.id,
                            itemKind: selectedItem.kind,
                            pointerId: e.pointerId,
                            handle,
                            startX: e.clientX,
                            startY: e.clientY,
                            origW: selectedItem.width,
                            origH: selectedItem.height,
                            rect,
                          });
                        }}
                      />
                    ))}

                    {/* Inline Text Editor */}
                    {editingItem && editingItem.id === selectedItem.id && (
                      <textarea
                        className="inline-edit-input"
                        autoFocus
                        value={
                          editingItem.kind === 'shape'
                            ? editingItem.label || ''
                            : editingItem.kind === 'dialogue' || editingItem.kind === 'wordart'
                              ? editingItem.text
                              : ''
                        }
                        onPointerDown={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          if (editingItem.kind === 'shape') {
                            onUpdateItem(editingItem.id, { label: e.target.value }, false);
                          } else {
                            onUpdateItem(editingItem.id, { text: e.target.value }, false);
                          }
                        }}
                        onBlur={() => {
                          setEditingItemId(null);
                          onCommitHistory();
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setEditingItemId(null);
                            onCommitHistory();
                          }
                        }}
                      />
                    )}

                    {/* Quick floating actions */}
                    <div
                      className="selection-quickbar"
                      style={{
                        transform: `translateX(-50%) rotate(${-selectedItem.rotation}deg)`,
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      {!(selectedItem.kind === 'sticker' && selectedItem.isCustomUpload) && (
                        <button
                          type="button"
                          id="quickbar-randomize-colors"
                          className="quickbar-btn"
                          title="Randomize colors!"
                          aria-label="Randomize colors"
                          onClick={() => {
                            if (selectedItem.kind === 'sticker') {
                              const colors = getStickerColors(selectedItem.src);
                              if (colors.length > 0) {
                                onUpdateItem(
                                  selectedItem.id,
                                  { colorOverrides: generateRandomColorOverrides(colors) },
                                  true,
                                );
                              }
                            } else if (selectedItem.kind === 'dialogue') {
                              onUpdateItem(selectedItem.id, pickRandomDialogueColors(), true);
                            } else if (selectedItem.kind === 'wordart') {
                              const pair = pickRandomColorPair([selectedItem.fillColor]);
                              onUpdateItem(
                                selectedItem.id,
                                { fillColor: pair.primary, strokeColor: pair.secondary },
                                true,
                              );
                            } else if (selectedItem.kind === 'shape' || selectedItem.kind === 'drawing') {
                              const pair = pickRandomColorPair([selectedItem.strokeColor]);
                              onUpdateItem(
                                selectedItem.id,
                                selectedItem.fillColor === 'transparent'
                                  ? { strokeColor: pair.secondary }
                                  : { fillColor: pair.primary, strokeColor: pair.secondary },
                                true,
                              );
                            }
                          }}
                        >
                          <Dices size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="quickbar-btn"
                        title="Flip horizontal"
                        onClick={() =>
                          onUpdateItem(selectedItem.id, { flipX: !selectedItem.flipX }, true)
                        }
                      >
                        <FlipHorizontal2 size={13} />
                      </button>
                      <button
                        type="button"
                        className="quickbar-btn"
                        title="Duplicate"
                        disabled={itemCount >= MAX_ITEMS_PER_PAGE}
                        onClick={() => onDuplicateItem(selectedItem.id)}
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        type="button"
                        className="quickbar-btn danger"
                        title="Delete item"
                        onClick={() => onDeleteItem(selectedItem.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Quick-Size & Action Strip right under the canvas */}
        {isMobile && selectedItem && !drawSettings.active && (
          <div
            id="mobile-quick-size-bar"
            className="mobile-quick-size-bar"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="mobile-qs-top">
              <span className="mobile-qs-name">{getItemDisplayName(selectedItem)}</span>
              <div className="mobile-qs-actions">
                {!(selectedItem.kind === 'sticker' && selectedItem.isCustomUpload) && (
                  <button
                    type="button"
                    id="mobile-qs-randomize-btn"
                    className="btn btn-sm btn-icon"
                    style={{ width: 28, height: 28 }}
                    title="Randomize colors!"
                    aria-label="Randomize colors"
                    onClick={() => {
                      if (selectedItem.kind === 'sticker') {
                        const colors = getStickerColors(selectedItem.src);
                        if (colors.length > 0) {
                          onUpdateItem(
                            selectedItem.id,
                            { colorOverrides: generateRandomColorOverrides(colors) },
                            true,
                          );
                        }
                      } else if (selectedItem.kind === 'dialogue') {
                        onUpdateItem(selectedItem.id, pickRandomDialogueColors(), true);
                      } else if (selectedItem.kind === 'wordart') {
                        const pair = pickRandomColorPair([selectedItem.fillColor]);
                        onUpdateItem(
                          selectedItem.id,
                          { fillColor: pair.primary, strokeColor: pair.secondary },
                          true,
                        );
                      } else if (selectedItem.kind === 'shape' || selectedItem.kind === 'drawing') {
                        const pair = pickRandomColorPair([selectedItem.strokeColor]);
                        onUpdateItem(
                          selectedItem.id,
                          selectedItem.fillColor === 'transparent'
                            ? { strokeColor: pair.secondary }
                            : { fillColor: pair.primary, strokeColor: pair.secondary },
                          true,
                        );
                      }
                    }}
                  >
                    <Dices size={13} />
                  </button>
                )}
                {onOpenMobileInspector && (
                  <button
                    type="button"
                    id="mobile-qs-edit-btn"
                    className="btn btn-sm"
                    style={{ height: 28, padding: '0 8px', fontSize: 11.5 }}
                    onClick={onOpenMobileInspector}
                  >
                    <SlidersHorizontal size={12} />
                    Edit
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-sm btn-icon"
                  style={{ width: 28, height: 28 }}
                  aria-label="Flip horizontal"
                  onClick={() =>
                    onUpdateItem(selectedItem.id, { flipX: !selectedItem.flipX }, true)
                  }
                >
                  <FlipHorizontal2 size={13} />
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-icon btn-danger"
                  style={{ width: 28, height: 28 }}
                  aria-label="Delete item"
                  onClick={() => onDeleteItem(selectedItem.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
            <div className="mobile-qs-slider-row">
              <span className="hint-label">Size</span>
              <button
                type="button"
                id="mobile-size-minus"
                className="zoom-btn"
                aria-label="Make smaller"
                onClick={() => scaleSelectedBy(-5, true)}
              >
                <Minus size={14} />
              </button>
              <input
                type="range"
                id="mobile-size-slider"
                className="mobile-size-slider"
                min={6}
                max={95}
                step={1}
                value={Math.round(selectedItem.width)}
                aria-label="Sticker size"
                onChange={(e) => setSelectedWidth(Number(e.target.value), false)}
                onPointerUp={() => onCommitHistory()}
              />
              <button
                type="button"
                id="mobile-size-plus"
                className="zoom-btn"
                aria-label="Make bigger"
                onClick={() => scaleSelectedBy(5, true)}
              >
                <Plus size={14} />
              </button>
              <span className="mobile-qs-pct">{Math.round(selectedItem.width)}%</span>
            </div>
          </div>
        )}

        {/* Mobile Background Quick Bar when background is tapped */}
        {isMobile && backgroundSelected && !selectedItem && !drawSettings.active && (
          <div
            id="mobile-bg-quick-bar"
            className="mobile-quick-size-bar mobile-bg-quick-bar"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="mobile-qs-top">
              <span className="mobile-qs-name" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <ImageIcon size={13} />
                BG: {activeBgLabel}
              </span>
              <div className="mobile-qs-actions">
                {onOpenMobileScenes && (
                  <button
                    type="button"
                    id="mobile-bg-change-btn"
                    className="btn btn-sm"
                    style={{ height: 28, padding: '0 8px', fontSize: 11.5 }}
                    onClick={onOpenMobileScenes}
                  >
                    Change Scene
                  </button>
                )}
                {onOpenMobileInspector && (
                  <button
                    type="button"
                    id="mobile-bg-colors-btn"
                    className="btn btn-sm btn-primary"
                    style={{ height: 28, padding: '0 8px', fontSize: 11.5 }}
                    onClick={onOpenMobileInspector}
                  >
                    Edit Colors
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Narration / Cover Fields directly below the Art Canvas (desktop only; mobile uses Words tab) */}
        {!hideNarration && (
        <div className={`narration-card ${sizingClass}`}>
          {page.role === 'front-cover' && page.coverMeta && (
            <>
              <div className="narration-header">
                <label>Front Cover Details</label>
                <span style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>
                  Click cover text to edit · Add stickers &amp; WordArt too!
                </span>
              </div>
              <div className="cover-fields-grid">
                <div className="field">
                  <label htmlFor="cover-title-field">Book Title</label>
                  <input
                    id="cover-title-field"
                    type="text"
                    value={page.coverMeta.title}
                    onChange={(e) =>
                      onUpdatePageMeta({
                        coverMeta: { ...page.coverMeta!, title: e.target.value },
                      })
                    }
                    onBlur={() => onCommitHistory()}
                  />
                </div>
                <div className="field">
                  <label htmlFor="cover-author-field">Author</label>
                  <input
                    id="cover-author-field"
                    type="text"
                    value={page.coverMeta.author}
                    onChange={(e) =>
                      onUpdatePageMeta({
                        coverMeta: { ...page.coverMeta!, author: e.target.value },
                      })
                    }
                    onBlur={() => onCommitHistory()}
                  />
                </div>
                <div className="field">
                  <label htmlFor="cover-subtitle-field">Subtitle</label>
                  <input
                    id="cover-subtitle-field"
                    type="text"
                    value={page.coverMeta.subtitle}
                    onChange={(e) =>
                      onUpdatePageMeta({
                        coverMeta: { ...page.coverMeta!, subtitle: e.target.value },
                      })
                    }
                    onBlur={() => onCommitHistory()}
                  />
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                  <div className="field" style={{ flex: 1 }}>
                    <label>Text Position</label>
                    <select
                      value={page.coverMeta.position}
                      onChange={(e) =>
                        onUpdatePageMeta({
                          coverMeta: {
                            ...page.coverMeta!,
                            position: e.target.value as 'top' | 'center' | 'bottom',
                          },
                        })
                      }
                    >
                      <option value="top">Top</option>
                      <option value="center">Center</option>
                      <option value="bottom">Bottom</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Text Color</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="color"
                        value={page.coverMeta.textColor}
                        onChange={(e) =>
                          onUpdatePageMeta({
                            coverMeta: { ...page.coverMeta!, textColor: e.target.value },
                          })
                        }
                        onBlur={() => onCommitHistory()}
                        style={{
                          width: 40,
                          height: 34,
                          border: 'none',
                          padding: 0,
                          background: 'none',
                        }}
                      />
                      <button
                        type="button"
                        id="btn-randomize-cover-text-color"
                        className="btn btn-sm btn-icon"
                        title="Randomize cover text color"
                        aria-label="Randomize cover text color"
                        onClick={() => {
                          onUpdatePageMeta({
                            coverMeta: {
                              ...page.coverMeta!,
                              textColor: pickRandomHex([page.coverMeta!.textColor]),
                            },
                          });
                          onCommitHistory();
                        }}
                      >
                        <Dices size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {page.role === 'back-cover' && page.backCoverMeta && (
            <>
              <div className="narration-header">
                <label>Back Cover Details</label>
                <span style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>
                  Click back cover text to edit
                </span>
              </div>
              <div className="field" style={{ marginBottom: 10 }}>
                <label htmlFor="back-blurb-field">Story Blurb</label>
                <textarea
                  id="back-blurb-field"
                  value={page.backCoverMeta.blurb}
                  onChange={(e) =>
                    onUpdatePageMeta({
                      backCoverMeta: { ...page.backCoverMeta!, blurb: e.target.value },
                    })
                  }
                  onBlur={() => onCommitHistory()}
                  placeholder="Write a short summary for the back of your book..."
                />
              </div>
              <div className="cover-fields-grid" style={{ alignItems: 'center' }}>
                <div className="field">
                  <label htmlFor="back-credit-field">Author Credit</label>
                  <input
                    id="back-credit-field"
                    type="text"
                    value={page.backCoverMeta.authorCredit}
                    onChange={(e) =>
                      onUpdatePageMeta({
                        backCoverMeta: { ...page.backCoverMeta!, authorCredit: e.target.value },
                      })
                    }
                    onBlur={() => onCommitHistory()}
                  />
                </div>
                <div
                  style={{
                    display: 'flex',
                    gap: 12,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    paddingTop: 14,
                  }}
                >
                  <label
                    style={{ display: 'flex', gap: 5, alignItems: 'center', fontSize: 12, fontWeight: 600 }}
                  >
                    <input
                      id="back-end-toggle"
                      type="checkbox"
                      checked={page.backCoverMeta.showTheEndStamp}
                      onChange={(e) =>
                        onUpdatePageMeta({
                          backCoverMeta: {
                            ...page.backCoverMeta!,
                            showTheEndStamp: e.target.checked,
                          },
                        })
                      }
                    />
                    &quot;The End&quot;
                  </label>
                  <label
                    style={{ display: 'flex', gap: 5, alignItems: 'center', fontSize: 12, fontWeight: 600 }}
                  >
                    <input
                      type="checkbox"
                      checked={page.backCoverMeta.showBarcode}
                      onChange={(e) =>
                        onUpdatePageMeta({
                          backCoverMeta: {
                            ...page.backCoverMeta!,
                            showBarcode: e.target.checked,
                          },
                        })
                      }
                    />
                    Barcode
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      type="color"
                      value={page.backCoverMeta.textColor}
                      onChange={(e) =>
                        onUpdatePageMeta({
                          backCoverMeta: { ...page.backCoverMeta!, textColor: e.target.value },
                        })
                      }
                      onBlur={() => onCommitHistory()}
                      title="Back cover text color"
                      style={{
                        width: 32,
                        height: 28,
                        border: 'none',
                        padding: 0,
                        background: 'none',
                      }}
                    />
                    <button
                      type="button"
                      id="btn-randomize-back-text-color"
                      className="btn btn-sm btn-icon"
                      style={{ width: 28, height: 28 }}
                      title="Randomize back cover text color"
                      aria-label="Randomize back cover text color"
                      onClick={() => {
                        onUpdatePageMeta({
                          backCoverMeta: {
                            ...page.backCoverMeta!,
                            textColor: pickRandomHex([page.backCoverMeta!.textColor]),
                          },
                        });
                        onCommitHistory();
                      }}
                    >
                      <Dices size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {page.role === 'story' && (
            <>
              <div className="narration-header">
                <label htmlFor="page-narration-input">
                  {bookType === 'visual-novel'
                    ? 'Scene Dialogue (overlays art in Reader)'
                    : bookType === 'retro-rpg'
                      ? 'RPG Quest Dialogue'
                      : bookType === 'comic-book'
                        ? 'Comic Caption Bar'
                        : bookType === 'read-along'
                          ? 'Read-Along Story Text'
                          : 'Page Narration'}
                </label>
                <span style={{ fontSize: 11.5, color: 'var(--text-faint)', fontWeight: 600 }}>
                  {page.narration.length} chars
                </span>
              </div>

              {(bookType === 'visual-novel' || bookType === 'retro-rpg') && (
                <div className="field" style={{ marginBottom: 8, maxWidth: 260 }}>
                  <input
                    type="text"
                    placeholder={
                      bookType === 'retro-rpg'
                        ? 'Speaker name (e.g., Sir Pixel)'
                        : 'Speaker name (e.g., Captain Maya)'
                    }
                    value={page.speakerName || ''}
                    onChange={(e) => onUpdatePageMeta({ speakerName: e.target.value })}
                    onBlur={() => onCommitHistory()}
                  />
                </div>
              )}

              <textarea
                id="page-narration-input"
                className="narration-textarea"
                placeholder="Write the words for this page of your story..."
                value={page.narration}
                onChange={(e) => onUpdatePageMeta({ narration: e.target.value })}
                onBlur={() => onCommitHistory()}
                style={{
                  fontFamily: config.narrationFont,
                  fontSize:
                    config.narrationSizeClass === 'large'
                      ? 18
                      : config.narrationSizeClass === 'compact'
                        ? 14.5
                        : 15.5,
                }}
              />
            </>
          )}
        </div>
        )}
      </section>

      {/* Floating Zoom Controls — bottom-right of main canvas pane (desktop) */}
      {!isMobile && (
        <div className="canvas-zoom-bar" role="group" aria-label="Canvas zoom controls">
          <button
            type="button"
            id="canvas-zoom-out"
            className="zoom-btn"
            title="Zoom out"
            aria-label="Zoom out"
            disabled={zoom <= ZOOM_MIN}
            onClick={() => setZoomClamped(zoom - ZOOM_STEP)}
          >
            <Minus size={14} />
          </button>
          <input
            type="range"
            id="canvas-zoom-slider"
            className="zoom-slider"
            min={ZOOM_MIN}
            max={ZOOM_MAX}
            step={0.05}
            value={zoom}
            aria-label="Zoom level"
            onChange={(e) => setZoomClamped(Number(e.target.value))}
          />
          <button
            type="button"
            id="canvas-zoom-in"
            className="zoom-btn"
            title="Zoom in"
            aria-label="Zoom in"
            disabled={zoom >= ZOOM_MAX}
            onClick={() => setZoomClamped(zoom + ZOOM_STEP)}
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            id="canvas-zoom-reset"
            className="zoom-readout"
            title="Reset zoom to 100%"
            onClick={() => setZoom(1)}
          >
            {zoomPercent}%
          </button>
        </div>
      )}
    </div>
  );
}
