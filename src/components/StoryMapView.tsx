import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  LayoutGrid,
  Minus,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import {
  MAX_CHOICES_PER_PAGE,
  type StoryBook,
  type StoryPage,
} from '../types/storybook';
import {
  ENDING_META,
  MAP_CARD_H,
  MAP_CARD_W,
  analyzeCyoaGraph,
  computeAutoLayout,
  getMaxPagesForBook,
  getPageEffectiveTitle,
  getPageLabelWithTitle,
} from '../services/cyoaGraph';
import { BACKGROUND_SCENE_MAP } from '../data/backgroundsCatalog';
import { getPageDisplayLabel } from './PageRenderer';

type MapFilter = 'all' | 'choices' | 'endings' | 'warnings';

interface StoryMapViewProps {
  book: StoryBook;
  activePageId: string;
  onSelectAndEditPage: (pageId: string) => void;
  onUpdatePage: (pageId: string, patch: Partial<StoryPage>, commitHistory?: boolean) => void;
  onBatchUpdatePositions: (positions: Record<string, { x: number; y: number }>) => void;
  onCreateLinkedPage: (
    sourcePageId: string,
    choiceId?: string,
    suggestedTitle?: string,
  ) => string | null;
  onAddStandalonePage: () => void;
}

function getCardSwatch(page: StoryPage): string {
  if (page.background.type === 'solid') return page.background.color || '#F5EDE0';
  if (page.background.type === 'gradient') {
    return `linear-gradient(135deg, ${page.background.gradientFrom || '#F5D0FE'}, ${page.background.gradientTo || '#BAE6FD'})`;
  }
  if (page.background.type === 'scene') {
    const scene = BACKGROUND_SCENE_MAP[page.background.sceneId || 'warm-paper'];
    if (scene?.previewBg) return scene.previewBg;
  }
  return 'linear-gradient(135deg, #EADBC8, #D6C3AC)';
}

export function StoryMapView({
  book,
  activePageId,
  onSelectAndEditPage,
  onUpdatePage,
  onBatchUpdatePositions,
  onCreateLinkedPage,
  onAddStandalonePage,
}: StoryMapViewProps) {
  const pages = book.pages;
  const maxPages = getMaxPagesForBook(book);
  const canAdd = pages.length < maxPages;

  const [filter, setFilter] = useState<MapFilter>('all');
  const [search, setSearch] = useState('');
  const [zoom, setZoom] = useState(0.9);
  const [dragging, setDragging] = useState<{
    pageId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    liveX: number;
    liveY: number;
  } | null>(null);

  const viewportRef = useRef<HTMLDivElement>(null);

  const analysis = useMemo(() => analyzeCyoaGraph(pages), [pages]);
  const fallbackPositions = useMemo(() => computeAutoLayout(pages), [pages]);

  const getPos = (page: StoryPage): { x: number; y: number } => {
    if (dragging && dragging.pageId === page.id) {
      return { x: dragging.liveX, y: dragging.liveY };
    }
    return page.mapPos ?? fallbackPositions[page.id] ?? { x: 48, y: 48 };
  };

  const bounds = useMemo(() => {
    let maxX = 960;
    let maxY = 560;
    for (const p of pages) {
      const pos = p.mapPos ?? fallbackPositions[p.id] ?? { x: 48, y: 48 };
      maxX = Math.max(maxX, pos.x + MAP_CARD_W + 120);
      maxY = Math.max(maxY, pos.y + MAP_CARD_H + 140);
    }
    return { w: maxX, h: maxY };
  }, [pages, fallbackPositions]);

  const query = search.trim().toLowerCase();

  const matchesFilter = (p: StoryPage, idx: number): boolean => {
    const isWarn =
      analysis.orphanPageIds.has(p.id) || analysis.brokenChoicePageIds.has(p.id);
    if (filter === 'choices' && p.flowMode !== 'choices') return false;
    if (filter === 'endings' && p.flowMode !== 'ending') return false;
    if (filter === 'warnings' && !isWarn) return false;
    if (query) {
      const hay = `${getPageDisplayLabel(pages, idx)} ${p.pageTitle ?? ''} ${p.narration}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  };

  const handleTidyMap = () => {
    const positions = computeAutoLayout(pages);
    onBatchUpdatePositions(positions);
  };

  const handleFitView = () => {
    const el = viewportRef.current;
    if (!el) return;
    const zx = (el.clientWidth - 40) / bounds.w;
    const zy = (el.clientHeight - 40) / bounds.h;
    const next = Math.max(0.35, Math.min(1.15, Math.min(zx, zy)));
    setZoom(Number(next.toFixed(2)));
  };

  const handlePointerDownCard = (
    e: React.PointerEvent<HTMLDivElement>,
    page: StoryPage,
  ) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, select, input, a')) return;
    const pos = getPos(page);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging({
      pageId: page.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      liveX: pos.x,
      liveY: pos.y,
    });
  };

  const handlePointerMoveCard = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const dx = (e.clientX - dragging.startClientX) / zoom;
    const dy = (e.clientY - dragging.startClientY) / zoom;
    setDragging((prev) =>
      prev
        ? {
            ...prev,
            liveX: Math.max(12, Math.round(prev.origX + dx)),
            liveY: Math.max(12, Math.round(prev.origY + dy)),
          }
        : null,
    );
  };

  const handlePointerUpCard = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if capture already released
    }
    const moved =
      Math.abs(dragging.liveX - dragging.origX) > 2 ||
      Math.abs(dragging.liveY - dragging.origY) > 2;
    if (moved) {
      onUpdatePage(
        dragging.pageId,
        { mapPos: { x: dragging.liveX, y: dragging.liveY } },
        true,
      );
    }
    setDragging(null);
  };

  const warningCount = new Set([
    ...analysis.orphanPageIds,
    ...analysis.brokenChoicePageIds,
  ]).size;

  return (
    <div className="story-map-view">
      <div className="story-map-toolbar">
        <div className="story-map-filters">
          {(
            [
              { id: 'all', label: `All (${pages.length})` },
              {
                id: 'choices',
                label: `Choices (${pages.filter((p) => p.flowMode === 'choices').length})`,
              },
              {
                id: 'endings',
                label: `Endings (${analysis.endingPageIds.length})`,
              },
              { id: 'warnings', label: `Warnings (${warningCount})` },
            ] as Array<{ id: MapFilter; label: string }>
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              id={`map-filter-${f.id}`}
              className={`map-filter-pill ${filter === f.id ? 'active' : ''} ${f.id === 'warnings' && warningCount > 0 ? 'has-warn' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="story-map-search">
          <Search size={13} />
          <input
            type="text"
            className="input input-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find page..."
            aria-label="Filter story map pages"
          />
        </div>

        <div className="story-map-actions">
          <button
            type="button"
            id="btn-tidy-map"
            className="btn btn-sm"
            onClick={handleTidyMap}
            title="Auto-arrange branching map into clean columns"
          >
            <LayoutGrid size={14} />
            Tidy Map
          </button>
          <button
            type="button"
            id="btn-map-add-page"
            className="btn btn-sm btn-primary"
            disabled={!canAdd}
            onClick={onAddStandalonePage}
            title={canAdd ? 'Add new story page' : `Max ${maxPages} pages reached`}
          >
            <Plus size={14} />
            Add Page
          </button>
          <div className="map-zoom-controls">
            <button
              type="button"
              className="btn btn-sm btn-icon"
              onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out map"
            >
              <Minus size={13} />
            </button>
            <span className="map-zoom-readout">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className="btn btn-sm btn-icon"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in map"
            >
              <Plus size={13} />
            </button>
            <button type="button" className="btn btn-sm" onClick={handleFitView}>
              Fit
            </button>
          </div>
        </div>
      </div>

      <div className="story-map-viewport" ref={viewportRef}>
        <div
          className="story-map-stage"
          style={{
            width: bounds.w * zoom,
            height: bounds.h * zoom,
          }}
        >
          <div
            className="story-map-canvas"
            style={{
              width: bounds.w,
              height: bounds.h,
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
            }}
          >
            {/* SVG Edges Layer */}
            <svg
              className="story-map-edges"
              width={bounds.w}
              height={bounds.h}
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="cyoa-arrow-primary"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--primary)" />
                </marker>
                <marker
                  id="cyoa-arrow-loop"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
                </marker>
                <marker
                  id="cyoa-arrow-muted"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--text-faint)" />
                </marker>
              </defs>

              {analysis.edges.map((edge, idx) => {
                const fromPage = pages.find((p) => p.id === edge.fromId);
                const toPage = pages.find((p) => p.id === edge.toId);
                if (!fromPage || !toPage) return null;
                const from = getPos(fromPage);
                const to = getPos(toPage);
                const isBack = Boolean(edge.isBackEdge) || to.x <= from.x + 20;

                let d = '';
                let labelX = 0;
                let labelY = 0;

                if (isBack) {
                  const sx = from.x + MAP_CARD_W / 2;
                  const sy = from.y;
                  const ex = to.x + MAP_CARD_W / 2;
                  const ey = to.y;
                  const lift = 68 + (idx % 3) * 20;
                  const topY = Math.min(sy, ey) - lift;
                  d = `M ${sx} ${sy} C ${sx} ${topY}, ${ex} ${topY}, ${ex} ${ey - 2}`;
                  labelX = (sx + ex) / 2;
                  labelY = topY + 14;
                } else {
                  const sx = from.x + MAP_CARD_W;
                  const sy = from.y + MAP_CARD_H / 2;
                  const ex = to.x;
                  const ey = to.y + MAP_CARD_H / 2;
                  const cOffset = Math.max(48, Math.abs(ex - sx) * 0.42);
                  d = `M ${sx} ${sy} C ${sx + cOffset} ${sy}, ${ex - cOffset} ${ey}, ${ex - 2} ${ey}`;
                  labelX = (sx + ex) / 2;
                  labelY = (sy + ey) / 2 - 8;
                }

                const strokeColor = isBack
                  ? '#D97706'
                  : edge.kind === 'choice'
                    ? 'var(--primary)'
                    : 'var(--text-faint)';
                const marker = isBack
                  ? 'url(#cyoa-arrow-loop)'
                  : edge.kind === 'choice'
                    ? 'url(#cyoa-arrow-primary)'
                    : 'url(#cyoa-arrow-muted)';

                return (
                  <g key={`${edge.fromId}-${edge.toId}-${edge.choiceId ?? idx}`}>
                    <path
                      d={d}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={edge.kind === 'choice' ? 2.4 : 1.9}
                      strokeDasharray={isBack ? '6 5' : undefined}
                      markerEnd={marker}
                      opacity={0.86}
                    />
                    {edge.label && (
                      <g transform={`translate(${labelX}, ${labelY})`}>
                        <rect
                          x={-Math.min(72, Math.max(24, edge.label.length * 3.3 + 8))}
                          y={-10}
                          width={Math.min(144, Math.max(48, edge.label.length * 6.6 + 16))}
                          height={20}
                          rx={10}
                          fill="var(--surface)"
                          stroke={strokeColor}
                          strokeWidth={1.2}
                        />
                        <text
                          x={0}
                          y={3.5}
                          textAnchor="middle"
                          fontSize={10}
                          fontWeight={700}
                          fill="var(--text)"
                        >
                          {edge.label.length > 20 ? `${edge.label.slice(0, 19)}…` : edge.label}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Draggable Page Cards */}
            {pages.map((page, idx) => {
              const pos = getPos(page);
              const isSelected = page.id === activePageId;
              const isOrphan = analysis.orphanPageIds.has(page.id);
              const isBroken = analysis.brokenChoicePageIds.has(page.id);
              const isWarn = isOrphan || isBroken;
              const isVisible = matchesFilter(page, idx);
              const flow = page.flowMode ?? 'continue';
              const endingMeta =
                flow === 'ending' ? ENDING_META[page.endingType ?? 'good'] : null;
              const accentClass =
                page.role === 'front-cover'
                  ? 'accent-start'
                  : page.role === 'back-cover'
                    ? 'accent-back'
                    : flow === 'ending'
                      ? 'accent-ending'
                      : flow === 'choices'
                        ? 'accent-choices'
                        : 'accent-continue';
              const choices = page.choices ?? [];
              const canBranch =
                page.role === 'story' &&
                choices.length < MAX_CHOICES_PER_PAGE &&
                canAdd;
              const targets = pages.filter(
                (t) => t.id !== page.id && t.role !== 'front-cover',
              );

              return (
                <div
                  key={page.id}
                  id={`map-card-${idx}`}
                  className={`map-page-card ${accentClass} ${isSelected ? 'active' : ''} ${isWarn ? 'has-warning' : ''} ${!isVisible ? 'dimmed' : ''}`}
                  style={{
                    left: pos.x,
                    top: pos.y,
                    width: MAP_CARD_W,
                    minHeight: MAP_CARD_H,
                  }}
                  onPointerDown={(e) => handlePointerDownCard(e, page)}
                  onPointerMove={handlePointerMoveCard}
                  onPointerUp={handlePointerUpCard}
                >
                  <div
                    className="map-card-swatch"
                    style={{ background: getCardSwatch(page) }}
                  >
                    <span className="map-card-num">
                      {getPageDisplayLabel(pages, idx, { short: true })}
                    </span>
                    <span className="map-card-badge">
                      {page.role === 'front-cover'
                        ? 'START'
                        : page.role === 'back-cover'
                          ? 'BACK'
                          : endingMeta
                            ? `${endingMeta.emoji} END`
                            : flow === 'choices'
                              ? `${choices.length} CH`
                              : 'CONT'}
                    </span>
                  </div>

                  <div className="map-card-body">
                    <div className="map-card-title" title={getPageEffectiveTitle(pages, idx)}>
                      {getPageEffectiveTitle(pages, idx)}
                    </div>
                    {isWarn && (
                      <div className="map-card-warn">
                        <AlertTriangle size={11} />
                        {isOrphan ? 'Unreachable' : 'Needs target'}
                      </div>
                    )}
                    <div className="map-card-actions">
                      <button
                        type="button"
                        className="btn btn-sm"
                        onClick={() => onSelectAndEditPage(page.id)}
                      >
                        <Pencil size={11} /> Edit
                      </button>
                      {page.role === 'story' && flow !== 'ending' && (
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={!canBranch}
                          title={
                            canBranch
                              ? 'Add a branching choice to a new page'
                              : !canAdd
                                ? 'Page limit reached'
                                : 'Max 4 choices'
                          }
                          onClick={() => {
                            if (flow !== 'choices') {
                              onUpdatePage(page.id, { flowMode: 'choices' }, false);
                            }
                            onCreateLinkedPage(page.id, undefined, undefined);
                          }}
                        >
                          <Plus size={11} /> Branch
                        </button>
                      )}
                    </div>
                    {page.role === 'story' && flow === 'continue' && (
                      <select
                        className="select select-sm map-quick-link"
                        value={page.nextPageId ?? ''}
                        aria-label={`Link ${getPageEffectiveTitle(pages, idx)} to page`}
                        onChange={(e) =>
                          onUpdatePage(
                            page.id,
                            { nextPageId: e.target.value ? e.target.value : undefined },
                            true,
                          )
                        }
                      >
                        <option value="">Next: Auto</option>
                        {targets.map((t) => (
                          <option key={t.id} value={t.id}>
                            → {getPageLabelWithTitle(pages, t.id)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
