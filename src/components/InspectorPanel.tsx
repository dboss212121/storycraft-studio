import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  Dices,
  FlipHorizontal2,
  FlipVertical2,
  Image as ImageIcon,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  BUBBLE_STYLES,
  COLOR_SWATCHES,
  SHAPE_CATALOG,
  STORY_FONTS,
  TAIL_DIRECTIONS,
  WORDART_PRESETS,
} from '../data/constants';
import { BACKGROUND_SCENE_MAP } from '../data/backgroundsCatalog';
import { COMIC_PANEL_LAYOUTS, getComicLayout } from '../data/bookTypes';
import {
  MAX_ITEMS_PER_PAGE,
  type BookType,
  type BubbleStyle,
  type CanvasItem,
  type ComicPanelLayout,
  type LayerBand,
  type PageBackground,
  type ShapeType,
  type StoryPage,
  type StrokeStyle,
  type TailDirection,
  type WordArtPreset,
} from '../types/storybook';
import {
  getStickerColors,
  isStickerBundleReady,
  subscribeStickerBundle,
} from '../services/stickerCache';
import {
  generateRandomColorOverrides,
  getSceneColors,
  hasActiveColorOverrides,
  normalizeToHex6,
  pickRandomColorPair,
  pickRandomDialogueColors,
  pickRandomHex,
} from '../services/svgColorUtils';
import { getItemDisplayName, sortCanvasItems } from './PageRenderer';
import { StickerImage } from './StickerImage';
import { PageLogicPanel } from './PageLogicPanel';
import { analyzeCyoaGraph } from '../services/cyoaGraph';
import type { ChoiceButtonTheme, StoryBook } from '../types/storybook';

interface InspectorPanelProps {
  book?: StoryBook;
  page: StoryPage;
  bookType: BookType;
  selectedItem: CanvasItem | null;
  backgroundSelected?: boolean;
  bgEditPulse?: number;
  activeComicPanel?: number;
  onActiveComicPanelChange?: (panelIndex: number) => void;
  onOpenScenesTab?: () => void;
  onCommitHistory?: () => void;
  onSelectItem: (id: string | null) => void;
  onUpdateItem: (id: string, patch: Partial<CanvasItem>, commitHistory?: boolean) => void;
  onReorderItem: (id: string, action: 'back' | 'backward' | 'forward' | 'front') => void;
  onDuplicateItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onSetComicLayout: (layout: ComicPanelLayout) => void;
  onUpdateBackground: (bg: PageBackground, panelIndex?: number) => void;
  onClearForeground: () => void;
  // CYOA props (only used when book.isCyoa is true)
  onUpdatePage?: (pageId: string, patch: Partial<StoryPage>, commitHistory?: boolean) => void;
  onSelectPage?: (pageId: string) => void;
  onCreateLinkedPage?: (
    sourcePageId: string,
    choiceId?: string,
    suggestedTitle?: string,
  ) => string | null;
  onUpdateChoiceButtonTheme?: (theme: ChoiceButtonTheme) => void;
  onOpenMap?: () => void;
}

interface ColorRemapGridProps {
  colors: string[];
  overrides?: Record<string, string>;
  onChangeColor: (originalHex: string, newHex: string) => void;
  onResetColor: (originalHex: string) => void;
  onResetAll: () => void;
  onRandomize?: () => void;
  randomizeBtnId?: string;
  onCommitHistory?: () => void;
  idPrefix: string;
}

function ColorRemapGrid({
  colors,
  overrides,
  onChangeColor,
  onResetColor,
  onResetAll,
  onRandomize,
  randomizeBtnId,
  onCommitHistory,
  idPrefix,
}: ColorRemapGridProps) {
  const hasAny = hasActiveColorOverrides(overrides);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="color-remap-grid">
        {colors.map((origHex, idx) => {
          const overrideVal = overrides?.[origHex];
          const currentHex = normalizeToHex6(overrideVal) ?? origHex;
          const isChanged = currentHex !== origHex;
          return (
            <div
              key={origHex}
              className={`color-remap-chip ${isChanged ? 'changed' : ''}`}
              title={
                isChanged
                  ? `${origHex} → ${currentHex} (click swatch to change)`
                  : `Color ${origHex} (click to edit)`
              }
            >
              <label
                className="color-remap-swatch"
                style={{ backgroundColor: currentHex }}
                htmlFor={`${idPrefix}-${idx}`}
              >
                <input
                  id={`${idPrefix}-${idx}`}
                  type="color"
                  value={currentHex}
                  onChange={(e) => onChangeColor(origHex, e.target.value.toUpperCase())}
                  onBlur={() => onCommitHistory?.()}
                />
              </label>
              {isChanged && (
                <button
                  type="button"
                  className="color-remap-reset-dot"
                  title={`Reset ${origHex}`}
                  aria-label={`Reset color ${origHex}`}
                  onClick={() => onResetColor(origHex)}
                >
                  <RotateCcw size={9} />
                </button>
              )}
            </div>
          );
        })}
      </div>
      {(onRandomize || hasAny) && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {onRandomize && (
            <button
              type="button"
              id={randomizeBtnId}
              className="btn btn-sm btn-secondary"
              style={{ flex: 1 }}
              onClick={onRandomize}
              title="Randomize all colors for fun wacky combos!"
            >
              <Dices size={13} />
              Randomize
            </button>
          )}
          {hasAny && (
            <button
              type="button"
              className="btn btn-sm"
              style={{ flex: onRandomize ? 1 : undefined }}
              onClick={onResetAll}
            >
              <RotateCcw size={12} />
              Reset
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function InspectorPanel({
  book,
  page,
  bookType,
  selectedItem,
  backgroundSelected = false,
  bgEditPulse = 0,
  activeComicPanel,
  onActiveComicPanelChange,
  onOpenScenesTab,
  onCommitHistory,
  onSelectItem,
  onUpdateItem,
  onReorderItem,
  onDuplicateItem,
  onDeleteItem,
  onSetComicLayout,
  onUpdateBackground,
  onClearForeground,
  onUpdatePage,
  onSelectPage,
  onCreateLinkedPage,
  onUpdateChoiceButtonTheme,
  onOpenMap,
}: InspectorPanelProps) {
  const [, setBundleTick] = useState(0);
  const [inspectorTab, setInspectorTab] = useState<'design' | 'logic'>('design');
  const [internalSceneColorPanel, setInternalSceneColorPanel] = useState<number>(0);
  const isCyoa = Boolean(book?.isCyoa);
  const cyoaAnalysis = isCyoa && book ? analyzeCyoaGraph(book.pages) : null;
  const pageHasLogicWarning = Boolean(
    cyoaAnalysis &&
      (cyoaAnalysis.orphanPageIds.has(page.id) ||
        cyoaAnalysis.brokenChoicePageIds.has(page.id)),
  );
  const sceneColorPanel = activeComicPanel ?? internalSceneColorPanel;
  const setSceneColorPanel = (idx: number) => {
    setInternalSceneColorPanel(idx);
    onActiveComicPanelChange?.(idx);
  };
  const bgSectionRef = useRef<HTMLDivElement>(null);
  const [bgHighlight, setBgHighlight] = useState(false);

  // Switch back to Design automatically when a user clicks an item or background on canvas
  useEffect(() => {
    if (selectedItem || backgroundSelected) {
      setInspectorTab('design');
    }
  }, [selectedItem, backgroundSelected]);

  useEffect(() => {
    if (isStickerBundleReady()) return;
    return subscribeStickerBundle(() => setBundleTick((t) => t + 1));
  }, []);

  useEffect(() => {
    if (bgEditPulse > 0 && !selectedItem) {
      setBgHighlight(true);
      const tScroll = window.setTimeout(() => {
        bgSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 40);
      const tClear = window.setTimeout(() => setBgHighlight(false), 1200);
      return () => {
        window.clearTimeout(tScroll);
        window.clearTimeout(tClear);
      };
    }
  }, [bgEditPulse, selectedItem]);

  const isPageFull = page.items.length >= MAX_ITEMS_PER_PAGE;
  const sortedItems = sortCanvasItems(page.items).reverse();

  const isComicMulti =
    bookType === 'comic-book' &&
    page.role === 'story' &&
    page.panelLayout &&
    page.panelLayout !== 'single';
  const comicLayout = isComicMulti ? getComicLayout(page.panelLayout) : null;
  const effectivePanelIdx =
    comicLayout && sceneColorPanel < comicLayout.panels.length ? sceneColorPanel : 0;
  const activeBg = comicLayout
    ? (page.panelBackgrounds?.[effectivePanelIdx] ?? page.background)
    : page.background;

  const activeBgLabel =
    activeBg.type === 'scene'
      ? BACKGROUND_SCENE_MAP[activeBg.sceneId || 'warm-paper']?.name ?? 'Scene'
      : activeBg.type === 'solid'
        ? `Solid ${activeBg.color || '#FFFDF8'}`
        : activeBg.type === 'gradient'
          ? '2-Color Gradient'
          : 'Custom Photo';

  const stickerColors =
    selectedItem?.kind === 'sticker' && !selectedItem.isCustomUpload
      ? getStickerColors(selectedItem.src)
      : [];

  const sceneColors =
    activeBg.type === 'scene' && activeBg.sceneId
      ? getSceneColors(activeBg.sceneId)
      : [];

  const updateStickerColor = (origHex: string, nextHex: string) => {
    if (!selectedItem || selectedItem.kind !== 'sticker') return;
    const prev = selectedItem.colorOverrides ?? {};
    const next = { ...prev };
    if (normalizeToHex6(nextHex) === origHex) {
      delete next[origHex];
    } else {
      next[origHex] = nextHex.toUpperCase();
    }
    onUpdateItem(selectedItem.id, { colorOverrides: next }, false);
  };

  const resetStickerColor = (origHex: string) => {
    if (!selectedItem || selectedItem.kind !== 'sticker') return;
    const next = { ...(selectedItem.colorOverrides ?? {}) };
    delete next[origHex];
    onUpdateItem(selectedItem.id, { colorOverrides: next }, true);
  };

  const updateSceneColor = (origHex: string, nextHex: string) => {
    const prev = activeBg.colorOverrides ?? {};
    const next = { ...prev };
    if (normalizeToHex6(nextHex) === origHex) {
      delete next[origHex];
    } else {
      next[origHex] = nextHex.toUpperCase();
    }
    onUpdateBackground(
      { ...activeBg, colorOverrides: next },
      comicLayout ? effectivePanelIdx : undefined,
    );
  };

  const resetSceneColor = (origHex: string) => {
    const next = { ...(activeBg.colorOverrides ?? {}) };
    delete next[origHex];
    onUpdateBackground(
      { ...activeBg, colorOverrides: next },
      comicLayout ? effectivePanelIdx : undefined,
    );
  };

  return (
    <aside className="inspector-panel" aria-label="Item and page inspector">
      {isCyoa && book && onUpdatePage && onSelectPage && onCreateLinkedPage && onUpdateChoiceButtonTheme && (
        <div className="inspector-mode-tabs" role="tablist" aria-label="Inspector mode">
          <button
            type="button"
            id="inspector-tab-design"
            role="tab"
            aria-selected={inspectorTab === 'design'}
            className={`inspector-mode-tab ${inspectorTab === 'design' ? 'active' : ''}`}
            onClick={() => setInspectorTab('design')}
          >
            Design
          </button>
          <button
            type="button"
            id="inspector-tab-logic"
            role="tab"
            aria-selected={inspectorTab === 'logic'}
            className={`inspector-mode-tab ${inspectorTab === 'logic' ? 'active' : ''}`}
            onClick={() => setInspectorTab('logic')}
          >
            Page Logic
            {pageHasLogicWarning && <span className="inspector-warn-dot" title="Needs attention" />}
          </button>
        </div>
      )}

      {isCyoa &&
      inspectorTab === 'logic' &&
      book &&
      onUpdatePage &&
      onSelectPage &&
      onCreateLinkedPage &&
      onUpdateChoiceButtonTheme ? (
        <div className="inspector-scroll">
          <PageLogicPanel
            book={book}
            page={page}
            onUpdatePage={onUpdatePage}
            onSelectPage={onSelectPage}
            onCreateLinkedPage={onCreateLinkedPage}
            onUpdateChoiceButtonTheme={onUpdateChoiceButtonTheme}
            onOpenMap={onOpenMap}
          />
        </div>
      ) : (
      <>
      <div className="inspector-header">
        <h2
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            minWidth: 0,
          }}
        >
          {selectedItem
            ? getItemDisplayName(selectedItem)
            : backgroundSelected
              ? 'Background Inspector'
              : 'Page Inspector'}
        </h2>
        {selectedItem && (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => onSelectItem(null)}
          >
            Done
          </button>
        )}
      </div>

      <div className="inspector-scroll">
        {/* ================= SELECTED ITEM CONTROLS ================= */}
        {selectedItem ? (
          <>
            {/* Rename Item (makes distinguishing duplicates in right pane easy) */}
            <div className="inspector-section">
              <div className="inspector-section-title">Name / Label</div>
              <div className="field">
                <input
                  id="inspector-item-name"
                  type="text"
                  value={
                    selectedItem.kind === 'sticker'
                      ? selectedItem.name
                      : selectedItem.customLabel ?? ''
                  }
                  placeholder={
                    selectedItem.kind === 'sticker'
                      ? 'Sticker name (e.g. Barnaby Bear)'
                      : 'Optional label in list...'
                  }
                  onChange={(e) => {
                    if (selectedItem.kind === 'sticker') {
                      onUpdateItem(selectedItem.id, { name: e.target.value }, false);
                    } else {
                      onUpdateItem(selectedItem.id, { customLabel: e.target.value }, false);
                    }
                  }}
                  onBlur={() => onCommitHistory?.()}
                />
              </div>
            </div>

            {/* Sticker Isolated Color Editor */}
            {selectedItem.kind === 'sticker' && (
              <div className="inspector-section">
                <div className="inspector-section-title">
                  Sticker Colors ({stickerColors.length})
                </div>
                {selectedItem.isCustomUpload ? (
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-faint)', lineHeight: 1.4 }}>
                    Color editing is available for built-in vector stickers.
                  </p>
                ) : stickerColors.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-faint)' }}>
                    Loading sticker palette…
                  </p>
                ) : (
                  <>
                    <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.35 }}>
                      Click any swatch to recolor that layer while staying cleanly inside the lines.
                    </p>
                    <ColorRemapGrid
                      colors={stickerColors}
                      overrides={selectedItem.colorOverrides}
                      onChangeColor={updateStickerColor}
                      onResetColor={resetStickerColor}
                      onResetAll={() =>
                        onUpdateItem(selectedItem.id, { colorOverrides: {} }, true)
                      }
                      onRandomize={() =>
                        onUpdateItem(
                          selectedItem.id,
                          { colorOverrides: generateRandomColorOverrides(stickerColors) },
                          true,
                        )
                      }
                      randomizeBtnId="btn-randomize-sticker-colors"
                      onCommitHistory={onCommitHistory}
                      idPrefix="stk-clr"
                    />
                  </>
                )}
              </div>
            )}

            {/* Layer Band & Z-Order */}
            <div className="inspector-section">
              <div className="inspector-section-title">Layer Depth</div>
              <div className="segmented">
                {(['back', 'mid', 'front'] as LayerBand[]).map((band) => (
                  <button
                    key={band}
                    type="button"
                    className={selectedItem.layerBand === band ? 'active' : ''}
                    onClick={() => onUpdateItem(selectedItem.id, { layerBand: band }, true)}
                  >
                    {band[0].toUpperCase() + band.slice(1)}
                  </button>
                ))}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
                <button
                  type="button"
                  className="btn btn-sm btn-icon"
                  style={{ width: '100%' }}
                  title="Send to Back"
                  onClick={() => onReorderItem(selectedItem.id, 'back')}
                >
                  <ArrowDownToLine size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-icon"
                  style={{ width: '100%' }}
                  title="Send Backward"
                  onClick={() => onReorderItem(selectedItem.id, 'backward')}
                >
                  <ArrowDown size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-icon"
                  style={{ width: '100%' }}
                  title="Bring Forward"
                  onClick={() => onReorderItem(selectedItem.id, 'forward')}
                >
                  <ArrowUp size={14} />
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-icon"
                  style={{ width: '100%' }}
                  title="Bring to Front"
                  onClick={() => onReorderItem(selectedItem.id, 'front')}
                >
                  <ArrowUpToLine size={14} />
                </button>
              </div>
            </div>

            {/* Transform */}
            <div className="inspector-section">
              <div className="inspector-section-title">Transform</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    onUpdateItem(selectedItem.id, { flipX: !selectedItem.flipX }, true)
                  }
                  title="Flip Horizontal"
                >
                  <FlipHorizontal2 size={14} />
                  Flip H
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    onUpdateItem(selectedItem.id, { flipY: !selectedItem.flipY }, true)
                  }
                  title="Flip Vertical"
                >
                  <FlipVertical2 size={14} />
                  Flip V
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onUpdateItem(selectedItem.id, { rotation: 0 }, true)}
                  title="Reset Rotation"
                >
                  <RotateCcw size={14} />
                  0°
                </button>
              </div>

              <div className="field">
                <label>Size ({Math.round(selectedItem.width)}%)</label>
                <div className="slider-row">
                  <button
                    type="button"
                    className="btn btn-sm btn-icon"
                    aria-label="Shrink item"
                    onClick={() => {
                      const ratio = selectedItem.height / Math.max(1, selectedItem.width);
                      const nextW = Math.max(6, Math.min(95, selectedItem.width - 4));
                      onUpdateItem(
                        selectedItem.id,
                        { width: nextW, height: Math.max(6, Math.min(95, nextW * ratio)) },
                        true,
                      );
                    }}
                  >
                    −
                  </button>
                  <input
                    id="inspector-size-slider"
                    type="range"
                    min={6}
                    max={95}
                    step={1}
                    value={Math.round(selectedItem.width)}
                    onChange={(e) => {
                      const nextW = Number(e.target.value);
                      const ratio = selectedItem.height / Math.max(1, selectedItem.width);
                      onUpdateItem(
                        selectedItem.id,
                        { width: nextW, height: Math.max(6, Math.min(95, nextW * ratio)) },
                        false,
                      );
                    }}
                    onPointerUp={() => onUpdateItem(selectedItem.id, {}, true)}
                  />
                  <button
                    type="button"
                    className="btn btn-sm btn-icon"
                    aria-label="Enlarge item"
                    onClick={() => {
                      const ratio = selectedItem.height / Math.max(1, selectedItem.width);
                      const nextW = Math.max(6, Math.min(95, selectedItem.width + 4));
                      onUpdateItem(
                        selectedItem.id,
                        { width: nextW, height: Math.max(6, Math.min(95, nextW * ratio)) },
                        true,
                      );
                    }}
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="field">
                <label>Rotation ({selectedItem.rotation}°)</label>
                <div className="slider-row">
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={selectedItem.rotation}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, { rotation: Number(e.target.value) }, false)
                    }
                    onPointerUp={() => onCommitHistory?.()}
                  />
                </div>
              </div>

              <div className="field">
                <label>Opacity ({Math.round(selectedItem.opacity * 100)}%)</label>
                <div className="slider-row">
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={selectedItem.opacity}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, { opacity: Number(e.target.value) }, false)
                    }
                    onPointerUp={() => onCommitHistory?.()}
                  />
                </div>
              </div>
            </div>

            {/* SHAPE / ARROW / LINE */}
            {selectedItem.kind === 'shape' && (
              <div className="inspector-section">
                <div className="inspector-section-title">Shape Style</div>
                <div className="field">
                  <label>Shape Type</label>
                  <select
                    value={selectedItem.shapeType}
                    onChange={(e) =>
                      onUpdateItem(
                        selectedItem.id,
                        { shapeType: e.target.value as ShapeType },
                        true,
                      )
                    }
                  >
                    {SHAPE_CATALOG.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label>Fill Color</label>
                  <div className="swatch-grid">
                    <button
                      type="button"
                      className={`swatch swatch-transparent ${selectedItem.fillColor === 'transparent' ? 'active' : ''}`}
                      onClick={() =>
                        onUpdateItem(selectedItem.id, { fillColor: 'transparent' }, true)
                      }
                      title="No fill"
                    />
                    {COLOR_SWATCHES.slice(0, 15).map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className={`swatch ${selectedItem.fillColor === hex ? 'active' : ''}`}
                        style={{ background: hex }}
                        onClick={() => onUpdateItem(selectedItem.id, { fillColor: hex }, true)}
                      />
                    ))}
                  </div>
                </div>

                <div className="field">
                  <label>Border / Line Color</label>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <input
                      type="color"
                      value={selectedItem.strokeColor}
                      onChange={(e) =>
                        onUpdateItem(selectedItem.id, { strokeColor: e.target.value }, false)
                      }
                      onBlur={() => onCommitHistory?.()}
                      style={{ width: 34, height: 30, border: 'none', padding: 0, background: 'none' }}
                    />
                    <select
                      value={selectedItem.strokeStyle}
                      onChange={(e) =>
                        onUpdateItem(
                          selectedItem.id,
                          { strokeStyle: e.target.value as StrokeStyle },
                          true,
                        )
                      }
                      style={{ flex: 1 }}
                    >
                      <option value="solid">Solid</option>
                      <option value="dashed">Dashed</option>
                      <option value="dotted">Dotted</option>
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label>Border Thickness ({selectedItem.strokeWidth}px)</label>
                  <input
                    type="range"
                    min={0}
                    max={14}
                    value={selectedItem.strokeWidth}
                    onChange={(e) =>
                      onUpdateItem(
                        selectedItem.id,
                        { strokeWidth: Number(e.target.value) },
                        false,
                      )
                    }
                    onPointerUp={() => onCommitHistory?.()}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                </div>

                <div className="field">
                  <label>Inside Label (optional)</label>
                  <input
                    type="text"
                    value={selectedItem.label || ''}
                    placeholder="Type a short label..."
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, { label: e.target.value }, false)
                    }
                    onBlur={() => onCommitHistory?.()}
                  />
                </div>
                <button
                  type="button"
                  id="btn-randomize-shape-colors"
                  className="btn btn-sm btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    const pair = pickRandomColorPair([selectedItem.strokeColor]);
                    onUpdateItem(
                      selectedItem.id,
                      selectedItem.fillColor === 'transparent'
                        ? { strokeColor: pair.secondary }
                        : { fillColor: pair.primary, strokeColor: pair.secondary },
                      true,
                    );
                  }}
                >
                  <Dices size={13} />
                  Randomize Colors
                </button>
              </div>
            )}

            {/* FREEHAND DRAWING */}
            {selectedItem.kind === 'drawing' && (
              <div className="inspector-section">
                <div className="inspector-section-title">Drawing &amp; Fill</div>
                <div className="field">
                  <label>Fill Color</label>
                  <div className="swatch-grid">
                    <button
                      type="button"
                      className={`swatch swatch-transparent ${selectedItem.fillColor === 'transparent' ? 'active' : ''}`}
                      title="No fill"
                      onClick={() =>
                        onUpdateItem(selectedItem.id, { fillColor: 'transparent' }, true)
                      }
                    />
                    {COLOR_SWATCHES.slice(0, 15).map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className={`swatch ${selectedItem.fillColor === hex ? 'active' : ''}`}
                        style={{ background: hex }}
                        onClick={() =>
                          onUpdateItem(
                            selectedItem.id,
                            { fillColor: hex, closed: true },
                            true,
                          )
                        }
                      />
                    ))}
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedItem.closed}
                      onChange={(e) =>
                        onUpdateItem(selectedItem.id, { closed: e.target.checked }, true)
                      }
                    />
                    Close shape for filling
                  </label>
                </div>

                <div className="field">
                  <label>Stroke Color</label>
                  <div className="swatch-grid">
                    {COLOR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className={`swatch ${selectedItem.strokeColor === hex ? 'active' : ''}`}
                        style={{ background: hex }}
                        onClick={() =>
                          onUpdateItem(selectedItem.id, { strokeColor: hex }, true)
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className="field">
                  <label>Brush Width ({selectedItem.strokeWidth}px)</label>
                  <input
                    type="range"
                    min={1}
                    max={24}
                    value={selectedItem.strokeWidth}
                    onChange={(e) =>
                      onUpdateItem(
                        selectedItem.id,
                        { strokeWidth: Number(e.target.value) },
                        false,
                      )
                    }
                    onPointerUp={() => onCommitHistory?.()}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                </div>

                <div className="segmented">
                  {(['marker', 'crayon', 'ink'] as const).map((style) => (
                    <button
                      key={style}
                      type="button"
                      className={selectedItem.brushStyle === style ? 'active' : ''}
                      onClick={() =>
                        onUpdateItem(selectedItem.id, { brushStyle: style }, true)
                      }
                    >
                      {style[0].toUpperCase() + style.slice(1)}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  id="btn-randomize-drawing-colors"
                  className="btn btn-sm btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    const pair = pickRandomColorPair([selectedItem.strokeColor]);
                    onUpdateItem(
                      selectedItem.id,
                      selectedItem.fillColor === 'transparent'
                        ? { strokeColor: pair.secondary }
                        : { fillColor: pair.primary, strokeColor: pair.secondary },
                      true,
                    );
                  }}
                >
                  <Dices size={13} />
                  Randomize Colors
                </button>
              </div>
            )}

            {/* DIALOGUE BUBBLE */}
            {selectedItem.kind === 'dialogue' && (
              <div className="inspector-section">
                <div className="inspector-section-title">Bubble Settings</div>
                <div className="field">
                  <label>Text</label>
                  <textarea
                    value={selectedItem.text}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, { text: e.target.value }, false)
                    }
                    onBlur={() => onCommitHistory?.()}
                  />
                </div>
                <div className="field">
                  <label>Bubble Style</label>
                  <select
                    value={selectedItem.bubbleStyle}
                    onChange={(e) =>
                      onUpdateItem(
                        selectedItem.id,
                        { bubbleStyle: e.target.value as BubbleStyle },
                        true,
                      )
                    }
                  >
                    {BUBBLE_STYLES.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Tail Direction</label>
                  <select
                    value={selectedItem.tailDirection}
                    onChange={(e) =>
                      onUpdateItem(
                        selectedItem.id,
                        { tailDirection: e.target.value as TailDirection },
                        true,
                      )
                    }
                  >
                    {TAIL_DIRECTIONS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Font</label>
                  <select
                    value={selectedItem.fontFamily}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, { fontFamily: e.target.value }, true)
                    }
                  >
                    {STORY_FONTS.map((f) => (
                      <option key={f.id} value={f.css}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Text Size ({selectedItem.fontSize}px)</label>
                  <input
                    type="range"
                    min={10}
                    max={30}
                    value={selectedItem.fontSize}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, { fontSize: Number(e.target.value) }, false)
                    }
                    onPointerUp={() => onCommitHistory?.()}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <div className="field" style={{ flex: 1 }}>
                    <label>Fill</label>
                    <input
                      type="color"
                      value={selectedItem.fillColor}
                      onChange={(e) =>
                        onUpdateItem(selectedItem.id, { fillColor: e.target.value }, false)
                      }
                      onBlur={() => onCommitHistory?.()}
                      style={{ width: '100%', height: 28, border: 'none', padding: 0, background: 'none' }}
                    />
                  </div>
                  <div className="field" style={{ flex: 1 }}>
                    <label>Border</label>
                    <input
                      type="color"
                      value={selectedItem.strokeColor}
                      onChange={(e) =>
                        onUpdateItem(selectedItem.id, { strokeColor: e.target.value }, false)
                      }
                      onBlur={() => onCommitHistory?.()}
                      style={{ width: '100%', height: 28, border: 'none', padding: 0, background: 'none' }}
                    />
                  </div>
                  <div className="field" style={{ flex: 1 }}>
                    <label>Text</label>
                    <input
                      type="color"
                      value={selectedItem.textColor}
                      onChange={(e) =>
                        onUpdateItem(selectedItem.id, { textColor: e.target.value }, false)
                      }
                      onBlur={() => onCommitHistory?.()}
                      style={{ width: '100%', height: 28, border: 'none', padding: 0, background: 'none' }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  id="btn-randomize-dialogue-colors"
                  className="btn btn-sm btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() =>
                    onUpdateItem(selectedItem.id, pickRandomDialogueColors(), true)
                  }
                >
                  <Dices size={13} />
                  Randomize Colors
                </button>
              </div>
            )}

            {/* WORDART */}
            {selectedItem.kind === 'wordart' && (
              <div className="inspector-section">
                <div className="inspector-section-title">WordArt Settings</div>
                <div className="field">
                  <label>WordArt Text</label>
                  <input
                    type="text"
                    value={selectedItem.text}
                    onChange={(e) =>
                      onUpdateItem(selectedItem.id, { text: e.target.value }, false)
                    }
                    onBlur={() => onCommitHistory?.()}
                  />
                </div>
                <div className="field">
                  <label>Style Preset</label>
                  <select
                    value={selectedItem.preset}
                    onChange={(e) => {
                      const p = WORDART_PRESETS.find((x) => x.id === e.target.value);
                      if (p) {
                        onUpdateItem(
                          selectedItem.id,
                          {
                            preset: p.id as WordArtPreset,
                            fontFamily: p.fontFamily,
                            fillColor: p.fillColor,
                            strokeColor: p.strokeColor,
                            curveAmount: p.curveAmount,
                          },
                          true,
                        );
                      }
                    }}
                  >
                    {WORDART_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>Arc Curve ({selectedItem.curveAmount})</label>
                  <input
                    type="range"
                    min={-40}
                    max={40}
                    value={selectedItem.curveAmount}
                    onChange={(e) =>
                      onUpdateItem(
                        selectedItem.id,
                        { curveAmount: Number(e.target.value) },
                        false,
                      )
                    }
                    onPointerUp={() => onCommitHistory?.()}
                    style={{ accentColor: 'var(--primary)' }}
                  />
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <div className="field" style={{ flex: 1 }}>
                    <label>Fill</label>
                    <input
                      type="color"
                      value={selectedItem.fillColor}
                      onChange={(e) =>
                        onUpdateItem(selectedItem.id, { fillColor: e.target.value }, false)
                      }
                      onBlur={() => onCommitHistory?.()}
                      style={{ width: '100%', height: 28, border: 'none', padding: 0, background: 'none' }}
                    />
                  </div>
                  <div className="field" style={{ flex: 1 }}>
                    <label>Outline</label>
                    <input
                      type="color"
                      value={selectedItem.strokeColor}
                      onChange={(e) =>
                        onUpdateItem(selectedItem.id, { strokeColor: e.target.value }, false)
                      }
                      onBlur={() => onCommitHistory?.()}
                      style={{ width: '100%', height: 28, border: 'none', padding: 0, background: 'none' }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  id="btn-randomize-wordart-colors"
                  className="btn btn-sm btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() => {
                    const pair = pickRandomColorPair([selectedItem.fillColor]);
                    onUpdateItem(
                      selectedItem.id,
                      { fillColor: pair.primary, strokeColor: pair.secondary },
                      true,
                    );
                  }}
                >
                  <Dices size={13} />
                  Randomize Colors
                </button>
              </div>
            )}

            {/* Duplicate / Delete */}
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-sm"
                style={{ flex: 1 }}
                disabled={isPageFull}
                onClick={() => onDuplicateItem(selectedItem.id)}
              >
                <Copy size={13} />
                Duplicate
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                style={{ flex: 1 }}
                onClick={() => onDeleteItem(selectedItem.id)}
              >
                <Trash2 size={13} />
                Delete
              </button>
            </div>
          </>
        ) : (
          /* ================= PAGE OVERVIEW (NOTHING SELECTED) ================= */
          (() => {
            const backgroundSection = (
              <div
                ref={bgSectionRef}
                id="inspector-background-section"
                className={`inspector-section ${backgroundSelected ? 'is-bg-selected' : ''} ${bgHighlight ? 'inspector-highlight-pulse' : ''}`}
              >
                <div
                  className="inspector-section-title"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}
                >
                  <span>Background</span>
                  <span style={{ fontWeight: 600, fontSize: 10.5, textTransform: 'none', color: 'var(--text-muted)' }}>
                    {activeBgLabel}
                  </span>
                </div>

                {comicLayout && (
                  <div className="chip-row" style={{ marginBottom: 4 }}>
                    {comicLayout.panels.map((p) => (
                      <button
                        key={p.index}
                        type="button"
                        className={`chip ${effectivePanelIdx === p.index ? 'active' : ''}`}
                        onClick={() => setSceneColorPanel(p.index)}
                      >
                        Panel {p.index + 1}
                      </button>
                    ))}
                  </div>
                )}

                {onOpenScenesTab && (
                  <button
                    type="button"
                    id="inspector-change-scene-btn"
                    className="btn btn-sm"
                    style={{ width: '100%' }}
                    onClick={onOpenScenesTab}
                  >
                    <ImageIcon size={13} />
                    {activeBg.type === 'image' ? 'Change Background' : 'Change Scene'}
                  </button>
                )}

                {activeBg.type === 'scene' && sceneColors.length > 0 && (
                  <>
                    <div className="inspector-section-title" style={{ marginTop: 4 }}>
                      Scene Colors ({sceneColors.length})
                    </div>
                    <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.35 }}>
                      Recolor sky, hills, trees, buildings, and details right inside the scene lines.
                    </p>
                    <ColorRemapGrid
                      colors={sceneColors}
                      overrides={activeBg.colorOverrides}
                      onChangeColor={updateSceneColor}
                      onResetColor={resetSceneColor}
                      onResetAll={() =>
                        onUpdateBackground(
                          { ...activeBg, colorOverrides: {} },
                          comicLayout ? effectivePanelIdx : undefined,
                        )
                      }
                      onRandomize={() => {
                        onUpdateBackground(
                          { ...activeBg, colorOverrides: generateRandomColorOverrides(sceneColors) },
                          comicLayout ? effectivePanelIdx : undefined,
                        );
                        onCommitHistory?.();
                      }}
                      randomizeBtnId="btn-randomize-bg-colors"
                      onCommitHistory={onCommitHistory}
                      idPrefix="bg-clr"
                    />
                  </>
                )}

                {activeBg.type === 'solid' && (
                  <div className="field">
                    <label>Solid Color</label>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                      <input
                        type="color"
                        value={normalizeToHex6(activeBg.color) ?? '#FFFDF8'}
                        onChange={(e) =>
                          onUpdateBackground(
                            { ...activeBg, color: e.target.value.toUpperCase() },
                            comicLayout ? effectivePanelIdx : undefined,
                          )
                        }
                        onBlur={() => onCommitHistory?.()}
                        style={{ width: 42, height: 32, border: 'none', padding: 0, background: 'none' }}
                      />
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>
                        {(normalizeToHex6(activeBg.color) ?? '#FFFDF8')}
                      </span>
                      <button
                        type="button"
                        id="btn-randomize-solid-bg"
                        className="btn btn-sm btn-secondary"
                        style={{ marginLeft: 'auto' }}
                        onClick={() => {
                          onUpdateBackground(
                            { ...activeBg, color: pickRandomHex([activeBg.color ?? '']) },
                            comicLayout ? effectivePanelIdx : undefined,
                          );
                          onCommitHistory?.();
                        }}
                      >
                        <Dices size={13} />
                        Randomize
                      </button>
                    </div>
                    <div className="swatch-grid">
                      {COLOR_SWATCHES.slice(0, 16).map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className={`swatch ${normalizeToHex6(activeBg.color) === hex.toUpperCase() ? 'active' : ''}`}
                          style={{ background: hex }}
                          onClick={() =>
                            onUpdateBackground(
                              { ...activeBg, color: hex },
                              comicLayout ? effectivePanelIdx : undefined,
                            )
                          }
                        />
                      ))}
                    </div>
                  </div>
                )}

                {activeBg.type === 'gradient' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <div className="field" style={{ flex: 1 }}>
                        <label>From</label>
                        <input
                          type="color"
                          value={normalizeToHex6(activeBg.gradientFrom) ?? '#7DD3FC'}
                          onChange={(e) =>
                            onUpdateBackground(
                              { ...activeBg, gradientFrom: e.target.value.toUpperCase() },
                              comicLayout ? effectivePanelIdx : undefined,
                            )
                          }
                          onBlur={() => onCommitHistory?.()}
                          style={{ width: '100%', height: 30, border: 'none', padding: 0, background: 'none' }}
                        />
                      </div>
                      <div className="field" style={{ flex: 1 }}>
                        <label>To</label>
                        <input
                          type="color"
                          value={normalizeToHex6(activeBg.gradientTo) ?? '#FEF08A'}
                          onChange={(e) =>
                            onUpdateBackground(
                              { ...activeBg, gradientTo: e.target.value.toUpperCase() },
                              comicLayout ? effectivePanelIdx : undefined,
                            )
                          }
                          onBlur={() => onCommitHistory?.()}
                          style={{ width: '100%', height: 30, border: 'none', padding: 0, background: 'none' }}
                        />
                      </div>
                    </div>
                    <div className="field">
                      <label>Angle ({activeBg.gradientAngle ?? 180}°)</label>
                      <div className="slider-row">
                        <input
                          type="range"
                          min={0}
                          max={360}
                          step={5}
                          value={activeBg.gradientAngle ?? 180}
                          onChange={(e) =>
                            onUpdateBackground(
                              { ...activeBg, gradientAngle: Number(e.target.value) },
                              comicLayout ? effectivePanelIdx : undefined,
                            )
                          }
                          onPointerUp={() => onCommitHistory?.()}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      id="btn-randomize-gradient-bg"
                      className="btn btn-sm btn-secondary"
                      style={{ width: '100%' }}
                      onClick={() => {
                        const pair = pickRandomColorPair();
                        const angles = [0, 45, 90, 135, 180, 225, 270, 315];
                        const nextAngle = angles[Math.floor(Math.random() * angles.length)];
                        onUpdateBackground(
                          {
                            ...activeBg,
                            gradientFrom: pair.primary,
                            gradientTo: pair.secondary,
                            gradientAngle: nextAngle,
                          },
                          comicLayout ? effectivePanelIdx : undefined,
                        );
                        onCommitHistory?.();
                      }}
                    >
                      <Dices size={13} />
                      Randomize Gradient
                    </button>
                  </div>
                )}

                {activeBg.type === 'image' && (
                  <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.4 }}>
                    Using a custom photo background. Tap Change Background to pick a scene, color,
                    or gradient.
                  </p>
                )}
              </div>
            );

            const comicLayoutSection =
              bookType === 'comic-book' && page.role === 'story' ? (
                <div className="inspector-section">
                  <div className="inspector-section-title">Comic Panel Layout</div>
                  <div className="layout-picker layout-picker-4">
                    {COMIC_PANEL_LAYOUTS.map((layout) => {
                      const active = (page.panelLayout ?? 'single') === layout.id;
                      return (
                        <button
                          key={layout.id}
                          type="button"
                          id={`comic-layout-${layout.id}`}
                          className={`layout-tile ${active ? 'active' : ''}`}
                          onClick={() => onSetComicLayout(layout.id)}
                        >
                          <svg viewBox="0 0 100 100" style={{ width: 34, height: 34 }}>
                            {layout.panels.map((p) => (
                              <rect
                                key={p.index}
                                x={p.x}
                                y={p.y}
                                width={p.w}
                                height={p.h}
                                fill={active ? 'var(--primary-soft)' : 'var(--surface-subtle)'}
                                stroke="currentColor"
                                strokeWidth="4"
                                rx="2"
                              />
                            ))}
                          </svg>
                          <span>{layout.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null;

            return (
              <>
                {backgroundSelected ? (
                  <>
                    {backgroundSection}
                    {comicLayoutSection}
                  </>
                ) : (
                  <>
                    {comicLayoutSection}
                    {backgroundSection}
                  </>
                )}

                <div className="inspector-section">
                  <div className="inspector-section-title">
                    Page Items ({page.items.length} / {MAX_ITEMS_PER_PAGE})
                  </div>
                  {sortedItems.length === 0 ? (
                    <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-faint)', lineHeight: 1.45 }}>
                      This page is blank. Add stickers, shapes, arrows, speech bubbles, WordArt, or
                      drawings from the panel!
                    </p>
                  ) : (
                    <div className="layer-list">
                      {sortedItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="layer-row"
                          onClick={() => onSelectItem(item.id)}
                        >
                          {item.kind === 'sticker' && (
                            <StickerImage
                              src={item.src}
                              alt=""
                              colorOverrides={item.colorOverrides}
                              className="layer-row-thumb"
                            />
                          )}
                          <span
                            style={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              minWidth: 0,
                            }}
                          >
                            {getItemDisplayName(item)}
                          </span>
                          <span className="layer-row-badge">{item.layerBand}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {page.foregroundId && (
                  <div className="inspector-section">
                    <div className="inspector-section-title">Active Foreground</div>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={onClearForeground}
                    >
                      Remove Foreground Overlay
                    </button>
                  </div>
                )}
              </>
            );
          })()
        )}
      </div>
      </>
      )}
    </aside>
  );
}
