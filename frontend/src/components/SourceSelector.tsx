import { useQuery } from '@tanstack/react-query';
import { api, type SourceInfo } from '../lib/api';

interface Props {
  value: string;
  onChange: (source: string) => void;
}

function labelForSource(sources: SourceInfo[], index: number): string {
  const source = sources[index];
  if (!source) return 'Unknown';
  const type = source.type || 'source';
  const count = sources.filter((s, i) => s.type === type && i <= index).length;
  return `${type.charAt(0).toUpperCase() + type.slice(1)} Server ${count}`;
}

export function SourceSelector({ value, onChange }: Props) {
  const { data: sources, isLoading } = useQuery({
    queryKey: ['sources'],
    queryFn: () => api.getSources(),
    staleTime: 30 * 60 * 1000, // cache for 30 min
  });

  if (isLoading) {
    return (
      <div className="h-10 w-32 animate-pulse rounded-lg bg-zinc-800" />
    );
  }

  const sortedSources = (sources || []).slice().sort((a, b) => {
    // Group by type, then by name
    const typeCompare = a.type.localeCompare(b.type);
    return typeCompare !== 0 ? typeCompare : a.name.localeCompare(b.name);
  });

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm text-zinc-400 whitespace-nowrap">Source:</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-green-500"
      >
        {sortedSources.map((s, i) => (
          <option key={s.name} value={s.name}>
            {labelForSource(sortedSources, i)}
          </option>
        ))}
      </select>
    </div>
  );
}
