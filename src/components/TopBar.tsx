import {
  ArrowLeft,
  BookOpen,
  Download,
  GitBranch,
  Map as MapIcon,
  Moon,
  Pencil,
  Printer,
  Redo2,
  Sparkles,
  Sun,
  Undo2,
  Upload,
  Plus,
} from 'lucide-react';
import type { StoryBook, StudioTheme } from '../types/storybook';
import { BOOK_TYPES } from '../data/bookTypes';
import { ThemeSwitcher } from './ThemeSwitcher';

interface TopBarProps {
  mode: 'bookshelf' | 'editor' | 'map' | 'reader';
  book: StoryBook | null;
  theme: StudioTheme;
  isMobile?: boolean;
  onThemeChange: (t: StudioTheme) => void;
  onGoBookshelf: () => void;
  onGoEditor?: () => void;
  onGoMap?: () => void;
  onGoReader?: () => void;
  onTitleChange?: (title: string) => void;
  onTitleBlur?: () => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  undoCount?: number;
  redoCount?: number;
  onExportJson?: () => void;
  onImportJson?: () => void;
  onPrint?: () => void;
  onNewBook?: () => void;
}

const NEXT_THEME: Record<StudioTheme, StudioTheme> = {
  warm: 'dark',
  dark: 'playful',
  playful: 'warm',
};

const THEME_ICON = {
  warm: Sun,
  dark: Moon,
  playful: Sparkles,
};

export function TopBar({
  mode,
  book,
  theme,
  isMobile = false,
  onThemeChange,
  onGoBookshelf,
  onGoEditor,
  onGoMap,
  onGoReader,
  onTitleChange,
  onTitleBlur,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  undoCount = 0,
  redoCount = 0,
  onExportJson,
  onImportJson,
  onPrint,
  onNewBook,
}: TopBarProps) {
  const typeConfig = book ? BOOK_TYPES[book.bookType] : null;
  const ActiveThemeIcon = THEME_ICON[theme];
  const isCyoa = Boolean(book?.isCyoa);

  return (
    <header className={`topbar ${isMobile ? 'is-mobile' : ''}`}>
      <div className="topbar-group" style={{ flex: mode !== 'bookshelf' ? 1 : undefined }}>
        {mode === 'bookshelf' ? (
          <button type="button" className="brand-mark" onClick={onGoBookshelf}>
            <span className="brand-icon">
              <BookOpen size={isMobile ? 16 : 18} />
            </span>
            <span>{isMobile ? 'StoryCraft' : 'StoryCraft Studio'}</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              id="btn-back-bookshelf"
              className="btn btn-sm btn-ghost btn-icon-mobile"
              onClick={onGoBookshelf}
              title="Back to My Bookshelf"
              aria-label="Back to My Bookshelf"
            >
              <ArrowLeft size={16} />
              {!isMobile && <span className="hide-narrow">Bookshelf</span>}
            </button>
            {!isMobile && <div className="divider-v" />}
            {mode === 'editor' && book && onTitleChange ? (
              <input
                type="text"
                id="input-book-title"
                className="title-input-inline"
                value={book.title}
                onChange={(e) => onTitleChange(e.target.value)}
                onBlur={onTitleBlur}
                aria-label="Book title"
                placeholder="Untitled Storybook"
              />
            ) : (
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: isMobile ? 14.5 : 16,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: isMobile ? 150 : 260,
                }}
              >
                {book?.title}
              </span>
            )}
            {typeConfig && !isMobile && (
              <span className="book-type-badge hide-narrow">{typeConfig.shortLabel}</span>
            )}
            {isCyoa && !isMobile && (
              <span className="cyoa-badge hide-narrow" title="Choose Your Own Adventure (up to 100 pages)">
                <GitBranch size={11} />
                CYOA
              </span>
            )}
          </>
        )}
      </div>

      <div className="topbar-group" style={{ flexShrink: 0 }}>
        {(mode === 'editor' || mode === 'map') && (
          <>
            <div className="undo-redo-group" role="group" aria-label="Undo and Redo">
              <button
                type="button"
                id="btn-undo"
                className={`btn btn-sm btn-history ${isMobile ? 'btn-icon' : ''} ${canUndo ? 'is-available' : ''}`}
                onClick={onUndo}
                disabled={!canUndo}
                title={
                  undoCount > 0
                    ? `Undo (Ctrl+Z) — ${undoCount} step${undoCount === 1 ? '' : 's'} available`
                    : 'Undo (Ctrl+Z)'
                }
                aria-label={undoCount > 0 ? `Undo (${undoCount} available)` : 'Undo'}
              >
                <Undo2 size={15} />
                {!isMobile && <span>Undo</span>}
                {undoCount > 0 && (
                  <span className={isMobile ? 'history-count-dot' : 'history-count-badge'}>
                    {undoCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                id="btn-redo"
                className={`btn btn-sm btn-history ${isMobile ? 'btn-icon' : ''} ${canRedo ? 'is-available' : ''}`}
                onClick={onRedo}
                disabled={!canRedo}
                title={
                  redoCount > 0
                    ? `Redo (Ctrl+Y) — ${redoCount} step${redoCount === 1 ? '' : 's'} available`
                    : 'Redo (Ctrl+Y)'
                }
                aria-label={redoCount > 0 ? `Redo (${redoCount} available)` : 'Redo'}
              >
                <Redo2 size={15} />
                {!isMobile && <span>Redo</span>}
                {redoCount > 0 && (
                  <span className={isMobile ? 'history-count-dot' : 'history-count-badge'}>
                    {redoCount}
                  </span>
                )}
              </button>
            </div>
            {!isMobile && <div className="divider-v" />}
          </>
        )}

        {isMobile ? (
          <button
            type="button"
            id="btn-mobile-theme-cycle"
            className="btn btn-icon btn-sm"
            onClick={() => onThemeChange(NEXT_THEME[theme])}
            title={`Theme: ${theme} (tap to switch)`}
            aria-label={`Switch theme (current: ${theme})`}
          >
            <ActiveThemeIcon size={15} />
          </button>
        ) : (
          <ThemeSwitcher theme={theme} onChange={onThemeChange} />
        )}

        {mode === 'bookshelf' && (
          <>
            {!isMobile && (
              <button
                type="button"
                id="btn-import-json"
                className="btn btn-sm"
                onClick={onImportJson}
              >
                <Upload size={14} />
                <span className="hide-narrow">Import</span>
              </button>
            )}
            <button
              type="button"
              id="btn-new-book-top"
              className="btn btn-sm btn-primary"
              onClick={onNewBook}
            >
              <Plus size={15} />
              <span>{isMobile ? 'New' : 'New Book'}</span>
            </button>
          </>
        )}

        {mode === 'editor' && (
          <>
            {isCyoa && onGoMap && (
              <button
                type="button"
                id="btn-story-map"
                className="btn btn-sm btn-secondary"
                onClick={onGoMap}
                title="Open visual branching Story Map"
              >
                <MapIcon size={14} />
                {!isMobile && <span className="hide-narrow">Map</span>}
              </button>
            )}
            {!isMobile && (
              <>
                <button
                  type="button"
                  id="btn-export-json"
                  className="btn btn-sm"
                  onClick={onExportJson}
                  title="Download book as JSON"
                >
                  <Download size={14} />
                  <span className="hide-narrow">Export</span>
                </button>
                <button
                  type="button"
                  id="btn-print-pdf"
                  className="btn btn-sm"
                  onClick={onPrint}
                  title="Print or Save as PDF"
                >
                  <Printer size={14} />
                  <span className="hide-narrow">PDF</span>
                </button>
              </>
            )}
            <button
              type="button"
              id="btn-read-book"
              className="btn btn-sm btn-primary"
              onClick={onGoReader}
            >
              <BookOpen size={15} />
              <span>{isMobile ? 'Read' : 'Read Book'}</span>
            </button>
          </>
        )}

        {mode === 'map' && (
          <>
            <button
              type="button"
              id="btn-back-to-editor"
              className="btn btn-sm"
              onClick={onGoEditor}
            >
              <Pencil size={14} />
              <span>{isMobile ? 'Edit' : 'Edit Page'}</span>
            </button>
            <button
              type="button"
              id="btn-read-book"
              className="btn btn-sm btn-primary"
              onClick={onGoReader}
            >
              <BookOpen size={15} />
              <span>{isMobile ? 'Read' : 'Read Book'}</span>
            </button>
          </>
        )}

        {mode === 'reader' && (
          <>
            {isCyoa && onGoMap && !isMobile && (
              <button
                type="button"
                id="btn-story-map"
                className="btn btn-sm"
                onClick={onGoMap}
              >
                <MapIcon size={14} />
                <span className="hide-narrow">Map</span>
              </button>
            )}
            {!isMobile && (
              <button
                type="button"
                id="btn-print-from-reader"
                className="btn btn-sm"
                onClick={onPrint}
              >
                <Printer size={14} />
                <span className="hide-narrow">Print / PDF</span>
              </button>
            )}
            <button
              type="button"
              id="btn-back-to-editor"
              className="btn btn-sm btn-primary"
              onClick={onGoEditor}
            >
              <Pencil size={14} />
              <span>{isMobile ? 'Edit' : 'Edit Book'}</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
