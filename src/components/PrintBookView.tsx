import type { StoryBook } from '../types/storybook';
import { PageRenderer, getStoryPageNumber } from './PageRenderer';

interface PrintBookViewProps {
  book: StoryBook;
}

export function PrintBookView({ book }: PrintBookViewProps) {
  return (
    <div className="print-only-root">
      {book.pages.map((page, index) => (
        <section key={page.id} className="print-page-sheet">
          <PageRenderer page={page} bookType={book.bookType} mode="print" />
          {page.role === 'story' &&
            book.bookType !== 'visual-novel' &&
            page.narration.trim().length > 0 && (
              <div className="print-narration">
                <p style={{ margin: 0 }}>{page.narration}</p>
                <div style={{ textAlign: 'right', fontSize: 11, color: '#8a7967', marginTop: 6 }}>
                  Page {getStoryPageNumber(book.pages, index)}
                </div>
              </div>
            )}
        </section>
      ))}
    </div>
  );
}
