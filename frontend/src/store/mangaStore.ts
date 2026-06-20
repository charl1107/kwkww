import { create } from 'zustand';
import type { Manga, Chapter, Page } from '../types';

interface MangaState {
  currentManga: Manga | null;
  chapters: Chapter[];
  currentChapter: Chapter | null;
  pages: Page[];
  currentPageIndex: number;
  readMode: 'fit-height' | 'fit-width' | 'original';
  readingHistory: Record<string, number>;
  source: string;
  setCurrentManga: (manga: Manga | null) => void;
  setChapters: (chapters: Chapter[]) => void;
  setCurrentChapter: (chapter: Chapter | null) => void;
  setPages: (pages: Page[]) => void;
  nextPage: () => void;
  prevPage: () => void;
  setPageIndex: (index: number) => void;
  setReadMode: (mode: 'fit-height' | 'fit-width' | 'original') => void;
  markPageRead: (mangaId: string, pageIndex: number) => void;
  setSource: (source: string) => void;
}

export const useMangaStore = create<MangaState>((set, get) => ({
  currentManga: null,
  chapters: [],
  currentChapter: null,
  pages: [],
  currentPageIndex: 0,
  readMode: 'fit-height',
  readingHistory: {},
  source: 'mangafreak',

  setCurrentManga: (manga) => set({ currentManga: manga }),
  setChapters: (chapters) => set({ chapters }),
  setCurrentChapter: (chapter) => set({ currentChapter: chapter, currentPageIndex: 0 }),
  setPages: (pages) => set({ pages }),
  nextPage: () => {
    const state = get();
    if (state.currentPageIndex < state.pages.length - 1) {
      const next = state.currentPageIndex + 1;
      set({ currentPageIndex: next });
      if (state.currentManga) {
        state.markPageRead(state.currentManga.id, next);
      }
    }
  },
  prevPage: () => {
    const state = get();
    if (state.currentPageIndex > 0) {
      set({ currentPageIndex: state.currentPageIndex - 1 });
    }
  },
  setPageIndex: (index) => set({ currentPageIndex: index }),
  setReadMode: (mode) => set({ readMode: mode }),
  markPageRead: (mangaId, pageIndex) =>
    set((state) => ({
      readingHistory: { ...state.readingHistory, [mangaId]: pageIndex },
    })),
  setSource: (source) => set({ source }),
}));
