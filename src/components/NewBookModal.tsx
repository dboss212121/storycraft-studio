import { useMemo, useState } from 'react';
import {
  BookOpen,
  FilePlus2,
  Gamepad2,
  GitBranch,
  LayoutGrid,
  MonitorPlay,
  Shuffle,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { BOOK_TYPE_LIST, BOOK_TYPES } from '../data/bookTypes';
import { BACKGROUND_SCENE_MAP } from '../data/backgroundsCatalog';
import { CYOA_TEMPLATES, cloneTemplateBook, type CyoaTemplateId } from '../data/cyoaTemplates';
import {
  CHOICE_BUTTON_THEMES,
  getDefaultChoiceButtonTheme,
} from '../services/cyoaGraph';
import {
  ARC_OPTIONS,
  HERO_CHIPS,
  PROP_CHIPS,
  SAMPLE_PROMPTS,
  SCENE_CHIPS,
  analyzeStoryPrompt,
  buildStoryBookFromBlueprint,
  getAutocompleteSuggestions,
  type StoryArcId,
} from '../services/storyBlueprintEngine';
import {
  MAX_INTERIOR_PAGES,
  type BookType,
  type ChoiceButtonTheme,
  type StoryBook,
} from '../types/storybook';
import { StickerImage } from './StickerImage';

interface NewBookModalProps {
  initialMode?: 'starter' | 'blank' | 'templates';
  onClose: () => void;
  onCreate: (opts: {
    title: string;
    author: string;
    bookType: BookType;
    interiorPages: number;
    isCyoa: boolean;
    choiceButtonTheme?: ChoiceButtonTheme;
  }) => void;
  onCreateFromBook: (book: StoryBook) => void;
}

const ICONS: Record<BookType, typeof BookOpen> = {
  'picture-book': BookOpen,
  'read-along': Sparkles,
  'visual-novel': MonitorPlay,
  'comic-book': LayoutGrid,
  'retro-rpg': Gamepad2,
};

export function NewBookModal({
  initialMode = 'blank',
  onClose,
  onCreate,
  onCreateFromBook,
}: NewBookModalProps) {
  const [modalMode, setModalMode] = useState<'starter' | 'blank' | 'templates'>(initialMode);

  // Blank mode state
  const [bookType, setBookType] = useState<BookType>('picture-book');
  const [isCyoa, setIsCyoa] = useState(false);
  const [choiceButtonTheme, setChoiceButtonTheme] = useState<ChoiceButtonTheme>('storybook');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [interiorPages, setInteriorPages] = useState(4);

  // Story Starter mode state
  const [prompt, setPrompt] = useState('');
  const [sampleIdx, setSampleIdx] = useState(0);
  const [typeOverride, setTypeOverride] = useState<BookType | undefined>(undefined);
  const [arcOverride, setArcOverride] = useState<StoryArcId | undefined>(undefined);
  const [starterTitleOverride, setStarterTitleOverride] = useState('');
  const [starterAuthor, setStarterAuthor] = useState('');
  const [starterPages, setStarterPages] = useState(4);
  const [starterIsCyoa, setStarterIsCyoa] = useState(false);
  const [starterButtonTheme, setStarterButtonTheme] = useState<ChoiceButtonTheme | undefined>(
    undefined,
  );

  const analysis = useMemo(
    () =>
      analyzeStoryPrompt(prompt, {
        bookType: typeOverride,
        arc: arcOverride,
        interiorPages: starterPages,
        author: starterAuthor,
        title: starterTitleOverride || undefined,
        isCyoa: starterIsCyoa,
        choiceButtonTheme: starterButtonTheme,
      }),
    [
      prompt,
      typeOverride,
      arcOverride,
      starterPages,
      starterAuthor,
      starterTitleOverride,
      starterIsCyoa,
      starterButtonTheme,
    ],
  );

  // Live prefix autocomplete for the word currently being typed
  const autocompleteChips = useMemo(() => {
    if (!prompt || prompt.endsWith(' ')) return [];
    const parts = prompt.split(/\s+/);
    const last = parts[parts.length - 1] ?? '';
    return getAutocompleteSuggestions(last, 6);
  }, [prompt]);

  const applyAutocomplete = (word: string) => {
    setPrompt((prev) => {
      const idx = prev.search(/\S+$/);
      if (idx === -1) return `${word} `;
      return `${prev.slice(0, idx)}${word} `;
    });
  };

  const applyTypoFix = (original: string, suggestion: string) => {
    setPrompt((prev) => {
      const escaped = original.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`\\b${escaped}\\b`, 'i');
      return prev.replace(re, suggestion);
    });
  };

  const appendChipWord = (word: string) => {
    setPrompt((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return `A story about a ${word}`;
      return `${trimmed} ${word}`;
    });
  };

  const handleSurpriseMe = () => {
    const next = SAMPLE_PROMPTS[sampleIdx % SAMPLE_PROMPTS.length];
    setSampleIdx((i) => i + 1);
    setPrompt(next);
    setTypeOverride(undefined);
    setArcOverride(undefined);
    setStarterTitleOverride('');
  };

  const handleSubmitBlank = (e: React.FormEvent) => {
    e.preventDefault();
    onCreate({
      title: title.trim() || (isCyoa ? 'My Branching Adventure' : 'My Awesome Storybook'),
      author: author.trim() || 'Young Author',
      bookType,
      interiorPages: isCyoa
        ? Math.max(2, Math.min(98, interiorPages))
        : Math.max(1, Math.min(MAX_INTERIOR_PAGES, interiorPages)),
      isCyoa,
      choiceButtonTheme: isCyoa ? choiceButtonTheme : undefined,
    });
  };

  const handleSubmitStarter = (e: React.FormEvent) => {
    e.preventDefault();
    const finalBook = buildStoryBookFromBlueprint(analysis.blueprint);
    onCreateFromBook(finalBook);
  };

  const handleUseTemplate = (templateId: CyoaTemplateId) => {
    const cloned = cloneTemplateBook(templateId);
    onCreateFromBook(cloned);
  };

  const bp = analysis.blueprint;
  const primaryScene = BACKGROUND_SCENE_MAP[bp.scenes[0]];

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
      <div className="modal-card modal-card-wide">
        <div className="modal-header" style={{ marginBottom: 12 }}>
          <h2 id="new-book-title">
            {modalMode === 'starter'
              ? 'Magic Story Starter'
              : modalMode === 'templates'
                ? 'Choose Your Own Adventure Templates'
                : 'Create a New Storybook'}
          </h2>
          <button
            type="button"
            className="btn btn-icon btn-sm btn-ghost"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* 3-way Mode toggle */}
        <div className="segmented modal-segmented-3" style={{ marginBottom: 16 }}>
          <button
            type="button"
            id="modal-mode-starter"
            className={modalMode === 'starter' ? 'active' : ''}
            onClick={() => setModalMode('starter')}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, height: 34 }}
          >
            <Sparkles size={14} />
            Story Starter
          </button>
          <button
            type="button"
            id="modal-mode-blank"
            className={modalMode === 'blank' ? 'active' : ''}
            onClick={() => setModalMode('blank')}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, height: 34 }}
          >
            <FilePlus2 size={14} />
            Blank Book
          </button>
          <button
            type="button"
            id="modal-mode-templates"
            className={modalMode === 'templates' ? 'active' : ''}
            onClick={() => setModalMode('templates')}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6, height: 34 }}
          >
            <GitBranch size={14} />
            CYOA Templates
          </button>
        </div>

        {modalMode === 'templates' ? (
          <div className="modal-templates-body">
            <p className="logic-helper-text" style={{ marginTop: 0, marginBottom: 12 }}>
              Ready-to-play branching starter books with converging paths, loops, and 3 distinct endings. Every sticker, scene, choice label, and button style is fully editable.
            </p>
            <div className="modal-templates-grid">
              {CYOA_TEMPLATES.map((tpl) => {
                const typeConfig = BOOK_TYPES[tpl.bookType];
                return (
                  <div key={tpl.id} className="cyoa-template-card">
                    <div className="cyoa-template-top">
                      <span className="cyoa-template-emoji">{tpl.emoji}</span>
                      <div className="cyoa-template-meta">
                        <div className="cyoa-template-badges">
                          <span className="cyoa-badge-sm">Choose Your Own Adventure</span>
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
                        id={`btn-use-template-${tpl.id}`}
                        className="btn btn-sm btn-primary"
                        onClick={() => handleUseTemplate(tpl.id)}
                      >
                        Use Template
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        ) : modalMode === 'starter' ? (
          <form onSubmit={handleSubmitStarter}>
            <div className="starter-prompt-box">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                <label htmlFor="story-starter-prompt" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text)' }}>
                  Describe your story idea in a few words
                </label>
                <button
                  type="button"
                  id="btn-surprise-me"
                  className="btn btn-sm"
                  onClick={handleSurpriseMe}
                >
                  <Shuffle size={13} />
                  Surprise Me
                </button>
              </div>
              <textarea
                id="story-starter-prompt"
                className="starter-textarea"
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  setStarterTitleOverride('');
                }}
                placeholder="e.g., A comic book about a brave dinosaur and a robot flying a rocket to a castle..."
                rows={2}
                autoFocus
              />

              {/* Live prefix autocomplete chips */}
              {autocompleteChips.length > 0 && (
                <div className="autocomplete-row" aria-label="Word completions">
                  <span className="hint-label">Complete:</span>
                  {autocompleteChips.map((word) => (
                    <button
                      key={word}
                      type="button"
                      className="chip chip-tag"
                      onClick={() => applyAutocomplete(word)}
                    >
                      {word}
                    </button>
                  ))}
                </div>
              )}

              {/* Typo / misspelling "Did you mean?" banner */}
              {analysis.typoFixes.length > 0 && (
                <div className="typo-banner" role="status">
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 5 }}>
                    Did you mean? <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}>(Already auto-matched below — click to update your text!)</span>
                  </div>
                  <div className="chip-row">
                    {analysis.typoFixes.map((fix, idx) => (
                      <button
                        key={`${fix.original}-${idx}`}
                        type="button"
                        id={`typo-fix-${idx}`}
                        className="typo-chip"
                        onClick={() => applyTypoFix(fix.original, fix.suggestion)}
                      >
                        <span className="typo-orig">{fix.original}</span>
                        <span>→</span>
                        <strong>{fix.suggestion}</strong>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Starter inspiration prompts when empty */}
            {!prompt.trim() && (
              <div style={{ marginTop: 10 }}>
                <div className="sticker-section-label" style={{ marginBottom: 6 }}>
                  Try a Quick Idea
                </div>
                <div className="chip-row">
                  {SAMPLE_PROMPTS.slice(0, 3).map((sample, i) => (
                    <button
                      key={i}
                      type="button"
                      className="chip"
                      style={{ whiteSpace: 'normal', textAlign: 'left', lineHeight: 1.3 }}
                      onClick={() => {
                        setPrompt(sample);
                        setTypeOverride(undefined);
                        setArcOverride(undefined);
                      }}
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Guided missing-element chips */}
            {(analysis.missingHints.needsHero ||
              analysis.missingHints.needsScene ||
              analysis.missingHints.needsProp) && (
              <div className="guided-chips-box">
                {analysis.missingHints.needsHero && (
                  <div className="guided-chips-row">
                    <span className="hint-label">+ Add a Hero:</span>
                    {HERO_CHIPS.slice(0, 6).map((c) => (
                      <button
                        key={c}
                        type="button"
                        className="chip chip-tag"
                        onClick={() => appendChipWord(c)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
                {analysis.missingHints.needsScene && (
                  <div className="guided-chips-row">
                    <span className="hint-label">+ Pick a Place:</span>
                    {SCENE_CHIPS.slice(0, 6).map((c) => (
                      <button
                        key={c}
                        type="button"
                        className="chip chip-tag"
                        onClick={() => appendChipWord(c)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
                {analysis.missingHints.needsProp && (
                  <div className="guided-chips-row">
                    <span className="hint-label">+ Add a Prop:</span>
                    {PROP_CHIPS.slice(0, 6).map((c) => (
                      <button
                        key={c}
                        type="button"
                        className="chip chip-tag"
                        onClick={() => appendChipWord(c)}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Live Blueprint Preview Card */}
            <div className="blueprint-preview-card">
              <div className="blueprint-preview-top">
                <div className="blueprint-scene-thumb">
                  {primaryScene ? primaryScene.render('bp-prev') : null}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-faint)' }}>
                      Live Starter Blueprint
                    </span>
                    <code
                      className="blueprint-code-pill"
                      title="Compact ~8-token blueprint format ready for a future AI hookup"
                    >
                      {bp.compactCode}
                    </code>
                  </div>
                  <input
                    type="text"
                    id="starter-title-preview"
                    className="blueprint-title-input"
                    value={starterTitleOverride || bp.title}
                    onChange={(e) => setStarterTitleOverride(e.target.value)}
                    aria-label="Generated book title"
                  />
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    <strong>{BOOK_TYPES[bp.bookType].label}</strong>
                    {' · '}
                    Scene: <strong>{primaryScene?.name ?? bp.scenes[0]}</strong>
                  </div>
                  <div className="blueprint-cast-row">
                    <span className="blueprint-cast-chip">
                      <StickerImage src={bp.hero.src} alt={bp.hero.name} className="bp-stk-icon" />
                      {bp.hero.name}
                    </span>
                    {bp.sidekick && (
                      <span className="blueprint-cast-chip">
                        <StickerImage src={bp.sidekick.src} alt={bp.sidekick.name} className="bp-stk-icon" />
                        {bp.sidekick.name}
                      </span>
                    )}
                    {bp.props.slice(0, 3).map((p) => (
                      <span key={p.id} className="blueprint-cast-chip">
                        <StickerImage src={p.src} alt={p.name} className="bp-stk-icon" />
                        {p.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="blueprint-override-row">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span className="hint-label">Book Type</span>
                  <div className="chip-row">
                    {BOOK_TYPE_LIST.map((bt) => (
                      <button
                        key={bt.id}
                        type="button"
                        className={`chip ${bp.bookType === bt.id ? 'active' : ''}`}
                        onClick={() => setTypeOverride(bt.id)}
                      >
                        {bt.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span className="hint-label">Story Mood</span>
                  <div className="chip-row">
                    {ARC_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className={`chip ${bp.arc === opt.id ? 'active' : ''}`}
                        onClick={() => setArcOverride(opt.id)}
                      >
                        {opt.emoji} {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="structure-picker-box">
              <div className="structure-picker-head">
                <span className="hint-label">Book Structure (chosen at creation)</span>
                <span className="structure-lock-note">Cannot switch Linear ↔ Branching later</span>
              </div>
              <div className="structure-toggle-row">
                <button
                  type="button"
                  id="starter-structure-linear"
                  className={`structure-opt-btn ${!starterIsCyoa ? 'active' : ''}`}
                  onClick={() => setStarterIsCyoa(false)}
                >
                  <strong>Linear Book</strong>
                  <span>Up to 20 pages, turn forward</span>
                </button>
                <button
                  type="button"
                  id="starter-structure-cyoa"
                  className={`structure-opt-btn ${starterIsCyoa ? 'active' : ''}`}
                  onClick={() => {
                    setStarterIsCyoa(true);
                    if (!starterButtonTheme) {
                      setStarterButtonTheme(getDefaultChoiceButtonTheme(bp.bookType));
                    }
                  }}
                >
                  <strong><GitBranch size={13} /> Choose Your Own Adventure</strong>
                  <span>Up to 100 pages · 7-page branching starter</span>
                </button>
              </div>
              {starterIsCyoa && (
                <div className="structure-theme-row">
                  <label htmlFor="starter-button-theme">Starting Button Style (editable anytime)</label>
                  <select
                    id="starter-button-theme"
                    className="select select-sm"
                    value={starterButtonTheme ?? getDefaultChoiceButtonTheme(bp.bookType)}
                    onChange={(e) => setStarterButtonTheme(e.target.value as ChoiceButtonTheme)}
                  >
                    {CHOICE_BUTTON_THEMES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label} — {t.desc}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="cover-fields-grid" style={{ marginTop: 12 }}>
              <div className="field">
                <label htmlFor="starter-author-input">Author Name</label>
                <input
                  id="starter-author-input"
                  type="text"
                  value={starterAuthor}
                  onChange={(e) => setStarterAuthor(e.target.value)}
                  placeholder="e.g., Sam & Maya"
                />
              </div>
              {!starterIsCyoa ? (
                <div className="field">
                  <label htmlFor="starter-pages-range">
                    Story Pages: {starterPages} (+ Covers = {starterPages + 2} / 20)
                  </label>
                  <input
                    id="starter-pages-range"
                    type="range"
                    min={2}
                    max={MAX_INTERIOR_PAGES}
                    value={starterPages}
                    onChange={(e) => setStarterPages(Number(e.target.value))}
                    style={{ accentColor: 'var(--primary)', marginTop: 6 }}
                  />
                </div>
              ) : (
                <div className="field">
                  <label>Starter Branching Map</label>
                  <div className="logic-helper-text" style={{ marginTop: 6 }}>
                    Generates 7 linked story pages + 2 covers (9 / 100) with 3 endings &amp; a loop.
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <span style={{ marginRight: 'auto', fontSize: 11.5, color: 'var(--text-faint)', fontWeight: 600 }}>
                Runs 100% locally in your browser · 0 AI tokens used
              </span>
              <button type="button" className="btn" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                id="btn-generate-starter-book"
                className="btn btn-primary"
              >
                <Wand2 size={15} />
                Build Starter Book
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSubmitBlank}>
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

            <div className="structure-picker-box" style={{ marginTop: 12 }}>
              <div className="structure-picker-head">
                <span className="hint-label">Book Structure (chosen at creation)</span>
                <span className="structure-lock-note">Cannot switch Linear ↔ Branching later</span>
              </div>
              <div className="structure-toggle-row">
                <button
                  type="button"
                  id="structure-linear"
                  className={`structure-opt-btn ${!isCyoa ? 'active' : ''}`}
                  onClick={() => {
                    setIsCyoa(false);
                    if (interiorPages > MAX_INTERIOR_PAGES) {
                      setInteriorPages(MAX_INTERIOR_PAGES);
                    }
                  }}
                >
                  <strong>Linear Book</strong>
                  <span>Up to 20 pages, turn forward</span>
                </button>
                <button
                  type="button"
                  id="structure-cyoa"
                  className={`structure-opt-btn ${isCyoa ? 'active' : ''}`}
                  onClick={() => {
                    setIsCyoa(true);
                    setChoiceButtonTheme(getDefaultChoiceButtonTheme(bookType));
                  }}
                >
                  <strong><GitBranch size={13} /> Choose Your Own Adventure</strong>
                  <span>Up to 100 pages · Branches, loops &amp; endings</span>
                </button>
              </div>
              {isCyoa && (
                <div className="structure-theme-row">
                  <label htmlFor="blank-button-theme">Starting Button Style (editable anytime)</label>
                  <select
                    id="blank-button-theme"
                    className="select select-sm"
                    value={choiceButtonTheme}
                    onChange={(e) => setChoiceButtonTheme(e.target.value as ChoiceButtonTheme)}
                  >
                    {CHOICE_BUTTON_THEMES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label} — {t.desc}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="cover-fields-grid" style={{ marginTop: 12 }}>
              <div className="field">
                <label htmlFor="new-title-input">Book Title</label>
                <input
                  id="new-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={isCyoa ? 'e.g., Quest of the Two Doors' : 'e.g., The Brave Little Fox'}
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
                {interiorPages + 2} / {isCyoa ? 100 : 20} total)
              </label>
              <input
                id="new-pages-range"
                type="range"
                min={isCyoa ? 2 : 1}
                max={isCyoa ? 20 : MAX_INTERIOR_PAGES}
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
        )}
      </div>
    </div>
  );
}
