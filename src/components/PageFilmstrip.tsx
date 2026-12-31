import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Copy,
  ListOrdered,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { MAX_PAGES, type BookType, type StoryPage } from '../types/storybook';
import { ENDING_META } from '../services/cyoaGraph';
import { PageRenderer, getPageDisplayLabel } from './PageRenderer';

interface PageFilmstripProps {
  pages: StoryPage[];
  bookType: BookType;
  activePageId: string;
  maxPages?: number;
  isCyoa?: boolean;
  isMobilePanel?: boolean;
  orphanPageIds?: Set<string>;
  brokenChoicePageIds?: Set<string>;
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onAddCover?: (role: 'front-cover' | 'back-cover') => void;
  onDuplicatePage: () => void;
  onDeletePage: () => void;
  onMovePage: (dir: -1 | 1) => void;
  onSwapPages?: (pageIdA: string, pageIdB: string) => void;
  onMovePageToSlot?: (sourcePageId: string, targetPageId: string) => void;
  onInsertBeforeAndBump?: (beforePageId?: string) => void;
}

export function PageFilmstrip({
  pages,
  bookType,
  activePageId,
  maxPages = MAX_PAGES,
  isCyoa = false,
  isMobilePanel = false,
  orphanPageIds,
  brokenChoicePageIds,
  onSelectPage,
  onAddPage,
  onAddCover,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
  onSwapPages,
  onMovePageToSlot,
  onInsertBeforeAndBump,
}: PageFilmstripProps) {
  const [filterQuery, setFilterQuery] = useState('');
  const [showDesktopManage, setShowDesktopManage] = useState(false);

  const activeIdx = Math.max(0, pages.findIndex((p) => p.id === activePageId));
  const activePage = pages[activeIdx];
  const isCover = activePage?.role !== 'story';
  const hasFrontCover = pages[0]?.role === 'front-cover';
  const hasBackCover = pages[pages.length - 1]?.role === 'back-cover';
  const minStoryIdx = hasFrontCover ? 1 : 0;
  const maxStoryIdx = hasBackCover ? pages.length - 2 : pages.length - 1;
  const canAdd = pages.length < maxPages;
  const canMoveLeft = !isCover && activeIdx > minStoryIdx;
  const canMoveRight = !isCover && activeIdx < maxStoryIdx;
  const canDelete = pages.length > 1;
  const activeLabel = getPageDisplayLabel(pages, activeIdx);
  const useLightweight = pages.length > 20;
  const q = filterQuery.trim().toLowerCase();

  const otherStoryPages = pages
    .map((p, idx) => ({ page: p, idx }))
    .filter(({ page }) => page.role === 'story' && page.id !== activePage?.id);

  const [targetPageId, setTargetPageId] = useState<string>(
    otherStoryPages[0]?.page.id ?? '',
  );

  useEffect(() => {
    if (!otherStoryPages.some((o) => o.page.id === targetPageId)) {
      setTargetPageId(otherStoryPages[0]?.page.id ?? '');
    }
  }, [activePageId, pages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const effectiveTargetId = otherStoryPages.some((o) => o.page.id === targetPageId)
    ? targetPageId
    : (otherStoryPages[0]?.page.id ?? '');

  const formatOptionLabel = (p: StoryPage, idx: number) => {
    const base = getPageDisplayLabel(pages, idx, { short: true });
    const title = p.pageTitle?.trim();
    return title ? `${base}: ${title}` : base;
  };

  const renderPageManager = (isPopover = false) => (
    <div
      id={isPopover ? 'desktop-reorder-popover' : 'mobile-page-manager'}
      className={`page-manager-card ${isPopover ? 'is-popover' : ''}`}
    >
      <div className="page-manager-head">
        <div className="page-manager-head-title">
          <strong>{activeLabel}</strong>
          {activePage?.pageTitle?.trim() && (
            <span className="page-manager-subtitle">{activePage.pageTitle.trim()}</span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span className="page-manager-count">
            {pages.length} / {maxPages} pages
          </span>
          {isPopover && (
            <button
              type="button"
              className="btn btn-sm btn-icon btn-ghost"
              style={{ width: 24, height: 24 }}
              aria-label="Close page manager"
              onClick={() => setShowDesktopManage(false)}
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Quick Actions Row with Clear Labels */}
      <div className="page-manager-actions">
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => onMovePage(-1)}
          disabled={!canMoveLeft}
          title="Move page earlier"
        >
          <ArrowLeft size={13} />
          Earlier
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => onMovePage(1)}
          disabled={!canMoveRight}
          title="Move page later"
        >
          Later
          <ArrowRight size={13} />
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={onDuplicatePage}
          disabled={!canAdd || isCover}
          title="Duplicate this story page"
        >
          <Copy size={13} />
          Duplicate
        </button>
        <button
          type="button"
          id="btn-delete-page-panel"
          className="btn btn-sm btn-danger"
          onClick={onDeletePage}
          disabled={!canDelete}
          title={canDelete ? `Delete ${activeLabel}` : 'Cannot delete the only page'}
        >
          <Trash2 size={13} />
          Delete Page
        </button>
      </div>

      {/* Swap Places / Move & Bump / Insert & Bump All Forward */}
      <div className="page-manager-reorder">
        {!isCover && otherStoryPages.length > 0 ? (
          <>
            <label className="page-manager-label" htmlFor="pages-target-select">
              <ListOrdered size={12} />
              Reorder {isCyoa ? '(preserves branch links)' : 'story pages'}
            </label>
            <div className="page-manager-reorder-row">
              <select
                id="pages-target-select"
                className="select select-sm"
                value={effectiveTargetId}
                onChange={(e) => setTargetPageId(e.target.value)}
                aria-label="Target page to swap or move to"
              >
                {otherStoryPages.map(({ page: target, idx }) => (
                  <option key={target.id} value={target.id}>
                    {formatOptionLabel(target, idx)}
                  </option>
                ))}
              </select>
            </div>
            <div className="page-manager-swap-row">
              <button
                type="button"
                id="btn-swap-pages"
                className="btn btn-sm"
                disabled={!onSwapPages || !effectiveTargetId}
                onClick={() => {
                  if (activePage && effectiveTargetId) {
                    onSwapPages?.(activePage.id, effectiveTargetId);
                  }
                }}
              >
                <ArrowLeftRight size={13} />
                Swap Places
              </button>
              <button
                type="button"
                id="btn-bump-move-page"
                className="btn btn-sm"
                disabled={!onMovePageToSlot || !effectiveTargetId}
                onClick={() => {
                  if (activePage && effectiveTargetId) {
                    onMovePageToSlot?.(activePage.id, effectiveTargetId);
                  }
                }}
              >
                <ArrowRight size={13} />
                Move Here &amp; Bump
              </button>
            </div>
          </>
        ) : isCover ? (
          <p className="page-manager-helper">
            Covers stay at the Front &amp; Back of the book (you can delete or restore them anytime).
          </p>
        ) : (
          <p className="page-manager-helper">
            Add another story page to swap or reorder pages.
          </p>
        )}

        {onInsertBeforeAndBump && (
          <button
            type="button"
            id="btn-bump-all-forward"
            className="btn btn-sm btn-secondary"
            style={{ width: '100%' }}
            disabled={!canAdd}
            onClick={() => onInsertBeforeAndBump(isCover ? undefined : activePage?.id)}
          >
            <Plus size={13} />
            {isCover
              ? 'Insert Blank at Page 1 & Bump All Forward'
              : 'Insert Blank Before This & Bump Forward'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <footer
      className={`filmstrip ${isMobilePanel ? 'is-mobile-panel' : ''}`}
      aria-label="Book pages filmstrip"
    >
      <div className="filmstrip-strip-row">
        {isCyoa && pages.length > 10 && (
          <div className="filmstrip-filter-wrap">
            <Search size={12} />
            <input
              type="text"
              className="filmstrip-filter-input"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Filter pages…"
              aria-label="Filter pages"
            />
          </div>
        )}

        <div className="filmstrip-pages">
          {pages.map((page, idx) => {
            const isActive = page.id === activePageId;
            const shortLabel = getPageDisplayLabel(pages, idx, { short: true });
            const customTitle = page.pageTitle?.trim();
            const label = customTitle ? `${shortLabel}` : shortLabel;
            if (q) {
              const hay = `${shortLabel} ${customTitle ?? ''} ${page.narration}`.toLowerCase();
              if (!hay.includes(q)) return null;
            }
            const isWarn = Boolean(
              isCyoa && (orphanPageIds?.has(page.id) || brokenChoicePageIds?.has(page.id)),
            );
            const isNearActive =
              !useLightweight ||
              Math.abs(idx - activeIdx) <= 4 ||
              idx === 0 ||
              idx === pages.length - 1;
            const flowBadge = isCyoa
              ? page.flowMode === 'ending'
                ? ENDING_META[page.endingType ?? 'good'].emoji
                : page.flowMode === 'choices'
                  ? `${(page.choices ?? []).length}⚡`
                  : ''
              : '';

            return (
              <button
                key={page.id}
                type="button"
                id={`filmstrip-page-${idx}`}
                className={`page-thumb-card ${isActive ? 'active' : ''} ${isWarn ? 'has-warning' : ''}`}
                onClick={() => onSelectPage(page.id)}
                title={customTitle ? `${shortLabel}: ${customTitle}` : shortLabel}
              >
                <div className="page-thumb-art">
                  {isNearActive ? (
                    <PageRenderer page={page} bookType={bookType} mode="thumbnail" />
                  ) : (
                    <div className="page-thumb-lite">
                      <span>{shortLabel}</span>
                      {customTitle && <small>{customTitle.slice(0, 14)}</small>}
                    </div>
                  )}
                  {flowBadge && <span className="page-thumb-flow-badge">{flowBadge}</span>}
                  {isWarn && (
                    <span
                      className="page-thumb-warn-badge"
                      title="Unreachable or missing choice target"
                    >
                      <AlertTriangle size={9} />
                    </span>
                  )}
                </div>
                <span className="page-thumb-label">{label}</span>
              </button>
            );
          })}

          <button
            type="button"
            id="btn-add-page"
            className="add-page-btn"
            onClick={onAddPage}
            disabled={!canAdd}
            title={canAdd ? 'Add a new story page' : `Maximum ${maxPages} pages reached`}
          >
            <Plus size={18} />
            <span>{canAdd ? 'Add Page' : `${maxPages}/${maxPages} Max`}</span>
          </button>

          {onAddCover && canAdd && !hasFrontCover && (
            <button
              type="button"
              id="btn-add-front-cover"
              className="add-page-btn add-cover-btn"
              onClick={() => onAddCover('front-cover')}
              title="Restore front cover"
            >
              <Plus size={15} />
              <span>+ Cover</span>
            </button>
          )}

          {onAddCover && canAdd && !hasBackCover && (
            <button
              type="button"
              id="btn-add-back-cover"
              className="add-page-btn add-cover-btn"
              onClick={() => onAddCover('back-cover')}
              title="Restore back cover"
            >
              <Plus size={15} />
              <span>+ Back</span>
            </button>
          )}
        </div>

        {!isMobilePanel && (
          <div className="filmstrip-controls">
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                color: 'var(--text-faint)',
                textAlign: 'center',
              }}
            >
              {pages.length} / {maxPages} pages
            </span>
            <div className="filmstrip-controls-row">
              <button
                type="button"
                className="btn btn-sm btn-icon"
                onClick={() => onMovePage(-1)}
                disabled={!canMoveLeft}
                title="Move page earlier"
                aria-label="Move page earlier"
              >
                <ArrowLeft size={13} />
              </button>
              <button
                type="button"
                className="btn btn-sm btn-icon"
                onClick={() => onMovePage(1)}
                disabled={!canMoveRight}
                title="Move page later"
                aria-label="Move page later"
              >
                <ArrowRight size={13} />
              </button>
              <button
                type="button"
                className="btn btn-sm btn-icon"
                onClick={onDuplicatePage}
                disabled={!canAdd || isCover}
                title="Duplicate story page"
                aria-label="Duplicate story page"
              >
                <Copy size={13} />
              </button>
              <button
                type="button"
                id="btn-delete-page"
                className="btn btn-sm btn-icon btn-danger"
                onClick={onDeletePage}
                disabled={!canDelete}
                title={canDelete ? `Delete ${activeLabel}` : 'Cannot delete the only page'}
                aria-label={`Delete ${activeLabel}`}
              >
                <Trash2 size={13} />
              </button>
            </div>
            <button
              type="button"
              id="btn-desktop-reorder-pages"
              className={`btn btn-sm ${showDesktopManage ? 'btn-primary' : ''}`}
              style={{ height: 24, fontSize: 10.5, padding: '0 8px' }}
              onClick={() => setShowDesktopManage((v) => !v)}
              title="Swap, bump forward, or delete pages"
            >
              <SlidersHorizontal size={11} />
              Manage
            </button>
            {showDesktopManage && renderPageManager(true)}
          </div>
        )}
      </div>

      {isMobilePanel && renderPageManager(false)}
    </footer>
  );
}
