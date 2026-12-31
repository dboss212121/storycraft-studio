import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  LayoutGrid,
  Link2,
  Minus,
  Pencil,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  MAX_CHOICES_PER_PAGE,
  type ChoiceButtonStyle,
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
import { makeId } from '../services/exportService';
import { BACKGROUND_SCENE_MAP } from '../data/backgroundsCatalog';
import { getPageDisplayLabel } from './PageRenderer';

type MapFilter = 'all' | 'choices' | 'endings' | 'warnings';
type NubSide = 'top' | 'right' | 'bottom' | 'left';

const NUB_SIDES: NubSide[] = ['top', 'right', 'bottom', 'left'];
const CHOICE_STYLES: Array<{ id: ChoiceButtonStyle; label: string }> = [
  { id: 'primary', label: 'Primary' },
  { id: 'brave', label: 'Brave' },
  { id: 'danger', label: 'Danger' },
  { id: 'mystery', label: 'Mystery' },
];

interface ConnectingState {
  sourcePageId: string;
  side: NubSide;
  startClientX: number;
  startClientY: number;
  curX: number;
  curY: number;
  hoveredTargetId: string | null;
  clickArmed: boolean;
}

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

function getNubAnchor(pos: { x: number; y: number }, side: NubSide): { x: number; y: number } {
  if (side === 'top') return { x: pos.x + MAP_CARD_W / 2, y: pos.y };
  if (side === 'right') return { x: pos.x + MAP_CARD_W, y: pos.y + MAP_CARD_H / 2 };
  if (side === 'bottom') return { x: pos.x + MAP_CARD_W / 2, y: pos.y + MAP_CARD_H };
  return { x: pos.x, y: pos.y + MAP_CARD_H / 2 };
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

  // Interactive 4-edge nub connection state
  const [connectError, setConnectError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<ConnectingState | null>(null);
  const [pendingLink, setPendingLink] = useState<{
    sourcePageId: string;
    targetPageId: string;
  } | null>(null);
  const [choiceLabel, setChoiceLabel] = useState('');
  const [choiceStyle, setChoiceStyle] = useState<ChoiceButtonStyle>('primary');
  const [modalError, setModalError] = useState<string | null>(null);

  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const errorTimerRef = useRef<number | null>(null);

  const analysis = useMemo(() => analyzeCyoaGraph(pages), [pages]);
  const fallbackPositions = useMemo(() => computeAutoLayout(pages), [pages]);

  const showMapError = (msg: string) => {
    setConnectError(msg);
    if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
    errorTimerRef.current = window.setTimeout(() => {
      setConnectError((curr) => (curr === msg ? null : curr));
    }, 7000);
  };

  useEffect(() => {
    return () => {
      if (errorTimerRef.current) window.clearTimeout(errorTimerRef.current);
    };
  }, []);

  const getPos = (page: StoryPage): { x: number; y: number } => {
    if (dragging && dragging.pageId === page.id) {
      return { x: dragging.liveX, y: dragging.liveY };
    }
    return page.mapPos ?? fallbackPositions[page.id] ?? { x: 48, y: 48 };
  };

  const getTitleForId = (pageId: string): string => {
    const idx = pages.findIndex((p) => p.id === pageId);
    if (idx === -1) return 'Page';
    return getPageEffectiveTitle(pages, idx);
  };

  const validateConnectionStart = (source: StoryPage): string | null => {
    const title = getTitleForId(source.id);
    if (source.role === 'front-cover') {
      return 'Front Cover automatically starts on Page 1 and cannot have choice buttons. Start connections from a story page instead.';
    }
    if (source.role === 'back-cover') {
      return 'Back Cover cannot connect to other pages. Start connections from a story page instead.';
    }
    if (source.flowMode === 'ending') {
      return `"${title}" is marked as an Ending page, so it cannot branch further. Change its flow mode in Page Logic first.`;
    }
    if ((source.choices ?? []).length >= MAX_CHOICES_PER_PAGE) {
      return `"${title}" already has the maximum of ${MAX_CHOICES_PER_PAGE} choice buttons. Delete or edit an existing choice before adding another.`;
    }
    return null;
  };

  const validateConnectionTarget = (source: StoryPage, target: StoryPage): string | null => {
    const sourceTitle = getTitleForId(source.id);
    const targetTitle = getTitleForId(target.id);
    if (source.id === target.id) {
      return 'A page cannot connect directly to itself. Drag the connection to a different page.';
    }
    if (target.role === 'front-cover') {
      return 'Cannot connect a choice to the Front Cover. Connect to a story page (or use Play Again on an Ending page).';
    }
    if (target.role === 'back-cover') {
      return 'Cannot connect a choice directly to the Back Cover. Connect to a story page (readers can view the Back Cover from any Ending).';
    }
    if ((source.choices ?? []).some((c) => c.targetPageId === target.id)) {
      return `"${sourceTitle}" already has a choice button leading to "${targetTitle}". Edit that choice or connect to a different page.`;
    }
    if ((source.choices ?? []).length >= MAX_CHOICES_PER_PAGE) {
      return `"${sourceTitle}" already has the maximum of ${MAX_CHOICES_PER_PAGE} choice buttons. Delete or edit an existing choice before adding another.`;
    }
    return null;
  };

  const bounds = useMemo(() => {
    let maxX = 960;
    let maxY = 560;
    for (const p of pages) {
      const pos = p.mapPos ?? fallbackPositions[p.id] ?? { x: 48, y: 48 };
      maxX = Math.max(maxX, pos.x + MAP_CARD_W + 140);
      maxY = Math.max(maxY, pos.y + MAP_CARD_H + 160);
    }
    return { w: maxX, h: maxY };
  }, [pages, fallbackPositions]);

  // Keep refs for global pointer handlers during nub connection drag
  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const fallbackRef = useRef(fallbackPositions);
  fallbackRef.current = fallbackPositions;
  const connectingRef = useRef(connecting);
  connectingRef.current = connecting;

  const clientToCanvas = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left) / zoomRef.current,
      y: (clientY - rect.top) / zoomRef.current,
    };
  };

  const hitTestCard = (cx: number, cy: number): string | null => {
    const pad = 10;
    const list = pagesRef.current;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      const pos = p.mapPos ?? fallbackRef.current[p.id] ?? { x: 48, y: 48 };
      if (
        cx >= pos.x - pad &&
        cx <= pos.x + MAP_CARD_W + pad &&
        cy >= pos.y - pad &&
        cy <= pos.y + MAP_CARD_H + pad
      ) {
        return p.id;
      }
    }
    return null;
  };

  const attemptOpenConnectModal = (sourceId: string, targetId: string) => {
    const source = pagesRef.current.find((p) => p.id === sourceId);
    const target = pagesRef.current.find((p) => p.id === targetId);
    if (!source || !target) return;
    const err = validateConnectionTarget(source, target);
    if (err) {
      showMapError(err);
      return;
    }
    setConnectError(null);
    setPendingLink({ sourcePageId: source.id, targetPageId: target.id });
    setChoiceLabel('');
    setChoiceStyle('primary');
    setModalError(null);
  };

  // Global drag listeners while actively dragging a connection line
  useEffect(() => {
    if (!connecting || connecting.clickArmed) return;

    const onMove = (e: PointerEvent) => {
      const pt = clientToCanvas(e.clientX, e.clientY);
      const hit = hitTestCard(pt.x, pt.y);
      setConnecting((prev) =>
        prev
          ? { ...prev, curX: pt.x, curY: pt.y, hoveredTargetId: hit }
          : null,
      );
    };

    const onUp = (e: PointerEvent) => {
      const cur = connectingRef.current;
      if (!cur) return;
      const dist = Math.hypot(e.clientX - cur.startClientX, e.clientY - cur.startClientY);
      if (dist < 8) {
        // Short click/tap on nub → enter tap-to-connect mode for easy mobile/trackpad linking!
        setConnecting({ ...cur, clickArmed: true, hoveredTargetId: null });
        return;
      }
      const pt = clientToCanvas(e.clientX, e.clientY);
      const hit = hitTestCard(pt.x, pt.y);
      setConnecting(null);
      if (!hit) {
        showMapError('Connection canceled — drop the line directly onto another page card to link them.');
        return;
      }
      attemptOpenConnectModal(cur.sourcePageId, hit);
    };

    const onCancel = () => {
      setConnecting(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [Boolean(connecting && !connecting.clickArmed)]); // eslint-disable-line react-hooks/exhaustive-deps

  // Escape cancels armed connection or closes modal
  useEffect(() => {
    if (!connecting && !pendingLink) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConnecting(null);
        setPendingLink(null);
        setModalError(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [connecting, pendingLink]);

  const handlePointerDownNub = (
    e: React.PointerEvent<HTMLButtonElement>,
    page: StoryPage,
    side: NubSide,
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const err = validateConnectionStart(page);
    if (err) {
      showMapError(err);
      return;
    }
    setConnectError(null);
    const anchor = getNubAnchor(getPos(page), side);
    setConnecting({
      sourcePageId: page.id,
      side,
      startClientX: e.clientX,
      startClientY: e.clientY,
      curX: anchor.x,
      curY: anchor.y,
      hoveredTargetId: null,
      clickArmed: false,
    });
  };

  const handleConfirmConnect = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingLink) return;
    const source = pages.find((p) => p.id === pendingLink.sourcePageId);
    const target = pages.find((p) => p.id === pendingLink.targetPageId);
    if (!source || !target) {
      setModalError('One of the pages could not be found. Please try again.');
      return;
    }

    const trimmed = choiceLabel.trim();
    if (!trimmed) {
      setModalError('Please enter a button name so readers know what this choice does.');
      return;
    }

    const existing = source.choices ?? [];
    if (existing.length >= MAX_CHOICES_PER_PAGE) {
      setModalError(
        `This page already has the maximum of ${MAX_CHOICES_PER_PAGE} choice buttons.`,
      );
      return;
    }
    if (existing.some((c) => c.label.trim().toLowerCase() === trimmed.toLowerCase())) {
      setModalError(
        `This page already has a button named "${trimmed}". Enter a unique button label.`,
      );
      return;
    }
    if (existing.some((c) => c.targetPageId === target.id)) {
      setModalError('This page already has a choice leading to that destination.');
      return;
    }

    onUpdatePage(
      source.id,
      {
        flowMode: 'choices',
        choices: [
          ...existing,
          {
            id: makeId('ch'),
            label: trimmed,
            targetPageId: target.id,
            style: choiceStyle,
          },
        ],
      },
      true,
    );
    setPendingLink(null);
    setChoiceLabel('');
    setModalError(null);
    setConnectError(null);
  };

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
    if (connecting?.clickArmed) {
      e.stopPropagation();
      const srcId = connecting.sourcePageId;
      setConnecting(null);
      attemptOpenConnectModal(srcId, page.id);
      return;
    }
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

  const connectingSource = connecting
    ? pages.find((p) => p.id === connecting.sourcePageId) ?? null
    : null;
  const pendingSource = pendingLink
    ? pages.find((p) => p.id === pendingLink.sourcePageId) ?? null
    : null;
  const pendingTarget = pendingLink
    ? pages.find((p) => p.id === pendingLink.targetPageId) ?? null
    : null;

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

      {/* Validation Error Banner */}
      {connectError && (
        <div id="map-error-banner" className="map-status-banner is-error" role="alert">
          <AlertTriangle size={15} />
          <span>{connectError}</span>
          <button
            type="button"
            className="btn btn-sm btn-icon btn-ghost"
            style={{ marginLeft: 'auto', width: 24, height: 24 }}
            onClick={() => setConnectError(null)}
            aria-label="Dismiss error"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Armed Tap-to-Connect Banner */}
      {connecting?.clickArmed && connectingSource && (
        <div id="map-armed-banner" className="map-status-banner is-armed" role="status">
          <Link2 size={15} />
          <span>
            Tap any destination page card to add a choice button from{' '}
            <strong>{getTitleForId(connectingSource.id)}</strong>.
          </span>
          <button
            type="button"
            className="btn btn-sm"
            style={{ marginLeft: 'auto', height: 24 }}
            onClick={() => setConnecting(null)}
          >
            Cancel
          </button>
        </div>
      )}

      <div className="story-map-viewport" ref={viewportRef}>
        <div
          className="story-map-stage"
          style={{
            width: bounds.w * zoom,
            height: bounds.h * zoom,
          }}
        >
          <div
            ref={canvasRef}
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

              {/* Live Draft Connection Line while dragging from a nub */}
              {connecting && !connecting.clickArmed && connectingSource && (() => {
                const start = getNubAnchor(getPos(connectingSource), connecting.side);
                const hoveredPage = connecting.hoveredTargetId
                  ? pages.find((p) => p.id === connecting.hoveredTargetId) ?? null
                  : null;
                const end = hoveredPage
                  ? {
                      x: getPos(hoveredPage).x + MAP_CARD_W / 2,
                      y: getPos(hoveredPage).y + MAP_CARD_H / 2,
                    }
                  : { x: connecting.curX, y: connecting.curY };
                const invalid = hoveredPage
                  ? Boolean(validateConnectionTarget(connectingSource, hoveredPage))
                  : false;
                const stroke = invalid ? 'var(--danger)' : 'var(--primary)';
                return (
                  <path
                    id="map-draft-connection"
                    d={`M ${start.x} ${start.y} Q ${(start.x + end.x) / 2} ${start.y - 24}, ${end.x} ${end.y}`}
                    fill="none"
                    stroke={stroke}
                    strokeWidth={3}
                    strokeDasharray="7 5"
                  />
                );
              })()}
            </svg>

            {/* Draggable Page Cards with 4 Interactive Edge Connection Nubs */}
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
              const nubDisabled = Boolean(validateConnectionStart(page));
              const isHoveredTarget = connecting?.hoveredTargetId === page.id;
              const hoverInvalid =
                isHoveredTarget && connectingSource
                  ? Boolean(validateConnectionTarget(connectingSource, page))
                  : false;

              return (
                <div
                  key={page.id}
                  id={`map-card-${idx}`}
                  className={[
                    'map-page-card',
                    accentClass,
                    isSelected ? 'active' : '',
                    isWarn ? 'has-warning' : '',
                    !isVisible ? 'dimmed' : '',
                    isHoveredTarget && !hoverInvalid ? 'is-connect-target' : '',
                    isHoveredTarget && hoverInvalid ? 'is-connect-invalid' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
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
                  {/* 4 Interactive Edge Connection Nubs */}
                  {NUB_SIDES.map((side) => (
                    <button
                      key={side}
                      type="button"
                      id={`map-nub-${idx}-${side}`}
                      data-nub={side}
                      className={`map-nub map-nub-${side} ${nubDisabled ? 'is-disabled' : ''}`}
                      title={
                        nubDisabled
                          ? validateConnectionStart(page) ?? 'Cannot connect from this page'
                          : 'Drag (or tap) to connect a choice button to another page'
                      }
                      aria-label={`Connect from ${getPageEffectiveTitle(pages, idx)} (${side} edge)`}
                      onPointerDown={(e) => handlePointerDownNub(e, page, side)}
                    />
                  ))}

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

      {/* Choice Button Popup Modal when connecting two pages via a nub */}
      {pendingLink && pendingSource && pendingTarget && (
        <div
          id="map-connect-modal"
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="map-connect-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setPendingLink(null);
              setModalError(null);
            }
          }}
        >
          <div className="modal-card" style={{ maxWidth: 420 }}>
            <div className="modal-header" style={{ marginBottom: 10 }}>
              <h2 id="map-connect-title">Create Choice Button</h2>
              <button
                type="button"
                className="btn btn-icon btn-sm btn-ghost"
                aria-label="Close"
                onClick={() => {
                  setPendingLink(null);
                  setModalError(null);
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="map-connect-route">
              <strong>{getTitleForId(pendingSource.id)}</strong>
              <span>→</span>
              <strong>{getTitleForId(pendingTarget.id)}</strong>
            </div>

            {pendingSource.flowMode !== 'choices' && (
              <p className="logic-helper-text" style={{ marginTop: 4, marginBottom: 10 }}>
                This will switch &ldquo;{getTitleForId(pendingSource.id)}&rdquo; to{' '}
                <strong>Choices</strong> mode ({(pendingSource.choices ?? []).length + 1} /{' '}
                {MAX_CHOICES_PER_PAGE} buttons).
              </p>
            )}

            <form onSubmit={handleConfirmConnect}>
              <div className="field" style={{ marginBottom: 10 }}>
                <label htmlFor="map-connect-label">Button Name (required)</label>
                <input
                  id="map-connect-label"
                  type="text"
                  className="input"
                  value={choiceLabel}
                  onChange={(e) => {
                    setChoiceLabel(e.target.value);
                    if (modalError) setModalError(null);
                  }}
                  placeholder="e.g., Open the secret door..."
                  autoFocus
                />
              </div>

              <div className="field" style={{ marginBottom: 10 }}>
                <label>Button Mood</label>
                <div className="map-connect-mood-row">
                  {CHOICE_STYLES.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={`chip ${choiceStyle === opt.id ? 'active' : ''}`}
                      onClick={() => setChoiceStyle(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {modalError && (
                <div id="map-connect-error" className="map-modal-error" role="alert">
                  <AlertTriangle size={14} />
                  <span>{modalError}</span>
                </div>
              )}

              <div className="modal-footer" style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    setPendingLink(null);
                    setModalError(null);
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  id="btn-confirm-map-connect"
                  className="btn btn-primary"
                >
                  <Link2 size={14} />
                  Create Button
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
