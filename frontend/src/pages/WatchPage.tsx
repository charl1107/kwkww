import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api } from '../lib/api';
import { Loader2, AlertCircle, ChevronLeft, ChevronRight, Home } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ChapterRow {
  url: string;
  name: string;
  [key: string]: unknown;
}

function extractEpisodeNumber(name: string): string {
  const match = name.match(/(?:episode|ep|ch)?[\s.]*(\d+(?:\.\d+)?)/i);
  if (!match) return name;
  return `EP ${match[1]}`;
}

export function WatchPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const source = searchParams.get('source') || 'animexin';
  const chapterUrl = searchParams.get('chapter') || '';
  const mangaUrl = searchParams.get('mangaUrl') || '';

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
  const videoUrl = pages[0]?.videoUrl;

  const { currentEpisodeIndex, prevEpisode, nextEpisode } = useMemo(() => {
    if (!chapters) return { currentEpisodeIndex: -1, prevEpisode: null, nextEpisode: null };
    const idx = chapters.findIndex(
      (c: ChapterRow) => c.url === chapterUrl || c.url.endsWith(chapterUrl.split('/').pop() || '')
    );
    if (idx === -1) return { currentEpisodeIndex: -1, prevEpisode: null, nextEpisode: null };
    return {
      currentEpisodeIndex: idx,
      prevEpisode: chapters[idx - 1] as ChapterRow | null,
      nextEpisode: chapters[idx + 1] as ChapterRow | null,
    };
  }, [chapters, chapterUrl]);

  const episodeTitle =
    (chapters && currentEpisodeIndex >= 0
      ? (chapters as ChapterRow[])[currentEpisodeIndex]?.name
      : null) || 'Episode';

  const navigateToEpisode = (url: string) => {
    const newSearch = new URLSearchParams({
      chapter: url,
      source,
      mangaUrl,
    });
    navigate(`/watch?${newSearch.toString()}`);
  };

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
          {pageErrorObj instanceof Error ? pageErrorObj.message : 'Failed to load episode'}
        </span>
        <Link
          to={`/manga?url=${encodeURIComponent(mangaUrl)}&source=${source}`}
          className="mt-4 flex items-center gap-1 rounded-lg bg-zinc-800 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-700"
        >
          <Home size={16} /> Back
        </Link>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center">
      {/* Back row */}
      <div className="flex w-full max-w-7xl items-center justify-between px-4 pt-8">
        <Link
          to={`/manga?url=${encodeURIComponent(mangaUrl)}&source=${source}`}
          className="flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-100"
        >
          <ChevronLeft size={16} /> Back
        </Link>
        <span className="text-xs text-zinc-500">{source}</span>
      </div>

      {/* Title */}
      <div className="w-full max-w-4xl px-4 pt-1 text-center">
        <h1 className="text-2xl font-bold text-zinc-100">
          {mangaDetails?.title || 'Anime'}
        </h1>
        <p className="mt-1 text-sm font-medium text-zinc-400">{episodeTitle}</p>
      </div>

      {/* Episode nav + Video */}
      <div className="mt-4 w-full max-w-5xl px-4">
        <div className="mb-3 flex items-center justify-center gap-2">
          <button
            onClick={() => prevEpisode && navigateToEpisode(prevEpisode.url)}
            disabled={!prevEpisode}
            className="inline-flex min-w-20 items-center justify-center gap-1 rounded-md bg-zinc-800 px-3 py-1 text-sm text-zinc-300 hover:bg-zinc-700 disabled:opacity-30"
          >
            <ChevronLeft size={16} /> Prev
          </button>
          <span className="min-w-24 text-center font-mono text-xs text-zinc-400">
            {extractEpisodeNumber(episodeTitle)}
          </span>
          <button
            onClick={() => nextEpisode && navigateToEpisode(nextEpisode.url)}
            disabled={!nextEpisode}
            className="inline-flex min-w-20 items-center justify-center gap-1 rounded-md bg-zinc-800 px-3 py-1 text-sm text-zinc-300 hover:bg-zinc-700 disabled:opacity-30"
          >
            Next <ChevronRight size={16} />
          </button>
        </div>

        {videoUrl ? (
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-zinc-700 bg-black">
            {videoUrl.match(/\.(mp4|m3u8|webm|ogg)$/i) ? (
              <video className="h-full w-full" controls crossOrigin="anonymous" src={videoUrl}>
                <track kind="captions" />
              </video>
            ) : (
              <iframe
                src={videoUrl}
                className="h-full w-full"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                title={episodeTitle}
              />
            )}
          </div>
        ) : (
          <div className="flex h-64 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 text-zinc-500">
            No video source found for this episode
          </div>
        )}
      </div>

      {/* Episode list */}
      <div className="mt-8 w-full max-w-4xl px-4">
        <h2 className="mb-3 text-lg font-bold text-zinc-100">Episodes</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {(chapters as ChapterRow[] | undefined)?.map((ch: ChapterRow, idx: number) => {
            const isActive =
              ch.url === chapterUrl || ch.url.endsWith(chapterUrl.split('/').pop() || '');
            return (
              <button
                key={idx}
                onClick={() => navigateToEpisode(ch.url)}
                className={`rounded-lg border px-3 py-2 text-sm text-left transition ${
                  isActive
                    ? 'border-green-500 bg-green-500/10 text-green-400'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                }`}
              >
                {extractEpisodeNumber(ch.name)}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
