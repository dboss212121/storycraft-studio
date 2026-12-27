import { Dices } from 'lucide-react';
import { BOOK_TYPES } from '../data/bookTypes';
import { pickRandomHex } from '../services/svgColorUtils';
import type { BookType, StoryPage } from '../types/storybook';

interface MobileNarrationPanelProps {
  page: StoryPage;
  bookType: BookType;
  onUpdatePageMeta: (patch: Partial<StoryPage>) => void;
  onCommitHistory?: () => void;
}

export function MobileNarrationPanel({
  page,
  bookType,
  onUpdatePageMeta,
  onCommitHistory,
}: MobileNarrationPanelProps) {
  const config = BOOK_TYPES[bookType];

  return (
    <div className="mobile-words-panel">
      {page.role === 'front-cover' && page.coverMeta && (
        <>
          <div className="sticker-section-label">Front Cover Details</div>
          <div className="field">
            <label htmlFor="m-cover-title">Book Title</label>
            <input
              id="m-cover-title"
              type="text"
              value={page.coverMeta.title}
              onChange={(e) =>
                onUpdatePageMeta({
                  coverMeta: { ...page.coverMeta!, title: e.target.value },
                })
              }
              onBlur={() => onCommitHistory?.()}
            />
          </div>
          <div className="field">
            <label htmlFor="m-cover-subtitle">Subtitle</label>
            <input
              id="m-cover-subtitle"
              type="text"
              value={page.coverMeta.subtitle}
              onChange={(e) =>
                onUpdatePageMeta({
                  coverMeta: { ...page.coverMeta!, subtitle: e.target.value },
                })
              }
              onBlur={() => onCommitHistory?.()}
            />
          </div>
          <div className="cover-fields-grid">
            <div className="field">
              <label htmlFor="m-cover-author">Author</label>
              <input
                id="m-cover-author"
                type="text"
                value={page.coverMeta.author}
                onChange={(e) =>
                  onUpdatePageMeta({
                    coverMeta: { ...page.coverMeta!, author: e.target.value },
                  })
                }
                onBlur={() => onCommitHistory?.()}
              />
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
              <div className="field" style={{ flex: 1 }}>
                <label htmlFor="m-cover-pos">Position</label>
                <select
                  id="m-cover-pos"
                  value={page.coverMeta.position}
                  onChange={(e) =>
                    onUpdatePageMeta({
                      coverMeta: {
                        ...page.coverMeta!,
                        position: e.target.value as 'top' | 'center' | 'bottom',
                      },
                    })
                  }
                >
                  <option value="top">Top</option>
                  <option value="center">Center</option>
                  <option value="bottom">Bottom</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="m-cover-color">Color</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    id="m-cover-color"
                    type="color"
                    value={page.coverMeta.textColor}
                    onChange={(e) =>
                      onUpdatePageMeta({
                        coverMeta: { ...page.coverMeta!, textColor: e.target.value },
                      })
                    }
                    onBlur={() => onCommitHistory?.()}
                    style={{ width: 38, height: 34, border: 'none', padding: 0, background: 'none' }}
                  />
                  <button
                    type="button"
                    id="m-btn-randomize-cover-color"
                    className="btn btn-sm btn-icon"
                    title="Randomize cover text color"
                    aria-label="Randomize cover text color"
                    onClick={() => {
                      onUpdatePageMeta({
                        coverMeta: {
                          ...page.coverMeta!,
                          textColor: pickRandomHex([page.coverMeta!.textColor]),
                        },
                      });
                      onCommitHistory?.();
                    }}
                  >
                    <Dices size={13} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {page.role === 'back-cover' && page.backCoverMeta && (
        <>
          <div className="sticker-section-label">Back Cover Details</div>
          <div className="field">
            <label htmlFor="m-back-blurb">Story Blurb</label>
            <textarea
              id="m-back-blurb"
              value={page.backCoverMeta.blurb}
              onChange={(e) =>
                onUpdatePageMeta({
                  backCoverMeta: { ...page.backCoverMeta!, blurb: e.target.value },
                })
              }
              onBlur={() => onCommitHistory?.()}
              rows={3}
            />
          </div>
          <div className="field">
            <label htmlFor="m-back-credit">Author Credit</label>
            <input
              id="m-back-credit"
              type="text"
              value={page.backCoverMeta.authorCredit}
              onChange={(e) =>
                onUpdatePageMeta({
                  backCoverMeta: { ...page.backCoverMeta!, authorCredit: e.target.value },
                })
              }
              onBlur={() => onCommitHistory?.()}
            />
          </div>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, fontWeight: 600 }}>
              <input
                id="m-back-end-toggle"
                type="checkbox"
                checked={page.backCoverMeta.showTheEndStamp}
                onChange={(e) =>
                  onUpdatePageMeta({
                    backCoverMeta: { ...page.backCoverMeta!, showTheEndStamp: e.target.checked },
                  })
                }
              />
              &quot;The End&quot;
            </label>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={page.backCoverMeta.showBarcode}
                onChange={(e) =>
                  onUpdatePageMeta({
                    backCoverMeta: { ...page.backCoverMeta!, showBarcode: e.target.checked },
                  })
                }
              />
              Barcode
            </label>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, fontWeight: 600 }}>
              <input
                id="m-back-color"
                type="color"
                value={page.backCoverMeta.textColor}
                onChange={(e) =>
                  onUpdatePageMeta({
                    backCoverMeta: { ...page.backCoverMeta!, textColor: e.target.value },
                  })
                }
                onBlur={() => onCommitHistory?.()}
                style={{ width: 32, height: 28, border: 'none', padding: 0, background: 'none' }}
              />
              <span>Color</span>
              <button
                type="button"
                id="m-btn-randomize-back-color"
                className="btn btn-sm btn-icon"
                title="Randomize back cover text color"
                aria-label="Randomize back cover text color"
                onClick={() => {
                  onUpdatePageMeta({
                    backCoverMeta: {
                      ...page.backCoverMeta!,
                      textColor: pickRandomHex([page.backCoverMeta!.textColor]),
                    },
                  });
                  onCommitHistory?.();
                }}
              >
                <Dices size={13} />
              </button>
            </div>
          </div>
        </>
      )}

      {page.role === 'story' && (
        <>
          <div className="narration-header" style={{ marginBottom: 2 }}>
            <label htmlFor="mobile-page-narration">
              {bookType === 'visual-novel'
                ? 'Scene Dialogue'
                : bookType === 'retro-rpg'
                  ? 'RPG Quest Dialogue'
                  : bookType === 'comic-book'
                    ? 'Comic Caption Bar'
                    : bookType === 'read-along'
                      ? 'Read-Along Story Text'
                      : 'Page Narration'}
            </label>
            <span style={{ fontSize: 11.5, color: 'var(--text-faint)', fontWeight: 600 }}>
              {page.narration.length} chars
            </span>
          </div>
          {(bookType === 'visual-novel' || bookType === 'retro-rpg') && (
            <div className="field">
              <input
                type="text"
                placeholder={
                  bookType === 'retro-rpg'
                    ? 'Speaker name (e.g., Sir Pixel)'
                    : 'Speaker name (e.g., Captain Maya)'
                }
                value={page.speakerName || ''}
                onChange={(e) => onUpdatePageMeta({ speakerName: e.target.value })}
                onBlur={() => onCommitHistory?.()}
              />
            </div>
          )}
          <textarea
            id="mobile-page-narration"
            className="narration-textarea"
            rows={4}
            placeholder="Write the words for this page..."
            value={page.narration}
            onChange={(e) => onUpdatePageMeta({ narration: e.target.value })}
            onBlur={() => onCommitHistory?.()}
            style={{
              fontFamily: config.narrationFont,
              fontSize: config.narrationSizeClass === 'large' ? 17 : 15,
            }}
          />
        </>
      )}
    </div>
  );
}
