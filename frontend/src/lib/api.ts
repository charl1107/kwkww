const API_BASE = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api/v1';

async function fetchJson<T>(endpoint: string, query: Record<string, string> = {}): Promise<T> {
  const params = new URLSearchParams(query);
  const url = `${API_BASE}${endpoint}?${params.toString()}`;
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => ({} as any));
    if (body?.error) {
      throw new Error(`${body.error}${body.upstreamName ? ` [${body.upstreamName}]` : ''}`);
    }
    throw new Error(`API ${res.status}: ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export interface SourceInfo {
  name: string;
  baseUrl: string;
  lang: string;
  type: string;
  supportsLatest: boolean;
  supportsSearch: boolean;
}

export const api = {
  getSources: (): Promise<SourceInfo[]> =>
    fetchJson<SourceInfo[]>('/scrapers/'),

  search: (q: string, source: string, page = 1) =>
    fetchJson<{ mangas: any[]; hasNextPage?: boolean }>('/manga/search', { q, page: String(page), source }),

  getPopular: (source: string, page = 1) =>
    fetchJson<{ mangas: any[]; hasNextPage?: boolean }>('/manga/popular', { page: String(page), source }),

  getDetails: (mangaUrl: string, source: string) =>
    fetchJson<any>('/manga/details', { mangaUrl, source }),

  getChapters: (mangaUrl: string, source: string) =>
    fetchJson<any[]>('/manga/chapters', { mangaUrl, source }),

  getPages: (chapterUrl: string, source: string) =>
    fetchJson<{ pages: any[]; total: number }>('/manga/pages', { chapterUrl, source }),
};
