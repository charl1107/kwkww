/**
 * Cloudflare Worker - Scraper Proxy
 * Proxies requests to manga aggregator sites, bypassing CORS and rate-limit blocks.
 * Uses CF Cache API + R2 for image caching.
 */

const CACHE_TTL = 300; // 5 minutes default for HTML, configurable per route

const ALLOWED_ORIGINS = new Set([
  'http://localhost:5173',
  'http://localhost:3000',
  'https://your-frontend-domain.com',
]);

function isImage(url) {
  return /\.(jpe?g|png|gif|webp|avif|bmp)(\?.*)?$/i.test(url.pathname);
}

function isVideo(url) {
  return /\.(mp4|webm|ogg|mkv)(\?.*)?$/i.test(url.pathname);
}

function getCacheKey(request, url) {
  return new Request(url.toString(), {
    method: 'GET',
    headers: request.headers,
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin');

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key',
          'Access-Control-Max-Age': '86400',
        },
      });
    }

    const targetUrl = url.searchParams.get('url');
    if (!targetUrl) {
      return new Response(JSON.stringify({ error: 'Missing ?url query param' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    let target;
    try {
      target = new URL(targetUrl);
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid URL' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const cache = caches.default;
    const cacheKey = getCacheKey(request, target);

    // Try cache first for GET requests
    if (request.method === 'GET') {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
    }

    // Build proxied request
    const headers = new Headers();
    headers.set('Accept', request.headers.get('Accept') || '*/*');
    headers.set('Accept-Language', 'en-US,en;q=0.9');
    headers.set('Accept-Encoding', 'gzip, deflate, br');
    headers.set('User-Agent', request.headers.get('user-agent') || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36');
    headers.set('Referer', target.origin + '/');
    headers.set('Origin', target.origin);

    // Forward payload headers so the upstream can parse the body correctly
    const contentType = request.headers.get('content-type');
    if (contentType) headers.set('Content-Type', contentType);
    const contentLength = request.headers.get('content-length');
    if (contentLength) headers.set('Content-Length', contentLength);

    const fetchOptions = {
      method: request.method,
      headers,
      redirect: 'follow',
    };

    // Forward request body for POST/PUT/PATCH
    if (request.method === 'POST' || request.method === 'PUT' || request.method === 'PATCH') {
      const cloned = request.clone();
      const body = await cloned.arrayBuffer();
      if (body.byteLength > 0) {
        fetchOptions.body = body;
      }
    }

    try {
      const response = await fetch(target.toString(), fetchOptions);
      const responseHeaders = new Headers(response.headers);

      // Set CORS
      responseHeaders.set('Access-Control-Allow-Origin', '*');
      // Strip framing/referrer headers
      responseHeaders.delete('X-Frame-Options');
      responseHeaders.delete('Content-Security-Policy');
      // Strip content-encoding to prevent double-decompression
      responseHeaders.delete('Content-Encoding');
      responseHeaders.delete('Transfer-Encoding');

      const isImg = isImage(target);
      const isVid = isVideo(target);

      if (isImg || isVid) {
        responseHeaders.set('Cache-Control', 'public, max-age=86400');
      } else {
        responseHeaders.set('Cache-Control', 'public, max-age=300');
      }

      const body = isImg || response.status >= 400 ? await response.arrayBuffer() : await response.text();

      const result = new Response(body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      });

      // Cache GET responses
      if (request.method === 'GET' && response.status === 200) {
        ctx.waitUntil(cache.put(cacheKey, result.clone()));
      }

      return result;
    } catch (err) {
      return new Response(JSON.stringify({ error: 'Proxy failed', message: err.message }), {
        status: 502,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }
  },
};
