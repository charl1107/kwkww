import { Link } from 'react-router-dom';
import { Search, BookOpen, Home } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useMangaStore } from '../store/mangaStore';

function getSourceLabel(sources: { name: string; type: string }[] | undefined, name: string): string {
  if (!sources) return name;
  const sorted = [...sources].sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
  const idx = sorted.findIndex((s) => s.name === name);
  if (idx === -1) return name;
  const type = sorted[idx].type;
  const count = sorted.filter((s, i) => s.type === type && i <= idx).length;
  return `${type.charAt(0).toUpperCase() + type.slice(1)} Server ${count}`;
}

export function Navbar() {
  const { source } = useMangaStore();
  const { data: sources } = useQuery({
    queryKey: ['sources'],
    queryFn: () => api.getSources(),
    staleTime: 30 * 60 * 1000,
  });

  return (
    <nav className="border-b border-zinc-800 bg-zinc-900">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-green-500">
          <BookOpen size={24} />
          <span>MangaScraper</span>
        </Link>
        <div className="flex items-center gap-6">
          <span className="hidden text-sm text-zinc-400 sm:inline">
            {getSourceLabel(sources, source)}
          </span>
          <Link to="/" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-100">
            <Home size={18} />
            Home
          </Link>
          <Link to="/search" className="flex items-center gap-1 text-sm text-zinc-400 hover:text-zinc-100">
            <Search size={18} />
            Search
          </Link>
        </div>
      </div>
    </nav>
  );
}
