import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import type { StoryBook } from '../types/storybook';
import { BOOK_TYPES } from '../data/bookTypes';
import { PageRenderer, getPageDisplayLabel, getStoryPageNumber } from './PageRenderer';

interface BookReaderProps {
  book: StoryBook;
  initialPageIndex?: number;
  isMobile?: boolean;
  onExit: () => void;
}

export function BookReader({
  book,
  initialPageIndex = 0,
  isMobile = false,
  onExit,
}: BookReaderProps) {
  const [pageIdx, setPageIdx] = useState(
    Math.max(0, Math.min(book.pages.length - 1, initialPageIndex)),
  );
  const touchStartXRef = useRef<number | null>(null);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [rate, setRate] = useState(0.95);
  const [activeWordIdx, setActiveWordIdx] = useState<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  const safePageIdx = Math.max(0, Math.min(book.pages.length - 1, pageIdx));
  const page = book.pages[safePageIdx];
  const typeConfig = BOOK_TYPES[book.bookType];

  const readableText = useMemo(() => {
    if (!page) return '';
    if (page.role === 'front-cover' && page.coverMeta) {
      return [page.coverMeta.title, page.coverMeta.subtitle, page.coverMeta.author ? `by ${page.coverMeta.author}` : '']
        .filter(Boolean)
        .join('. ');
    }
    if (page.role === 'back-cover' && page.backCoverMeta) {
      return [page.backCoverMeta.showTheEndStamp ? 'The End.' : '', page.backCoverMeta.blurb]
        .filter(Boolean)
        .join(' ');
    }
    return page.narration || '';
  }, [page]);

  const stopSpeech = () => {
    if (fallbackTimerRef.current) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsPaused(false);
    setActiveWordIdx(null);
  };

  useEffect(() => {
    stopSpeech();
    return () => stopSpeech();
  }, [pageIdx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        if (pageIdx < book.pages.length - 1) {
          setDirection('next');
          setPageIdx((i) => i + 1);
        }
      } else if (e.key === 'ArrowLeft') {
        if (pageIdx > 0) {
          setDirection('prev');
          setPageIdx((i) => i - 1);
        }
      } else if (e.key === 'Escape') {
        onExit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pageIdx, book.pages.length, onExit]);

  const startReadAloud = () => {
    const text = readableText.trim();
    if (!text) return;

    if (isSpeaking && isPaused && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      return;
    }

    stopSpeech();
    setIsSpeaking(true);
    setIsPaused(false);
    setActiveWordIdx(0);

    const words = text.split(/\s+/).filter(Boolean);

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = rate;
        let sawBoundary = false;

        utterance.onboundary = (event) => {
          if (event.name === 'word') {
            sawBoundary = true;
            const before = text.slice(0, event.charIndex).trim();
            const wordIndex = before ? before.split(/\s+/).length : 0;
            setActiveWordIdx(wordIndex);
          }
        };

        utterance.onend = () => {
          stopSpeech();
        };

        utterance.onerror = () => {
          stopSpeech();
        };

        window.speechSynthesis.speak(utterance);

        // Gentle fallback word highlighter in headless/Linux browsers without TTS boundary events
        const msPerWord = Math.round(360 / rate);
        fallbackTimerRef.current = window.setInterval(() => {
          if (sawBoundary) {
            if (fallbackTimerRef.current) {
              window.clearInterval(fallbackTimerRef.current);
              fallbackTimerRef.current = null;
            }
            return;
          }
          setActiveWordIdx((prev) => {
            if (prev === null) return 0;
            if (prev + 1 >= words.length) {
              stopSpeech();
              return null;
            }
            return prev + 1;
          });
        }, msPerWord);
        return;
      } catch {
        // fall through to timer-only highlight
      }
    }

    // Pure highlight mode if speechSynthesis unavailable
    const msPerWord = Math.round(360 / rate);
    fallbackTimerRef.current = window.setInterval(() => {
      setActiveWordIdx((prev) => {
        if (prev === null) return 0;
        if (prev + 1 >= words.length) {
          stopSpeech();
          return null;
        }
        return prev + 1;
      });
    }, msPerWord);
  };

  const pauseReadAloud = () => {
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
    }
    if (fallbackTimerRef.current) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    setIsPaused(true);
  };

  const goPrev = () => {
    if (pageIdx <= 0) return;
    setDirection('prev');
    setPageIdx((i) => i - 1);
  };

  const goNext = () => {
    if (pageIdx >= book.pages.length - 1) return;
    setDirection('next');
    setPageIdx((i) => i + 1);
  };

  const showNarrationBand =
    page.role === 'story' && book.bookType !== 'visual-novel';

  const pageLabel = getPageDisplayLabel(book.pages, safePageIdx, { includeTotal: true });

  return (
    <div className={`reader-shell ${isMobile ? 'is-mobile' : ''}`}>
      <div className="reader-stage">
        {!isMobile && (
          <button
            type="button"
            id="reader-prev-btn"
            className="reader-nav-btn"
            onClick={goPrev}
            disabled={pageIdx === 0}
            aria-label="Previous page"
          >
            <ChevronLeft size={24} />
          </button>
        )}

        <article
          className={`virtual-book ${book.bookType} ${page.role !== 'story' ? 'is-cover' : ''}`}
          aria-label={pageLabel}
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const startX = touchStartXRef.current;
            touchStartXRef.current = null;
            if (startX === null) return;
            const endX = e.changedTouches[0]?.clientX;
            if (endX === undefined) return;
            const dx = endX - startX;
            if (dx < -45) goNext();
            else if (dx > 45) goPrev();
          }}
        >
          <div className="virtual-book-spine" />
          <div
            key={page.id}
            className={`virtual-book-page-inner ${direction === 'prev' ? 'slide-prev' : ''}`}
          >
            <div className="reader-art-wrap">
              <PageRenderer
                page={page}
                bookType={book.bookType}
                mode="reader"
                activeWordIndex={book.bookType === 'visual-novel' ? activeWordIdx : null}
              />
            </div>

            {showNarrationBand && (
              <div
                className={`reader-narration-band ${book.bookType === 'retro-rpg' ? 'retro-rpg' : ''}`}
                style={{ position: 'relative' }}
              >
                {book.bookType === 'retro-rpg' && page.speakerName && (
                  <span className="rpg-speaker-plate">{page.speakerName}</span>
                )}
                <p className={`reader-narration-text ${typeConfig.narrationStyle}`}>
                  {page.narration ? (
                    activeWordIdx !== null ? (
                      page.narration.split(/(\s+)/).map((tok, i) => {
                        const wordIdx = Math.floor(i / 2);
                        const isWord = tok.trim().length > 0;
                        return isWord ? (
                          <span
                            key={i}
                            className={`tts-word ${wordIdx === activeWordIdx ? 'active' : ''}`}
                          >
                            {tok}
                          </span>
                        ) : (
                          <span key={i}>{tok}</span>
                        );
                      })
                    ) : (
                      page.narration
                    )
                  ) : (
                    <span style={{ color: '#9c8a77', fontStyle: 'italic' }}>
                      (No narration text added for this page yet.)
                    </span>
                  )}
                </p>
                {book.bookType === 'retro-rpg' && pageIdx < book.pages.length - 1 && (
                  <span className="rpg-next-cursor" aria-hidden="true">▼</span>
                )}
                <span className="reader-page-num">{getStoryPageNumber(book.pages, safePageIdx)}</span>
              </div>
            )}
          </div>
        </article>

        {!isMobile && (
          <button
            type="button"
            id="reader-next-btn"
            className="reader-nav-btn"
            onClick={goNext}
            disabled={pageIdx === book.pages.length - 1}
            aria-label="Next page"
          >
            <ChevronRight size={24} />
          </button>
        )}
      </div>

      <footer className="reader-footer">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {isMobile && (
            <>
              <button
                type="button"
                id="reader-prev-btn"
                className="btn btn-sm btn-icon"
                onClick={goPrev}
                disabled={pageIdx === 0}
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                id="reader-next-btn"
                className="btn btn-sm btn-icon"
                onClick={goNext}
                disabled={pageIdx === book.pages.length - 1}
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </>
          )}
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: isMobile ? 13 : 14,
              whiteSpace: 'nowrap',
            }}
          >
            {pageLabel}
          </span>
          {!isMobile && <span className="book-type-badge">{typeConfig.shortLabel}</span>}
        </div>

        {!isMobile && (
          <div className="reader-dots" role="tablist" aria-label="Jump to page">
            {book.pages.map((p, i) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={i === pageIdx}
                className={`reader-dot ${i === pageIdx ? 'active' : ''}`}
                onClick={() => {
                  setDirection(i >= pageIdx ? 'next' : 'prev');
                  setPageIdx(i);
                }}
                title={getPageDisplayLabel(book.pages, i)}
              />
            ))}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {!isMobile && <Volume2 size={15} color="var(--text-muted)" />}
          {!isSpeaking || isPaused ? (
            <button
              type="button"
              id="btn-read-aloud"
              className="btn btn-sm btn-secondary"
              onClick={startReadAloud}
              disabled={!readableText.trim()}
            >
              <Play size={13} />
              {isPaused ? 'Resume' : isMobile ? 'Listen' : 'Read Aloud'}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={pauseReadAloud}
            >
              <Pause size={13} />
              Pause
            </button>
          )}
          {isSpeaking && (
            <button
              type="button"
              className="btn btn-sm btn-icon"
              onClick={stopSpeech}
              title="Stop reading"
              aria-label="Stop reading"
            >
              <Square size={12} />
            </button>
          )}
          {!isMobile && (
            <select
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              aria-label="Read aloud speed"
              style={{
                height: 30,
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border)',
                background: 'var(--surface-elevated)',
                padding: '0 6px',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              <option value={0.8}>0.8× Slow</option>
              <option value={0.95}>1.0× Normal</option>
              <option value={1.25}>1.25× Fast</option>
            </select>
          )}
        </div>
      </footer>
    </div>
  );
}
