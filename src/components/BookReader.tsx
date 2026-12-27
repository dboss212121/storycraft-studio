import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Square,
  Undo2,
  Volume2,
} from 'lucide-react';
import type { StoryBook } from '../types/storybook';
import { BOOK_TYPES } from '../data/bookTypes';
import {
  ENDING_META,
  analyzeCyoaGraph,
  getEffectiveChoiceButtonTheme,
  getEffectiveNextPageId,
} from '../services/cyoaGraph';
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
  const isCyoa = Boolean(book.isCyoa);
  const startIdx = Math.max(0, Math.min(book.pages.length - 1, initialPageIndex));
  const [pageIdx, setPageIdx] = useState(startIdx);
  const [historyStack, setHistoryStack] = useState<number[]>([startIdx]);
  const [discoveredEndings, setDiscoveredEndings] = useState<string[]>([]);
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
  const choiceTheme = getEffectiveChoiceButtonTheme(book);
  const cyoaAnalysis = useMemo(() => (isCyoa ? analyzeCyoaGraph(book.pages) : null), [isCyoa, book.pages]);

  const flowMode = isCyoa && page.role === 'story' ? (page.flowMode ?? 'continue') : 'continue';
  const validChoices = useMemo(() => {
    if (!isCyoa || flowMode !== 'choices') return [];
    const validIds = new Set(book.pages.map((p) => p.id));
    return (page.choices ?? []).filter((c) => c.targetPageId && validIds.has(c.targetPageId));
  }, [isCyoa, flowMode, page.choices, book.pages]);

  const isChoiceLocked = isCyoa && page.role === 'story' && flowMode === 'choices';
  const isEndingPage = isCyoa && page.role === 'story' && flowMode === 'ending';
  const endingMeta = isEndingPage ? ENDING_META[page.endingType ?? 'good'] : null;
  const nextCyoaPageId = isCyoa && !isChoiceLocked && !isEndingPage
    ? getEffectiveNextPageId(book.pages, page.id)
    : null;
  const backCoverIdx = book.pages.findIndex((p) => p.role === 'back-cover');
  const totalEndings = cyoaAnalysis?.endingPageIds.length ?? 0;

  // Track discovered endings during this reader session
  useEffect(() => {
    if (isEndingPage && page?.id) {
      setDiscoveredEndings((prev) => (prev.includes(page.id) ? prev : [...prev, page.id]));
    }
  }, [isEndingPage, page?.id]);

  const jumpToPageIdx = (targetIdx: number, dir: 'next' | 'prev' = 'next', pushHistory = true) => {
    if (targetIdx < 0 || targetIdx >= book.pages.length) return;
    setDirection(dir);
    setPageIdx(targetIdx);
    if (pushHistory) {
      setHistoryStack((prev) => [...prev, targetIdx]);
    }
  };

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

  const canGoPrev = isCyoa ? historyStack.length > 1 : pageIdx > 0;
  const canGoNext = isCyoa
    ? !isChoiceLocked && !isEndingPage && Boolean(nextCyoaPageId)
    : pageIdx < book.pages.length - 1;

  const goPrev = () => {
    if (isCyoa) {
      if (historyStack.length <= 1) return;
      const nextStack = historyStack.slice(0, -1);
      const prevIdx = nextStack[nextStack.length - 1];
      setDirection('prev');
      setHistoryStack(nextStack);
      setPageIdx(prevIdx);
      return;
    }
    if (pageIdx <= 0) return;
    setDirection('prev');
    setPageIdx((i) => i - 1);
  };

  const goNext = () => {
    if (isCyoa) {
      if (isChoiceLocked || isEndingPage || !nextCyoaPageId) return;
      const targetIdx = book.pages.findIndex((p) => p.id === nextCyoaPageId);
      if (targetIdx !== -1) jumpToPageIdx(targetIdx, 'next', true);
      return;
    }
    if (pageIdx >= book.pages.length - 1) return;
    setDirection('next');
    setPageIdx((i) => i + 1);
  };

  const handleRewindToLastChoice = () => {
    for (let i = historyStack.length - 2; i >= 0; i--) {
      const idx = historyStack[i];
      if (book.pages[idx]?.flowMode === 'choices') {
        setDirection('prev');
        setHistoryStack(historyStack.slice(0, i + 1));
        setPageIdx(idx);
        return;
      }
    }
    goPrev();
  };

  const handlePlayAgain = () => {
    setDirection('prev');
    setHistoryStack([0]);
    setPageIdx(0);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === 'Escape') {
        onExit();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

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
            disabled={!canGoPrev}
            aria-label="Previous page"
          >
            <ChevronLeft size={24} />
          </button>
        )}

        <article
          className={`virtual-book ${book.bookType} ${page.role !== 'story' ? 'is-cover' : ''} ${isCyoa ? 'is-cyoa' : ''}`}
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
                {book.bookType === 'retro-rpg' && canGoNext && (
                  <span className="rpg-next-cursor" aria-hidden="true">▼</span>
                )}
                <span className="reader-page-num">{getStoryPageNumber(book.pages, safePageIdx)}</span>
              </div>
            )}

            {/* CYOA Choice Buttons (up to 4, using modifiable choiceButtonTheme) */}
            {isChoiceLocked && (
              <div
                className={`cyoa-reader-choices cyoa-theme-${choiceTheme}`}
                role="group"
                aria-label="Choose what happens next"
              >
                <div className="cyoa-choice-prompt">What will you do?</div>
                {validChoices.length > 0 ? (
                  <div className={`cyoa-choice-grid count-${validChoices.length}`}>
                    {validChoices.map((ch, idx) => {
                      const targetIdx = book.pages.findIndex((p) => p.id === ch.targetPageId);
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          id={`cyoa-choice-${idx}`}
                          className={`cyoa-choice-btn style-${ch.style ?? 'primary'}`}
                          onClick={() => {
                            if (targetIdx !== -1) jumpToPageIdx(targetIdx, 'next', true);
                          }}
                        >
                          <span className="cyoa-choice-btn-label">{ch.label || `Choice ${idx + 1}`}</span>
                          <ArrowRight size={15} />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="cyoa-empty-choices">
                    No linked choices on this page yet — open Page Logic in the editor to connect paths.
                  </div>
                )}
              </div>
            )}

            {/* CYOA Ending Screen */}
            {isEndingPage && endingMeta && (
              <div
                className={`cyoa-ending-banner cyoa-theme-${choiceTheme}`}
                style={{ borderColor: endingMeta.color }}
              >
                <div className="cyoa-ending-head">
                  <span className="cyoa-ending-emoji">{endingMeta.emoji}</span>
                  <div>
                    <div className="cyoa-ending-title" style={{ color: endingMeta.color }}>
                      {endingMeta.label}
                    </div>
                    <div className="cyoa-ending-progress" id="cyoa-endings-found">
                      Endings Found: {discoveredEndings.length} / {Math.max(1, totalEndings)}
                    </div>
                  </div>
                </div>
                <div className="cyoa-ending-actions">
                  {historyStack.length > 1 && (
                    <button
                      type="button"
                      id="btn-cyoa-rewind"
                      className="btn btn-sm btn-secondary"
                      onClick={handleRewindToLastChoice}
                    >
                      <Undo2 size={14} />
                      Rewind to Last Choice
                    </button>
                  )}
                  <button
                    type="button"
                    id="btn-cyoa-restart"
                    className="btn btn-sm btn-primary"
                    onClick={handlePlayAgain}
                  >
                    <RotateCcw size={14} />
                    Play Again
                  </button>
                  {backCoverIdx !== -1 && (
                    <button
                      type="button"
                      id="btn-cyoa-back-cover"
                      className="btn btn-sm"
                      onClick={() => jumpToPageIdx(backCoverIdx, 'next', true)}
                    >
                      View Back Cover
                    </button>
                  )}
                </div>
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
            disabled={!canGoNext}
            aria-label="Next page"
            title={isChoiceLocked ? 'Pick a choice button to continue' : 'Next page'}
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
                disabled={!canGoPrev}
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                id="reader-next-btn"
                className="btn btn-sm btn-icon"
                onClick={goNext}
                disabled={!canGoNext}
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
          {isCyoa && !isMobile && totalEndings > 0 && (
            <span className="cyoa-badge-sm" title="Unique endings found in this playthrough">
              {discoveredEndings.length}/{totalEndings} Endings
            </span>
          )}
        </div>

        {!isMobile && !isCyoa && (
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

        {!isMobile && isCyoa && (
          <div className="cyoa-reader-hint">
            {isChoiceLocked
              ? 'Choose a path above to continue'
              : isEndingPage
                ? 'You reached an ending!'
                : `Path step ${historyStack.length}`}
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
