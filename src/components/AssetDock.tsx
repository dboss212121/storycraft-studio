import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Brush,
  Dices,
  Image as ImageIcon,
  MessageSquare,
  Search,
  Shapes,
  Smile,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ALL_STICKERS as STICKER_CATALOG } from '../data/stickerCatalog';
import { BACKGROUND_SCENES } from '../data/backgroundsCatalog';
import { FOREGROUND_OVERLAYS } from '../data/foregroundsCatalog';
import {
  BUBBLE_STYLES,
  COLOR_SWATCHES,
  QUICK_TAGS_BY_CATEGORY,
  SHAPE_CATALOG,
  STICKER_CATEGORIES,
  WORDART_PRESETS,
} from '../data/constants';
import { getComicLayout } from '../data/bookTypes';
import {
  MAX_ITEMS_PER_PAGE,
  type BookType,
  type BubbleStyle,
  type CustomAsset,
  type DrawSettings,
  type FillPaint,
  type PageBackground,
  type ShapeType,
  type StickerCatalogEntry,
  type StickerCategory,
  type StoryPage,
  type StrokeStyle,
  type WordArtPreset,
} from '../types/storybook';
import { renderShapeSvg } from './PageRenderer';
import { StickerImage } from './StickerImage';
import { FillPaintPicker } from './FillPaintPicker';
import { findFuzzyWordSuggestions } from '../services/storyBlueprintEngine';
import {
  getOverrideFallbackHex,
  pickRandomColorPair,
  pickRandomFillPaint,
  pickRandomHex,
} from '../services/svgColorUtils';

const PIXEL_QUICK_TAGS = ['knight', 'wizard', 'goblin', 'sword', 'potion', 'car', 'truck', 'demon', 'elf', 'dragon', 'chest', '8-bit'];

export type DockTab = 'stickers' | 'scenes' | 'shapes' | 'text' | 'draw' | 'uploads';

interface AssetDockProps {
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  bookType: BookType;
  page: StoryPage;
  isPageFull: boolean;
  recentStickerIds: string[];
  customAssets: CustomAsset[];
  drawSettings: DrawSettings;
  hideRail?: boolean;
  isMobile?: boolean;
  activeComicPanel?: number;
  onActiveComicPanelChange?: (panelIndex: number) => void;
  sceneFocusTick?: number;
  onDrawSettingsChange: (next: DrawSettings) => void;
  onAddSticker: (sticker: {
    id: string;
    name: string;
    src: string;
    isCustomUpload?: boolean;
  }) => void;
  onAddShape: (opts: {
    shapeType: ShapeType;
    fillColor: string;
    fillPaint?: FillPaint;
    strokeColor: string;
    strokeWidth: number;
    strokeStyle: StrokeStyle;
  }) => void;
  onAddDialogue: (bubbleStyle: BubbleStyle) => void;
  onAddWordArt: (preset: WordArtPreset) => void;
  onSetBackground: (bg: PageBackground, panelIndex?: number) => void;
  onSetForeground: (fgId: string | null) => void;
  onSetForegroundOpacity: (opacity: number) => void;
  onCommitHistory?: () => void;
  onUploadAsset: (file: File, kind: 'sticker' | 'background') => void;
  onDeleteCustomAsset: (assetId: string) => void;
}

export function AssetDock({
  activeTab,
  onTabChange,
  bookType,
  page,
  isPageFull,
  recentStickerIds,
  customAssets,
  drawSettings,
  hideRail = false,
  isMobile = false,
  activeComicPanel,
  onActiveComicPanelChange,
  sceneFocusTick = 0,
  onDrawSettingsChange,
  onAddSticker,
  onAddShape,
  onAddDialogue,
  onAddWordArt,
  onSetBackground,
  onSetForeground,
  onSetForegroundOpacity,
  onCommitHistory,
  onUploadAsset,
  onDeleteCustomAsset,
}: AssetDockProps) {
  // Sticker search & filter state
  const [stickerQuery, setStickerQuery] = useState('');
  const [stickerStyle, setStickerStyle] = useState<'all' | 'vector' | 'pixel'>(
    bookType === 'retro-rpg' ? 'pixel' : 'all',
  );
  const [stickerCategory, setStickerCategory] = useState<StickerCategory | 'all'>('all');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(90);

  useEffect(() => {
    setStickerStyle(bookType === 'retro-rpg' ? 'pixel' : 'all');
  }, [bookType]);

  // Scenes state
  const [sceneMode, setSceneMode] = useState<'bg' | 'fg'>('bg');
  const [sceneQuery, setSceneQuery] = useState('');
  const [sceneCat, setSceneCat] = useState<string>('all');
  const [internalTargetPanel, setInternalTargetPanel] = useState<number>(0);
  const targetPanel = activeComicPanel ?? internalTargetPanel;
  const setTargetPanel = (idx: number) => {
    setInternalTargetPanel(idx);
    onActiveComicPanelChange?.(idx);
  };
  useEffect(() => {
    if (sceneFocusTick > 0) {
      setSceneMode('bg');
    }
  }, [sceneFocusTick]);
  const [gradFrom, setGradFrom] = useState('#7DD3FC');
  const [gradTo, setGradTo] = useState('#FEF08A');
  const [gradAngle, setGradAngle] = useState(180);

  // Shape defaults state
  const [shapeFill, setShapeFill] = useState('#FACC15');
  const [shapeFillPaint, setShapeFillPaint] = useState<FillPaint>({ kind: 'solid', color: '#FACC15' });
  const [shapeStroke, setShapeStroke] = useState('#231F20');
  const [shapeStrokeWidth, setShapeStrokeWidth] = useState(3);
  const [shapeStrokeStyle, setShapeStrokeStyle] = useState<StrokeStyle>('solid');

  // Uploads refs
  const stickerUploadRef = useRef<HTMLInputElement>(null);
  const bgUploadRef = useRef<HTMLInputElement>(null);

  const isComicMulti =
    bookType === 'comic-book' &&
    page.role === 'story' &&
    page.panelLayout &&
    page.panelLayout !== 'single';
  const comicLayout = isComicMulti ? getComicLayout(page.panelLayout) : null;

  const filteredStickers = useMemo(() => {
    const q = stickerQuery.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const results: Array<{ item: StickerCatalogEntry; score: number }> = [];

    for (const entry of STICKER_CATALOG) {
      if (stickerStyle !== 'all' && entry.style !== stickerStyle) continue;
      if (stickerCategory !== 'all' && entry.category !== stickerCategory) continue;
      if (activeTag && !entry.tags.some((t) => t === activeTag || t.includes(activeTag))) continue;

      if (tokens.length === 0) {
        results.push({ item: entry, score: 1 });
        continue;
      }

      const nameLower = entry.name.toLowerCase();
      const subLower = entry.subcategory.toLowerCase();
      let score = 0;
      let matchedAll = true;

      for (const tok of tokens) {
        if (nameLower === tok) {
          score += 20;
        } else if (nameLower.startsWith(tok)) {
          score += 12;
        } else if (nameLower.includes(tok)) {
          score += 8;
        } else if (entry.tags.some((t) => t === tok)) {
          score += 7;
        } else if (entry.tags.some((t) => t.startsWith(tok))) {
          score += 5;
        } else if (entry.tags.some((t) => t.includes(tok)) || subLower.includes(tok)) {
          score += 3;
        } else {
          matchedAll = false;
          break;
        }
      }

      if (matchedAll) {
        results.push({ item: entry, score });
      }
    }

    if (tokens.length > 0) {
      results.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
    }

    return results.map((r) => r.item);
  }, [stickerQuery, stickerStyle, stickerCategory, activeTag]);

  const fuzzySuggestions = useMemo(() => {
    const q = stickerQuery.trim();
    if (q.length < 3 || filteredStickers.length > 0) return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    const suggestions: string[] = [];
    const seen = new Set<string>();
    for (const tok of tokens) {
      for (const s of findFuzzyWordSuggestions(tok, 4)) {
        if (!seen.has(s)) {
          seen.add(s);
          suggestions.push(s);
        }
      }
    }
    return suggestions.slice(0, 5);
  }, [stickerQuery, filteredStickers.length]);

  const fallbackStickers = useMemo(() => {
    if (filteredStickers.length > 0 || fuzzySuggestions.length === 0) return [];
    const topTerm = fuzzySuggestions[0].toLowerCase();
    return STICKER_CATALOG.filter((entry) => {
      if (stickerStyle !== 'all' && entry.style !== stickerStyle) return false;
      if (stickerCategory !== 'all' && entry.category !== stickerCategory) return false;
      const nameLower = entry.name.toLowerCase();
      return (
        nameLower.includes(topTerm) ||
        entry.tags.some((t) => t === topTerm || t.includes(topTerm))
      );
    }).slice(0, 36);
  }, [filteredStickers.length, fuzzySuggestions, stickerStyle, stickerCategory]);

  const recentStickers = useMemo(() => {
    const map = new Map(STICKER_CATALOG.map((s) => [s.id, s]));
    return recentStickerIds
      .map((id) => map.get(id))
      .filter((x): x is StickerCatalogEntry => Boolean(x));
  }, [recentStickerIds]);

  const filteredBgs = useMemo(() => {
    const q = sceneQuery.trim().toLowerCase();
    return BACKGROUND_SCENES.filter((bg) => {
      if (sceneCat !== 'all' && bg.category !== sceneCat) return false;
      if (!q) return true;
      return (
        bg.name.toLowerCase().includes(q) ||
        bg.tags.some((t) => t.includes(q)) ||
        bg.category.includes(q)
      );
    });
  }, [sceneQuery, sceneCat]);

  const filteredFgs = useMemo(() => {
    const q = sceneQuery.trim().toLowerCase();
    if (!q) return FOREGROUND_OVERLAYS;
    return FOREGROUND_OVERLAYS.filter(
      (fg) => fg.name.toLowerCase().includes(q) || fg.tags.some((t) => t.includes(q)),
    );
  }, [sceneQuery]);

  const scopedStickers = useMemo(() => {
    return STICKER_CATALOG.filter((entry) => {
      if (stickerStyle !== 'all' && entry.style !== stickerStyle) return false;
      if (stickerCategory !== 'all' && entry.category !== stickerCategory) return false;
      return true;
    });
  }, [stickerStyle, stickerCategory]);

  const quickTags = useMemo(() => {
    const candidates =
      stickerStyle === 'pixel' && stickerCategory === 'all'
        ? PIXEL_QUICK_TAGS
        : QUICK_TAGS_BY_CATEGORY[stickerCategory];
    const hasMatch = (tag: string) =>
      scopedStickers.some((entry) => entry.tags.some((t) => t === tag || t.includes(tag)));
    const valid = candidates.filter(hasMatch);
    if (valid.length >= 6 || scopedStickers.length === 0) return valid;

    const skipTags = new Set([
      'pixel', '8-bit', '8bit', '16-bit', '16bit', 'retro',
      'animal', 'animals', 'item', 'items', 'building', 'buildings',
      'vehicle', 'vehicles', 'character', 'characters', 'nature',
      ...valid,
    ]);
    const counts = new Map<string, number>();
    for (const entry of scopedStickers) {
      for (const raw of entry.tags) {
        const t = raw.toLowerCase();
        if (t.length < 3 || skipTags.has(t)) continue;
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    const extras = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10 - valid.length)
      .map(([t]) => t);
    return [...valid, ...extras];
  }, [stickerStyle, stickerCategory, scopedStickers]);

  const handleTabClick = (tab: DockTab) => {
    onTabChange(tab);
    if (tab !== 'draw' && drawSettings.active) {
      onDrawSettingsChange({ ...drawSettings, active: false });
    }
  };

  return (
    <aside
      className={`asset-dock ${hideRail ? 'no-rail' : ''} ${isMobile ? 'is-mobile' : ''}`}
      aria-label="Storybook asset library"
    >
      {!hideRail && (
        <nav className="dock-rail" aria-label="Tool categories">
          {[
            { id: 'stickers' as const, label: 'Stickers', icon: Smile },
            { id: 'scenes' as const, label: 'Scenes', icon: ImageIcon },
            { id: 'shapes' as const, label: 'Shapes', icon: Shapes },
            { id: 'text' as const, label: 'Bubbles', icon: MessageSquare },
            { id: 'draw' as const, label: 'Draw', icon: Brush },
            { id: 'uploads' as const, label: 'Uploads', icon: Upload },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                id={`dock-tab-${item.id}`}
                className={`dock-rail-btn ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => handleTabClick(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      <div className="dock-body">
        {/* ================= STICKERS TAB ================= */}
        {activeTab === 'stickers' && (
          <>
            <div className="dock-header">
              <div className="dock-title-row">
                <h2>Stickers</h2>
                <span className="dock-count">{filteredStickers.length} found</span>
              </div>

              <div className="search-box">
                <Search size={14} className="search-icon" />
                <input
                  type="text"
                  id="sticker-search-input"
                  placeholder="Search tags (fox, rocket, tree...)"
                  value={stickerQuery}
                  onChange={(e) => {
                    setStickerQuery(e.target.value);
                    setVisibleLimit(90);
                  }}
                />
                {stickerQuery && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => setStickerQuery('')}
                    aria-label="Clear search"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="segmented" role="group" aria-label="Sticker art style">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'vector', label: 'Vector' },
                    { id: 'pixel', label: 'Pixel Art' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    id={`sticker-style-${opt.id}`}
                    className={stickerStyle === opt.id ? 'active' : ''}
                    onClick={() => {
                      setStickerStyle(opt.id);
                      setActiveTag(null);
                      setVisibleLimit(90);
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="chip-scroll">
                {STICKER_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    id={`sticker-cat-${cat.id}`}
                    className={`chip ${stickerCategory === cat.id ? 'active' : ''}`}
                    onClick={() => {
                      setStickerCategory(cat.id);
                      setActiveTag(null);
                      setVisibleLimit(90);
                    }}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="chip-scroll">
                {quickTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    className={`chip chip-tag ${activeTag === tag ? 'active' : ''}`}
                    onClick={() => setActiveTag((prev) => (prev === tag ? null : tag))}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="dock-scroll">
              {isPageFull && (
                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: 'var(--danger-soft)',
                    color: 'var(--danger)',
                    fontSize: 12,
                    fontWeight: 600,
                    marginBottom: 10,
                  }}
                >
                  Page full ({MAX_ITEMS_PER_PAGE} / {MAX_ITEMS_PER_PAGE} items). Remove an item to add more.
                </div>
              )}

              {!stickerQuery && !activeTag && stickerCategory === 'all' && recentStickers.length > 0 && (
                <>
                  <div className="sticker-section-label">Recently Used</div>
                  <div className="recent-row">
                    {recentStickers.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className="recent-tile"
                        title={`Add ${s.name}`}
                        disabled={isPageFull}
                        onClick={() =>
                          onAddSticker({ id: s.id, name: s.name, src: s.src })
                        }
                      >
                        <StickerImage src={s.src} alt={s.name} loading="lazy" />
                      </button>
                    ))}
                  </div>
                </>
              )}

              <div className="sticker-section-label">
                {stickerQuery || activeTag
                  ? `Results (${filteredStickers.length})`
                  : STICKER_CATEGORIES.find((c) => c.id === stickerCategory)?.label}
              </div>

              {filteredStickers.length === 0 ? (
                <div style={{ padding: '12px 4px' }}>
                  {fuzzySuggestions.length > 0 ? (
                    <>
                      <div className="typo-banner" style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                          Did you mean?
                        </div>
                        <div className="chip-row">
                          {fuzzySuggestions.map((s, idx) => (
                            <button
                              key={s}
                              type="button"
                              id={`sticker-typo-suggestion-${idx}`}
                              className="typo-chip"
                              onClick={() => {
                                setStickerQuery(s);
                                setActiveTag(null);
                                setVisibleLimit(90);
                              }}
                            >
                              <strong>{s}</strong>
                            </button>
                          ))}
                        </div>
                      </div>

                      {fallbackStickers.length > 0 && (
                        <>
                          <div className="sticker-section-label">
                            Closest matches for &ldquo;{fuzzySuggestions[0]}&rdquo;
                          </div>
                          <div className="sticker-grid">
                            {fallbackStickers.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                className="sticker-tile"
                                title={`${s.name} — click or drag onto canvas`}
                                disabled={isPageFull}
                                draggable={!isPageFull}
                                onDragStart={(e) => {
                                  e.dataTransfer.setData(
                                    'application/x-storycraft-sticker',
                                    JSON.stringify({ id: s.id, name: s.name, src: s.src }),
                                  );
                                  e.dataTransfer.effectAllowed = 'copy';
                                }}
                                onClick={() =>
                                  onAddSticker({ id: s.id, name: s.name, src: s.src })
                                }
                              >
                                <StickerImage src={s.src} alt={s.name} loading="lazy" />
                                <span>{s.name}</span>
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '20px 10px', color: 'var(--text-faint)', fontSize: 13 }}>
                      No stickers match that tag. Try clearing your filter.
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="sticker-grid">
                    {filteredStickers.slice(0, visibleLimit).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        className="sticker-tile"
                        title={`${s.name} — click or drag onto canvas`}
                        disabled={isPageFull}
                        draggable={!isPageFull}
                        onDragStart={(e) => {
                          e.dataTransfer.setData(
                            'application/x-storycraft-sticker',
                            JSON.stringify({ id: s.id, name: s.name, src: s.src }),
                          );
                          e.dataTransfer.effectAllowed = 'copy';
                        }}
                        onClick={() =>
                          onAddSticker({ id: s.id, name: s.name, src: s.src })
                        }
                      >
                        <StickerImage src={s.src} alt={s.name} loading="lazy" />
                        <span>{s.name}</span>
                      </button>
                    ))}
                  </div>
                  {filteredStickers.length > visibleLimit && (
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ width: '100%', marginTop: 12 }}
                      onClick={() => setVisibleLimit((n) => n + 90)}
                    >
                      Load more ({filteredStickers.length - visibleLimit} remaining)
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}

        {/* ================= SCENES (BG / FG) TAB ================= */}
        {activeTab === 'scenes' && (
          <>
            <div className="dock-header">
              <div className="dock-title-row">
                <h2>Scenes</h2>
                <span className="dock-count">No item limit</span>
              </div>

              <div className="segmented">
                <button
                  type="button"
                  className={sceneMode === 'bg' ? 'active' : ''}
                  onClick={() => setSceneMode('bg')}
                >
                  Background
                </button>
                <button
                  type="button"
                  className={sceneMode === 'fg' ? 'active' : ''}
                  onClick={() => setSceneMode('fg')}
                >
                  Foreground
                </button>
              </div>

              <div className="search-box">
                <Search size={14} className="search-icon" />
                <input
                  type="text"
                  placeholder={`Search ${sceneMode === 'bg' ? 'backgrounds' : 'foregrounds'}...`}
                  value={sceneQuery}
                  onChange={(e) => setSceneQuery(e.target.value)}
                />
                {sceneQuery && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    onClick={() => setSceneQuery('')}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {sceneMode === 'bg' && (
                <div className="chip-scroll">
                  {['all', 'pixel', 'nature', 'city', 'fantasy', 'indoor', 'paper'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`chip ${sceneCat === c ? 'active' : ''}`}
                      onClick={() => setSceneCat(c)}
                    >
                      {c[0].toUpperCase() + c.slice(1)}
                    </button>
                  ))}
                </div>
              )}

              {sceneMode === 'bg' && comicLayout && (
                <div>
                  <div className="sticker-section-label" style={{ marginTop: 2 }}>
                    Apply to Comic Panel
                  </div>
                  <div className="chip-row">
                    {comicLayout.panels.map((p) => (
                      <button
                        key={p.index}
                        type="button"
                        className={`chip ${targetPanel === p.index ? 'active' : ''}`}
                        onClick={() => setTargetPanel(p.index)}
                      >
                        Panel {p.index + 1}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="dock-scroll">
              {sceneMode === 'bg' ? (
                <>
                  <div className="sticker-section-label">Illustrated Scenes</div>
                  <div className="scene-grid">
                    {filteredBgs.map((bg) => {
                      const currentBg = comicLayout
                        ? (page.panelBackgrounds?.[targetPanel] ?? page.background)
                        : page.background;
                      const isActive = currentBg.type === 'scene' && currentBg.sceneId === bg.id;
                      return (
                        <button
                          key={bg.id}
                          type="button"
                          className={`scene-tile ${isActive ? 'active' : ''}`}
                          onClick={() =>
                            onSetBackground(
                              { type: 'scene', sceneId: bg.id },
                              comicLayout ? targetPanel : undefined,
                            )
                          }
                        >
                          <div className="scene-thumb" style={{ background: bg.previewBg }}>
                            {bg.render(`dock-${bg.id}`)}
                          </div>
                          <div className="scene-label">{bg.name}</div>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    className="sticker-section-label"
                    style={{ marginTop: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
                  >
                    <span>Solid Color</span>
                    <button
                      type="button"
                      id="dock-randomize-solid-bg"
                      className="btn btn-sm"
                      style={{ height: 24, padding: '0 8px', fontSize: 11 }}
                      onClick={() =>
                        onSetBackground(
                          { type: 'solid', color: pickRandomHex() },
                          comicLayout ? targetPanel : undefined,
                        )
                      }
                    >
                      <Dices size={12} />
                      Randomize
                    </button>
                  </div>
                  <div className="swatch-grid">
                    {COLOR_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className="swatch"
                        style={{ background: hex }}
                        title={hex}
                        onClick={() =>
                          onSetBackground(
                            { type: 'solid', color: hex },
                            comicLayout ? targetPanel : undefined,
                          )
                        }
                      />
                    ))}
                  </div>

                  <div className="sticker-section-label" style={{ marginTop: 14 }}>
                    2-Color Gradient
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                    <input
                      type="color"
                      value={gradFrom}
                      onChange={(e) => setGradFrom(e.target.value)}
                      style={{ width: 34, height: 30, border: 'none', padding: 0, background: 'none' }}
                    />
                    <span style={{ fontSize: 12, color: 'var(--text-faint)' }}>to</span>
                    <input
                      type="color"
                      value={gradTo}
                      onChange={(e) => setGradTo(e.target.value)}
                      style={{ width: 34, height: 30, border: 'none', padding: 0, background: 'none' }}
                    />
                    <select
                      value={gradAngle}
                      onChange={(e) => setGradAngle(Number(e.target.value))}
                      style={{ flex: 1, height: 30, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--surface-elevated)', fontSize: 12 }}
                    >
                      <option value={180}>Top → Bottom</option>
                      <option value={135}>Diagonal</option>
                      <option value={90}>Left → Right</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-sm"
                      style={{ flex: 1 }}
                      onClick={() =>
                        onSetBackground(
                          {
                            type: 'gradient',
                            gradientFrom: gradFrom,
                            gradientTo: gradTo,
                            gradientAngle: gradAngle,
                          },
                          comicLayout ? targetPanel : undefined,
                        )
                      }
                    >
                      Apply Gradient
                    </button>
                    <button
                      type="button"
                      id="dock-randomize-gradient-bg"
                      className="btn btn-sm btn-secondary"
                      title="Randomize and apply gradient"
                      onClick={() => {
                        const pair = pickRandomColorPair();
                        const angles = [0, 45, 90, 135, 180, 225, 270, 315];
                        const nextAngle = angles[Math.floor(Math.random() * angles.length)];
                        setGradFrom(pair.primary);
                        setGradTo(pair.secondary);
                        setGradAngle(nextAngle);
                        onSetBackground(
                          {
                            type: 'gradient',
                            gradientFrom: pair.primary,
                            gradientTo: pair.secondary,
                            gradientAngle: nextAngle,
                          },
                          comicLayout ? targetPanel : undefined,
                        );
                      }}
                    >
                      <Dices size={13} />
                      Random
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="sticker-section-label">Foreground Opacity</div>
                  <div className="slider-row" style={{ marginBottom: 12 }}>
                    <input
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={page.foregroundOpacity ?? 1}
                      onChange={(e) => onSetForegroundOpacity(Number(e.target.value))}
                      onPointerUp={() => onCommitHistory?.()}
                    />
                    <span className="slider-val">
                      {Math.round((page.foregroundOpacity ?? 1) * 100)}%
                    </span>
                  </div>

                  <div className="scene-grid">
                    <button
                      type="button"
                      className={`scene-tile ${!page.foregroundId ? 'active' : ''}`}
                      onClick={() => onSetForeground(null)}
                    >
                      <div
                        className="scene-thumb"
                        style={{
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: 12,
                          color: 'var(--text-faint)',
                          fontWeight: 700,
                        }}
                      >
                        None
                      </div>
                      <div className="scene-label">No Foreground</div>
                    </button>
                    {filteredFgs.map((fg) => (
                      <button
                        key={fg.id}
                        type="button"
                        className={`scene-tile ${page.foregroundId === fg.id ? 'active' : ''}`}
                        onClick={() => onSetForeground(fg.id)}
                      >
                        <div className="scene-thumb" style={{ background: '#CBD5E1' }}>
                          {fg.render()}
                        </div>
                        <div className="scene-label">{fg.name}</div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        )}

        {/* ================= SHAPES & ARROWS TAB ================= */}
        {activeTab === 'shapes' && (
          <>
            <div className="dock-header">
              <div className="dock-title-row">
                <h2>Shapes &amp; Arrows</h2>
                <span className="dock-count">PowerPoint style</span>
              </div>
            </div>
            <div className="dock-scroll">
              <div className="sticker-section-label">Default Fill</div>
              <div style={{ marginBottom: 10 }}>
                <FillPaintPicker
                  idPrefix="dock-shape-fill"
                  compact
                  allowTransparent
                  isTransparent={shapeFill === 'transparent'}
                  value={shapeFillPaint}
                  onSetTransparent={() => setShapeFill('transparent')}
                  onChange={(next) => {
                    setShapeFillPaint(next);
                    setShapeFill(getOverrideFallbackHex(next, '#FACC15'));
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 10 }}>
                <label style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>
                  Line
                </label>
                <input
                  type="color"
                  value={shapeStroke}
                  onChange={(e) => setShapeStroke(e.target.value)}
                  style={{ width: 28, height: 26, border: 'none', padding: 0, background: 'none' }}
                />
                <select
                  value={shapeStrokeStyle}
                  onChange={(e) => setShapeStrokeStyle(e.target.value as StrokeStyle)}
                  style={{ flex: 1, height: 28, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--surface-elevated)', fontSize: 12 }}
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={shapeStrokeWidth}
                  onChange={(e) => setShapeStrokeWidth(Math.max(1, Math.min(14, Number(e.target.value))))}
                  style={{ width: 46, height: 28, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--surface-elevated)', padding: '0 6px', fontSize: 12 }}
                  title="Border thickness"
                />
                <button
                  type="button"
                  id="dock-randomize-shape-colors"
                  className="btn btn-sm btn-icon"
                  style={{ width: 28, height: 28 }}
                  title="Randomize shape colors"
                  aria-label="Randomize shape colors"
                  onClick={() => {
                    const pair = pickRandomColorPair([shapeStroke]);
                    setShapeStroke(pair.secondary);
                    if (shapeFill !== 'transparent') {
                      if (shapeFillPaint.kind === 'solid') {
                        setShapeFill(pair.primary);
                        setShapeFillPaint({ kind: 'solid', color: pair.primary });
                      } else {
                        const nextPaint = pickRandomFillPaint(shapeFillPaint.kind);
                        setShapeFillPaint(nextPaint);
                        setShapeFill(getOverrideFallbackHex(nextPaint, pair.primary));
                      }
                    }
                  }}
                >
                  <Dices size={13} />
                </button>
              </div>

              {(['basic', 'arrows', 'lines'] as const).map((group) => (
                <div key={group}>
                  <div className="sticker-section-label">
                    {group === 'basic' ? 'Basic Shapes' : group === 'arrows' ? 'Arrows' : 'Lines'}
                  </div>
                  <div className="shape-grid">
                    {SHAPE_CATALOG.filter((s) => s.group === group).map((shape) => {
                      const noFill = group === 'lines' || shape.id === 'arrow-curved' || shapeFill === 'transparent';
                      const effectivePaint = noFill ? undefined : shapeFillPaint;
                      return (
                      <button
                        key={shape.id}
                        type="button"
                        id={`add-shape-${shape.id}`}
                        className="shape-tile"
                        disabled={isPageFull}
                        onClick={() =>
                          onAddShape({
                            shapeType: shape.id,
                            fillColor: noFill ? 'transparent' : shapeFill,
                            fillPaint: effectivePaint,
                            strokeColor: shapeStroke,
                            strokeWidth: shapeStrokeWidth,
                            strokeStyle: shapeStrokeStyle,
                          })
                        }
                      >
                        <div style={{ width: 38, height: 30 }}>
                          {renderShapeSvg(
                            {
                              id: 'prev',
                              kind: 'shape',
                              shapeType: shape.id,
                              x: 0,
                              y: 0,
                              width: 100,
                              height: 100,
                              rotation: 0,
                              flipX: false,
                              flipY: false,
                              opacity: 1,
                              layerBand: 'mid',
                              zIndex: 0,
                              animations: [],
                              fillColor: noFill ? 'transparent' : shapeFill,
                              fillPaint: effectivePaint,
                              strokeColor: shapeStroke,
                              strokeWidth: 2.5,
                              strokeStyle: shapeStrokeStyle,
                            },
                            `prev-${shape.id}`,
                          )}
                        </div>
                        <span>{shape.label}</span>
                      </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ================= DIALOGUE & WORDART TAB ================= */}
        {activeTab === 'text' && (
          <>
            <div className="dock-header">
              <div className="dock-title-row">
                <h2>Dialogue &amp; WordArt</h2>
              </div>
            </div>
            <div className="dock-scroll">
              <div className="sticker-section-label">Speech &amp; Caption Bubbles</div>
              {BUBBLE_STYLES.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  id={`add-bubble-${b.id}`}
                  className="wordart-card"
                  disabled={isPageFull}
                  onClick={() => onAddDialogue(b.id)}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 13 }}>{b.label}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-faint)' }}>{b.desc}</div>
                  </div>
                  <span
                    style={{
                      padding: '5px 10px',
                      borderRadius: b.id === 'narration-box' ? 4 : 999,
                      background: b.defaultFill,
                      color: b.defaultText,
                      border: `2px ${b.id === 'whisper' ? 'dashed' : 'solid'} ${b.defaultStroke}`,
                      fontFamily: b.defaultFont,
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {b.id === 'shout' ? 'WOW!' : 'Hello!'}
                  </span>
                </button>
              ))}

              <div className="sticker-section-label" style={{ marginTop: 14 }}>
                WordArt Styles
              </div>
              {WORDART_PRESETS.map((wa) => (
                <button
                  key={wa.id}
                  type="button"
                  id={`add-wordart-${wa.id}`}
                  className="wordart-card"
                  disabled={isPageFull}
                  onClick={() => onAddWordArt(wa.id)}
                  style={{
                    background: wa.id === 'chalk-banner' ? '#2A211B' : 'var(--surface-elevated)',
                  }}
                >
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: wa.id === 'chalk-banner' ? '#EFE6D7' : 'var(--text-muted)',
                    }}
                  >
                    {wa.label}
                  </span>
                  <span
                    style={{
                      fontFamily: wa.fontFamily,
                      fontSize: 21,
                      fontWeight: 800,
                      color: wa.fillColor,
                      WebkitTextStroke: `1px ${wa.strokeColor}`,
                      letterSpacing: wa.id === 'comic-pop' ? '1px' : 0,
                    }}
                  >
                    {wa.sampleText}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* ================= FREEHAND DRAW TAB ================= */}
        {activeTab === 'draw' && (
          <>
            <div className="dock-header">
              <div className="dock-title-row">
                <h2>Freehand Draw</h2>
              </div>
            </div>
            <div className="dock-scroll">
              <button
                type="button"
                id="btn-toggle-draw-mode"
                className={`btn ${drawSettings.active ? 'btn-primary' : 'btn-secondary'}`}
                style={{ width: '100%', marginBottom: 14 }}
                disabled={isPageFull && !drawSettings.active}
                onClick={() =>
                  onDrawSettingsChange({ ...drawSettings, active: !drawSettings.active })
                }
              >
                <Brush size={16} />
                {drawSettings.active ? 'Drawing Mode ON (Click to Done)' : 'Start Freehand Drawing'}
              </button>

              <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--text-muted)', lineHeight: 1.45 }}>
                Drag directly on the canvas to sketch! Every stroke becomes a selectable item you
                can move, resize, rotate, and change its <strong>fill color</strong> anytime.
              </p>

              <div className="sticker-section-label">Brush Style</div>
              <div className="segmented" style={{ marginBottom: 12 }}>
                {(['marker', 'crayon', 'ink'] as const).map((style) => (
                  <button
                    key={style}
                    type="button"
                    className={drawSettings.brushStyle === style ? 'active' : ''}
                    onClick={() =>
                      onDrawSettingsChange({ ...drawSettings, brushStyle: style })
                    }
                  >
                    {style[0].toUpperCase() + style.slice(1)}
                  </button>
                ))}
              </div>

              <div className="sticker-section-label">Line (Stroke) Paint</div>
              <div style={{ marginBottom: 10 }}>
                <FillPaintPicker
                  idPrefix="dock-draw-stroke"
                  compact
                  value={drawSettings.strokePaint ?? { kind: 'solid', color: drawSettings.strokeColor }}
                  onChange={(next) =>
                    onDrawSettingsChange({
                      ...drawSettings,
                      strokePaint: next,
                      strokeColor: getOverrideFallbackHex(next, drawSettings.strokeColor),
                    })
                  }
                />
              </div>

              <div className="sticker-section-label">Brush Size</div>
              <div className="slider-row" style={{ marginBottom: 12 }}>
                <input
                  type="range"
                  min={2}
                  max={22}
                  value={drawSettings.strokeWidth}
                  onChange={(e) =>
                    onDrawSettingsChange({
                      ...drawSettings,
                      strokeWidth: Number(e.target.value),
                    })
                  }
                />
                <span className="slider-val">{drawSettings.strokeWidth}px</span>
              </div>

              <div className="sticker-section-label">Fill (Inside Drawn Shape)</div>
              <div style={{ marginBottom: 8 }}>
                <FillPaintPicker
                  idPrefix="dock-draw-fill"
                  compact
                  allowTransparent
                  isTransparent={drawSettings.fillColor === 'transparent'}
                  value={
                    drawSettings.fillPaint ?? {
                      kind: 'solid',
                      color:
                        drawSettings.fillColor === 'transparent'
                          ? '#FACC15'
                          : drawSettings.fillColor,
                    }
                  }
                  onSetTransparent={() =>
                    onDrawSettingsChange({
                      ...drawSettings,
                      fillColor: 'transparent',
                      fillPaint: undefined,
                    })
                  }
                  onChange={(next) =>
                    onDrawSettingsChange({
                      ...drawSettings,
                      fillPaint: next,
                      fillColor: getOverrideFallbackHex(next, '#FACC15'),
                      autoClose: true,
                    })
                  }
                />
              </div>

              <button
                type="button"
                id="dock-randomize-draw-colors"
                className="btn btn-sm btn-secondary"
                style={{ width: '100%', marginTop: 6 }}
                onClick={() => {
                  const strokePaint = pickRandomFillPaint(
                    drawSettings.strokePaint?.kind ?? 'solid',
                  );
                  const fillPaint =
                    drawSettings.fillColor !== 'transparent'
                      ? pickRandomFillPaint(drawSettings.fillPaint?.kind ?? 'pattern')
                      : undefined;
                  onDrawSettingsChange({
                    ...drawSettings,
                    strokePaint,
                    strokeColor: getOverrideFallbackHex(strokePaint, '#231F20'),
                    ...(fillPaint
                      ? {
                          fillPaint,
                          fillColor: getOverrideFallbackHex(fillPaint, '#FACC15'),
                          autoClose: true,
                        }
                      : {}),
                  });
                }}
              >
                <Dices size={13} />
                Randomize Brush &amp; Fill
              </button>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  marginTop: 10,
                }}
              >
                <input
                  type="checkbox"
                  checked={drawSettings.autoClose}
                  onChange={(e) =>
                    onDrawSettingsChange({ ...drawSettings, autoClose: e.target.checked })
                  }
                  style={{ accentColor: 'var(--primary)' }}
                />
                Auto-close stroke loop for filling
              </label>
            </div>
          </>
        )}

        {/* ================= UPLOADS TAB ================= */}
        {activeTab === 'uploads' && (
          <>
            <div className="dock-header">
              <div className="dock-title-row">
                <h2>My Uploads</h2>
                <span className="dock-count">{customAssets.length} saved</span>
              </div>
            </div>
            <div className="dock-scroll">
              <input
                ref={stickerUploadRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadAsset(f, 'sticker');
                  e.target.value = '';
                }}
              />
              <input
                ref={bgUploadRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                hidden
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadAsset(f, 'background');
                  e.target.value = '';
                }}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => stickerUploadRef.current?.click()}
                >
                  <Upload size={15} />
                  Upload Sticker Image
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => bgUploadRef.current?.click()}
                >
                  <ImageIcon size={15} />
                  Upload Background Photo
                </button>
              </div>

              {customAssets.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px 10px', color: 'var(--text-faint)', fontSize: 12.5, lineHeight: 1.5 }}>
                  Upload PNG, JPG, WebP, or SVG images from your computer. They stay saved locally
                  in your browser.
                </div>
              ) : (
                <div className="scene-grid">
                  {customAssets.map((asset) => (
                    <div key={asset.id} className="scene-tile" style={{ position: 'relative' }}>
                      <button
                        type="button"
                        style={{
                          all: 'unset',
                          display: 'block',
                          width: '100%',
                          cursor: 'pointer',
                        }}
                        disabled={asset.kind === 'sticker' && isPageFull}
                        onClick={() => {
                          if (asset.kind === 'sticker') {
                            onAddSticker({
                              id: asset.id,
                              name: asset.name,
                              src: asset.dataUrl,
                              isCustomUpload: true,
                            });
                          } else {
                            onSetBackground(
                              { type: 'image', imageDataUrl: asset.dataUrl },
                              comicLayout ? targetPanel : undefined,
                            );
                          }
                        }}
                      >
                        <div className="scene-thumb" style={{ display: 'grid', placeItems: 'center', padding: asset.kind === 'sticker' ? 6 : 0 }}>
                          <img
                            src={asset.dataUrl}
                            alt={asset.name}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: asset.kind === 'sticker' ? 'contain' : 'cover',
                            }}
                          />
                        </div>
                        <div className="scene-label">
                          {asset.kind === 'background' ? 'BG · ' : ''}
                          {asset.name}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomAsset(asset.id)}
                        aria-label={`Delete ${asset.name}`}
                        style={{
                          position: 'absolute',
                          top: 4,
                          right: 4,
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          border: 'none',
                          background: 'rgba(15,23,42,0.72)',
                          color: '#fff',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
