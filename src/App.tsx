import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MAX_CHOICES_PER_PAGE,
  MAX_ITEMS_PER_PAGE,
  type BookType,
  type BubbleStyle,
  type CanvasItem,
  type ChoiceButtonTheme,
  type ComicPanelLayout,
  type CustomAsset,
  type DrawSettings,
  type PageBackground,
  type ShapeType,
  type StoryBook,
  type StoryPage,
  type StrokeStyle,
  type StudioTheme,
  type WordArtPreset,
} from './types/storybook';
import { BOOK_TYPES } from './data/bookTypes';
import { BUBBLE_STYLES, SHAPE_CATALOG, WORDART_PRESETS } from './data/constants';
import { cloneTemplateBook, type CyoaTemplateId } from './data/cyoaTemplates';
import {
  analyzeCyoaGraph,
  computeAutoLayout,
  getDefaultChoiceButtonTheme,
  getMaxPagesForBook,
} from './services/cyoaGraph';
import {
  compressImageFile,
  deleteBook,
  deleteCustomAsset,
  getRecentStickerIds,
  getStudioTheme,
  loadBooks,
  loadCustomAssets,
  recordRecentSticker,
  saveBook,
  saveCustomAsset,
  setStudioTheme,
} from './services/storage';
import { exportBookToJson, importBookFromJson, makeId } from './services/exportService';
import { ensureStickerBundleLoaded } from './services/stickerCache';
import { TopBar } from './components/TopBar';
import { BookshelfView } from './components/BookshelfView';
import { NewBookModal } from './components/NewBookModal';
import { AssetDock, type DockTab } from './components/AssetDock';
import { StoryCanvas } from './components/StoryCanvas';
import { InspectorPanel } from './components/InspectorPanel';
import { PageFilmstrip } from './components/PageFilmstrip';
import { PageLogicPanel } from './components/PageLogicPanel';
import { StoryMapView } from './components/StoryMapView';
import {
  Brush,
  Download,
  FileText,
  GitBranch,
  Image as ImageIcon,
  Layers,
  MessageSquare,
  Printer,
  Shapes,
  SlidersHorizontal,
  Smile,
  Upload,
} from 'lucide-react';
import { BookReader } from './components/BookReader';
import { PrintBookView } from './components/PrintBookView';
import { MobileNarrationPanel } from './components/MobileNarrationPanel';
import { getPageDisplayLabel, type CoverEditField } from './components/PageRenderer';
import { useDeviceLayout } from './hooks/useDeviceLayout';

type AppMode = 'bookshelf' | 'editor' | 'map' | 'reader';
type MobileTab = DockTab | 'words' | 'edit' | 'logic' | 'pages';

function cloneBook(book: StoryBook): StoryBook {
  return JSON.parse(JSON.stringify(book)) as StoryBook;
}

function createBlankBook(opts: {
  title: string;
  author: string;
  bookType: BookType;
  interiorPages: number;
  isCyoa?: boolean;
  choiceButtonTheme?: ChoiceButtonTheme;
}): StoryBook {
  const cfg = BOOK_TYPES[opts.bookType];
  const now = new Date().toISOString();
  const isCyoa = Boolean(opts.isCyoa);

  const cover: StoryPage = {
    id: makeId('cover'),
    role: 'front-cover',
    background: { type: 'scene', sceneId: cfg.defaultBgId },
    foregroundId:
      opts.bookType === 'comic-book'
        ? 'comic-border'
        : opts.bookType === 'retro-rpg'
          ? 'pixel-rpg-frame'
          : 'storybook-frame',
    foregroundOpacity: 0.95,
    items: [],
    narration: '',
    coverMeta: {
      title: opts.title,
      subtitle: isCyoa
        ? 'Choose Your Own Adventure'
        : opts.bookType === 'retro-rpg'
          ? 'An 8-bit quest!'
          : 'An original story',
      author: opts.author,
      textColor:
        opts.bookType === 'visual-novel' || opts.bookType === 'retro-rpg'
          ? '#FFFDF8'
          : '#2A211B',
      position: 'top',
      showBadge: true,
    },
  };

  const storyPages: StoryPage[] = Array.from({ length: opts.interiorPages }).map((_, idx) => ({
    id: makeId('page'),
    role: 'story',
    ...(isCyoa ? { pageTitle: idx === 0 ? 'The Beginning' : `Scene ${idx + 1}`, flowMode: 'continue' as const } : {}),
    background: { type: 'scene', sceneId: cfg.defaultBgId },
    ...(opts.bookType === 'comic-book' ? { panelLayout: 'split-v' as ComicPanelLayout } : {}),
    foregroundId: opts.bookType === 'retro-rpg' ? 'pixel-rpg-frame' : null,
    foregroundOpacity: 1,
    items: [],
    narration: '',
    speakerName:
      opts.bookType === 'visual-novel' || opts.bookType === 'retro-rpg' ? '' : undefined,
  }));

  const back: StoryPage = {
    id: makeId('back'),
    role: 'back-cover',
    background: {
      type: 'scene',
      sceneId: opts.bookType === 'retro-rpg' ? 'pixel-castle-night' : 'warm-paper',
    },
    foregroundId:
      opts.bookType === 'comic-book'
        ? 'comic-border'
        : opts.bookType === 'retro-rpg'
          ? 'pixel-rpg-frame'
          : 'storybook-frame',
    foregroundOpacity: 0.95,
    items: [],
    narration: '',
    backCoverMeta: {
      blurb:
        opts.bookType === 'retro-rpg'
          ? 'QUEST COMPLETE! Thanks for playing this pixel adventure!'
          : 'Thanks for reading this story!',
      authorCredit: `By ${opts.author}`,
      showTheEndStamp: true,
      showBarcode: true,
      textColor: opts.bookType === 'retro-rpg' ? '#FFFDF8' : '#2A211B',
    },
  };

  let allPages = [cover, ...storyPages, back];
  if (isCyoa) {
    const layout = computeAutoLayout(allPages);
    allPages = allPages.map((p) => ({ ...p, mapPos: layout[p.id] }));
  }

  return {
    id: makeId('book'),
    title: opts.title,
    author: opts.author,
    bookType: opts.bookType,
    isCyoa,
    choiceButtonTheme: isCyoa
      ? (opts.choiceButtonTheme ?? getDefaultChoiceButtonTheme(opts.bookType))
      : undefined,
    schemaVersion: 1,
    createdAt: now,
    updatedAt: now,
    pages: allPages,
  };
}

export default function App() {
  const [theme, setTheme] = useState<StudioTheme>(() => {
    const t = getStudioTheme();
    document.documentElement.setAttribute('data-theme', t);
    return t;
  });
  const [mode, setMode] = useState<AppMode>('bookshelf');
  const [books, setBooks] = useState<StoryBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeBookId, setActiveBookId] = useState<string | null>(null);
  const [activePageId, setActivePageId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [backgroundSelected, setBackgroundSelected] = useState(false);
  const [bgEditPulse, setBgEditPulse] = useState(0);
  const [sceneFocusTick, setSceneFocusTick] = useState(0);
  const [activeComicPanel, setActiveComicPanel] = useState(0);
  const { isMobile, isTouch } = useDeviceLayout();
  const [dockTab, setDockTab] = useState<DockTab>('stickers');
  const [mobileTab, setMobileTab] = useState<MobileTab>('stickers');
  const [newModalMode, setNewModalMode] = useState<'starter' | 'blank' | 'templates' | null>(null);
  const [customAssets, setCustomAssets] = useState<CustomAsset[]>([]);
  const [recentStickerIds, setRecentStickerIds] = useState<string[]>(() =>
    getRecentStickerIds(),
  );
  const [toast, setToast] = useState<string | null>(null);
  const [drawSettings, setDrawSettings] = useState<DrawSettings>({
    active: false,
    brushStyle: 'marker',
    strokeColor: '#231F20',
    strokeWidth: 6,
    fillColor: 'transparent',
    autoClose: false,
  });

  // Undo/Redo stacks for the active book
  const [historyPast, setHistoryPast] = useState<StoryBook[]>([]);
  const [historyFuture, setHistoryFuture] = useState<StoryBook[]>([]);
  const pendingSnapshotRef = useRef<StoryBook | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2400);
  }, []);

  useEffect(() => {
    void ensureStickerBundleLoaded();
    (async () => {
      try {
        const [loadedBooks, loadedAssets] = await Promise.all([
          loadBooks(),
          loadCustomAssets(),
        ]);
        setBooks(loadedBooks);
        setCustomAssets(loadedAssets);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const activeBook = books.find((b) => b.id === activeBookId) ?? null;
  const activePageIndex = activeBook
    ? Math.max(0, activeBook.pages.findIndex((p) => p.id === activePageId))
    : 0;
  const activePage = activeBook ? activeBook.pages[activePageIndex] : null;
  const selectedItem =
    activePage && selectedItemId
      ? activePage.items.find((i) => i.id === selectedItemId) ?? null
      : null;
  const cyoaAnalysis = useMemo(
    () => (activeBook?.isCyoa ? analyzeCyoaGraph(activeBook.pages) : null),
    [activeBook],
  );
  const maxPagesForActiveBook = activeBook ? getMaxPagesForBook(activeBook) : 20;

  const scheduleSave = useCallback((book: StoryBook) => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void saveBook(book);
    }, 260);
  }, []);

  const mutateActiveBook = useCallback(
    (updater: (book: StoryBook) => StoryBook, pushHistory = true) => {
      setBooks((prev) => {
        const idx = prev.findIndex((b) => b.id === activeBookId);
        if (idx === -1) return prev;
        const current = prev[idx];
        if (pushHistory) {
          setHistoryPast((past) => [...past.slice(-29), cloneBook(current)]);
          setHistoryFuture([]);
        } else if (!pendingSnapshotRef.current) {
          pendingSnapshotRef.current = cloneBook(current);
        }
        const updated = {
          ...updater(current),
          updatedAt: new Date().toISOString(),
        };
        scheduleSave(updated);
        const next = [...prev];
        next[idx] = updated;
        return next;
      });
    },
    [activeBookId, scheduleSave],
  );

  const commitPendingHistory = useCallback(() => {
    if (pendingSnapshotRef.current) {
      const snap = pendingSnapshotRef.current;
      pendingSnapshotRef.current = null;
      setHistoryPast((past) => [...past.slice(-29), snap]);
      setHistoryFuture([]);
    }
  }, []);

  const handleSelectItem = useCallback((id: string | null) => {
    setSelectedItemId(id);
    setBackgroundSelected(false);
  }, []);

  const handleSelectBackground = useCallback((panelIndex?: number) => {
    setSelectedItemId(null);
    setBackgroundSelected(true);
    if (panelIndex !== undefined) {
      setActiveComicPanel(panelIndex);
    }
  }, []);

  const handleEditBackground = useCallback(
    (panelIndex?: number) => {
      handleSelectBackground(panelIndex);
      setBgEditPulse((n) => n + 1);
      if (isMobile) {
        setMobileTab('edit');
      } else {
        setDockTab('scenes');
        setSceneFocusTick((n) => n + 1);
      }
    },
    [handleSelectBackground, isMobile],
  );

  const handleEditCoverField = useCallback(
    (field: CoverEditField) => {
      setSelectedItemId(null);
      setBackgroundSelected(false);
      const desktopMap: Record<CoverEditField, string> = {
        'cover-title': 'cover-title-field',
        'cover-subtitle': 'cover-subtitle-field',
        'cover-author': 'cover-author-field',
        'back-blurb': 'back-blurb-field',
        'back-credit': 'back-credit-field',
        'back-end': 'back-end-toggle',
      };
      const mobileMap: Record<CoverEditField, string> = {
        'cover-title': 'm-cover-title',
        'cover-subtitle': 'm-cover-subtitle',
        'cover-author': 'm-cover-author',
        'back-blurb': 'm-back-blurb',
        'back-credit': 'm-back-credit',
        'back-end': 'm-back-end-toggle',
      };
      if (isMobile) {
        setMobileTab('words');
      }
      const targetId = isMobile ? mobileMap[field] : desktopMap[field];
      const delay = isMobile ? 60 : 10;
      window.setTimeout(() => {
        const el = document.getElementById(targetId) as
          | HTMLInputElement
          | HTMLTextAreaElement
          | null;
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
        if (el instanceof HTMLInputElement && el.type === 'text') {
          el.select();
        } else if (el instanceof HTMLTextAreaElement) {
          el.select();
        }
        el.classList.remove('field-focus-flash');
        void el.offsetWidth;
        el.classList.add('field-focus-flash');
        window.setTimeout(() => el.classList.remove('field-focus-flash'), 1000);
      }, delay);
    },
    [isMobile],
  );

  const handleUndo = useCallback(() => {
    if (!activeBook || historyPast.length === 0) return;
    const prevBook = historyPast[historyPast.length - 1];
    setHistoryPast((past) => past.slice(0, -1));
    setHistoryFuture((fut) => [cloneBook(activeBook), ...fut.slice(0, 29)]);
    setBooks((all) => all.map((b) => (b.id === activeBook.id ? prevBook : b)));
    scheduleSave(prevBook);
    setSelectedItemId(null);
    setBackgroundSelected(false);
    if (!prevBook.pages.some((p) => p.id === activePageId)) {
      setActivePageId(prevBook.pages[0]?.id ?? null);
    }
  }, [activeBook, activePageId, historyPast, scheduleSave]);

  const handleRedo = useCallback(() => {
    if (!activeBook || historyFuture.length === 0) return;
    const nextBook = historyFuture[0];
    setHistoryFuture((fut) => fut.slice(1));
    setHistoryPast((past) => [...past.slice(-29), cloneBook(activeBook)]);
    setBooks((all) => all.map((b) => (b.id === activeBook.id ? nextBook : b)));
    scheduleSave(nextBook);
    setSelectedItemId(null);
    setBackgroundSelected(false);
    if (!nextBook.pages.some((p) => p.id === activePageId)) {
      setActivePageId(nextBook.pages[0]?.id ?? null);
    }
  }, [activeBook, activePageId, historyFuture, scheduleSave]);

  const handleThemeChange = (next: StudioTheme) => {
    setTheme(next);
    setStudioTheme(next);
  };

  const openBook = (bookId: string, targetMode: 'editor' | 'reader') => {
    const found = books.find((b) => b.id === bookId);
    if (!found) return;
    setActiveBookId(bookId);
    setActivePageId(found.pages[0]?.id ?? null);
    setSelectedItemId(null);
    setBackgroundSelected(false);
    setActiveComicPanel(0);
    setHistoryPast([]);
    setHistoryFuture([]);
    setDrawSettings((d) => ({ ...d, active: false }));
    if (!found.isCyoa) {
      setMobileTab((t) => (t === 'logic' ? 'stickers' : t));
    }
    setMode(targetMode);
  };

  const handleCreateBook = async (opts: {
    title: string;
    author: string;
    bookType: BookType;
    interiorPages: number;
    isCyoa: boolean;
    choiceButtonTheme?: ChoiceButtonTheme;
  }) => {
    const newBook = createBlankBook(opts);
    await saveBook(newBook);
    setBooks((prev) => [newBook, ...prev]);
    setNewModalMode(null);
    setActiveBookId(newBook.id);
    setActivePageId(newBook.pages[1]?.id ?? newBook.pages[0].id);
    setSelectedItemId(null);
    setHistoryPast([]);
    setHistoryFuture([]);
    setMode('editor');
    showToast(
      newBook.isCyoa
        ? `Created CYOA "${newBook.title}" (up to 100 pages)`
        : `Created "${newBook.title}"`,
    );
  };

  const handleCreatePrebuiltBook = async (newBook: StoryBook) => {
    await saveBook(newBook);
    setBooks((prev) => [newBook, ...prev]);
    setNewModalMode(null);
    setActiveBookId(newBook.id);
    setActivePageId(newBook.pages[1]?.id ?? newBook.pages[0].id);
    setSelectedItemId(null);
    setHistoryPast([]);
    setHistoryFuture([]);
    setMode('editor');
    showToast(`Built "${newBook.title}" — ready to customize!`);
  };

  const handleUseCyoaTemplate = async (templateId: CyoaTemplateId) => {
    const cloned = cloneTemplateBook(templateId);
    await handleCreatePrebuiltBook(cloned);
  };

  const handleDuplicateBook = async (bookId: string) => {
    const found = books.find((b) => b.id === bookId);
    if (!found) return;
    const now = new Date().toISOString();
    const copy: StoryBook = {
      ...cloneBook(found),
      id: makeId('book'),
      title: `${found.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    await saveBook(copy);
    setBooks((prev) => [copy, ...prev]);
    showToast('Duplicated storybook');
  };

  const handleDeleteBook = async (bookId: string) => {
    await deleteBook(bookId);
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
    if (activeBookId === bookId) {
      setActiveBookId(null);
      setMode('bookshelf');
    }
    showToast('Storybook deleted');
  };

  const handleImportFile = async (file: File) => {
    try {
      const existingIds = new Set(books.map((b) => b.id));
      const imported = await importBookFromJson(file, existingIds);
      await saveBook(imported);
      setBooks((prev) => [imported, ...prev]);
      showToast(`Imported "${imported.title}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to import storybook');
    }
  };

  const addItemToActivePage = (newItem: CanvasItem) => {
    if (!activePage) return;
    if (activePage.items.length >= MAX_ITEMS_PER_PAGE) {
      showToast(`This page has reached ${MAX_ITEMS_PER_PAGE} / ${MAX_ITEMS_PER_PAGE} items.`);
      return;
    }
    mutateActiveBook((book) => ({
      ...book,
      pages: book.pages.map((p) =>
        p.id === activePage.id ? { ...p, items: [...p.items, newItem] } : p,
      ),
    }));
    setSelectedItemId(newItem.id);
    setBackgroundSelected(false);
    setDrawSettings((d) => ({ ...d, active: false }));
  };

  const nextZIndex = (page: StoryPage) =>
    page.items.reduce((max, i) => Math.max(max, i.zIndex), 0) + 1;

  const offsetPosition = (count: number): [number, number] => {
    const jitter = (count % 5) * 3 - 6;
    return [50 + jitter, 50 + (count % 4) * 2.5 - 4];
  };

  const handleAddSticker = (
    sticker: { id: string; name: string; src: string; isCustomUpload?: boolean },
    dropX?: number,
    dropY?: number,
  ) => {
    if (!activePage) return;
    const [cx, cy] =
      dropX !== undefined && dropY !== undefined
        ? [dropX, dropY]
        : offsetPosition(activePage.items.length);
    const sizeBase = activeBook?.bookType === 'visual-novel' ? 18 : 22;
    addItemToActivePage({
      id: makeId('stk'),
      kind: 'sticker',
      src: sticker.src,
      name: sticker.name,
      assetId: sticker.id,
      isCustomUpload: sticker.isCustomUpload,
      x: cx,
      y: cy,
      width: sizeBase,
      height: sizeBase,
      rotation: 0,
      flipX: false,
      flipY: false,
      opacity: 1,
      layerBand: 'mid',
      zIndex: nextZIndex(activePage),
      animations: [],
    });
    if (!sticker.isCustomUpload) {
      setRecentStickerIds(recordRecentSticker(sticker.id));
    }
  };

  const handleAddShape = (opts: {
    shapeType: ShapeType;
    fillColor: string;
    strokeColor: string;
    strokeWidth: number;
    strokeStyle: StrokeStyle;
  }) => {
    if (!activePage) return;
    const def = SHAPE_CATALOG.find((s) => s.id === opts.shapeType) ?? SHAPE_CATALOG[0];
    const [cx, cy] = offsetPosition(activePage.items.length);
    addItemToActivePage({
      id: makeId('shp'),
      kind: 'shape',
      shapeType: opts.shapeType,
      fillColor: opts.fillColor,
      strokeColor: opts.strokeColor,
      strokeWidth: opts.strokeWidth,
      strokeStyle: opts.strokeStyle,
      x: cx,
      y: cy,
      width: def.defaultW,
      height: def.defaultH,
      rotation: 0,
      flipX: false,
      flipY: false,
      opacity: 1,
      layerBand: 'mid',
      zIndex: nextZIndex(activePage),
      animations: [],
    });
  };

  const handleAddDialogue = (bubbleStyle: BubbleStyle) => {
    if (!activePage) return;
    const preset = BUBBLE_STYLES.find((b) => b.id === bubbleStyle) ?? BUBBLE_STYLES[0];
    const [cx, cy] = offsetPosition(activePage.items.length);
    addItemToActivePage({
      id: makeId('bub'),
      kind: 'dialogue',
      bubbleStyle,
      tailDirection: bubbleStyle === 'narration-box' ? 'none' : 'bottom-left',
      text: bubbleStyle === 'shout' ? 'WHOA!' : 'Hello there!',
      fontFamily: preset.defaultFont,
      fontSize: 15,
      textColor: preset.defaultText,
      fillColor: preset.defaultFill,
      strokeColor: preset.defaultStroke,
      x: cx,
      y: Math.max(24, cy - 12),
      width: 34,
      height: 20,
      rotation: 0,
      flipX: false,
      flipY: false,
      opacity: 1,
      layerBand: 'front',
      zIndex: nextZIndex(activePage),
      animations: [],
    });
  };

  const handleAddWordArt = (presetId: WordArtPreset) => {
    if (!activePage) return;
    const preset = WORDART_PRESETS.find((w) => w.id === presetId) ?? WORDART_PRESETS[0];
    const [cx, cy] = offsetPosition(activePage.items.length);
    addItemToActivePage({
      id: makeId('wa'),
      kind: 'wordart',
      text: preset.sampleText,
      preset: preset.id,
      fontFamily: preset.fontFamily,
      fontSize: 36,
      fillColor: preset.fillColor,
      strokeColor: preset.strokeColor,
      curveAmount: preset.curveAmount,
      x: cx,
      y: Math.max(22, cy - 18),
      width: 42,
      height: 18,
      rotation: 0,
      flipX: false,
      flipY: false,
      opacity: 1,
      layerBand: 'front',
      zIndex: nextZIndex(activePage),
      animations: [],
    });
  };

  const handleAddDrawing = (
    points: Array<[number, number]>,
    bounds: { x: number; y: number; width: number; height: number },
    closed: boolean,
  ) => {
    if (!activePage || activePage.items.length >= MAX_ITEMS_PER_PAGE) return;
    const drawing: CanvasItem = {
      id: makeId('drw'),
      kind: 'drawing',
      points,
      closed,
      strokeColor: drawSettings.strokeColor,
      strokeWidth: drawSettings.strokeWidth,
      fillColor: closed ? drawSettings.fillColor : 'transparent',
      brushStyle: drawSettings.brushStyle,
      x: bounds.x,
      y: bounds.y,
      width: bounds.width,
      height: bounds.height,
      rotation: 0,
      flipX: false,
      flipY: false,
      opacity: 1,
      layerBand: 'front',
      zIndex: nextZIndex(activePage),
      animations: [],
    };
    mutateActiveBook((book) => ({
      ...book,
      pages: book.pages.map((p) =>
        p.id === activePage.id ? { ...p, items: [...p.items, drawing] } : p,
      ),
    }));
  };

  const handleUpdateItem = useCallback(
    (id: string, patch: Partial<CanvasItem>, commitHistory = false) => {
      if (!activePage) return;
      mutateActiveBook(
        (book) => ({
          ...book,
          pages: book.pages.map((p) =>
            p.id === activePage.id
              ? {
                  ...p,
                  items: p.items.map((item) =>
                    item.id === id ? ({ ...item, ...patch } as CanvasItem) : item,
                  ),
                }
              : p,
          ),
        }),
        commitHistory,
      );
    },
    [activePage, mutateActiveBook],
  );

  const handleDeleteItem = useCallback(
    (id: string) => {
      if (!activePage) return;
      mutateActiveBook((book) => ({
        ...book,
        pages: book.pages.map((p) =>
          p.id === activePage.id
            ? { ...p, items: p.items.filter((i) => i.id !== id) }
            : p,
        ),
      }));
      if (selectedItemId === id) setSelectedItemId(null);
    },
    [activePage, selectedItemId, mutateActiveBook],
  );

  const handleDuplicateItem = (id: string) => {
    if (!activePage || activePage.items.length >= MAX_ITEMS_PER_PAGE) return;
    const target = activePage.items.find((i) => i.id === id);
    if (!target) return;
    const copy: CanvasItem = {
      ...JSON.parse(JSON.stringify(target)),
      id: makeId(target.kind.slice(0, 3)),
      x: Math.min(92, target.x + 4),
      y: Math.min(92, target.y + 4),
      zIndex: nextZIndex(activePage),
    };
    addItemToActivePage(copy);
  };

  const handleReorderItem = (
    id: string,
    action: 'back' | 'backward' | 'forward' | 'front',
  ) => {
    if (!activePage) return;
    mutateActiveBook((book) => ({
      ...book,
      pages: book.pages.map((p) => {
        if (p.id !== activePage.id) return p;
        const idx = p.items.findIndex((i) => i.id === id);
        if (idx === -1) return p;
        const target = p.items[idx];
        const minZ = p.items.reduce((m, i) => Math.min(m, i.zIndex), 0);
        const maxZ = p.items.reduce((m, i) => Math.max(m, i.zIndex), 0);
        const updated = p.items.map((item) => {
          if (item.id !== id) return item;
          if (action === 'back') return { ...item, layerBand: 'back' as const, zIndex: minZ - 1 };
          if (action === 'front') return { ...item, layerBand: 'front' as const, zIndex: maxZ + 1 };
          if (action === 'backward') return { ...item, zIndex: target.zIndex - 1.5 };
          return { ...item, zIndex: target.zIndex + 1.5 };
        });
        return { ...p, items: updated };
      }),
    }));
  };

  const handleSetBackground = (bg: PageBackground, panelIndex?: number) => {
    if (!activePage) return;
    mutateActiveBook((book) => ({
      ...book,
      pages: book.pages.map((p) => {
        if (p.id !== activePage.id) return p;
        if (panelIndex !== undefined) {
          return {
            ...p,
            panelBackgrounds: {
              ...(p.panelBackgrounds ?? {}),
              [panelIndex]: bg,
            },
          };
        }
        return { ...p, background: bg };
      }),
    }));
  };

  const handleUpdatePage = useCallback(
    (pageId: string, patch: Partial<StoryPage>, commitHistory = true) => {
      mutateActiveBook(
        (book) => ({
          ...book,
          pages: book.pages.map((p) => (p.id === pageId ? { ...p, ...patch } : p)),
        }),
        commitHistory,
      );
    },
    [mutateActiveBook],
  );

  const handleBatchUpdatePositions = useCallback(
    (positions: Record<string, { x: number; y: number }>) => {
      mutateActiveBook((book) => ({
        ...book,
        pages: book.pages.map((p) =>
          positions[p.id] ? { ...p, mapPos: positions[p.id] } : p,
        ),
      }));
      showToast('Auto-arranged Story Map');
    },
    [mutateActiveBook, showToast],
  );

  const handleUpdateChoiceButtonTheme = useCallback(
    (nextTheme: ChoiceButtonTheme) => {
      mutateActiveBook((book) => ({
        ...book,
        choiceButtonTheme: nextTheme,
      }));
      showToast('Updated choice button style');
    },
    [mutateActiveBook, showToast],
  );

  const handleAddPage = () => {
    if (!activeBook || activeBook.pages.length >= maxPagesForActiveBook) return;
    const cfg = BOOK_TYPES[activeBook.bookType];
    const newPage: StoryPage = {
      id: makeId('page'),
      role: 'story',
      ...(activeBook.isCyoa
        ? {
            pageTitle: `Scene ${activeBook.pages.filter((p) => p.role === 'story').length + 1}`,
            flowMode: 'continue' as const,
          }
        : {}),
      background: { type: 'scene', sceneId: cfg.defaultBgId },
      ...(activeBook.bookType === 'comic-book'
        ? { panelLayout: 'split-v' as ComicPanelLayout }
        : {}),
      foregroundId: activeBook.bookType === 'retro-rpg' ? 'pixel-rpg-frame' : null,
      foregroundOpacity: 1,
      items: [],
      narration: '',
      speakerName:
        activeBook.bookType === 'visual-novel' || activeBook.bookType === 'retro-rpg'
          ? ''
          : undefined,
    };
    mutateActiveBook((book) => {
      const hasBackCover = book.pages[book.pages.length - 1]?.role === 'back-cover';
      const insertAt = hasBackCover ? Math.max(0, book.pages.length - 1) : book.pages.length;
      const nextPages = [...book.pages];
      nextPages.splice(insertAt, 0, newPage);
      return { ...book, pages: nextPages };
    });
    setActivePageId(newPage.id);
    setSelectedItemId(null);
    setBackgroundSelected(false);
    setActiveComicPanel(0);
    showToast('Added new story page');
  };

  const handleCreateLinkedPage = useCallback(
    (sourcePageId: string, choiceId?: string, suggestedTitle?: string): string | null => {
      if (!activeBook) return null;
      if (activeBook.pages.length >= maxPagesForActiveBook) {
        showToast(`Maximum ${maxPagesForActiveBook} pages reached`);
        return null;
      }
      const source = activeBook.pages.find((p) => p.id === sourcePageId);
      if (!source) return null;
      const newPageId = makeId('page');
      const storyCount = activeBook.pages.filter((p) => p.role === 'story').length;
      const newTitle = suggestedTitle?.trim() || `Branch ${storyCount + 1}`;
      const newPos = source.mapPos
        ? { x: source.mapPos.x + 315, y: source.mapPos.y + ((source.choices?.length ?? 0) % 3) * 140 - 60 }
        : undefined;

      const newPage: StoryPage = {
        id: newPageId,
        role: 'story',
        pageTitle: newTitle,
        flowMode: 'continue',
        background: JSON.parse(JSON.stringify(source.background)),
        foregroundId: source.foregroundId,
        foregroundOpacity: source.foregroundOpacity,
        items: [],
        narration: '',
        speakerName:
          activeBook.bookType === 'visual-novel' || activeBook.bookType === 'retro-rpg'
            ? ''
            : undefined,
        ...(newPos ? { mapPos: newPos } : {}),
      };

      mutateActiveBook((book) => {
        const updatedPages = book.pages.map((p) => {
          if (p.id !== sourcePageId) return p;
          if (choiceId) {
            return {
              ...p,
              flowMode: 'choices' as const,
              choices: (p.choices ?? []).map((c) =>
                c.id === choiceId ? { ...c, targetPageId: newPageId } : c,
              ),
            };
          }
          const existing = p.choices ?? [];
          if (existing.length >= MAX_CHOICES_PER_PAGE) return p;
          return {
            ...p,
            flowMode: 'choices' as const,
            choices: [
              ...existing,
              {
                id: makeId('ch'),
                label: newTitle,
                targetPageId: newPageId,
                style: 'primary' as const,
              },
            ],
          };
        });
        const hasBackCover = updatedPages[updatedPages.length - 1]?.role === 'back-cover';
        const insertAt = hasBackCover ? Math.max(0, updatedPages.length - 1) : updatedPages.length;
        const nextPages = [...updatedPages];
        nextPages.splice(insertAt, 0, newPage);
        return { ...book, pages: nextPages };
      });
      showToast(`Created & linked "${newTitle}"`);
      return newPageId;
    },
    [activeBook, maxPagesForActiveBook, mutateActiveBook, showToast],
  );

  const handleAddCover = (role: 'front-cover' | 'back-cover') => {
    if (!activeBook || activeBook.pages.length >= maxPagesForActiveBook) return;
    if (activeBook.pages.some((p) => p.role === role)) return;
    const cfg = BOOK_TYPES[activeBook.bookType];
    const newCover: StoryPage =
      role === 'front-cover'
        ? {
            id: makeId('cover'),
            role: 'front-cover',
            background: { type: 'scene', sceneId: cfg.defaultBgId },
            foregroundId:
              activeBook.bookType === 'comic-book'
                ? 'comic-border'
                : activeBook.bookType === 'retro-rpg'
                  ? 'pixel-rpg-frame'
                  : 'storybook-frame',
            foregroundOpacity: 0.95,
            items: [],
            narration: '',
            coverMeta: {
              title: activeBook.title,
              subtitle: activeBook.isCyoa
                ? 'Choose Your Own Adventure'
                : activeBook.bookType === 'retro-rpg'
                  ? 'An 8-bit quest!'
                  : 'An original story',
              author: activeBook.author,
              textColor:
                activeBook.bookType === 'visual-novel' || activeBook.bookType === 'retro-rpg'
                  ? '#FFFDF8'
                  : '#2A211B',
              position: 'top',
              showBadge: true,
            },
          }
        : {
            id: makeId('back'),
            role: 'back-cover',
            background: {
              type: 'scene',
              sceneId: activeBook.bookType === 'retro-rpg' ? 'pixel-castle-night' : 'warm-paper',
            },
            foregroundId:
              activeBook.bookType === 'comic-book'
                ? 'comic-border'
                : activeBook.bookType === 'retro-rpg'
                  ? 'pixel-rpg-frame'
                  : 'storybook-frame',
            foregroundOpacity: 0.95,
            items: [],
            narration: '',
            backCoverMeta: {
              blurb:
                activeBook.bookType === 'retro-rpg'
                  ? 'QUEST COMPLETE! Thanks for playing this pixel adventure!'
                  : 'Thanks for reading this story!',
              authorCredit: `By ${activeBook.author}`,
              showTheEndStamp: true,
              showBarcode: true,
              textColor: activeBook.bookType === 'retro-rpg' ? '#FFFDF8' : '#2A211B',
            },
          };
    mutateActiveBook((book) => ({
      ...book,
      pages: role === 'front-cover' ? [newCover, ...book.pages] : [...book.pages, newCover],
    }));
    setActivePageId(newCover.id);
    setSelectedItemId(null);
    setBackgroundSelected(false);
    setActiveComicPanel(0);
    showToast(role === 'front-cover' ? 'Added Front Cover' : 'Added Back Cover');
  };

  const handleDuplicatePage = () => {
    if (
      !activeBook ||
      !activePage ||
      activePage.role !== 'story' ||
      activeBook.pages.length >= maxPagesForActiveBook
    ) {
      return;
    }
    const copy: StoryPage = {
      ...JSON.parse(JSON.stringify(activePage)),
      id: makeId('page'),
      ...(activePage.mapPos
        ? { mapPos: { x: activePage.mapPos.x + 36, y: activePage.mapPos.y + 36 } }
        : {}),
    };
    mutateActiveBook((book) => {
      const idx = book.pages.findIndex((p) => p.id === activePage.id);
      const nextPages = [...book.pages];
      nextPages.splice(idx + 1, 0, copy);
      return { ...book, pages: nextPages };
    });
    setActivePageId(copy.id);
    setSelectedItemId(null);
    setBackgroundSelected(false);
    setActiveComicPanel(0);
  };

  const handleDeletePage = () => {
    if (!activeBook || !activePage || activeBook.pages.length <= 1) {
      return;
    }
    const deletedId = activePage.id;
    const idx = activeBook.pages.findIndex((p) => p.id === deletedId);
    const deletedLabel = getPageDisplayLabel(activeBook.pages, idx);
    const remaining = activeBook.pages.filter((p) => p.id !== deletedId);
    const fallback = remaining[Math.min(idx, remaining.length - 1)] ?? remaining[0];
    mutateActiveBook((book) => ({
      ...book,
      pages: book.pages
        .filter((p) => p.id !== deletedId)
        .map((p) => {
          const cleanNext = p.nextPageId === deletedId ? undefined : p.nextPageId;
          const cleanChoices = p.choices?.map((c) =>
            c.targetPageId === deletedId ? { ...c, targetPageId: null } : c,
          );
          if (cleanNext === p.nextPageId && !p.choices?.some((c) => c.targetPageId === deletedId)) {
            return p;
          }
          return {
            ...p,
            nextPageId: cleanNext,
            ...(cleanChoices ? { choices: cleanChoices } : {}),
          };
        }),
    }));
    setActivePageId(fallback.id);
    setSelectedItemId(null);
    setBackgroundSelected(false);
    setActiveComicPanel(0);
    showToast(`Deleted "${deletedLabel}" (Undo anytime)`);
  };

  const handleMovePage = (dir: -1 | 1) => {
    if (!activeBook || !activePage || activePage.role !== 'story') return;
    const idx = activeBook.pages.findIndex((p) => p.id === activePage.id);
    const hasFrontCover = activeBook.pages[0]?.role === 'front-cover';
    const hasBackCover = activeBook.pages[activeBook.pages.length - 1]?.role === 'back-cover';
    const minIdx = hasFrontCover ? 1 : 0;
    const maxIdx = hasBackCover ? activeBook.pages.length - 2 : activeBook.pages.length - 1;
    const targetIdx = idx + dir;
    if (targetIdx < minIdx || targetIdx > maxIdx) return;
    mutateActiveBook((book) => {
      const next = [...book.pages];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return { ...book, pages: next };
    });
  };

  const handleUploadAsset = async (file: File, kind: 'sticker' | 'background') => {
    try {
      const dataUrl = await compressImageFile(file, kind === 'background' ? 1200 : 600);
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 28) || 'Upload';
      const asset: CustomAsset = {
        id: makeId('upl'),
        kind,
        name: cleanName,
        dataUrl,
        tags: cleanName.toLowerCase().split(/[\s_-]+/).filter(Boolean),
        createdAt: new Date().toISOString(),
      };
      await saveCustomAsset(asset);
      setCustomAssets((prev) => [asset, ...prev]);
      showToast(`Uploaded ${cleanName}`);
    } catch {
      showToast('Could not upload image file.');
    }
  };

  const handleDeleteCustomAsset = async (assetId: string) => {
    await deleteCustomAsset(assetId);
    setCustomAssets((prev) => prev.filter((a) => a.id !== assetId));
  };

  // Global editor & story map keyboard shortcuts
  useEffect(() => {
    if (mode !== 'editor' && mode !== 'map') return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (!isInput) {
          e.preventDefault();
          handleUndo();
        }
      } else if (
        (e.metaKey || e.ctrlKey) &&
        (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))
      ) {
        if (!isInput) {
          e.preventDefault();
          handleRedo();
        }
      } else if (mode === 'editor' && e.key === 'Escape') {
        if (drawSettings.active) {
          setDrawSettings((d) => ({ ...d, active: false }));
        } else {
          setSelectedItemId(null);
          setBackgroundSelected(false);
        }
      } else if (
        mode === 'editor' &&
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedItemId &&
        !isInput
      ) {
        e.preventDefault();
        handleDeleteItem(selectedItemId);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, selectedItemId, drawSettings.active, handleUndo, handleRedo, handleDeleteItem]);

  return (
    <>
      <div className="app-screen-only" style={{ width: '100%', height: '100%' }}>
        <input
          ref={importInputRef}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleImportFile(f);
            e.target.value = '';
          }}
        />

        {mode === 'bookshelf' && (
          <div className="bookshelf-shell">
            <TopBar
              mode="bookshelf"
              book={null}
              theme={theme}
              isMobile={isMobile}
              onThemeChange={handleThemeChange}
              onGoBookshelf={() => setMode('bookshelf')}
              onImportJson={() => importInputRef.current?.click()}
              onNewBook={() => setNewModalMode('blank')}
            />
            {loading ? (
              <div style={{ flex: 1, display: 'grid', placeItems: 'center', color: 'var(--text-muted)' }}>
                Loading your bookshelf…
              </div>
            ) : (
              <BookshelfView
                books={books}
                onOpenEditor={(id) => openBook(id, 'editor')}
                onOpenReader={(id) => openBook(id, 'reader')}
                onNewBook={() => setNewModalMode('blank')}
                onOpenStarter={() => setNewModalMode('starter')}
                onUseCyoaTemplate={(templateId) => void handleUseCyoaTemplate(templateId)}
                onImportJson={() => importInputRef.current?.click()}
                onDuplicate={(id) => void handleDuplicateBook(id)}
                onExport={exportBookToJson}
                onDelete={(id) => void handleDeleteBook(id)}
              />
            )}
          </div>
        )}

        {mode === 'editor' && activeBook && activePage && (
          <div className={isMobile ? 'editor-mobile-shell' : 'editor-shell'}>
            <TopBar
              mode="editor"
              book={activeBook}
              theme={theme}
              isMobile={isMobile}
              onThemeChange={handleThemeChange}
              onGoBookshelf={() => setMode('bookshelf')}
              onGoMap={activeBook.isCyoa ? () => setMode('map') : undefined}
              onGoReader={() => {
                setSelectedItemId(null);
                setDrawSettings((d) => ({ ...d, active: false }));
                setMode('reader');
              }}
              onTitleChange={(title) =>
                mutateActiveBook((b) => ({ ...b, title }), false)
              }
              onUndo={handleUndo}
              onRedo={handleRedo}
              canUndo={historyPast.length > 0}
              canRedo={historyFuture.length > 0}
              onExportJson={() => exportBookToJson(activeBook)}
              onPrint={() => window.print()}
            />

            {isMobile ? (
              <>
                {/* Pinned Upper Art Canvas + Quick-Size Strip */}
                <div className="mobile-canvas-region">
                  <StoryCanvas
                    page={activePage}
                    pageLabel={getPageDisplayLabel(activeBook.pages, activePageIndex, {
                      includeTotal: true,
                    })}
                    bookType={activeBook.bookType}
                    selectedItemId={selectedItemId}
                    backgroundSelected={backgroundSelected}
                    drawSettings={drawSettings}
                    isMobile={true}
                    isTouch={isTouch}
                    hideNarration={true}
                    onOpenMobileInspector={() => setMobileTab('edit')}
                    onOpenMobileScenes={() => {
                      setDockTab('scenes');
                      setSceneFocusTick((n) => n + 1);
                      setMobileTab('scenes');
                    }}
                    onSelectItem={handleSelectItem}
                    onSelectBackground={handleSelectBackground}
                    onEditBackground={handleEditBackground}
                    onEditCoverField={handleEditCoverField}
                    onUpdateItem={handleUpdateItem}
                    onCommitHistory={commitPendingHistory}
                    onDeleteItem={handleDeleteItem}
                    onDuplicateItem={handleDuplicateItem}
                    onDropSticker={(s, x, y) => handleAddSticker(s, x, y)}
                    onAddDrawing={handleAddDrawing}
                    onStopDrawMode={() => setDrawSettings((d) => ({ ...d, active: false }))}
                    onUpdatePageMeta={(patch) =>
                      mutateActiveBook(
                        (b) => ({
                          ...b,
                          pages: b.pages.map((p) =>
                            p.id === activePage.id ? { ...p, ...patch } : p,
                          ),
                        }),
                        false,
                      )
                    }
                  />
                </div>

                {/* Scrollable Lower Tray cycling through Stickers, Scenes, Shapes, Words, Edit, Pages */}
                <div className="mobile-tray">
                  {(mobileTab === 'stickers' ||
                    mobileTab === 'scenes' ||
                    mobileTab === 'shapes' ||
                    mobileTab === 'text' ||
                    mobileTab === 'draw' ||
                    mobileTab === 'uploads') && (
                    <AssetDock
                      activeTab={mobileTab}
                      onTabChange={(t) => {
                        setDockTab(t);
                        setMobileTab(t);
                      }}
                      bookType={activeBook.bookType}
                      page={activePage}
                      isPageFull={activePage.items.length >= MAX_ITEMS_PER_PAGE}
                      recentStickerIds={recentStickerIds}
                      customAssets={customAssets}
                      drawSettings={drawSettings}
                      hideRail={true}
                      isMobile={true}
                      activeComicPanel={activeComicPanel}
                      onActiveComicPanelChange={setActiveComicPanel}
                      sceneFocusTick={sceneFocusTick}
                      onDrawSettingsChange={setDrawSettings}
                      onAddSticker={(s) => handleAddSticker(s)}
                      onAddShape={handleAddShape}
                      onAddDialogue={handleAddDialogue}
                      onAddWordArt={handleAddWordArt}
                      onSetBackground={handleSetBackground}
                      onSetForeground={(fgId) =>
                        mutateActiveBook((b) => ({
                          ...b,
                          pages: b.pages.map((p) =>
                            p.id === activePage.id ? { ...p, foregroundId: fgId } : p,
                          ),
                        }))
                      }
                      onSetForegroundOpacity={(opacity) =>
                        mutateActiveBook(
                          (b) => ({
                            ...b,
                            pages: b.pages.map((p) =>
                              p.id === activePage.id ? { ...p, foregroundOpacity: opacity } : p,
                            ),
                          }),
                          false,
                        )
                      }
                      onUploadAsset={(f, k) => void handleUploadAsset(f, k)}
                      onDeleteCustomAsset={(id) => void handleDeleteCustomAsset(id)}
                    />
                  )}

                  {mobileTab === 'words' && (
                    <MobileNarrationPanel
                      page={activePage}
                      bookType={activeBook.bookType}
                      onCommitHistory={commitPendingHistory}
                      onUpdatePageMeta={(patch) =>
                        mutateActiveBook(
                          (b) => ({
                            ...b,
                            pages: b.pages.map((p) =>
                              p.id === activePage.id ? { ...p, ...patch } : p,
                            ),
                          }),
                          false,
                        )
                      }
                    />
                  )}

                  {mobileTab === 'edit' && (
                    <div className="mobile-inspector-wrap">
                      <InspectorPanel
                        page={activePage}
                        bookType={activeBook.bookType}
                        selectedItem={selectedItem}
                        backgroundSelected={backgroundSelected}
                        bgEditPulse={bgEditPulse}
                        activeComicPanel={activeComicPanel}
                        onActiveComicPanelChange={setActiveComicPanel}
                        onOpenScenesTab={() => {
                          setDockTab('scenes');
                          setSceneFocusTick((n) => n + 1);
                          setMobileTab('scenes');
                        }}
                        onCommitHistory={commitPendingHistory}
                        onSelectItem={handleSelectItem}
                        onUpdateItem={handleUpdateItem}
                        onReorderItem={handleReorderItem}
                        onDuplicateItem={handleDuplicateItem}
                        onDeleteItem={handleDeleteItem}
                        onSetComicLayout={(layout) =>
                          mutateActiveBook((b) => ({
                            ...b,
                            pages: b.pages.map((p) =>
                              p.id === activePage.id ? { ...p, panelLayout: layout } : p,
                            ),
                          }))
                        }
                        onUpdateBackground={(bg, panelIndex) => {
                          mutateActiveBook(
                            (b) => ({
                              ...b,
                              pages: b.pages.map((p) => {
                                if (p.id !== activePage.id) return p;
                                if (panelIndex !== undefined) {
                                  return {
                                    ...p,
                                    panelBackgrounds: {
                                      ...(p.panelBackgrounds ?? {}),
                                      [panelIndex]: bg,
                                    },
                                  };
                                }
                                return { ...p, background: bg };
                              }),
                            }),
                            false,
                          );
                        }}
                        onClearForeground={() =>
                          mutateActiveBook((b) => ({
                            ...b,
                            pages: b.pages.map((p) =>
                              p.id === activePage.id ? { ...p, foregroundId: null } : p,
                            ),
                          }))
                        }
                      />
                    </div>
                  )}

                  {mobileTab === 'logic' && activeBook.isCyoa && (
                    <div className="mobile-inspector-wrap">
                      <PageLogicPanel
                        book={activeBook}
                        page={activePage}
                        isMobile={true}
                        onUpdatePage={handleUpdatePage}
                        onSelectPage={(id) => {
                          setActivePageId(id);
                          setSelectedItemId(null);
                          setBackgroundSelected(false);
                          setActiveComicPanel(0);
                        }}
                        onCreateLinkedPage={handleCreateLinkedPage}
                        onUpdateChoiceButtonTheme={handleUpdateChoiceButtonTheme}
                        onOpenMap={() => setMode('map')}
                      />
                    </div>
                  )}

                  {mobileTab === 'pages' && (
                    <div className="mobile-pages-panel">
                      <PageFilmstrip
                        pages={activeBook.pages}
                        bookType={activeBook.bookType}
                        activePageId={activePage.id}
                        maxPages={maxPagesForActiveBook}
                        isCyoa={Boolean(activeBook.isCyoa)}
                        orphanPageIds={cyoaAnalysis?.orphanPageIds}
                        brokenChoicePageIds={cyoaAnalysis?.brokenChoicePageIds}
                        onSelectPage={(id) => {
                          setActivePageId(id);
                          setSelectedItemId(null);
                          setBackgroundSelected(false);
                          setActiveComicPanel(0);
                        }}
                        onAddPage={handleAddPage}
                        onAddCover={handleAddCover}
                        onDuplicatePage={handleDuplicatePage}
                        onDeletePage={handleDeletePage}
                        onMovePage={handleMovePage}
                      />
                      <div className="mobile-export-row">
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ flex: 1 }}
                          onClick={() => exportBookToJson(activeBook)}
                        >
                          <Download size={14} />
                          Export JSON
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm"
                          style={{ flex: 1 }}
                          onClick={() => window.print()}
                        >
                          <Printer size={14} />
                          Print / PDF
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Horizontal Tab Bar */}
                <nav
                  id="mobile-bottom-nav"
                  className="mobile-bottom-nav"
                  aria-label="Mobile studio tools"
                >
                  {[
                    { id: 'stickers' as const, label: 'Stickers', icon: Smile, badge: false },
                    { id: 'scenes' as const, label: 'Scenes', icon: ImageIcon, badge: false },
                    { id: 'shapes' as const, label: 'Shapes', icon: Shapes, badge: false },
                    { id: 'text' as const, label: 'Bubbles', icon: MessageSquare, badge: false },
                    { id: 'draw' as const, label: 'Draw', icon: Brush, badge: false },
                    { id: 'words' as const, label: 'Words', icon: FileText, badge: false },
                    { id: 'edit' as const, label: 'Edit', icon: SlidersHorizontal, badge: Boolean(selectedItem || backgroundSelected) },
                    ...(activeBook.isCyoa
                      ? [
                          {
                            id: 'logic' as const,
                            label: 'Logic',
                            icon: GitBranch,
                            badge: Boolean(
                              cyoaAnalysis &&
                                (cyoaAnalysis.orphanPageIds.has(activePage.id) ||
                                  cyoaAnalysis.brokenChoicePageIds.has(activePage.id)),
                            ),
                          },
                        ]
                      : []),
                    { id: 'pages' as const, label: 'Pages', icon: Layers, badge: false },
                    { id: 'uploads' as const, label: 'Uploads', icon: Upload, badge: false },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = mobileTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        id={`mobile-tab-${item.id}`}
                        className={`mobile-nav-btn ${active ? 'active' : ''}`}
                        onClick={() => {
                          setMobileTab(item.id);
                          if (item.id !== 'draw' && drawSettings.active) {
                            setDrawSettings((d) => ({ ...d, active: false }));
                          }
                          if (
                            item.id === 'stickers' ||
                            item.id === 'scenes' ||
                            item.id === 'shapes' ||
                            item.id === 'text' ||
                            item.id === 'draw' ||
                            item.id === 'uploads'
                          ) {
                            setDockTab(item.id);
                          }
                        }}
                      >
                        <Icon size={17} />
                        <span>{item.label}</span>
                        {item.badge && <span className="mobile-nav-dot" />}
                      </button>
                    );
                  })}
                </nav>
              </>
            ) : (
              <>
                <div className="editor-workspace">
                  <AssetDock
                    activeTab={dockTab}
                    onTabChange={setDockTab}
                    bookType={activeBook.bookType}
                    page={activePage}
                    isPageFull={activePage.items.length >= MAX_ITEMS_PER_PAGE}
                    recentStickerIds={recentStickerIds}
                    customAssets={customAssets}
                    drawSettings={drawSettings}
                    activeComicPanel={activeComicPanel}
                    onActiveComicPanelChange={setActiveComicPanel}
                    sceneFocusTick={sceneFocusTick}
                    onDrawSettingsChange={setDrawSettings}
                    onAddSticker={(s) => handleAddSticker(s)}
                    onAddShape={handleAddShape}
                    onAddDialogue={handleAddDialogue}
                    onAddWordArt={handleAddWordArt}
                    onSetBackground={handleSetBackground}
                    onSetForeground={(fgId) =>
                      mutateActiveBook((b) => ({
                        ...b,
                        pages: b.pages.map((p) =>
                          p.id === activePage.id ? { ...p, foregroundId: fgId } : p,
                        ),
                      }))
                    }
                    onSetForegroundOpacity={(opacity) =>
                      mutateActiveBook(
                        (b) => ({
                          ...b,
                          pages: b.pages.map((p) =>
                            p.id === activePage.id ? { ...p, foregroundOpacity: opacity } : p,
                          ),
                        }),
                        false,
                      )
                    }
                    onUploadAsset={(f, k) => void handleUploadAsset(f, k)}
                    onDeleteCustomAsset={(id) => void handleDeleteCustomAsset(id)}
                  />

                  <StoryCanvas
                    page={activePage}
                    pageLabel={getPageDisplayLabel(activeBook.pages, activePageIndex, {
                      includeTotal: true,
                    })}
                    bookType={activeBook.bookType}
                    selectedItemId={selectedItemId}
                    backgroundSelected={backgroundSelected}
                    drawSettings={drawSettings}
                    isMobile={false}
                    isTouch={isTouch}
                    onSelectItem={handleSelectItem}
                    onSelectBackground={handleSelectBackground}
                    onEditBackground={handleEditBackground}
                    onEditCoverField={handleEditCoverField}
                    onUpdateItem={handleUpdateItem}
                    onCommitHistory={commitPendingHistory}
                    onDeleteItem={handleDeleteItem}
                    onDuplicateItem={handleDuplicateItem}
                    onDropSticker={(s, x, y) => handleAddSticker(s, x, y)}
                    onAddDrawing={handleAddDrawing}
                    onStopDrawMode={() => setDrawSettings((d) => ({ ...d, active: false }))}
                    onUpdatePageMeta={(patch) =>
                      mutateActiveBook(
                        (b) => ({
                          ...b,
                          pages: b.pages.map((p) =>
                            p.id === activePage.id ? { ...p, ...patch } : p,
                          ),
                        }),
                        false,
                      )
                    }
                  />

                  <InspectorPanel
                    book={activeBook}
                    page={activePage}
                    bookType={activeBook.bookType}
                    selectedItem={selectedItem}
                    backgroundSelected={backgroundSelected}
                    bgEditPulse={bgEditPulse}
                    activeComicPanel={activeComicPanel}
                    onActiveComicPanelChange={setActiveComicPanel}
                    onOpenScenesTab={() => {
                      setDockTab('scenes');
                      setSceneFocusTick((n) => n + 1);
                    }}
                    onCommitHistory={commitPendingHistory}
                    onSelectItem={handleSelectItem}
                    onUpdateItem={handleUpdateItem}
                    onReorderItem={handleReorderItem}
                    onDuplicateItem={handleDuplicateItem}
                    onDeleteItem={handleDeleteItem}
                    onSetComicLayout={(layout) =>
                      mutateActiveBook((b) => ({
                        ...b,
                        pages: b.pages.map((p) =>
                          p.id === activePage.id ? { ...p, panelLayout: layout } : p,
                        ),
                      }))
                    }
                    onUpdateBackground={(bg, panelIndex) => {
                      mutateActiveBook(
                        (b) => ({
                          ...b,
                          pages: b.pages.map((p) => {
                            if (p.id !== activePage.id) return p;
                            if (panelIndex !== undefined) {
                              return {
                                ...p,
                                panelBackgrounds: {
                                  ...(p.panelBackgrounds ?? {}),
                                  [panelIndex]: bg,
                                },
                              };
                            }
                            return { ...p, background: bg };
                          }),
                        }),
                        false,
                      );
                    }}
                    onClearForeground={() =>
                      mutateActiveBook((b) => ({
                        ...b,
                        pages: b.pages.map((p) =>
                          p.id === activePage.id ? { ...p, foregroundId: null } : p,
                        ),
                      }))
                    }
                    onUpdatePage={handleUpdatePage}
                    onSelectPage={(id) => {
                      setActivePageId(id);
                      setSelectedItemId(null);
                      setBackgroundSelected(false);
                      setActiveComicPanel(0);
                    }}
                    onCreateLinkedPage={handleCreateLinkedPage}
                    onUpdateChoiceButtonTheme={handleUpdateChoiceButtonTheme}
                    onOpenMap={() => setMode('map')}
                  />
                </div>

                <PageFilmstrip
                  pages={activeBook.pages}
                  bookType={activeBook.bookType}
                  activePageId={activePage.id}
                  maxPages={maxPagesForActiveBook}
                  isCyoa={Boolean(activeBook.isCyoa)}
                  orphanPageIds={cyoaAnalysis?.orphanPageIds}
                  brokenChoicePageIds={cyoaAnalysis?.brokenChoicePageIds}
                  onSelectPage={(id) => {
                    setActivePageId(id);
                    setSelectedItemId(null);
                    setBackgroundSelected(false);
                    setActiveComicPanel(0);
                  }}
                  onAddPage={handleAddPage}
                  onAddCover={handleAddCover}
                  onDuplicatePage={handleDuplicatePage}
                  onDeletePage={handleDeletePage}
                  onMovePage={handleMovePage}
                />
              </>
            )}
          </div>
        )}

        {mode === 'map' && activeBook && activePage && (
          <div className="story-map-shell">
            <TopBar
              mode="map"
              book={activeBook}
              theme={theme}
              isMobile={isMobile}
              onThemeChange={handleThemeChange}
              onGoBookshelf={() => setMode('bookshelf')}
              onGoEditor={() => setMode('editor')}
              onGoReader={() => setMode('reader')}
              onUndo={handleUndo}
              onRedo={handleRedo}
              canUndo={historyPast.length > 0}
              canRedo={historyFuture.length > 0}
            />
            <StoryMapView
              book={activeBook}
              activePageId={activePage.id}
              onSelectAndEditPage={(id) => {
                setActivePageId(id);
                setSelectedItemId(null);
                setBackgroundSelected(false);
                setMode('editor');
              }}
              onUpdatePage={handleUpdatePage}
              onBatchUpdatePositions={handleBatchUpdatePositions}
              onCreateLinkedPage={handleCreateLinkedPage}
              onAddStandalonePage={handleAddPage}
            />
          </div>
        )}

        {mode === 'reader' && activeBook && (
          <div className="reader-shell">
            <TopBar
              mode="reader"
              book={activeBook}
              theme={theme}
              isMobile={isMobile}
              onThemeChange={handleThemeChange}
              onGoBookshelf={() => setMode('bookshelf')}
              onGoEditor={() => setMode('editor')}
              onGoMap={activeBook.isCyoa ? () => setMode('map') : undefined}
              onPrint={() => window.print()}
            />
            <BookReader
              book={activeBook}
              initialPageIndex={0}
              isMobile={isMobile}
              onExit={() => setMode('editor')}
            />
          </div>
        )}

        {newModalMode && (
          <NewBookModal
            initialMode={newModalMode}
            onClose={() => setNewModalMode(null)}
            onCreate={(opts) => void handleCreateBook(opts)}
            onCreateFromBook={(book) => void handleCreatePrebuiltBook(book)}
          />
        )}

        {toast && <div className="toast" role="status">{toast}</div>}
      </div>

      {/* Dedicated Print / Save PDF Layout */}
      {activeBook && <PrintBookView book={activeBook} />}
    </>
  );
}
