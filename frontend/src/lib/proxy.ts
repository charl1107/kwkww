/**
 * Routes image URLs through the Cloudflare Worker proxy.
 * Prevents hotlink blocks from manga aggregator sites.
 */

const PROXY_BASE =
  (import.meta as any).env?.VITE_PROXY_URL || 'http://localhost:8787';

export function proxiedImage(url?: string): string {
  if (!url) return '';
  return `${PROXY_BASE}/?url=${encodeURIComponent(url)}`;
}
