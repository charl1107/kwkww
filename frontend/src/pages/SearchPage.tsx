import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useMangaStore } from '../store/mangaStore';
import { api } from '../lib/api';
import { validateManga } from '../lib/utils';
import { MangaCard } from '../components/MangaCard';
import type { Manga } from '../types';
import { SourceSelector } from '../components/SourceSelector';
import { Search, Loader2, AlertCircle } from 'lucide-react';

export function SearchPage() {
  const [query, setQuery] = useState('');
  const { source, setSource } = useMangaStore();

  const { data, isLoading, refetch, isError, error } = useQuery({
    queryKey: ['search', query, source],
    queryFn: () => api.search(query, source),
    enabled: false,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) refetch();
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-8">
        <form onSubmit={handleSearch} className="flex flex-col gap-4">
          <SourceSelector value={source} onChange={setSource} />
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search manga..."
              className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-zinc-100 outline-none focus:border-green-500 focus:ring-2 focus:ring-green-500/20"
            />
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-2 rounded-lg bg-green-600 px-6 py-3 font-medium text-white hover:bg-green-500 disabled:opacity-50"
            >
              {isLoading ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />}
              Search
            </button>
          </div>
        </form>
      </div>

      {isError && (
        <div className="mb-6 flex items-center gap-2 rounded-lg border border-red-800 bg-red-900/20 p-4 text-red-400">
          <AlertCircle size={18} />
          <span>Error: {error instanceof Error ? error.message : 'Search failed'}</span>
        </div>
      )}

      {!!data?.mangas?.length && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
          {(data!.mangas as Manga[]).filter(validateManga).map((manga) => (
            <MangaCard key={manga.id} manga={manga} source={source} />
          ))}
        </div>
      )}

      {!!data && (data.mangas as Manga[]).filter(validateManga).length === 0 && !isError && (
        <p className="text-center text-zinc-500">No results found for &quot;{query}&quot;</p>
      )}
    </div>
  );
}
