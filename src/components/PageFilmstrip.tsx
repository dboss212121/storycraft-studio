import { ArrowLeft, ArrowRight, Copy, Plus, Trash2 } from 'lucide-react';
import { MAX_PAGES, type BookType, type StoryPage } from '../types/storybook';
import { PageRenderer, getPageDisplayLabel } from './PageRenderer';

interface PageFilmstripProps {
  pages: StoryPage[];
  bookType: BookType;
  activePageId: string;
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
  onSelectPage,
  onAddPage,
  onAddCover,
  onDuplicatePage,
  onDeletePage,
  onMovePage,
}: PageFilmstripProps) {
  const activeIdx = pages.findIndex((p) => p.id === activePageId);
  const activePage = pages[activeIdx];
  const isCover = activePage?.role !== 'story';
  const hasFrontCover = pages[0]?.role === 'front-cover';
  const hasBackCover = pages[pages.length - 1]?.role === 'back-cover';
  const minStoryIdx = hasFrontCover ? 1 : 0;
  const maxStoryIdx = hasBackCover ? pages.length - 2 : pages.length - 1;
  const canAdd = pages.length < MAX_PAGES;
  const canMoveLeft = !isCover && activeIdx > minStoryIdx;
  const canMoveRight = !isCover && activeIdx < maxStoryIdx;
  const canDelete = pages.length > 1;
  const activeLabel = getPageDisplayLabel(pages, activeIdx);

  return (
    <footer className="filmstrip" aria-label="Book pages filmstrip">
      <div className="filmstrip-pages">
        {pages.map((page, idx) => {
          const isActive = page.id === activePageId;
          const label = getPageDisplayLabel(pages, idx, { short: true });
          return (
            <button
              key={page.id}
              type="button"
              id={`filmstrip-page-${idx}`}
              className={`page-thumb-card ${isActive ? 'active' : ''}`}
              onClick={() => onSelectPage(page.id)}
            >
              <div className="page-thumb-art">
                <PageRenderer page={page} bookType={bookType} mode="thumbnail" />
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
          title={canAdd ? 'Add a new story page' : `Maximum ${MAX_PAGES} pages reached`}
        >
          <Plus size={18} />
          <span>{canAdd ? 'Add Page' : '20/20 Max'}</span>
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
          {pages.length} / {MAX_PAGES} pages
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
