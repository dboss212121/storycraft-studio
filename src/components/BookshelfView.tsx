import { BookOpen, Copy, Download, GitBranch, Pencil, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import type { StoryBook } from '../types/storybook';
import { BOOK_TYPES } from '../data/bookTypes';
import { CYOA_TEMPLATES, type CyoaTemplateId } from '../data/cyoaTemplates';
import { getMaxPagesForBook } from '../services/cyoaGraph';
import { PageRenderer } from './PageRenderer';

interface BookshelfViewProps {
  books: StoryBook[];
  onOpenEditor: (bookId: string) => void;
  onOpenReader: (bookId: string) => void;
  onNewBook: () => void;
  onOpenStarter: () => void;
  onUseCyoaTemplate: (templateId: CyoaTemplateId) => void;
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
  onUseCyoaTemplate,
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
              Craft picture books, read-alongs, visual novels, comic books, and branching
              Choose Your Own Adventure quests with 1,100+ tagged stickers, pixel art, and custom scenes.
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

        {/* Clearly badged Choose Your Own Adventure Templates strip */}
        <section className="cyoa-templates-strip" aria-label="Choose Your Own Adventure Templates">
          <div className="cyoa-templates-head">
            <span className="cyoa-badge">
              <GitBranch size={11} />
              Choose Your Own Adventure
            </span>
            <h2>Start from a Branching Template</h2>
            <span className="cyoa-templates-sub">
              Up to 100 pages · Converging paths · Multiple endings · Editable button styles
            </span>
          </div>
          <div className="cyoa-templates-grid">
            {CYOA_TEMPLATES.map((tpl) => {
              const typeConfig = BOOK_TYPES[tpl.bookType];
              return (
                <div key={tpl.id} className="cyoa-template-card">
                  <div className="cyoa-template-top">
                    <span className="cyoa-template-emoji">{tpl.emoji}</span>
                    <div className="cyoa-template-meta">
                      <div className="cyoa-template-badges">
                        <span className="cyoa-badge-sm">CYOA</span>
                        <span className="book-type-badge">{typeConfig.shortLabel}</span>
                      </div>
                      <h3>{tpl.title}</h3>
                    </div>
                  </div>
                  <p>{tpl.tagline}</p>
                  <div className="cyoa-template-footer">
                    <span>{tpl.endingsCount} endings · {tpl.pageCount} pages</span>
                    <button
                      type="button"
                      id={`btn-shelf-template-${tpl.id}`}
                      className="btn btn-sm btn-primary"
                      onClick={() => onUseCyoaTemplate(tpl.id)}
                    >
                      Use Template
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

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
            const maxPages = getMaxPagesForBook(book);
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                    <span className="book-type-badge">{typeConfig.shortLabel}</span>
                    {book.isCyoa && (
                      <span className="cyoa-badge-sm" title="Choose Your Own Adventure">
                        <GitBranch size={9} />
                        CYOA
                      </span>
                    )}
                  </div>
                  <span>
                    {book.pages.length} / {maxPages} pages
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
