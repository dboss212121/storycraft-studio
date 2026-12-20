import { useEffect, useRef, useState } from 'react';
import {
  Brush,
  Copy,
  FlipHorizontal2,
  RotateCw,
  Trash2,
} from 'lucide-react';
import {
  MAX_ITEMS_PER_PAGE,
  type BookType,
  type CanvasItem,
  type DrawSettings,
  type StoryPage,
} from '../types/storybook';
import { BOOK_TYPES } from '../data/bookTypes';
import { PageRenderer, sortCanvasItems } from './PageRenderer';

interface StoryCanvasProps {
  page: StoryPage;
  pageIndex: number;
  totalPages: number;
  bookType: BookType;
  selectedItemId: string | null;
  drawSettings: DrawSettings;
  onSelectItem: (id: string | null) => void;
  onUpdateItem: (id: string, patch: Partial<CanvasItem>, commitHistory?: boolean) => void;
  onCommitHistory: () => void;
  onDeleteItem: (id: string) => void;
  onDuplicateItem: (id: string) => void;
  onDropSticker: (sticker: { id: string; name: string; src: string }, x: number, y: number) => void;
  onAddDrawing: (points: Array<[number, number]>, bounds: { x: number; y: number; width: number; height: number }, closed: boolean) => void;
  onStopDrawMode: () => void;
  onUpdatePageMeta: (patch: Partial<StoryPage>) => void;
}

type DragState =
  | {
      mode: 'move';
      itemId: string;
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      rect: DOMRect;
    }
  | {
      mode: 'resize';
      itemId: string;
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
      centerX: number;
      centerY: number;
      startAngle: number;
      origRot: number;
    };

export function StoryCanvas({
  page,
  pageIndex,
  totalPages,
  bookType,
  selectedItemId,
  drawSettings,
  onSelectItem,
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
  const drawingActiveRef = useRef(false);

  const config = BOOK_TYPES[bookType];
  const sortedItems = sortCanvasItems(page.items);
  const selectedItem = page.items.find((i) => i.id === selectedItemId) ?? null;
  const itemCount = page.items.length;

  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      if (dragState.mode === 'move') {
        const dxPct = ((e.clientX - dragState.startX) / dragState.rect.width) * 100;
        const dyPct = ((e.clientY - dragState.startY) / dragState.rect.height) * 100;
        const nextX = Math.max(2, Math.min(98, dragState.origX + dxPct));
        const nextY = Math.max(2, Math.min(98, dragState.origY + dyPct));
        onUpdateItem(dragState.itemId, { x: nextX, y: nextY }, false);
      } else if (dragState.mode === 'resize') {
        const dxPct = ((e.clientX - dragState.startX) / dragState.rect.width) * 100;
        const dyPct = ((e.clientY - dragState.startY) / dragState.rect.height) * 100;
        const sx = dragState.handle.includes('e') ? 1 : -1;
        const sy = dragState.handle.includes('s') ? 1 : -1;
        const nextW = Math.max(5, Math.min(96, dragState.origW + dxPct * sx * 1.6));
        const nextH = Math.max(5, Math.min(96, dragState.origH + dyPct * sy * 1.6));
        onUpdateItem(dragState.itemId, { width: nextW, height: nextH }, false);
      } else if (dragState.mode === 'rotate') {
        const curAngle = Math.atan2(
          e.clientY - dragState.centerY,
          e.clientX - dragState.centerX,
        );
        const deg = dragState.origRot + ((curAngle - dragState.startAngle) * 180) / Math.PI;
        onUpdateItem(dragState.itemId, { rotation: Math.round(deg) }, false);
      }
    };

    const handleUp = () => {
      setDragState(null);
      onCommitHistory();
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };
  }, [dragState, onUpdateItem, onCommitHistory]);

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
      let minX = 100, maxX = 0, minY = 100, maxY = 0;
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

  const sizingClass =
    bookType === 'comic-book'
      ? 'comic-sizing'
      : bookType === 'visual-novel'
        ? 'vn-sizing'
        : '';

  const roleLabel =
    page.role === 'front-cover'
      ? 'Front Cover'
      : page.role === 'back-cover'
        ? 'Back Cover'
        : `Page ${pageIndex} of ${totalPages - 2}`;

  const editingItem = editingItemId
    ? page.items.find((i) => i.id === editingItemId)
    : null;

  const livePathD =
    liveStroke.length > 1
      ? liveStroke
          .map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`)
          .join(' ') + (drawSettings.autoClose && liveStroke.length > 2 ? ' Z' : '')
      : '';

  return (
    <section className="canvas-stage" aria-label="Storybook page art canvas">
      <div className={`canvas-status-bar ${sizingClass}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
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
              Drawing Mode — Click Done
            </button>
          )}
          <span style={{ fontSize: 11.5, color: 'var(--text-faint)', fontWeight: 600 }}>
            {drawSettings.active
              ? 'Drag to sketch on canvas'
              : 'Click or drag stickers · Double-click text to edit'}
          </span>
        </div>
      </div>

      {/* Tactile Art Easel Frame */}
      <div className={`easel-frame ${sizingClass}`}>
        <div
          ref={viewportRef}
          id="story-canvas-viewport"
          className={`canvas-viewport ${dropActive ? 'drop-active' : ''} ${drawSettings.active ? 'draw-mode' : ''}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onSelectItem(null);
              setEditingItemId(null);
            }
          }}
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
          <PageRenderer page={page} bookType={bookType} mode="editor" />

          {/* Interactive hit targets for every item */}
          {!drawSettings.active && (
            <div
              className="item-hit-layer"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  onSelectItem(null);
                  setEditingItemId(null);
                }
              }}
            >
              {sortedItems.map((item) => (
                <div
                  key={item.id}
                  className="item-hit-target"
                  style={{
                    left: `${item.x}%`,
                    top: `${item.y}%`,
                    width: `${item.width}%`,
                    height: `${item.height}%`,
                    transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSelectItem(item.id);
                    const rect = viewportRef.current?.getBoundingClientRect();
                    if (!rect) return;
                    setDragState({
                      mode: 'move',
                      itemId: item.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: item.x,
                      origY: item.y,
                      rect,
                    });
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (
                      item.kind === 'dialogue' ||
                      item.kind === 'wordart' ||
                      item.kind === 'shape'
                    ) {
                      onSelectItem(item.id);
                      setEditingItemId(item.id);
                    }
                  }}
                />
              ))}
            </div>
          )}

          {/* Selected Item Transform Box */}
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
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const rect = viewportRef.current?.getBoundingClientRect();
                  if (!rect) return;
                  setDragState({
                    mode: 'move',
                    itemId: selectedItem.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: selectedItem.x,
                    origY: selectedItem.y,
                    rect,
                  });
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (
                    selectedItem.kind === 'dialogue' ||
                    selectedItem.kind === 'wordart' ||
                    selectedItem.kind === 'shape'
                  ) {
                    setEditingItemId(selectedItem.id);
                  }
                }}
              >
                {/* Rotate Handle */}
                <div className="rotate-stem" />
                <div
                  className="rotate-handle"
                  title="Drag to rotate"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    const box = e.currentTarget.parentElement?.getBoundingClientRect();
                    if (!box) return;
                    const cx = box.left + box.width / 2;
                    const cy = box.top + box.height / 2;
                    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
                    setDragState({
                      mode: 'rotate',
                      itemId: selectedItem.id,
                      centerX: cx,
                      centerY: cy,
                      startAngle,
                      origRot: selectedItem.rotation,
                    });
                  }}
                >
                  <RotateCw size={9} />
                </div>

                {/* 4 Corner Resize Handles */}
                {(['nw', 'ne', 'sw', 'se'] as const).map((handle) => (
                  <div
                    key={handle}
                    className={`resize-handle ${handle}`}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      const rect = viewportRef.current?.getBoundingClientRect();
                      if (!rect) return;
                      setDragState({
                        mode: 'resize',
                        itemId: selectedItem.id,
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
                  style={{ transform: `translateX(-50%) rotate(${-selectedItem.rotation}deg)` }}
                  onPointerDown={(e) => e.stopPropagation()}
                >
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
                  fill={drawSettings.fillColor === 'transparent' ? 'none' : drawSettings.fillColor}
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
      </div>

      {/* Narration / Cover Fields directly below the Art Canvas */}
      <div className={`narration-card ${sizingClass}`}>
        {page.role === 'front-cover' && page.coverMeta && (
          <>
            <div className="narration-header">
              <label>Front Cover Details</label>
              <span style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>
                You can also decorate the cover with stickers &amp; WordArt!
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
                  <input
                    type="color"
                    value={page.coverMeta.textColor}
                    onChange={(e) =>
                      onUpdatePageMeta({
                        coverMeta: { ...page.coverMeta!, textColor: e.target.value },
                      })
                    }
                    style={{ width: 40, height: 34, border: 'none', padding: 0, background: 'none' }}
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {page.role === 'back-cover' && page.backCoverMeta && (
          <>
            <div className="narration-header">
              <label>Back Cover Details</label>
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
                />
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', paddingTop: 14 }}>
                <label style={{ display: 'flex', gap: 5, alignItems: 'center', fontSize: 12, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={page.backCoverMeta.showTheEndStamp}
                    onChange={(e) =>
                      onUpdatePageMeta({
                        backCoverMeta: { ...page.backCoverMeta!, showTheEndStamp: e.target.checked },
                      })
                    }
                  />
                  &quot;The End&quot;
                </label>
                <label style={{ display: 'flex', gap: 5, alignItems: 'center', fontSize: 12, fontWeight: 600 }}>
                  <input
                    type="checkbox"
                    checked={page.backCoverMeta.showBarcode}
                    onChange={(e) =>
                      onUpdatePageMeta({
                        backCoverMeta: { ...page.backCoverMeta!, showBarcode: e.target.checked },
                      })
                    }
                  />
                  Barcode
                </label>
                <input
                  type="color"
                  value={page.backCoverMeta.textColor}
                  onChange={(e) =>
                    onUpdatePageMeta({
                      backCoverMeta: { ...page.backCoverMeta!, textColor: e.target.value },
                    })
                  }
                  title="Back cover text color"
                  style={{ width: 32, height: 28, border: 'none', padding: 0, background: 'none' }}
                />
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

            {bookType === 'visual-novel' && (
              <div className="field" style={{ marginBottom: 8, maxWidth: 260 }}>
                <input
                  type="text"
                  placeholder="Speaker name (e.g., Captain Maya)"
                  value={page.speakerName || ''}
                  onChange={(e) => onUpdatePageMeta({ speakerName: e.target.value })}
                />
              </div>
            )}

            <textarea
              id="page-narration-input"
              className="narration-textarea"
              placeholder="Write the words for this page of your story..."
              value={page.narration}
              onChange={(e) => onUpdatePageMeta({ narration: e.target.value })}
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
    </section>
  );
}
