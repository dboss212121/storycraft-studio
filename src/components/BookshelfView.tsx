import { BookOpen, Copy, Download, Pencil, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import type { StoryBook } from '../types/storybook';
import { BOOK_TYPES } from '../data/bookTypes';
import { PageRenderer } from './PageRenderer';

interface BookshelfViewProps {
  books: StoryBook[];
  onOpenEditor: (bookId: string) => void;
  onOpenReader: (bookId: string) => void;
  onNewBook: () => void;
  onOpenStarter: () => void;
  onImportJson: () => void;
  onDuplicate: (bookId: string) => void;
  onExport: (book: StoryBook) => void;
  onDelete: (bookId: string) => void;
}

export function BookshelfView({
  books,
  onOpenEditor,
  onOpenReader,
  onNewBook,
  onOpenStarter,
  onImportJson,
  onDuplicate,
  onExport,
  onDelete,
}: BookshelfViewProps) {
  return (
    <main className="bookshelf-scroll">
      <div className="bookshelf-inner">
        <div className="bookshelf-hero">
          <div>
            <h1>My Bookshelf</h1>
            <p>
              Craft picture books, read-alongs, visual novels, and comic books with 1,100+ tagged
              stickers, custom scenes, shapes, arrows, and freehand drawing.
            </p>
          </div>
          <div className="bookshelf-actions">
            <button type="button" className="btn" onClick={onImportJson}>
              <Upload size={16} />
              Import JSON
            </button>
            <button
              type="button"
              id="btn-story-starter"
              className="btn btn-secondary"
              onClick={onOpenStarter}
            >
              <Sparkles size={16} />
              Story Starter
            </button>
            <button
              type="button"
              id="btn-create-storybook"
              className="btn btn-primary"
              onClick={onNewBook}
            >
              <Plus size={17} />
              Create Storybook
            </button>
          </div>
        </div>

        <div className="books-grid">
          <div className="new-book-tile-group">
            <button
              type="button"
              className="new-book-tile"
              style={{ flex: 1, minHeight: 220 }}
              onClick={onOpenStarter}
            >
              <Sparkles size={32} strokeWidth={1.8} color="var(--secondary)" />
              <span>Magic Story Starter</span>
              <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-faint)' }}>
                Build from a prompt · 0 tokens
              </span>
            </button>
            <button
              type="button"
              className="btn"
              style={{ width: '100%' }}
              onClick={onNewBook}
            >
              <Plus size={15} />
              Start Blank Storybook
            </button>
          </div>

          {books.map((book) => {
            const cover = book.pages[0];
            const typeConfig = BOOK_TYPES[book.bookType];
            return (
              <article key={book.id} className="book-card">
                <div
                  className="book-card-cover-wrap"
                  onClick={() => onOpenReader(book.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') onOpenReader(book.id);
                  }}
                  title="Click to read virtual book"
                >
                  {cover && (
                    <PageRenderer page={cover} bookType={book.bookType} mode="thumbnail" />
                  )}
                </div>

                <h2 className="book-card-title" title={book.title}>
                  {book.title}
                </h2>

                <div className="book-card-meta">
                  <span className="book-type-badge">{typeConfig.shortLabel}</span>
                  <span>
                    {book.pages.length} / 20 pages
                  </span>
                </div>

                <div className="book-card-actions">
                  <button
                    type="button"
                    className="btn btn-sm btn-primary btn-main"
                    onClick={() => onOpenEditor(book.id)}
                  >
                    <Pencil size={13} />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onOpenReader(book.id)}
                    title="Read Virtual Book"
                  >
                    <BookOpen size={13} />
                    Read
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-icon"
                    onClick={() => onDuplicate(book.id)}
                    title="Duplicate book"
                    aria-label="Duplicate book"
                  >
                    <Copy size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-icon"
                    onClick={() => onExport(book)}
                    title="Export JSON"
                    aria-label="Export JSON"
                  >
                    <Download size={13} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-icon btn-danger"
                    onClick={() => {
                      if (window.confirm(`Delete "${book.title}"? This cannot be undone.`)) {
                        onDelete(book.id);
                      }
                    }}
                    title="Delete book"
                    aria-label="Delete book"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
