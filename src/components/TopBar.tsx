import {
  ArrowLeft,
  BookOpen,
  Download,
  Pencil,
  Printer,
  Redo2,
  Undo2,
  Upload,
  Plus,
} from 'lucide-react';
import type { StoryBook, StudioTheme } from '../types/storybook';
import { BOOK_TYPES } from '../data/bookTypes';
import { ThemeSwitcher } from './ThemeSwitcher';

interface TopBarProps {
  mode: 'bookshelf' | 'editor' | 'reader';
  book: StoryBook | null;
  theme: StudioTheme;
  onThemeChange: (t: StudioTheme) => void;
  onGoBookshelf: () => void;
  onGoEditor?: () => void;
  onGoReader?: () => void;
  onTitleChange?: (title: string) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onExportJson?: () => void;
  onImportJson?: () => void;
  onPrint?: () => void;
  onNewBook?: () => void;
}

export function TopBar({
  mode,
  book,
  theme,
  onThemeChange,
  onGoBookshelf,
  onGoEditor,
  onGoReader,
  onTitleChange,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onExportJson,
  onImportJson,
  onPrint,
  onNewBook,
}: TopBarProps) {
  const typeConfig = book ? BOOK_TYPES[book.bookType] : null;

  return (
    <header className="topbar">
      <div className="topbar-group">
        {mode === 'bookshelf' ? (
          <button type="button" className="brand-mark" onClick={onGoBookshelf}>
            <span className="brand-icon">
              <BookOpen size={18} />
            </span>
            <span>StoryCraft Studio</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              id="btn-back-bookshelf"
              className="btn btn-sm btn-ghost"
              onClick={onGoBookshelf}
              title="Back to My Bookshelf"
            >
              <ArrowLeft size={15} />
              <span className="hide-narrow">Bookshelf</span>
            </button>
            <div className="divider-v" />
            {mode === 'editor' && book && onTitleChange ? (
              <input
                type="text"
                id="input-book-title"
                className="title-input-inline"
                value={book.title}
                onChange={(e) => onTitleChange(e.target.value)}
                aria-label="Book title"
                placeholder="Untitled Storybook"
              />
            ) : (
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: 16,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: 260,
                }}
              >
                {book?.title}
              </span>
            )}
            {typeConfig && (
              <span className="book-type-badge hide-narrow">{typeConfig.shortLabel}</span>
            )}
          </>
        )}
      </div>

      <div className="topbar-group">
        {mode === 'editor' && (
          <>
            <button
              type="button"
              id="btn-undo"
              className="btn btn-icon btn-sm"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
            >
              <Undo2 size={15} />
            </button>
            <button
              type="button"
              id="btn-redo"
              className="btn btn-icon btn-sm"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
            >
              <Redo2 size={15} />
            </button>
            <div className="divider-v" />
          </>
        )}

        <ThemeSwitcher theme={theme} onChange={onThemeChange} />

        {mode === 'bookshelf' && (
          <>
            <button
              type="button"
              id="btn-import-json"
              className="btn btn-sm"
              onClick={onImportJson}
            >
              <Upload size={14} />
              <span className="hide-narrow">Import</span>
            </button>
            <button
              type="button"
              id="btn-new-book-top"
              className="btn btn-sm btn-primary"
              onClick={onNewBook}
            >
              <Plus size={15} />
              <span>New Book</span>
            </button>
          </>
        )}

        {mode === 'editor' && (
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
            <button
              type="button"
              id="btn-read-book"
              className="btn btn-sm btn-primary"
              onClick={onGoReader}
            >
              <BookOpen size={15} />
              <span>Read Book</span>
            </button>
          </>
        )}

        {mode === 'reader' && (
          <>
            <button
              type="button"
              id="btn-print-from-reader"
              className="btn btn-sm"
              onClick={onPrint}
            >
              <Printer size={14} />
              <span className="hide-narrow">Print / PDF</span>
            </button>
            <button
              type="button"
              id="btn-back-to-editor"
              className="btn btn-sm btn-primary"
              onClick={onGoEditor}
            >
              <Pencil size={14} />
              <span>Edit Book</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
