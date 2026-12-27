import { useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, Copy, Plus, Search, Trash2 } from 'lucide-react';
import { MAX_PAGES, type BookType, type StoryPage } from '../types/storybook';
import { ENDING_META } from '../services/cyoaGraph';
import { PageRenderer, getPageDisplayLabel } from './PageRenderer';

interface PageFilmstripProps {
  pages: StoryPage[];
  bookType: BookType;
  activePageId: string;
  maxPages?: number;
  isCyoa?: boolean;
  orphanPageIds?: Set<string>;
  brokenChoicePageIds?: Set<string>;
  onSelectPage: (pageId: string) => void;
  onAddPage: () => void;
  onAddCover?: (role: 'front-cover' | 'back-cover') => void;
  onDuplicatePage: () => void;
  onDeletePage: () => void;
  onMovePage: (dir: -1 | 1) => void;
}

export function PageFilmstrip({
  pages,
  bookType,
  activePageId,
  maxPages = MAX_PAGES,
  isCyoa = false,
  orphanPageIds,
  brokenChoicePageIds,
  onSelectPage,
  onAddPage,
  onAddCover,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
}: PageFilmstripProps) {
  const [filterQuery, setFilterQuery] = useState('');
  const activeIdx = pages.findIndex((p) => p.id === activePageId);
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

  return (
    <footer className="filmstrip" aria-label="Book pages filmstrip">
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
          const isNearActive = !useLightweight || Math.abs(idx - activeIdx) <= 4 || idx === 0 || idx === pages.length - 1;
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
                  <span className="page-thumb-warn-badge" title="Unreachable or missing choice target">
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

      <div className="filmstrip-controls">
        <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-faint)', textAlign: 'center' }}>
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
      </div>
    </footer>
  );
}
