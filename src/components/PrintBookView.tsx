import type { StoryBook } from '../types/storybook';
import { ENDING_META, getEffectiveNextPageId, getPageLabelWithTitle } from '../services/cyoaGraph';
import { PageRenderer, getStoryPageNumber } from './PageRenderer';

interface PrintBookViewProps {
  book: StoryBook;
}

export function PrintBookView({ book }: PrintBookViewProps) {
  const isCyoa = Boolean(book.isCyoa);

  return (
    <div className="print-only-root">
      {book.pages.map((page, index) => {
        const flow = page.flowMode ?? 'continue';
        const nextId = isCyoa ? getEffectiveNextPageId(book.pages, page.id) : null;
        const showNarration =
          page.role === 'story' &&
          book.bookType !== 'visual-novel' &&
          (page.narration.trim().length > 0 || isCyoa);

        return (
          <section key={page.id} className="print-page-sheet">
            <PageRenderer page={page} bookType={book.bookType} mode="print" />
            {showNarration && (
              <div className="print-narration">
                {isCyoa && page.pageTitle?.trim() && (
                  <div className="print-cyoa-title">{page.pageTitle.trim()}</div>
                )}
                {page.narration.trim().length > 0 && (
                  <p style={{ margin: 0 }}>{page.narration}</p>
                )}
                {isCyoa && flow === 'choices' && (page.choices ?? []).length > 0 && (
                  <ul className="print-cyoa-choices">
                    {(page.choices ?? []).map((ch) => (
                      <li key={ch.id}>
                        <strong>{ch.label || 'Choice'}</strong> →{' '}
                        {ch.targetPageId
                          ? `Turn to ${getPageLabelWithTitle(book.pages, ch.targetPageId)}`
                          : 'Unlinked'}
                      </li>
                    ))}
                  </ul>
                )}
                {isCyoa && flow === 'continue' && nextId && (
                  <div className="print-cyoa-continue">
                    → Turn to {getPageLabelWithTitle(book.pages, nextId)}
                  </div>
                )}
                {isCyoa && flow === 'ending' && (
                  <div className="print-cyoa-ending">
                    {ENDING_META[page.endingType ?? 'good'].emoji}{' '}
                    {ENDING_META[page.endingType ?? 'good'].label}
                  </div>
                )}
                <div style={{ textAlign: 'right', fontSize: 11, color: '#8a7967', marginTop: 6 }}>
                  Page {getStoryPageNumber(book.pages, index)}
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
