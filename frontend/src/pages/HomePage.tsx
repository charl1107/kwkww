import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { validateManga } from '../lib/utils';
import { MangaCard } from '../components/MangaCard';
import { Loader2, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';
import { useMangaStore } from '../store/mangaStore';
import { SourceSelector } from '../components/SourceSelector';
import { useState } from 'react';
import type { Manga } from '../types';

export function HomePage() {
  const { source, setSource } = useMangaStore();
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['popular', source, page],
    queryFn: () => api.getPopular(source, page),
  });

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold text-zinc-100">Popular Manga</h1>
        <SourceSelector value={source} onChange={(s) => { setSource(s); setPage(1); }} />
      </div>

      {isLoading && (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="animate-spin text-green-500" size={32} />
        </div>
      )}

      {isError && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-red-800 bg-red-900/20 p-4 text-red-400">
          <AlertCircle size={18} />
          <span>Error: {error instanceof Error ? error.message : 'Failed to load popular manga'}</span>
        </div>
      )}

      {data?.mangas && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {(data.mangas as Manga[]).filter(validateManga).map((manga) => (
            <MangaCard key={manga.id} manga={manga} source={source} />
          ))}
        </div>
      )}

      {!!data && (data.mangas as Manga[]).filter(validateManga).length === 0 && !isError && (
        <p className="text-center text-zinc-500">No popular manga found</p>
      )}

      {/* Pagination */}
      {data?.hasNextPage !== undefined && (
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="flex items-center gap-1 rounded-lg bg-zinc-800 px-4 py-2 text-zinc-300 hover:bg-zinc-700 disabled:opacity-30 disabled:hover:bg-zinc-800"
          >
            <ChevronLeft size={18} /> Prev
          </button>
          <span className="text-sm text-zinc-400">Page {page}</span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={!data.hasNextPage}
            className="flex items-center gap-1 rounded-lg bg-zinc-800 px-4 py-2 text-zinc-300 hover:bg-zinc-700 disabled:opacity-30 disabled:hover:bg-zinc-800"
          >
            Next <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
