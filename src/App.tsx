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
  type FillPaint,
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

const MAX_HISTORY_STEPS = 50;

/**
 * Shallow-safe deep clone that copies plain objects/arrays while returning
 * immutable primitives (including large base64 image strings) by reference.
 */
function cloneBook<T>(val: T): T {
  if (val === null || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.map((item) => cloneBook(item)) as unknown as T;
  const copy: Record<string, unknown> = {};
  for (const key of Object.keys(val as Record<string, unknown>)) {
    copy[key] = cloneBook((val as Record<string, unknown>)[key]);
  }
  return copy as T;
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
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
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
  const [toast, setToast] = useState<{
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [drawSettings, setDrawSettings] = useState<DrawSettings>({
    active: false,
    brushStyle: 'marker',
    strokeColor: '#231F20',
    strokeWidth: 6,
    fillColor: 'transparent',
    autoClose: false,
  });

  // Undo/Redo stacks for the active book (session-only, up to MAX_HISTORY_STEPS)
  const [historyPast, setHistoryPast] = useState<StoryBook[]>([]);
  const [historyFuture, setHistoryFuture] = useState<StoryBook[]>([]);
  const [hasPendingEdit, setHasPendingEdit] = useState(false);
  const pendingSnapshotRef = useRef<StoryBook | null>(null);
  const booksRef = useRef<StoryBook[]>([]);
  const handleUndoRef = useRef<() => void>(() => {});
  const importInputRef = useRef<HTMLInputElement>(null);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    booksRef.current = books;
  }, [books]);

  const setSelectedItemId = useCallback((id: string | null) => {
    setSelectedItemIds(id ? [id] : []);
  }, []);

  const showToast = useCallback(
    (msg: string, action?: { label: string; onAction: () => void }) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({
        message: msg,
        actionLabel: action?.label,
        onAction: action?.onAction,
      });
      toastTimerRef.current = window.setTimeout(
        () => {
          setToast((curr) => (curr?.message === msg ? null : curr));
        },
        action ? 5200 : 2800,
      );
    },
    [],
  );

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
  const selectedItems = useMemo(() => {
    if (!activePage || selectedItemIds.length === 0) return [];
    const idSet = new Set(selectedItemIds);
    return activePage.items.filter((i) => idSet.has(i.id));
  }, [activePage, selectedItemIds]);
  const selectedItemId = selectedItemIds.length === 1 ? selectedItemIds[0] : null;
  const selectedItem = selectedItems.length === 1 ? selectedItems[0] : null;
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
      const prev = booksRef.current;
      const idx = prev.findIndex((b) => b.id === activeBookId);
      if (idx === -1) return;
      const current = prev[idx];

      if (pushHistory) {
        const pending = pendingSnapshotRef.current;
        const toPush: StoryBook[] = [];
        if (pending) {
          pendingSnapshotRef.current = null;
          setHasPendingEdit(false);
          toPush.push(pending);
        }
        const currentClone = cloneBook(current);
        if (!pending || pending.updatedAt !== currentClone.updatedAt) {
          toPush.push(currentClone);
        }
        setHistoryPast((past) => [...past, ...toPush].slice(-MAX_HISTORY_STEPS));
        setHistoryFuture([]);
      } else if (!pendingSnapshotRef.current) {
        pendingSnapshotRef.current = cloneBook(current);
        setHasPendingEdit(true);
        setHistoryFuture([]);
      }

      const updated = {
        ...updater(current),
        updatedAt: new Date().toISOString(),
      };
      const next = [...prev];
      next[idx] = updated;
      booksRef.current = next;
      setBooks(next);
      scheduleSave(updated);
    },
    [activeBookId, scheduleSave],
  );

  const commitPendingHistory = useCallback(() => {
    if (pendingSnapshotRef.current) {
      const snap = pendingSnapshotRef.current;
      pendingSnapshotRef.current = null;
      setHasPendingEdit(false);
      setHistoryPast((past) => [...past, snap].slice(-MAX_HISTORY_STEPS));
      setHistoryFuture([]);
    }
  }, []);

  const handleSelectItem = useCallback(
    (
      id: string | null,
      opts?: { shiftKey?: boolean; drillIntoMember?: boolean },
    ) => {
      setBackgroundSelected(false);
      if (!id) {
        setSelectedItemIds([]);
        return;
      }
      const items = activePage?.items ?? [];
      const clicked = items.find((i) => i.id === id);
      if (!clicked) return;

      const expandIds = (item: CanvasItem): string[] => {
        if (!opts?.drillIntoMember && item.groupId) {
          const members = items.filter((m) => m.groupId === item.groupId).map((m) => m.id);
          return members.length > 0 ? members : [item.id];
        }
        return [item.id];
      };

      if (opts?.shiftKey || (multiSelectMode && !opts?.drillIntoMember)) {
        const groupIds = expandIds(clicked);
        setSelectedItemIds((prev) => {
          const prevSet = new Set(prev);
          const allSelected = groupIds.every((gid) => prevSet.has(gid));
          if (allSelected) {
            return prev.filter((pid) => !groupIds.includes(pid));
          }
          const next = [...prev];
          for (const gid of groupIds) {
            if (!prevSet.has(gid)) next.push(gid);
          }
          return next;
        });
        return;
      }

      setSelectedItemIds(expandIds(clicked));
    },
    [activePage, multiSelectMode],
  );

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
    const current = booksRef.current.find((b) => b.id === activeBookId);
    if (!current) return;
    const pending = pendingSnapshotRef.current;
    if (!pending && historyPast.length === 0) return;

    let prevBook: StoryBook;
    let remaining: number;
    if (pending) {
      prevBook = pending;
      pendingSnapshotRef.current = null;
      setHasPendingEdit(false);
      remaining = historyPast.length;
    } else {
      prevBook = historyPast[historyPast.length - 1];
      setHistoryPast((past) => past.slice(0, -1));
      remaining = historyPast.length - 1;
    }

    setHistoryFuture((fut) => [cloneBook(current), ...fut].slice(0, MAX_HISTORY_STEPS));
    const nextBooks = booksRef.current.map((b) => (b.id === current.id ? prevBook : b));
    booksRef.current = nextBooks;
    setBooks(nextBooks);
    scheduleSave(prevBook);
    setSelectedItemIds([]);
    setMultiSelectMode(false);
    setBackgroundSelected(false);
    if (!prevBook.pages.some((p) => p.id === activePageId)) {
      setActivePageId(prevBook.pages[0]?.id ?? null);
    }
    showToast(remaining > 0 ? `Undid change (${remaining} more available)` : 'Undid change');
  }, [activeBookId, activePageId, historyPast, scheduleSave, showToast]);

  useEffect(() => {
    handleUndoRef.current = handleUndo;
  }, [handleUndo]);

  const handleRedo = useCallback(() => {
    const current = booksRef.current.find((b) => b.id === activeBookId);
    if (!current || historyFuture.length === 0) return;
    const nextBook = historyFuture[0];
    const remaining = historyFuture.length - 1;
    pendingSnapshotRef.current = null;
    setHasPendingEdit(false);
    setHistoryFuture((fut) => fut.slice(1));
    setHistoryPast((past) => [...past, cloneBook(current)].slice(-MAX_HISTORY_STEPS));
    const nextBooks = booksRef.current.map((b) => (b.id === current.id ? nextBook : b));
    booksRef.current = nextBooks;
    setBooks(nextBooks);
    scheduleSave(nextBook);
    setSelectedItemIds([]);
    setMultiSelectMode(false);
    setBackgroundSelected(false);
    if (!nextBook.pages.some((p) => p.id === activePageId)) {
      setActivePageId(nextBook.pages[0]?.id ?? null);
    }
    showToast(remaining > 0 ? `Redid change (${remaining} more available)` : 'Redid change');
  }, [activeBookId, activePageId, historyFuture, scheduleSave, showToast]);

  const handleThemeChange = (next: StudioTheme) => {
    setTheme(next);
    setStudioTheme(next);
  };

  const resetHistory = () => {
    pendingSnapshotRef.current = null;
    setHasPendingEdit(false);
    setHistoryPast([]);
    setHistoryFuture([]);
  };

  const openBook = (bookId: string, targetMode: 'editor' | 'reader') => {
    const found = booksRef.current.find((b) => b.id === bookId) ?? books.find((b) => b.id === bookId);
    if (!found) return;
    setActiveBookId(bookId);
    setActivePageId(found.pages[0]?.id ?? null);
    setSelectedItemIds([]);
    setMultiSelectMode(false);
    setBackgroundSelected(false);
    setActiveComicPanel(0);
    resetHistory();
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
    const nextBooks = [newBook, ...booksRef.current];
    booksRef.current = nextBooks;
    setBooks(nextBooks);
    setNewModalMode(null);
    setActiveBookId(newBook.id);
    setActivePageId(newBook.pages[1]?.id ?? newBook.pages[0].id);
    setSelectedItemIds([]);
    setMultiSelectMode(false);
    resetHistory();
    setMode('editor');
    showToast(
      newBook.isCyoa
        ? `Created CYOA "${newBook.title}" (up to 100 pages)`
        : `Created "${newBook.title}"`,
    );
  };

  const handleCreatePrebuiltBook = async (newBook: StoryBook) => {
    await saveBook(newBook);
    const nextBooks = [newBook, ...booksRef.current];
    booksRef.current = nextBooks;
    setBooks(nextBooks);
    setNewModalMode(null);
    setActiveBookId(newBook.id);
    setActivePageId(newBook.pages[1]?.id ?? newBook.pages[0].id);
    setSelectedItemIds([]);
    setMultiSelectMode(false);
    resetHistory();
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
    fillPaint?: FillPaint;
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
      ...(opts.fillPaint ? { fillPaint: opts.fillPaint } : {}),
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
      ...(drawSettings.strokePaint ? { strokePaint: drawSettings.strokePaint } : {}),
      strokeWidth: drawSettings.strokeWidth,
      fillColor: closed ? drawSettings.fillColor : 'transparent',
      ...(closed && drawSettings.fillColor !== 'transparent' && drawSettings.fillPaint
        ? { fillPaint: drawSettings.fillPaint }
        : {}),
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

  const handleUpdateItemsBatch = useCallback(
    (updates: Record<string, Partial<CanvasItem>>, commitHistory = false) => {
      if (!activePage) return;
      mutateActiveBook(
        (book) => ({
          ...book,
          pages: book.pages.map((p) =>
            p.id === activePage.id
              ? {
                  ...p,
                  items: p.items.map((item) =>
                    updates[item.id] ? ({ ...item, ...updates[item.id] } as CanvasItem) : item,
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

  const dissolveOrphanGroups = (items: CanvasItem[]): CanvasItem[] => {
    const counts = new Map<string, number>();
    for (const it of items) {
      if (it.groupId) counts.set(it.groupId, (counts.get(it.groupId) ?? 0) + 1);
    }
    return items.map((it) => {
      if (it.groupId && (counts.get(it.groupId) ?? 0) <= 1) {
        const next = { ...it };
        delete next.groupId;
        delete next.groupName;
        return next as CanvasItem;
      }
      return it;
    });
  };

  const handleDeleteItem = useCallback(
    (id: string) => {
      if (!activePage) return;
      mutateActiveBook((book) => ({
        ...book,
        pages: book.pages.map((p) =>
          p.id === activePage.id
            ? { ...p, items: dissolveOrphanGroups(p.items.filter((i) => i.id !== id)) }
            : p,
        ),
      }));
      setSelectedItemIds((prev) => prev.filter((x) => x !== id));
      showToast('Deleted item', {
        label: 'Undo',
        onAction: () => handleUndoRef.current(),
      });
    },
    [activePage, mutateActiveBook, showToast],
  );

  const handleDeleteSelected = useCallback(
    (idsOverride?: string[]) => {
      if (!activePage) return;
      const ids = idsOverride ?? selectedItemIds;
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      mutateActiveBook((book) => ({
        ...book,
        pages: book.pages.map((p) =>
          p.id === activePage.id
            ? { ...p, items: dissolveOrphanGroups(p.items.filter((i) => !idSet.has(i.id))) }
            : p,
        ),
      }));
      setSelectedItemIds([]);
      setMultiSelectMode(false);
      showToast(
        ids.length === 1 ? 'Deleted item' : `Deleted ${ids.length} items`,
        {
          label: 'Undo',
          onAction: () => handleUndoRef.current(),
        },
      );
    },
    [activePage, selectedItemIds, mutateActiveBook, showToast],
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
    delete copy.groupId;
    delete copy.groupName;
    addItemToActivePage(copy);
  };

  const handleDuplicateSelected = (idsOverride?: string[]) => {
    if (!activePage) return;
    const ids = idsOverride ?? selectedItemIds;
    if (ids.length === 0) return;
    if (ids.length === 1) {
      handleDuplicateItem(ids[0]);
      return;
    }
    const idSet = new Set(ids);
    const targets = activePage.items.filter((i) => idSet.has(i.id));
    if (targets.length === 0) return;
    if (activePage.items.length + targets.length > MAX_ITEMS_PER_PAGE) {
      showToast(
        `Need ${targets.length} free slots (${activePage.items.length} / ${MAX_ITEMS_PER_PAGE} used).`,
      );
      return;
    }
    const baseZ = nextZIndex(activePage);
    const groupMap = new Map<string, string>();
    const copies: CanvasItem[] = targets.map((t, idx) => {
      const cloned: CanvasItem = JSON.parse(JSON.stringify(t));
      cloned.id = makeId(t.kind.slice(0, 3));
      cloned.x = Math.min(94, t.x + 4);
      cloned.y = Math.min(94, t.y + 4);
      cloned.zIndex = baseZ + idx;
      if (t.groupId) {
        if (!groupMap.has(t.groupId)) {
          groupMap.set(t.groupId, makeId('grp'));
        }
        cloned.groupId = groupMap.get(t.groupId);
      }
      return cloned;
    });
    mutateActiveBook((book) => ({
      ...book,
      pages: book.pages.map((p) =>
        p.id === activePage.id ? { ...p, items: [...p.items, ...copies] } : p,
      ),
    }));
    setSelectedItemIds(copies.map((c) => c.id));
    showToast(`Duplicated ${copies.length} items`);
  };

  const handleGroupSelected = useCallback(
    (customName?: string) => {
      if (!activePage || selectedItemIds.length < 2) return;
      const idSet = new Set(selectedItemIds);
      const targets = activePage.items.filter((i) => idSet.has(i.id));
      if (targets.length < 2) return;
      const existingGroupIds = new Set(
        targets.map((t) => t.groupId).filter((x): x is string => Boolean(x)),
      );
      const nextGroupId = makeId('grp');
      const groupCount =
        new Set(activePage.items.map((i) => i.groupId).filter(Boolean)).size + 1;
      const nextGroupName = customName?.trim() || `Group ${groupCount}`;
      mutateActiveBook((book) => ({
        ...book,
        pages: book.pages.map((p) =>
          p.id === activePage.id
            ? {
                ...p,
                items: p.items.map((item) =>
                  idSet.has(item.id) || (item.groupId && existingGroupIds.has(item.groupId))
                    ? { ...item, groupId: nextGroupId, groupName: nextGroupName }
                    : item,
                ),
              }
            : p,
        ),
      }));
      setMultiSelectMode(false);
      showToast(`Grouped ${targets.length} items as "${nextGroupName}"`);
    },
    [activePage, selectedItemIds, mutateActiveBook, showToast],
  );

  const handleUngroupSelected = useCallback(
    (groupIdOverride?: string) => {
      if (!activePage) return;
      const idSet = new Set(selectedItemIds);
      const groupIds = groupIdOverride
        ? new Set([groupIdOverride])
        : new Set(
            activePage.items
              .filter((i) => idSet.has(i.id) && i.groupId)
              .map((i) => i.groupId as string),
          );
      if (groupIds.size === 0) return;
      mutateActiveBook((book) => ({
        ...book,
        pages: book.pages.map((p) =>
          p.id === activePage.id
            ? {
                ...p,
                items: p.items.map((item) => {
                  if (item.groupId && groupIds.has(item.groupId)) {
                    const next = { ...item };
                    delete next.groupId;
                    delete next.groupName;
                    return next as CanvasItem;
                  }
                  return item;
                }),
              }
            : p,
        ),
      }));
      showToast('Ungrouped items');
    },
    [activePage, selectedItemIds, mutateActiveBook, showToast],
  );

  const handleRenameGroup = useCallback(
    (groupId: string, name: string, commitHistory = false) => {
      if (!activePage) return;
      mutateActiveBook(
        (book) => ({
          ...book,
          pages: book.pages.map((p) =>
            p.id === activePage.id
              ? {
                  ...p,
                  items: p.items.map((item) =>
                    item.groupId === groupId ? { ...item, groupName: name } : item,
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

  const handleTransferItemsToPages = useCallback(
    (itemIds: string[], targetPageIds: string[], mode: 'copy' | 'move') => {
      if (!activeBook || !activePage || itemIds.length === 0 || targetPageIds.length === 0) return;
      const idSet = new Set(itemIds);
      const sources = activePage.items.filter((i) => idSet.has(i.id));
      if (sources.length === 0) return;

      const uniqueTargets = Array.from(new Set(targetPageIds)).filter(
        (pid) => pid !== activePage.id,
      );
      if (uniqueTargets.length === 0) {
        showToast('Pick a different page to copy or move to.');
        return;
      }

      const appliedTargets: string[] = [];
      const skippedNames: string[] = [];
      for (const tid of uniqueTargets) {
        const idx = activeBook.pages.findIndex((p) => p.id === tid);
        if (idx === -1) continue;
        const pageObj = activeBook.pages[idx];
        if (pageObj.items.length + sources.length > MAX_ITEMS_PER_PAGE) {
          skippedNames.push(getPageDisplayLabel(activeBook.pages, idx, { short: true }));
        } else {
          appliedTargets.push(tid);
        }
      }

      if (appliedTargets.length === 0) {
        showToast(
          `Skipped: ${skippedNames.join(', ')} would exceed ${MAX_ITEMS_PER_PAGE} items.`,
        );
        return;
      }

      const appliedSet = new Set(appliedTargets);
      mutateActiveBook((book) => ({
        ...book,
        pages: book.pages.map((p) => {
          if (mode === 'move' && p.id === activePage.id) {
            return {
              ...p,
              items: dissolveOrphanGroups(p.items.filter((i) => !idSet.has(i.id))),
            };
          }
          if (appliedSet.has(p.id)) {
            const baseZ = nextZIndex(p);
            const groupMap = new Map<string, string>();
            const cloned: CanvasItem[] = sources.map((src, idx) => {
              const copy: CanvasItem = JSON.parse(JSON.stringify(src));
              copy.id = makeId(src.kind.slice(0, 3));
              copy.zIndex = baseZ + idx;
              if (src.groupId) {
                if (!groupMap.has(src.groupId)) {
                  groupMap.set(src.groupId, makeId('grp'));
                }
                copy.groupId = groupMap.get(src.groupId);
              }
              return copy;
            });
            return { ...p, items: [...p.items, ...cloned] };
          }
          return p;
        }),
      }), true);

      if (mode === 'move') {
        setSelectedItemIds([]);
        setMultiSelectMode(false);
      }

      const firstTargetId = appliedTargets[0];
      const firstTargetIdx = activeBook.pages.findIndex((p) => p.id === firstTargetId);
      const firstTargetLabel = getPageDisplayLabel(activeBook.pages, firstTargetIdx, { short: true });
      const itemLabel =
        sources.length > 1
          ? sources.every((s) => s.groupId && s.groupId === sources[0].groupId)
            ? sources[0].groupName || 'Group'
            : `${sources.length} items`
          : 'Item';
      const skipNote = skippedNames.length > 0 ? ` (skipped full: ${skippedNames.join(', ')})` : '';
      const destNote =
        appliedTargets.length === 1
          ? firstTargetLabel
          : `${appliedTargets.length} pages`;

      showToast(
        `${mode === 'move' ? 'Moved' : 'Copied'} ${itemLabel} to ${destNote}${skipNote}`,
        {
          label: `Jump → ${firstTargetLabel}`,
          onAction: () => {
            setActivePageId(firstTargetId);
            setSelectedItemIds([]);
            setBackgroundSelected(false);
            setActiveComicPanel(0);
          },
        },
      );
    },
    [activeBook, activePage, mutateActiveBook, showToast],
  );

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
    showToast(`Deleted "${deletedLabel}"`, {
      label: 'Undo',
      onAction: () => handleUndoRef.current(),
    });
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

  const handleSwapPages = (pageIdA: string, pageIdB: string) => {
    if (!activeBook || pageIdA === pageIdB) return;
    const idxA = activeBook.pages.findIndex((p) => p.id === pageIdA);
    const idxB = activeBook.pages.findIndex((p) => p.id === pageIdB);
    if (idxA === -1 || idxB === -1) return;
    if (activeBook.pages[idxA].role !== 'story' || activeBook.pages[idxB].role !== 'story') return;
    const labelA = getPageDisplayLabel(activeBook.pages, idxA, { short: true });
    const labelB = getPageDisplayLabel(activeBook.pages, idxB, { short: true });
    mutateActiveBook((book) => {
      const next = [...book.pages];
      const a = next.findIndex((p) => p.id === pageIdA);
      const b = next.findIndex((p) => p.id === pageIdB);
      if (a === -1 || b === -1) return book;
      [next[a], next[b]] = [next[b], next[a]];
      return { ...book, pages: next };
    }, true);
    showToast(`Swapped ${labelA} ↔ ${labelB}`);
  };

  const handleMovePageToSlot = (sourcePageId: string, targetPageId: string) => {
    if (!activeBook || sourcePageId === targetPageId) return;
    const srcIdx = activeBook.pages.findIndex((p) => p.id === sourcePageId);
    const tgtIdx = activeBook.pages.findIndex((p) => p.id === targetPageId);
    if (srcIdx === -1 || tgtIdx === -1) return;
    if (activeBook.pages[srcIdx].role !== 'story' || activeBook.pages[tgtIdx].role !== 'story') return;
    const targetLabel = getPageDisplayLabel(activeBook.pages, tgtIdx, { short: true });
    mutateActiveBook((book) => {
      const next = [...book.pages];
      const s = next.findIndex((p) => p.id === sourcePageId);
      const t = next.findIndex((p) => p.id === targetPageId);
      if (s === -1 || t === -1) return book;
      const [moved] = next.splice(s, 1);
      next.splice(t, 0, moved);
      return { ...book, pages: next };
    }, true);
    showToast(`Moved page to ${targetLabel} & shifted other pages`);
  };

  const handleInsertBeforeAndBump = (beforePageId?: string) => {
    if (!activeBook) return;
    if (activeBook.pages.length >= maxPagesForActiveBook) {
      showToast(`Maximum ${maxPagesForActiveBook} pages reached`);
      return;
    }
    const cfg = BOOK_TYPES[activeBook.bookType];
    const hasFrontCover = activeBook.pages[0]?.role === 'front-cover';
    const targetIdx = beforePageId
      ? activeBook.pages.findIndex((p) => p.id === beforePageId && p.role === 'story')
      : -1;
    const insertAt = targetIdx !== -1 ? targetIdx : hasFrontCover ? 1 : 0;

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
      const next = [...book.pages];
      next.splice(Math.max(0, Math.min(next.length, insertAt)), 0, newPage);
      return { ...book, pages: next };
    }, true);
    setActivePageId(newPage.id);
    setSelectedItemId(null);
    setBackgroundSelected(false);
    setActiveComicPanel(0);
    showToast('Inserted blank page & bumped later pages forward');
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
      } else if (
        mode === 'editor' &&
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === 'g' &&
        !isInput
      ) {
        e.preventDefault();
        if (e.shiftKey) {
          handleUngroupSelected();
        } else {
          handleGroupSelected();
        }
      } else if (mode === 'editor' && e.key === 'Escape') {
        if (drawSettings.active) {
          setDrawSettings((d) => ({ ...d, active: false }));
        } else {
          setSelectedItemIds([]);
          setMultiSelectMode(false);
          setBackgroundSelected(false);
        }
      } else if (
        mode === 'editor' &&
        (e.key === 'Delete' || e.key === 'Backspace') &&
        selectedItemIds.length > 0 &&
        !isInput
      ) {
        e.preventDefault();
        handleDeleteSelected();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    mode,
    selectedItemIds,
    drawSettings.active,
    handleUndo,
    handleRedo,
    handleDeleteSelected,
    handleGroupSelected,
    handleUngroupSelected,
  ]);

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
              onTitleBlur={commitPendingHistory}
              onUndo={handleUndo}
              onRedo={handleRedo}
              canUndo={historyPast.length > 0 || hasPendingEdit}
              canRedo={historyFuture.length > 0}
              undoCount={historyPast.length + (hasPendingEdit ? 1 : 0)}
              redoCount={historyFuture.length}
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
                    selectedItemIds={selectedItemIds}
                    multiSelectMode={multiSelectMode}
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
                    onUpdateItemsBatch={handleUpdateItemsBatch}
                    onCommitHistory={commitPendingHistory}
                    onDeleteItem={handleDeleteItem}
                    onDeleteSelected={handleDeleteSelected}
                    onDuplicateItem={handleDuplicateItem}
                    onDuplicateSelected={handleDuplicateSelected}
                    onGroupSelected={handleGroupSelected}
                    onUngroupSelected={handleUngroupSelected}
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
                      onCommitHistory={commitPendingHistory}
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
                        book={activeBook}
                        page={activePage}
                        bookType={activeBook.bookType}
                        selectedItem={selectedItem}
                        selectedItems={selectedItems}
                        multiSelectMode={multiSelectMode}
                        onToggleMultiSelectMode={() => setMultiSelectMode((m) => !m)}
                        onGroupSelected={handleGroupSelected}
                        onUngroupSelected={handleUngroupSelected}
                        onRenameGroup={handleRenameGroup}
                        onUpdateItemsBatch={handleUpdateItemsBatch}
                        onDuplicateSelected={handleDuplicateSelected}
                        onDeleteSelected={handleDeleteSelected}
                        onTransferItemsToPages={handleTransferItemsToPages}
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
                        onUpdateBackground={(bg, panelIndex, commitHistory = false) => {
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
                            commitHistory,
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
                        isMobilePanel={true}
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
                        onSwapPages={handleSwapPages}
                        onMovePageToSlot={handleMovePageToSlot}
                        onInsertBeforeAndBump={handleInsertBeforeAndBump}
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
                    onCommitHistory={commitPendingHistory}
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
                    selectedItemIds={selectedItemIds}
                    multiSelectMode={multiSelectMode}
                    backgroundSelected={backgroundSelected}
                    drawSettings={drawSettings}
                    isMobile={false}
                    isTouch={isTouch}
                    onSelectItem={handleSelectItem}
                    onSelectBackground={handleSelectBackground}
                    onEditBackground={handleEditBackground}
                    onEditCoverField={handleEditCoverField}
                    onUpdateItem={handleUpdateItem}
                    onUpdateItemsBatch={handleUpdateItemsBatch}
                    onCommitHistory={commitPendingHistory}
                    onDeleteItem={handleDeleteItem}
                    onDeleteSelected={handleDeleteSelected}
                    onDuplicateItem={handleDuplicateItem}
                    onDuplicateSelected={handleDuplicateSelected}
                    onGroupSelected={handleGroupSelected}
                    onUngroupSelected={handleUngroupSelected}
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
                    selectedItems={selectedItems}
                    multiSelectMode={multiSelectMode}
                    onToggleMultiSelectMode={() => setMultiSelectMode((m) => !m)}
                    onGroupSelected={handleGroupSelected}
                    onUngroupSelected={handleUngroupSelected}
                    onRenameGroup={handleRenameGroup}
                    onUpdateItemsBatch={handleUpdateItemsBatch}
                    onDuplicateSelected={handleDuplicateSelected}
                    onDeleteSelected={handleDeleteSelected}
                    onTransferItemsToPages={handleTransferItemsToPages}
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
                    onUpdateBackground={(bg, panelIndex, commitHistory = false) => {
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
                        commitHistory,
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
                  onSwapPages={handleSwapPages}
                  onMovePageToSlot={handleMovePageToSlot}
                  onInsertBeforeAndBump={handleInsertBeforeAndBump}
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
              canUndo={historyPast.length > 0 || hasPendingEdit}
              canRedo={historyFuture.length > 0}
              undoCount={historyPast.length + (hasPendingEdit ? 1 : 0)}
              redoCount={historyFuture.length}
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

        {toast && (
          <div className="toast" role="status">
            <span>{toast.message}</span>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                id="btn-toast-jump-page"
                className="toast-action-btn"
                onClick={() => {
                  const fn = toast.onAction;
                  setToast(null);
                  fn?.();
                }}
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Dedicated Print / Save PDF Layout */}
      {activeBook && <PrintBookView book={activeBook} />}
    </>
  );
}
