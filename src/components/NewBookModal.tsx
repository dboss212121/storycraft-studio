import { useState } from 'react';
import { BookOpen, LayoutGrid, MonitorPlay, Sparkles, X } from 'lucide-react';
import { BOOK_TYPE_LIST } from '../data/bookTypes';
import { MAX_INTERIOR_PAGES, type BookType } from '../types/storybook';

interface NewBookModalProps {
  onClose: () => void;
  onCreate: (opts: {
    title: string;
    author: string;
    bookType: BookType;
    interiorPages: number;
  }) => void;
}

const ICONS: Record<BookType, typeof BookOpen> = {
  'picture-book': BookOpen,
  'read-along': Sparkles,
  'visual-novel': MonitorPlay,
  'comic-book': LayoutGrid,
};

export function NewBookModal({ onClose, onCreate }: NewBookModalProps) {
  const [bookType, setBookType] = useState<BookType>('picture-book');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [interiorPages, setInteriorPages] = useState(4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate({
      title: title.trim() || 'My Awesome Storybook',
      author: author.trim() || 'Young Author',
      bookType,
      interiorPages: Math.max(1, Math.min(MAX_INTERIOR_PAGES, interiorPages)),
    });
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-book-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal-card" onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2 id="new-book-title">Create a New Storybook</h2>
          <button
            type="button"
            className="btn btn-icon btn-sm btn-ghost"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sticker-section-label" style={{ marginBottom: 8 }}>
          Choose a Book Type
        </div>
        <div className="book-type-grid">
          {BOOK_TYPE_LIST.map((bt) => {
            const Icon = ICONS[bt.id];
            const active = bookType === bt.id;
            return (
              <button
                key={bt.id}
                type="button"
                id={`book-type-${bt.id}`}
                className={`book-type-option ${active ? 'active' : ''}`}
                onClick={() => setBookType(bt.id)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Icon size={18} color={bt.accentHex} />
                  <h3>{bt.label}</h3>
                </div>
                <p>{bt.description}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                  {bt.features.map((feat) => (
                    <span
                      key={feat}
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: 999,
                        background: 'var(--surface-subtle)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {feat}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div className="cover-fields-grid">
          <div className="field">
            <label htmlFor="new-title-input">Book Title</label>
            <input
              id="new-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., The Brave Little Fox"
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="new-author-input">Author Name</label>
            <input
              id="new-author-input"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="e.g., Sam & Maya"
            />
          </div>
        </div>

        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="new-pages-range">
            Starting Interior Pages: {interiorPages} (+ Front &amp; Back Covers ={' '}
            {interiorPages + 2} / 20 total)
          </label>
          <input
            id="new-pages-range"
            type="range"
            min={1}
            max={MAX_INTERIOR_PAGES}
            value={interiorPages}
            onChange={(e) => setInteriorPages(Number(e.target.value))}
            style={{ accentColor: 'var(--primary)' }}
          />
        </div>

        <div className="modal-footer">
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" id="btn-confirm-create-book" className="btn btn-primary">
            Create Storybook
          </button>
        </div>
      </form>
    </div>
  );
}
