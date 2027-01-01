import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowLeft,
  ArrowUp,
  ArrowUpToLine,
  CheckSquare,
  Copy,
  Dices,
  FlipHorizontal2,
  FlipVertical2,
  Group,
  Image as ImageIcon,
  Layers,
  MoveRight,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Ungroup,
  X,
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
  type ChoiceButtonTheme,
  type ColorOverrideValue,
  type ComicPanelLayout,
  type FillPaint,
  type LayerBand,
  type PageBackground,
  type ShapeType,
  type StoryBook,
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
  generateRandomPatternOverrides,
  getOverrideFallbackHex,
  getPaintCssPreview,
  getSceneColors,
  hasActiveColorOverrides,
  isFillPaintObject,
  normalizeToHex6,
  pickRandomColorPair,
  pickRandomDialogueColors,
  pickRandomFillPaint,
  pickRandomHex,
} from '../services/svgColorUtils';
import { getItemDisplayName, getPageDisplayLabel, sortCanvasItems } from './PageRenderer';
import { StickerImage } from './StickerImage';
import { FillPaintPicker } from './FillPaintPicker';
import { PageLogicPanel } from './PageLogicPanel';
import { analyzeCyoaGraph } from '../services/cyoaGraph';

interface InspectorPanelProps {
  book?: StoryBook;
  page: StoryPage;
  bookType: BookType;
  selectedItem: CanvasItem | null;
  selectedItems?: CanvasItem[];
  multiSelectMode?: boolean;
  onToggleMultiSelectMode?: () => void;
  onGroupSelected?: (customName?: string) => void;
  onUngroupSelected?: (groupId?: string) => void;
  onRenameGroup?: (groupId: string, name: string, commitHistory?: boolean) => void;
  onUpdateItemsBatch?: (updates: Record<string, Partial<CanvasItem>>, commitHistory?: boolean) => void;
  onDuplicateSelected?: (ids?: string[]) => void;
  onDeleteSelected?: (ids?: string[]) => void;
  onTransferItemsToPages?: (itemIds: string[], targetPageIds: string[], mode: 'copy' | 'move') => void;
  backgroundSelected?: boolean;
  bgEditPulse?: number;
  activeComicPanel?: number;
  onActiveComicPanelChange?: (panelIndex: number) => void;
  onOpenScenesTab?: () => void;
  onCommitHistory?: () => void;
  onSelectItem: (id: string | null, opts?: { shiftKey?: boolean; drillIntoMember?: boolean }) => void;
  onUpdateItem: (id: string, patch: Partial<CanvasItem>, commitHistory?: boolean) => void;
  onReorderItem: (id: string, action: 'back' | 'backward' | 'forward' | 'front') => void;
  onDuplicateItem: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onSetComicLayout: (layout: ComicPanelLayout) => void;
  onUpdateBackground: (bg: PageBackground, panelIndex?: number, commitHistory?: boolean) => void;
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
  overrides?: Record<string, ColorOverrideValue>;
  onChangeColor: (originalHex: string, nextValue: ColorOverrideValue, commitHistory?: boolean) => void;
  onResetColor: (originalHex: string) => void;
  onResetAll: () => void;
  onRandomize?: () => void;
  randomizeBtnId?: string;
  onRandomizePatterns?: () => void;
  randomizePatternsBtnId?: string;
  onCommitHistory?: () => void;
  idPrefix: string;
  resetKey?: string;
}

function ColorRemapGrid({
  colors,
  overrides,
  onChangeColor,
  onResetColor,
  onResetAll,
  onRandomize,
  randomizeBtnId,
  onRandomizePatterns,
  randomizePatternsBtnId,
  onCommitHistory,
  idPrefix,
  resetKey,
}: ColorRemapGridProps) {
  const [activeSlotHex, setActiveSlotHex] = useState<string | null>(null);
  const hasAny = hasActiveColorOverrides(overrides);

  useEffect(() => {
    setActiveSlotHex(null);
  }, [resetKey]);

  const activeOverride = activeSlotHex ? overrides?.[activeSlotHex] : undefined;
  const activePaint: FillPaint = activeSlotHex
    ? isFillPaintObject(activeOverride)
      ? activeOverride
      : { kind: 'solid', color: normalizeToHex6(activeOverride) ?? activeSlotHex }
    : { kind: 'solid', color: '#EF4444' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div className="color-remap-grid">
        {colors.map((origHex, idx) => {
          const overrideVal = overrides?.[origHex];
          const isChanged = Boolean(overrideVal) && (
            isFillPaintObject(overrideVal)
              ? overrideVal.kind !== 'solid' || normalizeToHex6(overrideVal.color) !== origHex
              : normalizeToHex6(overrideVal) !== origHex
          );
          const isActive = activeSlotHex === origHex;
          const previewBg = getPaintCssPreview(overrideVal, origHex);
          return (
            <div
              key={origHex}
              className={`color-remap-chip ${isChanged ? 'changed' : ''} ${isActive ? 'active-slot' : ''}`}
              title={`Layer ${origHex} — click to edit solid, gradient, or pattern`}
            >
              <button
                type="button"
                id={`${idPrefix}-${idx}`}
                className="color-remap-swatch"
                style={{ background: previewBg }}
                aria-label={`Edit color slot ${origHex}`}
                onClick={() => setActiveSlotHex((curr) => (curr === origHex ? null : origHex))}
              />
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

      {activeSlotHex && (
        <div className="color-remap-slot-editor" id={`${idPrefix}-slot-editor`}>
          <div className="color-remap-slot-head">
            <span>Layer {activeSlotHex}</span>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              style={{ height: 22, padding: '0 6px', fontSize: 11 }}
              onClick={() => setActiveSlotHex(null)}
            >
              <X size={11} />
              Close
            </button>
          </div>
          <FillPaintPicker
            idPrefix={`${idPrefix}-slot`}
            compact
            value={activePaint}
            onChange={(next, commit) => onChangeColor(activeSlotHex, next, commit)}
            onCommitHistory={onCommitHistory}
          />
        </div>
      )}

      {(onRandomize || onRandomizePatterns || hasAny) && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {onRandomize && (
            <button
              type="button"
              id={randomizeBtnId}
              className="btn btn-sm btn-secondary"
              style={{ flex: 1, minWidth: 90 }}
              onClick={onRandomize}
              title="Randomize all colors for fun wacky combos!"
            >
              <Dices size={13} />
              Randomize
            </button>
          )}
          {onRandomizePatterns && (
            <button
              type="button"
              id={randomizePatternsBtnId}
              className="btn btn-sm"
              style={{ flex: 1, minWidth: 0, padding: '0 8px', fontSize: 11.5, whiteSpace: 'nowrap' }}
              onClick={onRandomizePatterns}
              title="Fill layers with fun random patterns & gradients!"
            >
              <Sparkles size={12} />
              Patterns
            </button>
          )}
          {hasAny && (
            <button
              type="button"
              className="btn btn-sm"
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

interface TransferToPageSectionProps {
  book: StoryBook;
  currentPageId: string;
  itemIds: string[];
  label: string;
  onTransfer: (itemIds: string[], targetPageIds: string[], mode: 'copy' | 'move') => void;
}

function TransferToPageSection({
  book,
  currentPageId,
  itemIds,
  label,
  onTransfer,
}: TransferToPageSectionProps) {
  const otherPages = useMemo(
    () =>
      book.pages
        .map((p, idx) => ({ page: p, idx, display: getPageDisplayLabel(book.pages, idx) }))
        .filter((entry) => entry.page.id !== currentPageId),
    [book.pages, currentPageId],
  );
  const [targetId, setTargetId] = useState<string>(otherPages[0]?.page.id ?? '');
  const [multiOpen, setMultiOpen] = useState(false);
  const [multiIds, setMultiIds] = useState<string[]>([]);

  useEffect(() => {
    if (!otherPages.some((p) => p.page.id === targetId)) {
      setTargetId(otherPages[0]?.page.id ?? '');
    }
  }, [otherPages, targetId]);

  if (otherPages.length === 0 || itemIds.length === 0) return null;

  const selectedCount = multiIds.length;

  return (
    <div className="inspector-section transfer-page-card" id="inspector-transfer-section">
      <div className="inspector-section-title">
        Copy / Move {label} to Page
      </div>

      <div className="field">
        <select
          id="select-transfer-target-page"
          value={targetId}
          onChange={(e) => setTargetId(e.target.value)}
        >
          {otherPages.map(({ page: p, display }) => {
            const willOverflow = p.items.length + itemIds.length > MAX_ITEMS_PER_PAGE;
            return (
              <option key={p.id} value={p.id}>
                {display}
                {p.pageTitle ? ` — ${p.pageTitle}` : ''} ({p.items.length}/{MAX_ITEMS_PER_PAGE}
                {willOverflow ? ' full' : ''})
              </option>
            );
          })}
        </select>
      </div>

      <div style={{ display: 'flex', gap: 6 }}>
        <button
          type="button"
          id="btn-copy-to-page"
          className="btn btn-sm btn-secondary"
          style={{ flex: 1 }}
          disabled={!targetId}
          onClick={() => onTransfer(itemIds, [targetId], 'copy')}
        >
          <Copy size={13} />
          Copy
        </button>
        <button
          type="button"
          id="btn-move-to-page"
          className="btn btn-sm"
          style={{ flex: 1 }}
          disabled={!targetId}
          onClick={() => onTransfer(itemIds, [targetId], 'move')}
        >
          <MoveRight size={13} />
          Move
        </button>
      </div>

      <button
        type="button"
        id="btn-toggle-multi-page-copy"
        className="btn btn-sm btn-ghost"
        style={{ width: '100%', justifyContent: 'center', fontSize: 11.5 }}
        onClick={() => setMultiOpen((o) => !o)}
      >
        <Layers size={12} />
        {multiOpen ? 'Hide Multi-Page Copy' : 'Copy to Multiple Pages'}
      </button>

      {multiOpen && (
        <div className="multi-page-checklist">
          <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
            <button
              type="button"
              id="btn-select-all-story-pages"
              className="btn btn-sm"
              style={{ flex: 1, fontSize: 11, height: 24 }}
              onClick={() => {
                const storyIds = otherPages
                  .filter((p) => p.page.role === 'story')
                  .map((p) => p.page.id);
                setMultiIds(storyIds);
              }}
            >
              All Story Pages
            </button>
            <button
              type="button"
              className="btn btn-sm btn-ghost"
              style={{ fontSize: 11, height: 24 }}
              onClick={() => setMultiIds([])}
            >
              Clear
            </button>
          </div>
          <div className="multi-page-scroll">
            {otherPages.map(({ page: p, display }) => {
              const checked = multiIds.includes(p.id);
              const willOverflow = p.items.length + itemIds.length > MAX_ITEMS_PER_PAGE;
              return (
                <label
                  key={p.id}
                  className={`multi-page-row ${willOverflow ? 'is-full' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      setMultiIds((prev) =>
                        e.target.checked
                          ? [...prev, p.id]
                          : prev.filter((id) => id !== p.id),
                      );
                    }}
                  />
                  <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {display}
                    {p.pageTitle ? ` · ${p.pageTitle}` : ''}
                  </span>
                  <span style={{ fontSize: 10.5, color: willOverflow ? 'var(--danger)' : 'var(--text-faint)' }}>
                    {p.items.length}/{MAX_ITEMS_PER_PAGE}
                  </span>
                </label>
              );
            })}
          </div>
          <button
            type="button"
            id="btn-confirm-multi-page-copy"
            className="btn btn-sm btn-primary"
            style={{ width: '100%', marginTop: 6 }}
            disabled={selectedCount === 0}
            onClick={() => {
              onTransfer(itemIds, multiIds, 'copy');
              setMultiIds([]);
              setMultiOpen(false);
            }}
          >
            Copy to {selectedCount} Page{selectedCount === 1 ? '' : 's'}
          </button>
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
  selectedItems = [],
  multiSelectMode = false,
  onToggleMultiSelectMode,
  onGroupSelected,
  onUngroupSelected,
  onRenameGroup,
  onUpdateItemsBatch,
  onDuplicateSelected,
  onDeleteSelected,
  onTransferItemsToPages,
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

  const effectiveSelectedItems =
    selectedItems.length > 0 ? selectedItems : selectedItem ? [selectedItem] : [];
  const selectedIdSet = useMemo(
    () => new Set(effectiveSelectedItems.map((i) => i.id)),
    [effectiveSelectedItems],
  );
  const isMultiOrGroup = effectiveSelectedItems.length > 1;
  const sharedGroupId = useMemo(() => {
    if (effectiveSelectedItems.length < 2) return null;
    const gid = effectiveSelectedItems[0]?.groupId;
    if (!gid) return null;
    return effectiveSelectedItems.every((i) => i.groupId === gid) ? gid : null;
  }, [effectiveSelectedItems]);
  const drilledGroupMembers = useMemo(() => {
    if (!selectedItem?.groupId) return [];
    return page.items.filter((i) => i.groupId === selectedItem.groupId);
  }, [page.items, selectedItem]);

  // Switch back to Design automatically when a user clicks an item or background on canvas
  useEffect(() => {
    if (effectiveSelectedItems.length > 0 || backgroundSelected) {
      setInspectorTab('design');
    }
  }, [effectiveSelectedItems.length, backgroundSelected]);

  useEffect(() => {
    if (isStickerBundleReady()) return;
    return subscribeStickerBundle(() => setBundleTick((t) => t + 1));
  }, []);

  useEffect(() => {
    if (bgEditPulse > 0 && effectiveSelectedItems.length === 0) {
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
  }, [bgEditPulse, effectiveSelectedItems.length]);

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

  const updateStickerColor = (
    origHex: string,
    nextValue: ColorOverrideValue,
    commitHistory = false,
  ) => {
    if (!selectedItem || selectedItem.kind !== 'sticker') return;
    const prev = selectedItem.colorOverrides ?? {};
    const next = { ...prev };
    const isUnchangedSolid =
      (typeof nextValue === 'string' && normalizeToHex6(nextValue) === origHex) ||
      (isFillPaintObject(nextValue) &&
        nextValue.kind === 'solid' &&
        normalizeToHex6(nextValue.color) === origHex);
    if (isUnchangedSolid) {
      delete next[origHex];
    } else {
      next[origHex] =
        typeof nextValue === 'string'
          ? nextValue.toUpperCase()
          : nextValue.kind === 'solid'
            ? nextValue.color.toUpperCase()
            : nextValue;
    }
    onUpdateItem(selectedItem.id, { colorOverrides: next }, commitHistory);
  };

  const resetStickerColor = (origHex: string) => {
    if (!selectedItem || selectedItem.kind !== 'sticker') return;
    const next = { ...(selectedItem.colorOverrides ?? {}) };
    delete next[origHex];
    onUpdateItem(selectedItem.id, { colorOverrides: next }, true);
  };

  const updateSceneColor = (
    origHex: string,
    nextValue: ColorOverrideValue,
    commitHistory = false,
  ) => {
    const prev = activeBg.colorOverrides ?? {};
    const next = { ...prev };
    const isUnchangedSolid =
      (typeof nextValue === 'string' && normalizeToHex6(nextValue) === origHex) ||
      (isFillPaintObject(nextValue) &&
        nextValue.kind === 'solid' &&
        normalizeToHex6(nextValue.color) === origHex);
    if (isUnchangedSolid) {
      delete next[origHex];
    } else {
      next[origHex] =
        typeof nextValue === 'string'
          ? nextValue.toUpperCase()
          : nextValue.kind === 'solid'
            ? nextValue.color.toUpperCase()
            : nextValue;
    }
    onUpdateBackground(
      { ...activeBg, colorOverrides: next },
      comicLayout ? effectivePanelIdx : undefined,
      commitHistory,
    );
  };

  const resetSceneColor = (origHex: string) => {
    const next = { ...(activeBg.colorOverrides ?? {}) };
    delete next[origHex];
    onUpdateBackground(
      { ...activeBg, colorOverrides: next },
      comicLayout ? effectivePanelIdx : undefined,
      true,
    );
  };

  const handleFlipGroupH = () => {
    if (!onUpdateItemsBatch || effectiveSelectedItems.length < 2) return;
    const xs = effectiveSelectedItems.map((i) => i.x);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const updates: Record<string, Partial<CanvasItem>> = {};
    for (const it of effectiveSelectedItems) {
      updates[it.id] = {
        x: Math.max(2, Math.min(98, cx + (cx - it.x))),
        flipX: !it.flipX,
        rotation: -it.rotation,
      };
    }
    onUpdateItemsBatch(updates, true);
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
          {multiSelectMode
            ? `Multi-Select (${effectiveSelectedItems.length})`
            : isMultiOrGroup
              ? sharedGroupId
                ? effectiveSelectedItems[0]?.groupName || `Group (${effectiveSelectedItems.length})`
                : `${effectiveSelectedItems.length} Selected`
              : selectedItem
                ? getItemDisplayName(selectedItem)
                : backgroundSelected
                  ? 'Background Inspector'
                  : 'Page Inspector'}
        </h2>
        {(effectiveSelectedItems.length > 0 || multiSelectMode) && (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => {
              if (multiSelectMode) onToggleMultiSelectMode?.();
              onSelectItem(null);
            }}
          >
            Done
          </button>
        )}
      </div>

      <div className="inspector-scroll">
        {/* ================= MULTI-SELECT LAYERS CHECKLIST ================= */}
        {multiSelectMode ? (
          <>
            <div className="inspector-section">
              <div className="inspector-section-title">
                Select Items to Group ({effectiveSelectedItems.length})
              </div>
              <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.35 }}>
                Check 2 or more items below (or Shift+Click on canvas), then tap Group!
              </p>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  id="btn-inspector-group-selected"
                  className="btn btn-sm btn-primary"
                  style={{ flex: 1 }}
                  disabled={effectiveSelectedItems.length < 2}
                  onClick={() => onGroupSelected?.()}
                >
                  <Group size={13} />
                  Group Selected ({effectiveSelectedItems.length})
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onToggleMultiSelectMode?.()}
                >
                  Done
                </button>
              </div>
              {effectiveSelectedItems.length > 0 && (
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  style={{ width: '100%' }}
                  onClick={() => onDeleteSelected?.()}
                >
                  <Trash2 size={13} />
                  Delete Selected ({effectiveSelectedItems.length})
                </button>
              )}
            </div>

            <div className="inspector-section">
              <div className="inspector-section-title">
                Page Items ({page.items.length} / {MAX_ITEMS_PER_PAGE})
              </div>
              <div className="layer-list">
                {sortedItems.map((item) => {
                  const checked = selectedIdSet.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      id={`multiselect-row-${item.id}`}
                      className={`layer-row ${checked ? 'is-checked' : ''}`}
                      onClick={() => onSelectItem(item.id, { shiftKey: true })}
                    >
                      {checked ? (
                        <CheckSquare size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                      ) : (
                        <Square size={15} style={{ color: 'var(--text-faint)', flexShrink: 0 }} />
                      )}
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
                          flex: 1,
                        }}
                      >
                        {getItemDisplayName(item)}
                      </span>
                      {item.groupId && (
                        <span className="layer-group-badge" title={item.groupName || 'Grouped'}>
                          Grp
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {book && book.pages.length > 1 && onTransferItemsToPages && effectiveSelectedItems.length > 0 && (
              <TransferToPageSection
                book={book}
                currentPageId={page.id}
                itemIds={effectiveSelectedItems.map((i) => i.id)}
                label={`${effectiveSelectedItems.length} Items`}
                onTransfer={onTransferItemsToPages}
              />
            )}
          </>
        ) : isMultiOrGroup ? (
          /* ================= GROUP / MULTI-SELECTION INSPECTOR ================= */
          <>
            {sharedGroupId ? (
              <div className="inspector-section">
                <div className="inspector-section-title">Group Settings</div>
                <div className="field">
                  <label htmlFor="inspector-group-name">Group Name</label>
                  <input
                    id="inspector-group-name"
                    type="text"
                    value={effectiveSelectedItems[0]?.groupName ?? ''}
                    placeholder="e.g. Firefighter Bear"
                    onChange={(e) => onRenameGroup?.(sharedGroupId, e.target.value, false)}
                    onBlur={() => onCommitHistory?.()}
                  />
                </div>
                <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.35 }}>
                  Tap any piece below (or double-click it on canvas) to edit its color or pattern without ungrouping.
                </p>
                <div className="layer-list">
                  {effectiveSelectedItems.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className="layer-row"
                      onClick={() => onSelectItem(m.id, { drillIntoMember: true })}
                    >
                      {m.kind === 'sticker' && (
                        <StickerImage
                          src={m.src}
                          alt=""
                          colorOverrides={m.colorOverrides}
                          className="layer-row-thumb"
                        />
                      )}
                      <span
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          minWidth: 0,
                          flex: 1,
                        }}
                      >
                        {getItemDisplayName(m)}
                      </span>
                      <span className="layer-row-badge">Edit</span>
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    id="btn-inspector-ungroup"
                    className="btn btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => onUngroupSelected?.(sharedGroupId)}
                  >
                    <Ungroup size={13} />
                    Ungroup
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{ flex: 1 }}
                    onClick={handleFlipGroupH}
                  >
                    <FlipHorizontal2 size={13} />
                    Flip H
                  </button>
                </div>
              </div>
            ) : (
              <div className="inspector-section">
                <div className="inspector-section-title">
                  {effectiveSelectedItems.length} Items Selected
                </div>
                <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.35 }}>
                  Group these pieces so they always move, scale, rotate, and copy together!
                </p>
                <button
                  type="button"
                  id="btn-inspector-group-selected"
                  className="btn btn-sm btn-primary"
                  style={{ width: '100%' }}
                  onClick={() => onGroupSelected?.()}
                >
                  <Group size={14} />
                  Group Selected ({effectiveSelectedItems.length})
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  style={{ width: '100%' }}
                  onClick={handleFlipGroupH}
                >
                  <FlipHorizontal2 size={13} />
                  Flip Selection H
                </button>
              </div>
            )}

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-sm"
                style={{ flex: 1 }}
                disabled={page.items.length + effectiveSelectedItems.length > MAX_ITEMS_PER_PAGE}
                onClick={() => onDuplicateSelected?.()}
              >
                <Copy size={13} />
                Duplicate
              </button>
              <button
                type="button"
                className="btn btn-sm btn-danger"
                style={{ flex: 1 }}
                onClick={() => onDeleteSelected?.()}
              >
                <Trash2 size={13} />
                Delete
              </button>
            </div>

            {book && book.pages.length > 1 && onTransferItemsToPages && (
              <TransferToPageSection
                book={book}
                currentPageId={page.id}
                itemIds={effectiveSelectedItems.map((i) => i.id)}
                label={sharedGroupId ? 'Group' : 'Selection'}
                onTransfer={onTransferItemsToPages}
              />
            )}
          </>
        ) : selectedItem ? (
          <>
            {/* Drilled-In Group Member Banner */}
            {selectedItem.groupId && drilledGroupMembers.length > 1 && (
              <div className="group-banner" id="drilled-group-banner">
                <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>
                  Editing inside &ldquo;{selectedItem.groupName || 'Group'}&rdquo;
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    id="btn-select-whole-group"
                    className="btn btn-sm btn-secondary"
                    style={{ flex: 1, fontSize: 11 }}
                    onClick={() => onSelectItem(selectedItem.id)}
                  >
                    <ArrowLeft size={12} />
                    Select Whole Group ({drilledGroupMembers.length})
                  </button>
                  <button
                    type="button"
                    id="btn-drilled-ungroup"
                    className="btn btn-sm"
                    style={{ fontSize: 11 }}
                    onClick={() => onUngroupSelected?.(selectedItem.groupId)}
                  >
                    <Ungroup size={12} />
                    Ungroup
                  </button>
                </div>
              </div>
            )}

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

            {/* Sticker Isolated Color / Gradient / Pattern Editor */}
            {selectedItem.kind === 'sticker' && (
              <div className="inspector-section">
                <div className="inspector-section-title">
                  Sticker Colors &amp; Patterns ({stickerColors.length})
                </div>
                {selectedItem.isCustomUpload ? (
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-faint)', lineHeight: 1.4 }}>
                    Color editing is available for built-in vector and pixel stickers.
                  </p>
                ) : stickerColors.length === 0 ? (
                  <p style={{ margin: 0, fontSize: 12, color: 'var(--text-faint)' }}>
                    Loading sticker palette…
                  </p>
                ) : (
                  <>
                    <p style={{ margin: 0, fontSize: 11.5, color: 'var(--text-muted)', lineHeight: 1.35 }}>
                      Click any swatch to pick a <strong>solid color, gradient, or pattern</strong> inside the lines.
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
                      onRandomizePatterns={() =>
                        onUpdateItem(
                          selectedItem.id,
                          { colorOverrides: generateRandomPatternOverrides(stickerColors) },
                          true,
                        )
                      }
                      randomizePatternsBtnId="btn-randomize-sticker-patterns"
                      onCommitHistory={onCommitHistory}
                      idPrefix="stk-clr"
                      resetKey={selectedItem.id}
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
                  <label>Fill (Solid, Gradient, or Pattern)</label>
                  <FillPaintPicker
                    idPrefix="insp-shape-fill"
                    compact
                    allowTransparent
                    isTransparent={selectedItem.fillColor === 'transparent'}
                    value={
                      selectedItem.fillPaint ?? {
                        kind: 'solid',
                        color:
                          selectedItem.fillColor === 'transparent'
                            ? '#FACC15'
                            : selectedItem.fillColor,
                      }
                    }
                    onSetTransparent={() =>
                      onUpdateItem(
                        selectedItem.id,
                        { fillColor: 'transparent', fillPaint: undefined },
                        true,
                      )
                    }
                    onChange={(next, commit) =>
                      onUpdateItem(
                        selectedItem.id,
                        {
                          fillPaint: next,
                          fillColor: getOverrideFallbackHex(next, '#FACC15'),
                        },
                        commit,
                      )
                    }
                    onCommitHistory={onCommitHistory}
                  />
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
                    const nextPaint =
                      selectedItem.fillColor === 'transparent'
                        ? undefined
                        : pickRandomFillPaint(selectedItem.fillPaint?.kind ?? 'solid');
                    onUpdateItem(
                      selectedItem.id,
                      nextPaint
                        ? {
                            fillPaint: nextPaint,
                            fillColor: getOverrideFallbackHex(nextPaint, pair.primary),
                            strokeColor: pair.secondary,
                          }
                        : { strokeColor: pair.secondary },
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
                  <label>Fill (Solid, Gradient, or Pattern)</label>
                  <FillPaintPicker
                    idPrefix="insp-draw-fill"
                    compact
                    allowTransparent
                    isTransparent={selectedItem.fillColor === 'transparent'}
                    value={
                      selectedItem.fillPaint ?? {
                        kind: 'solid',
                        color:
                          selectedItem.fillColor === 'transparent'
                            ? '#FACC15'
                            : selectedItem.fillColor,
                      }
                    }
                    onSetTransparent={() =>
                      onUpdateItem(
                        selectedItem.id,
                        { fillColor: 'transparent', fillPaint: undefined },
                        true,
                      )
                    }
                    onChange={(next, commit) =>
                      onUpdateItem(
                        selectedItem.id,
                        {
                          fillPaint: next,
                          fillColor: getOverrideFallbackHex(next, '#FACC15'),
                          closed: true,
                        },
                        commit,
                      )
                    }
                    onCommitHistory={onCommitHistory}
                  />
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
                  <label>Stroke Paint</label>
                  <FillPaintPicker
                    idPrefix="insp-draw-stroke"
                    compact
                    value={
                      selectedItem.strokePaint ?? {
                        kind: 'solid',
                        color: selectedItem.strokeColor,
                      }
                    }
                    onChange={(next, commit) =>
                      onUpdateItem(
                        selectedItem.id,
                        {
                          strokePaint: next,
                          strokeColor: getOverrideFallbackHex(next, selectedItem.strokeColor),
                        },
                        commit,
                      )
                    }
                    onCommitHistory={onCommitHistory}
                  />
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
                    const nextStroke = pickRandomFillPaint(
                      selectedItem.strokePaint?.kind ?? 'solid',
                    );
                    const nextFill =
                      selectedItem.fillColor === 'transparent'
                        ? undefined
                        : pickRandomFillPaint(selectedItem.fillPaint?.kind ?? 'pattern');
                    onUpdateItem(
                      selectedItem.id,
                      {
                        strokePaint: nextStroke,
                        strokeColor: getOverrideFallbackHex(nextStroke, '#231F20'),
                        ...(nextFill
                          ? {
                              fillPaint: nextFill,
                              fillColor: getOverrideFallbackHex(nextFill, '#FACC15'),
                              closed: true,
                            }
                          : {}),
                      },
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

            {book && book.pages.length > 1 && onTransferItemsToPages && (
              <TransferToPageSection
                book={book}
                currentPageId={page.id}
                itemIds={[selectedItem.id]}
                label="Item"
                onTransfer={onTransferItemsToPages}
              />
            )}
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
                          true,
                        )
                      }
                      onRandomize={() =>
                        onUpdateBackground(
                          { ...activeBg, colorOverrides: generateRandomColorOverrides(sceneColors) },
                          comicLayout ? effectivePanelIdx : undefined,
                          true,
                        )
                      }
                      randomizeBtnId="btn-randomize-bg-colors"
                      onCommitHistory={onCommitHistory}
                      idPrefix="bg-clr"
                      resetKey={`${page.id}-${effectivePanelIdx}-${activeBg.sceneId ?? ''}`}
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
                        onClick={() =>
                          onUpdateBackground(
                            { ...activeBg, color: pickRandomHex([activeBg.color ?? '']) },
                            comicLayout ? effectivePanelIdx : undefined,
                            true,
                          )
                        }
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
                              true,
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
                          true,
                        );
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
                  <div
                    className="inspector-section-title"
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}
                  >
                    <span>
                      Page Items ({page.items.length} / {MAX_ITEMS_PER_PAGE})
                    </span>
                    {onToggleMultiSelectMode && sortedItems.length >= 2 && (
                      <button
                        type="button"
                        id="btn-toggle-multiselect"
                        className="btn btn-sm"
                        style={{ height: 22, padding: '0 7px', fontSize: 10.5, textTransform: 'none' }}
                        onClick={onToggleMultiSelectMode}
                      >
                        <CheckSquare size={11} />
                        Multi-Select
                      </button>
                    )}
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
                          {item.groupId && (
                            <span className="layer-group-badge" title={item.groupName || 'Grouped'}>
                              Grp
                            </span>
                          )}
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
