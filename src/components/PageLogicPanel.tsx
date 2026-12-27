import {
  AlertTriangle,
  ArrowRight,
  GitBranch,
  Map as MapIcon,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  MAX_CHOICES_PER_PAGE,
  type ChoiceButtonStyle,
  type ChoiceButtonTheme,
  type EndingType,
  type PageChoice,
  type PageFlowMode,
  type StoryBook,
  type StoryPage,
} from '../types/storybook';
import {
  CHOICE_BUTTON_THEMES,
  ENDING_META,
  analyzeCyoaGraph,
  getEffectiveChoiceButtonTheme,
  getEffectiveNextPageId,
  getMaxPagesForBook,
  getPageLabelWithTitle,
} from '../services/cyoaGraph';
import { makeId } from '../services/exportService';
import { getPageDisplayLabel } from './PageRenderer';

export interface PageLogicPanelProps {
  book: StoryBook;
  page: StoryPage;
  onUpdatePage: (pageId: string, patch: Partial<StoryPage>, commitHistory?: boolean) => void;
  onSelectPage: (pageId: string) => void;
  onCreateLinkedPage: (
    sourcePageId: string,
    choiceId?: string,
    suggestedTitle?: string,
  ) => string | null;
  onUpdateChoiceButtonTheme: (theme: ChoiceButtonTheme) => void;
  onOpenMap?: () => void;
  isMobile?: boolean;
}

const CHOICE_STYLE_OPTIONS: Array<{ id: ChoiceButtonStyle; label: string }> = [
  { id: 'primary', label: 'Primary' },
  { id: 'brave', label: 'Brave' },
  { id: 'danger', label: 'Danger' },
  { id: 'mystery', label: 'Mystery' },
];

export function PageLogicPanel({
  book,
  page,
  onUpdatePage,
  onSelectPage,
  onCreateLinkedPage,
  onUpdateChoiceButtonTheme,
  onOpenMap,
  isMobile = false,
}: PageLogicPanelProps) {
  const pages = book.pages;
  const pageIdx = pages.findIndex((p) => p.id === page.id);
  const analysis = analyzeCyoaGraph(pages);
  const maxPages = getMaxPagesForBook(book);
  const canCreatePage = pages.length < maxPages;
  const effectiveTheme = getEffectiveChoiceButtonTheme(book);
  const flowMode: PageFlowMode = page.flowMode ?? 'continue';
  const choices = page.choices ?? [];
  const incoming = analysis.incomingMap.get(page.id) ?? [];
  const isOrphan = analysis.orphanPageIds.has(page.id);
  const hasBrokenChoice = analysis.brokenChoicePageIds.has(page.id);
  const effectiveNextId = getEffectiveNextPageId(pages, page.id);

  const validStoryTargets = pages
    .map((p, idx) => ({ page: p, idx }))
    .filter(({ page: p }) => p.id !== page.id && p.role !== 'front-cover');

  const handleSetFlowMode = (nextMode: PageFlowMode) => {
    const patch: Partial<StoryPage> = { flowMode: nextMode };
    if (nextMode === 'choices' && (!page.choices || page.choices.length === 0)) {
      patch.choices = [
        {
          id: makeId('ch'),
          label: 'Go left',
          targetPageId: null,
          style: 'primary',
        },
        {
          id: makeId('ch'),
          label: 'Go right',
          targetPageId: null,
          style: 'mystery',
        },
      ];
    }
    if (nextMode === 'ending' && !page.endingType) {
      patch.endingType = 'good';
    }
    onUpdatePage(page.id, patch, true);
  };

  const handleAddChoice = () => {
    if (choices.length >= MAX_CHOICES_PER_PAGE) return;
    const next: PageChoice = {
      id: makeId('ch'),
      label: `Choice ${choices.length + 1}`,
      targetPageId: null,
      style: 'primary',
    };
    onUpdatePage(page.id, { flowMode: 'choices', choices: [...choices, next] }, true);
  };

  const handleUpdateChoice = (
    choiceId: string,
    patch: Partial<PageChoice>,
    commitHistory = true,
  ) => {
    const nextChoices = choices.map((c) => (c.id === choiceId ? { ...c, ...patch } : c));
    onUpdatePage(page.id, { choices: nextChoices }, commitHistory);
  };

  const handleDeleteChoice = (choiceId: string) => {
    onUpdatePage(
      page.id,
      { choices: choices.filter((c) => c.id !== choiceId) },
      true,
    );
  };

  return (
    <div className={`page-logic-panel ${isMobile ? 'is-mobile' : ''}`}>
      {/* Book-wide Choice Button Style (freely editable anytime!) */}
      <div className="inspector-section">
        <div className="logic-section-head">
          <span className="inspector-label">Choice Button Style</span>
          <span className="logic-pill-free">All choices</span>
        </div>
        <select
          id="cyoa-button-theme-select"
          className="select"
          value={effectiveTheme}
          onChange={(e) => onUpdateChoiceButtonTheme(e.target.value as ChoiceButtonTheme)}
          aria-label="Choice button style"
        >
          {CHOICE_BUTTON_THEMES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label} — {t.desc}
            </option>
          ))}
        </select>
        <div className={`cyoa-mini-preview cyoa-theme-${effectiveTheme}`}>
          <button
            type="button"
            className="cyoa-choice-btn style-primary"
            tabIndex={-1}
            aria-hidden="true"
          >
            <span className="cyoa-choice-btn-label">Preview choice button</span>
            <ArrowRight size={13} />
          </button>
        </div>
        <p className="logic-helper-text">
          Switch button style anytime regardless of book type.
        </p>
      </div>

      {/* Warnings */}
      {(isOrphan || hasBrokenChoice) && (
        <div className="logic-warning-box" role="status">
          <AlertTriangle size={14} />
          <div>
            {isOrphan && (
              <div>No page links here yet — add a choice or Continue link pointing to this page.</div>
            )}
            {hasBrokenChoice && (
              <div>
                {choices.length === 0
                  ? 'Choices mode has no choices yet — add at least one button.'
                  : 'One or more choices need a target page.'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Page Title */}
      <div className="inspector-section">
        <label className="inspector-label" htmlFor="logic-page-title">
          Page Name ({getPageDisplayLabel(pages, pageIdx, { short: true })})
        </label>
        <input
          id="logic-page-title"
          type="text"
          className="input"
          value={page.pageTitle ?? ''}
          onChange={(e) => onUpdatePage(page.id, { pageTitle: e.target.value }, false)}
          onBlur={() => onUpdatePage(page.id, { pageTitle: page.pageTitle }, true)}
          placeholder="e.g. The Fork in the Road"
        />
      </div>

      {/* Cover pages show clean info */}
      {page.role === 'front-cover' ? (
        <div className="inspector-section">
          <span className="inspector-label">Front Cover Flow</span>
          <div className="logic-cover-card">
            <p className="logic-helper-text" style={{ margin: 0 }}>
              Readers start here and jump straight into{' '}
              <strong>
                {effectiveNextId ? getPageLabelWithTitle(pages, effectiveNextId) : 'your first story page'}
              </strong>
              .
            </p>
            {effectiveNextId && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => onSelectPage(effectiveNextId)}
              >
                Go to start <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      ) : page.role === 'back-cover' ? (
        <div className="inspector-section">
          <span className="inspector-label">Back Cover Flow</span>
          <div className="logic-cover-card">
            <p className="logic-helper-text" style={{ margin: 0 }}>
              Readers can view this Back Cover from any Ending screen.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* 3-way Flow Mode */}
          <div className="inspector-section">
            <span className="inspector-label">After This Page</span>
            <div className="logic-flow-segment" role="radiogroup" aria-label="Page flow mode">
              <button
                type="button"
                id="logic-flow-continue"
                className={`logic-flow-btn ${flowMode === 'continue' ? 'active' : ''}`}
                onClick={() => handleSetFlowMode('continue')}
                role="radio"
                aria-checked={flowMode === 'continue'}
              >
                Continue
              </button>
              <button
                type="button"
                id="logic-flow-choices"
                className={`logic-flow-btn ${flowMode === 'choices' ? 'active' : ''}`}
                onClick={() => handleSetFlowMode('choices')}
                role="radio"
                aria-checked={flowMode === 'choices'}
              >
                Choices
              </button>
              <button
                type="button"
                id="logic-flow-ending"
                className={`logic-flow-btn ${flowMode === 'ending' ? 'active' : ''}`}
                onClick={() => handleSetFlowMode('ending')}
                role="radio"
                aria-checked={flowMode === 'ending'}
              >
                Ending
              </button>
            </div>
          </div>

          {/* Mode Details */}
          {flowMode === 'continue' && (
            <div className="inspector-section">
              <label className="inspector-label" htmlFor="logic-next-page">
                Next Page
              </label>
              <div className="logic-inline-row">
                <select
                  id="logic-next-page"
                  className="select"
                  value={page.nextPageId ?? ''}
                  onChange={(e) =>
                    onUpdatePage(
                      page.id,
                      { nextPageId: e.target.value ? e.target.value : undefined },
                      true,
                    )
                  }
                >
                  <option value="">Auto (next sequential page)</option>
                  {validStoryTargets.map(({ page: target }) => (
                    <option key={target.id} value={target.id}>
                      {getPageLabelWithTitle(pages, target.id)}
                    </option>
                  ))}
                </select>
                {effectiveNextId && (
                  <button
                    type="button"
                    className="btn btn-sm btn-icon"
                    title={`Jump to ${getPageLabelWithTitle(pages, effectiveNextId)}`}
                    onClick={() => onSelectPage(effectiveNextId)}
                  >
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
              <p className="logic-helper-text">
                Point back to an earlier page to create loops, or merge paths into a shared scene.
              </p>
            </div>
          )}

          {flowMode === 'choices' && (
            <div className="inspector-section">
              <div className="logic-section-head">
                <span className="inspector-label">
                  Choice Buttons ({choices.length} / {MAX_CHOICES_PER_PAGE})
                </span>
              </div>
              <div className="logic-choice-list">
                {choices.map((ch, idx) => {
                  const isMissing = !ch.targetPageId || !pages.some((p) => p.id === ch.targetPageId);
                  return (
                    <div
                      key={ch.id}
                      className={`logic-choice-card ${isMissing ? 'is-broken' : ''}`}
                    >
                      <div className="logic-choice-top">
                        <span className="logic-choice-num">#{idx + 1}</span>
                        <input
                          type="text"
                          id={`logic-choice-label-${idx}`}
                          className="input input-sm"
                          value={ch.label}
                          placeholder="Button text..."
                          onChange={(e) =>
                            handleUpdateChoice(ch.id, { label: e.target.value }, false)
                          }
                          onBlur={() => handleUpdateChoice(ch.id, { label: ch.label }, true)}
                        />
                        <button
                          type="button"
                          className="btn btn-sm btn-icon btn-danger"
                          title="Delete choice"
                          aria-label="Delete choice"
                          onClick={() => handleDeleteChoice(ch.id)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      <div className="logic-choice-meta">
                        <select
                          className="select select-sm"
                          value={ch.style ?? 'primary'}
                          aria-label="Choice button mood"
                          onChange={(e) =>
                            handleUpdateChoice(
                              ch.id,
                              { style: e.target.value as ChoiceButtonStyle },
                              true,
                            )
                          }
                        >
                          {CHOICE_STYLE_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <select
                          id={`logic-choice-target-${idx}`}
                          className="select select-sm"
                          value={ch.targetPageId ?? ''}
                          aria-label="Target page"
                          onChange={(e) =>
                            handleUpdateChoice(
                              ch.id,
                              { targetPageId: e.target.value || null },
                              true,
                            )
                          }
                        >
                          <option value="">Choose target…</option>
                          {validStoryTargets.map(({ page: target }) => (
                            <option key={target.id} value={target.id}>
                              {getPageLabelWithTitle(pages, target.id)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="logic-choice-actions">
                        <button
                          type="button"
                          className="btn btn-sm"
                          disabled={!canCreatePage}
                          onClick={() => {
                            const newId = onCreateLinkedPage(
                              page.id,
                              ch.id,
                              ch.label?.trim() || undefined,
                            );
                            if (newId) onSelectPage(newId);
                          }}
                          title="Create a new page and link this choice to it"
                        >
                          <Plus size={12} /> New Page
                        </button>
                        {ch.targetPageId && !isMissing && (
                          <button
                            type="button"
                            className="btn btn-sm btn-ghost"
                            onClick={() => onSelectPage(ch.targetPageId!)}
                          >
                            Go <ArrowRight size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                id="btn-add-choice"
                className="btn btn-sm btn-secondary"
                disabled={choices.length >= MAX_CHOICES_PER_PAGE}
                onClick={handleAddChoice}
                style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
              >
                <Plus size={14} />
                {choices.length >= MAX_CHOICES_PER_PAGE
                  ? `Max ${MAX_CHOICES_PER_PAGE} choices`
                  : 'Add Choice Button'}
              </button>
            </div>
          )}

          {flowMode === 'ending' && (
            <div className="inspector-section">
              <span className="inspector-label">Ending Mood Badge</span>
              <div className="logic-ending-grid">
                {(Object.keys(ENDING_META) as EndingType[]).map((et) => {
                  const meta = ENDING_META[et];
                  const active = (page.endingType ?? 'good') === et;
                  return (
                    <button
                      key={et}
                      type="button"
                      id={`logic-ending-${et}`}
                      className={`logic-ending-btn ${active ? 'active' : ''}`}
                      style={active ? { borderColor: meta.color } : undefined}
                      onClick={() => onUpdatePage(page.id, { endingType: et }, true)}
                    >
                      <span>{meta.emoji}</span>
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
              <p className="logic-helper-text">
                Readers see a celebration banner with Rewind, Play Again, and Endings Found ({analysis.endingPageIds.length} total in book).
              </p>
            </div>
          )}
        </>
      )}

      {/* Incoming links */}
      <div className="inspector-section">
        <span className="inspector-label">
          <GitBranch size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
          Incoming Links ({incoming.length})
        </span>
        {incoming.length === 0 ? (
          <p className="logic-helper-text" style={{ margin: 0 }}>
            {page.role === 'front-cover'
              ? 'This is the starting page.'
              : 'Nothing links to this page yet.'}
          </p>
        ) : (
          <div className="logic-incoming-list">
            {incoming.map((inc, i) => (
              <button
                key={`${inc.fromId}-${i}`}
                type="button"
                className="logic-incoming-pill"
                onClick={() => onSelectPage(inc.fromId)}
              >
                <span className="logic-incoming-from">{getPageLabelWithTitle(pages, inc.fromId)}</span>
                <span className="logic-incoming-via">“{inc.label}”</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Story Map jump */}
      {onOpenMap && (
        <div className="inspector-section">
          <button
            type="button"
            id="btn-open-story-map-from-logic"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
            onClick={onOpenMap}
          >
            <MapIcon size={15} />
            Open Story Map ({pages.length}/{maxPages})
          </button>
        </div>
      )}
    </div>
  );
}
