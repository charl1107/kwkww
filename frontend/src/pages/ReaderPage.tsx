import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useState, useMemo, useRef } from 'react';
import { api } from '../lib/api';
import { proxiedImage } from '../lib/proxy';
import { Loader2, ChevronLeft, ChevronRight, Home, AlertCircle, ArrowUp } from 'lucide-react';
import { Link } from 'react-router-dom';

type ReadMode = 'fit-height' | 'fit-width' | 'original' | 'book' | 'scroll';

const MODE_LABELS: Record<ReadMode, string> = {
  'fit-height': 'Fit H',
  'fit-width': 'Fit W',
  original: '1:1',
  book: 'Book',
  scroll: 'Scroll',
};

// ─── Shared image component ───
function PageImage({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <img
      src={proxiedImage(src)}
      alt={alt}
      className={`select-none object-contain ${className}`}
      onError={(e) => {
        console.error('Image load error:', src);
        e.currentTarget.style.display = 'none';
      }}
    />
  );
}

// ─── Small arrow button for nav bars ───
function ArrowBtn({
  dir,
  onClick,
  disabled,
  label,
}: {
  dir: 'left' | 'right';
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="inline-flex items-center rounded-md bg-zinc-800 px-2 py-1 text-sm text-zinc-300 hover:bg-zinc-700 disabled:opacity-30 disabled:hover:bg-zinc-800"
    >
      {dir === 'left' ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
      {label && <span className="ml-1">{label}</span>}
    </button>
  );
}

interface ChapterRow {
  url: string;
  name: string;
  [key: string]: unknown;
}

/**
 * Extract a clean chapter number label from a chapter name.
 * Handles formats like: "Chapter 15", "Ch. 3", "第15話", "Vol 1 Ch 15", etc.
 * Falls back to the full name if no pattern matches.
 */
function extractChapterNumber(name: string): string {
  const match = name.match(/(?:chapter|ch\.?|第)(?:[^\d]*)(\d+(?:\.\d+)?)/i);
  if (!match) return name;
  return `Chapter ${match[1]}`;
}

function titleFromUrl(url: string): string {
  const lastPathPart = decodeURIComponent(url)
    .split('?')[0]
    .split('/')
    .filter(Boolean)
    .pop();

  if (!lastPathPart) return 'Manga';

  return lastPathPart
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function ReaderPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const chapterUrl = searchParams.get('chapter') || '';
  const source = searchParams.get('source') || 'mangafreak';
  const mangaUrl = searchParams.get('mangaUrl') || '';

  const [currentPage, setCurrentPage] = useState(0);
  const [readMode, setReadMode] = useState<ReadMode>('fit-height');
  const [direction, setDirection] = useState(1); // 1 = forward
  const pageRefs = useRef<Array<HTMLDivElement | null>>([]);

  // ─── Queries ───
  const {
    data: pageData,
    isLoading: pageLoading,
    isError: pageError,
    error: pageErrorObj,
  } = useQuery({
    queryKey: ['pages', chapterUrl, source],
    queryFn: () => api.getPages(chapterUrl, source),
    enabled: !!chapterUrl,
  });

  const { data: chapters } = useQuery({
    queryKey: ['chapters', mangaUrl, source],
    queryFn: () => api.getChapters(mangaUrl, source),
    enabled: !!mangaUrl && !!source,
  });

  const { data: mangaDetails } = useQuery({
    queryKey: ['details', mangaUrl, source],
    queryFn: () => api.getDetails(mangaUrl, source),
    enabled: !!mangaUrl && !!source,
  });

  const pages = pageData?.pages ?? [];
  const totalPages = pages.length;

  // Compute prev/next chapter
  const { currentChapterIndex, prevChapter, nextChapter } = useMemo(() => {
    if (!chapters) return { currentChapterIndex: -1, prevChapter: null, nextChapter: null };
    const idx = chapters.findIndex((c: ChapterRow) => c.url === chapterUrl || c.url.endsWith(chapterUrl.split('/').pop() || ''));
    if (idx === -1) return { currentChapterIndex: -1, prevChapter: null, nextChapter: null };
    return {
      currentChapterIndex: idx,
      prevChapter: chapters[idx + 1] as ChapterRow | null,
      nextChapter: chapters[idx - 1] as ChapterRow | null,
    };
  }, [chapters, chapterUrl]);

  const chapterTitle =
    (chapters && currentChapterIndex >= 0 ? (chapters as ChapterRow[])[currentChapterIndex]?.name : null) ||
    `Chapter`;

  const mangaTitle =
    mangaDetails?.title ||
    titleFromUrl(mangaUrl || chapterUrl);


  // Reset page when chapter changes
  useEffect(() => {
    setCurrentPage(0);
  }, [chapterUrl]);

  useEffect(() => {
    if (readMode !== 'scroll' || totalPages === 0) return;

    let ticking = false;
    const updateCurrentScrollPage = () => {
      ticking = false;
      const anchor = window.innerHeight * 0.35;
      let activePage = 0;

      pageRefs.current.forEach((pageEl, index) => {
        if (!pageEl) return;
        if (pageEl.getBoundingClientRect().top <= anchor) {
          activePage = index;
        }
      });

      setCurrentPage((page) => (page === activePage ? page : activePage));
    };

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(updateCurrentScrollPage);
    };

    updateCurrentScrollPage();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [readMode, totalPages, chapterUrl]);

  // Navigate to a different chapter
  const navigateToChapter = (url: string, position?: 'first' | 'last') => {
    const newSearch = new URLSearchParams({
      chapter: url,
      source,
      mangaUrl,
    });
    navigate(`/read?${newSearch.toString()}`);
    if (position === 'last') {
      setTimeout(() => setCurrentPage(totalPages - 1), 0);
    } else {
      setCurrentPage(0);
    }
  };

  const pageStep = readMode === 'book' ? 2 : 1;
  const canGoPrev = currentPage > 0 || !!prevChapter;
  const canGoNext =
    readMode === 'scroll' ? currentPage < totalPages - 1 || !!nextChapter : currentPage + pageStep < totalPages || !!nextChapter;
  const pageLabel = `${Math.min(currentPage + 1, totalPages)}/${totalPages}`;

  const scrollToReaderPage = (pageIndex: number) => {
    const targetPage = Math.max(0, Math.min(totalPages - 1, pageIndex));
    setCurrentPage(targetPage);
    requestAnimationFrame(() => {
      pageRefs.current[targetPage]?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const goPrev = () => {
    if (readMode === 'scroll') {
      if (currentPage > 0) {
        setDirection(-1);
        scrollToReaderPage(currentPage - 1);
      } else if (prevChapter) {
        navigateToChapter(prevChapter.url, 'last');
      }
      return;
    }

    if (currentPage === 0 && prevChapter) {
      navigateToChapter(prevChapter.url, 'last');
    } else {
      setDirection(-1);
      setCurrentPage((p) => Math.max(0, p - pageStep));
    }
  };

  const goNext = () => {
    if (readMode === 'scroll') {
      if (currentPage < totalPages - 1) {
        setDirection(1);
        scrollToReaderPage(currentPage + 1);
      } else if (nextChapter) {
        navigateToChapter(nextChapter.url);
      }
      return;
    }

    if (currentPage + pageStep >= totalPages && nextChapter) {
      navigateToChapter(nextChapter.url);
    } else {
      setDirection(1);
      setCurrentPage((p) => Math.min(totalPages - 1, p + pageStep));
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.tagName === 'INPUT' ||
        target?.tagName === 'SELECT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (readMode === 'scroll') {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          window.scrollBy({ top: Math.round(window.innerHeight * 0.85), behavior: 'smooth' });
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          window.scrollBy({ top: -Math.round(window.innerHeight * 0.85), behavior: 'smooth' });
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          goNext();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goPrev();
        }
        return;
      }

      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        if (currentPage + pageStep >= totalPages) {
          if (nextChapter) {
            navigateToChapter(nextChapter.url);
          }
        } else {
          setDirection(1);
          setCurrentPage((p) => Math.min(totalPages - 1, p + pageStep));
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        if (currentPage - pageStep < 0) {
          if (prevChapter) {
            navigateToChapter(prevChapter.url, 'last');
          }
        } else {
          setDirection(-1);
          setCurrentPage((p) => Math.max(0, p - pageStep));
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [totalPages, readMode, currentPage, nextChapter, prevChapter, pageStep]);

  // ─── Loading / Error ───
  if (pageLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="animate-spin text-green-500" size={32} />
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 text-red-400">
        <AlertCircle size={40} />
        <span className="text-lg font-medium">
          {pageErrorObj instanceof Error ? pageErrorObj.message : 'Failed to load chapter'}
        </span>
        <Link
          to={`/manga?url=${encodeURIComponent(mangaUrl)}&source=${source}`}
          className="mt-4 flex items-center gap-1 rounded-lg bg-zinc-800 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-700"
        >
          <Home size={16} /> Back to Manga
        </Link>
      </div>
    );
  }

  if (pages.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center text-zinc-500">
        No pages found for this chapter
      </div>
    );
  }

  // ─── RENDERERS ───

  // Single page view
  const renderSingle = () => {
    const img = pages[currentPage]?.imageUrl;
    return (
      <div className="flex min-h-[70vh] w-full items-center justify-center px-4">
        {img ? (
          <PageImage
            key={`${chapterUrl}-${currentPage}-${direction}`}
            src={img}
            alt={`Page ${currentPage + 1}`}
            className={
              readMode === 'fit-width'
                ? 'h-auto w-full'
                : readMode === 'original'
                  ? ''
                  : 'max-h-[75vh] w-auto'
            }
          />
        ) : (
          <div className="text-zinc-500">No image</div>
        )}
      </div>
    );
  };

  // Book (double-page) view
  const renderBook = () => {
    const leftImg = pages[currentPage]?.imageUrl;
    const rightImg = pages[currentPage + 1]?.imageUrl;

    return (
      <div className="grid w-full max-w-7xl grid-cols-2 items-start gap-3 px-4 pb-8">
        <div className="flex min-w-0 justify-end">
          {leftImg ? (
            <PageImage src={leftImg} alt={`Page ${currentPage + 1}`} className="h-auto w-full max-w-full" />
          ) : (
            <div className="flex h-96 items-center justify-center text-zinc-500">No page</div>
          )}
        </div>
        <div className="flex min-w-0 justify-start">
          {rightImg ? (
            <PageImage src={rightImg} alt={`Page ${currentPage + 2}`} className="h-auto w-full max-w-full" />
          ) : (
            <div className="flex h-96 items-center justify-center text-zinc-500">No page</div>
          )}
        </div>
      </div>
    );
  };

  // Scroll (vertical) view
  const renderScroll = () => {
    return (
      <div className="flex w-full max-w-4xl flex-col items-center gap-0 px-4 pb-12">
        {pages.map((page: any, i: number) => (
          <div
            key={i}
            ref={(el) => {
              pageRefs.current[i] = el;
            }}
            className="w-full scroll-mt-6"
          >
            {page.imageUrl ? (
              <img
                src={proxiedImage(page.imageUrl)}
                alt={`Page ${i + 1}`}
                className="mx-auto block h-auto max-w-full select-none"
                loading="lazy"
              />
            ) : (
              <div className="flex h-64 items-center justify-center rounded border-2 border-dashed border-zinc-700 text-zinc-500">
                No image for page {i + 1}
              </div>
            )}
          </div>
        ))}
        <div className="mt-8 w-full rounded-lg border border-zinc-700 bg-zinc-900 p-6 text-center">
          <p className="mb-2 font-bold text-zinc-100">End of {chapterTitle}</p>
          <p className="text-sm text-zinc-400">
            {totalPages} page{totalPages !== 1 ? 's' : ''}
          </p>
        </div>
      </div>
    );
  };

  // ─── MAIN LAYOUT ───
  return (
    <div className="flex w-full flex-col items-center">
      {/* ═══ Row 0: Back + source indicator ═══ */}
      <div className="flex w-full max-w-7xl items-center justify-between px-4 pt-8">
        <Link
          to={`/manga?url=${encodeURIComponent(mangaUrl)}&source=${source}`}
          className="flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-100"
        >
          <ChevronLeft size={16} /> Back
        </Link>
        <span className="text-xs text-zinc-500">{source}</span>
      </div>

      {/* ═══ Row 1: Manga Title ═══ */}
      <div className="w-full max-w-4xl px-4 pt-1 text-center">
        <h1 className="text-2xl font-bold text-zinc-100">{mangaTitle}</h1>
        <p className="mt-1 text-sm font-medium text-zinc-400">{chapterTitle}</p>
      </div>

      {/* ═══ Row 2: Chapter Nav + Page Nav + Mode Selector ═══ */}
      <div className="mb-3 mt-4 w-full max-w-4xl px-4">
        <div className="grid w-full grid-cols-1 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          {/* Left: Chapter Dropdown + Page Nav */}
          <div className="flex justify-center sm:justify-end">
            {/* Chapter Dropdown */}
            <select
              value={currentChapterIndex >= 0 ? currentChapterIndex : ''}
              onChange={(e) => {
                const idx = Number(e.target.value);
                if (chapters && chapters[idx]) {
                  navigateToChapter((chapters as ChapterRow[])[idx].url);
                }
              }}
              className="appearance-none rounded-md bg-zinc-800 px-3 py-1 text-sm text-zinc-100 outline-none hover:bg-zinc-700 focus:ring-2 focus:ring-green-500/30"
            >
              {chapters?.map((ch: ChapterRow, idx: number) => (
                <option key={idx} value={idx}>
                  {extractChapterNumber(ch.name)}
                </option>
              )) || <option disabled>No chapters</option>}
            </select>
          </div>

          <div className="flex items-center justify-center gap-2">
            <button
              onClick={goPrev}
              disabled={!canGoPrev}
              className="inline-flex min-w-16 items-center justify-center gap-1 rounded-md bg-zinc-800 px-3 py-1 text-sm text-zinc-300 hover:bg-zinc-700 disabled:opacity-30"
            >
              <ChevronLeft size={16} /> Prev
            </button>
            <span className="min-w-20 text-center font-mono text-xs text-zinc-400">
              {pageLabel}
            </span>
            <button
              onClick={goNext}
              disabled={!canGoNext}
              className="inline-flex min-w-16 items-center justify-center gap-1 rounded-md bg-zinc-800 px-3 py-1 text-sm text-zinc-300 hover:bg-zinc-700 disabled:opacity-30"
            >
              Next <ChevronRight size={16} />
            </button>
          </div>

          {/* Right: Mode dropdown */}
          <div className="flex items-center justify-center gap-1 sm:justify-start">
            <span className="mr-1 text-xs text-zinc-500">Mode:</span>
            <select
              value={readMode}
              onChange={(e) => {
                setReadMode(e.target.value as ReadMode);
                setCurrentPage(0);
              }}
              className="appearance-none rounded-md bg-zinc-800 px-2 py-1 text-xs text-zinc-100 outline-none hover:bg-zinc-700 focus:ring-2 focus:ring-green-500/30"
            >
              {(Object.keys(MODE_LABELS) as ReadMode[]).map((mode) => (
                <option key={mode} value={mode}>
                  {MODE_LABELS[mode]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ═══ Main Content ═══ */}
      {readMode === 'book' ? renderBook() : readMode === 'scroll' ? renderScroll() : renderSingle()}

      {/* ═══ Bottom: Chapter Nav (always with Scroll to Top) ═══ */}
      <div className="mt-4 w-full max-w-4xl px-4 pb-6">
        <div className="flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-2 text-sm">
          <ArrowBtn
            dir="left"
            onClick={goPrev}
            disabled={!canGoPrev}
            label="Prev"
          />
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex items-center gap-1 rounded-md bg-zinc-800 px-3 py-1 text-sm text-zinc-300 hover:bg-zinc-700"
          >
            <ArrowUp size={14} /> Scroll to Top
          </button>
          <ArrowBtn
            dir="right"
            onClick={goNext}
            disabled={!canGoNext}
            label="Next"
          />
        </div>
      </div>
    </div>
  );
}
