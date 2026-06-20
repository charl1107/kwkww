import { Manga } from '../types';

/**
 * Validate that a manga entry has the minimum required fields
 * and that those fields don't contain obvious junk (like URLs as titles).
 */
export function validateManga(manga: Partial<Manga>): manga is Manga {
  // Must have a title
  if (!manga.title || !manga.title.trim()) return false;

  // Title should not be a URL (common scraping bug where href leaks into title)
  const t = manga.title.trim();
  if (/^https?:\/\//i.test(t)) return false;

  // Must have a URL
  if (!manga.url || !manga.url.trim()) return false;

  // URL should not be a banner/ad redirect
  const url = manga.url.trim();
  if (/\.(com|org|net)\/(banner|ad|promo|pop)/i.test(url)) return false;

  return true;
}

/**
 * Strip HTML tags from a string.
 */
export function stripHtml(html: string): string {
  if (!html) return '';
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim();
}
