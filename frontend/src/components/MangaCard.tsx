import { Link } from 'react-router-dom';
import type { Manga } from '../types';
import { proxiedImage } from '../lib/proxy';
import { stripHtml } from '../lib/utils';

interface Props {
  manga: Manga;
  source?: string;
}

export function MangaCard({ manga, source = 'mangafreak' }: Props) {
  return (
    <Link
      to={`/manga?url=${encodeURIComponent(manga.url)}&source=${source}`}
      className="group block overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900 transition hover:border-green-500"
    >
      <div className="aspect-[2/3] overflow-hidden bg-zinc-800">
        {manga.thumbnail ? (
          <img
            src={proxiedImage(manga.thumbnail)}
            alt={stripHtml(manga.title)}
            className="h-full w-full object-cover transition group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-500">
            No Cover
          </div>
        )}
      </div>
      <div className="p-3">
        <h3 className="truncate text-sm font-medium text-zinc-100 group-hover:text-green-400">
          {stripHtml(manga.title)}
        </h3>
        {manga.genre && (
          <p className="mt-1 truncate text-xs text-zinc-500">{stripHtml(manga.genre)}</p>
        )}
      </div>
    </Link>
  );
}
