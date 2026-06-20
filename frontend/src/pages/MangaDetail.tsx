import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useMangaStore } from '../store/mangaStore';
import { Loader2, BookOpen, AlertCircle, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { proxiedImage } from '../lib/proxy';

const CHAPTERS_PER_PAGE = 50;

export function MangaDetail() {
  const [searchParams] = useSearchParams();
  const url = searchParams.get('url') || '';
  const source = searchParams.get('source') || 'mangafreak';
  const { setCurrentManga } = useMangaStore();
  const [chapterPage, setChapterPage] = useState(0);

  const {
    data: manga,
    isLoading: mangaLoading,
    isError: mangaError,
    error: mangaErrorObj,
  } = useQuery({
    queryKey: ['details', url, source],
    queryFn: () => api.getDetails(url, source),
    enabled: !!url,
  });

  const {
    data: chapters,
    isLoading: chaptersLoading,
    isError: chaptersError,
    error: chaptersErrorObj,
  } = useQuery({
    queryKey: ['chapters', url, source],
    queryFn: () => api.getChapters(url, source),
    enabled: !!url,
  });

  if (mangaLoading || chaptersLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin text-green-500" size={32} />
      </div>
    );
  }

  if (mangaError || chaptersError) {
    const err = mangaError ? mangaErrorObj : chaptersErrorObj;
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-2 text-red-400">
        <AlertCircle size={32} />
        <span>Error: {err instanceof Error ? err.message : 'Failed to load manga details'}</span>
      </div>
    );
  }

  if (!manga) return <div className="text-center text-zinc-500">Not found</div>;

  // Paginate chapters (for mangas with 1000+ chapters)
  const totalChapters = chapters?.length || 0;
  const totalPages = Math.ceil(totalChapters / CHAPTERS_PER_PAGE);
  const startIdx = chapterPage * CHAPTERS_PER_PAGE;
  const paginatedChapters = chapters?.slice(startIdx, startIdx + CHAPTERS_PER_PAGE) || [];

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-8 flex flex-col gap-6 md:flex-row">
        {manga.thumbnail && (
          <img
            src={proxiedImage(manga.thumbnail)}
            alt={manga.title}
            className="mx-auto h-80 w-56 rounded-lg object-cover shadow-lg md:mx-0"
          />
        )}
        <div className="flex-1">
          <h1 className="mb-3 text-3xl font-bold text-zinc-100">{manga.title}</h1>
          {manga.author && <p className="mb-1 text-zinc-400">Author: {manga.author}</p>}
          {manga.artist && <p className="mb-1 text-zinc-400">Artist: {manga.artist}</p>}
          {manga.genre && <p className="mb-1 text-zinc-400">Genre: {manga.genre}</p>}
          {manga.status && <p className="mb-1 text-zinc-400">Status: {manga.status}</p>}
          {manga.description && (
            <p className="mt-4 leading-relaxed text-zinc-300">{manga.description}</p>
          )}
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold text-zinc-100">{['animexin', 'hanime', 'hentaihaven', 'hentaiworld'].includes(source) ? 'Episodes' : 'Chapters'}</h2>
        <span className="text-sm text-zinc-500">{totalChapters} total</span>
      </div>

      <div className="rounded-lg border border-zinc-800 bg-zinc-900">
        {paginatedChapters.map((chapter: any) => (
          <Link
            key={chapter.id}
            to={
              ['animexin', 'hanime', 'hentaihaven', 'hentaiworld'].includes(source)
                ? `/watch?chapter=${encodeURIComponent(chapter.url)}&source=${source}&mangaUrl=${encodeURIComponent(url)}`
                : `/read?chapter=${encodeURIComponent(chapter.url)}&source=${source}&mangaUrl=${encodeURIComponent(url)}`
            }
            onClick={() => setCurrentManga(manga)}
            className="flex items-center justify-between border-b border-zinc-800 px-4 py-3 transition hover:bg-zinc-800 last:border-b-0"
          >
            <span className="flex items-center gap-2 text-zinc-100">
              {['animexin', 'hanime', 'hentaihaven', 'hentaiworld'].includes(source) ? (
                <Play size={16} className="text-green-500" />
              ) : (
                <BookOpen size={16} className="text-green-500" />
              )}
              {chapter.name}
            </span>
            {chapter.dateUpload && (
              <span className="text-xs text-zinc-500">
                {new Date(chapter.dateUpload).toLocaleDateString()}
              </span>
            )}
          </Link>
        )) || <p className="px-4 py-3 text-zinc-500">No chapters found</p>}
      </div>

      {/* Chapter pagination */}
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-2">
          <button
            onClick={() => setChapterPage((p) => Math.max(0, p - 1))}
            disabled={chapterPage <= 0}
            className="rounded-lg bg-zinc-800 px-3 py-2 text-zinc-300 hover:bg-zinc-700 disabled:opacity-30"
          >
            Prev
          </button>
          <span className="text-sm text-zinc-400">
            {startIdx + 1}-{Math.min(startIdx + CHAPTERS_PER_PAGE, totalChapters)} of {totalChapters}
          </span>
          <button
            onClick={() => setChapterPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={chapterPage >= totalPages - 1}
            className="rounded-lg bg-zinc-800 px-3 py-2 text-zinc-300 hover:bg-zinc-700 disabled:opacity-30"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
