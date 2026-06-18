# Manga Scraper

Full-stack manga scraper with a Cloudflare Worker proxy, TypeScript Fastify backend, and React frontend. Ports Keiyoushi extensions from Kotlin to TypeScript.

## Architecture

- **Proxy** (Cloudflare Worker) - Bypasses CORS and rate limits. Caches responses at the edge.
- **Backend** (Fastify + TypeScript) - Houses the scraper engine. Each Keiyoushi extension is ported to an `HttpScraper` class.
- **Frontend** (React + Vite + Tailwind) - Browse, search, and read manga.

## Quick Start

```bash
cd manga-scraper
npm install
```

### 1. Proxy
```bash
cd proxy
npm run dev       # http://localhost:8787
```

### 2. Backend
```bash
cd backend
cp .env.example .env
npm run dev       # http://localhost:3001
```

### 3. Frontend
```bash
cd frontend
cp .env.example .env.local
npm run dev       # http://localhost:5173
```

## How to Add a New Scraper

1. Copy `backend/src/scraper/ahottie.ts` to a new file (e.g., `mangadex.ts`)
2. Implement all methods from the `HttpScraper` abstract class
3. Register it in `backend/src/scraper/index.ts`:
   ```ts
   scraperService.register(new MangadexScraper());
   ```

### Kotlin to TypeScript Map

| Kotlin (Keiyoushi) | TypeScript | Package |
|---|---|---|
| `HttpSource` | `HttpScraper` | `types/scraper.ts` |
| `SManga` | `Manga` | `types/scraper.ts` |
| `SChapter` | `Chapter` | `types/scraper.ts` |
| `Page` | `Page` | `types/scraper.ts` |
| `Jsoup.parse()` | `cheerio.load()` | `cheerio` |
| `GET(url, headers)` | `fetch(proxyUrl, { headers })` | native fetch |
| `FilterList` | `ScraperFilter[]` | `types/scraper.ts` |

## Deploy

### Proxy (Cloudflare Worker)
```bash
cd proxy
npx wrangler deploy
```

### Backend (Railway / Render / VPS)
```bash
npm run build
PORT=3001 PROXY_URL=https://manga-proxy.your-account.workers.dev node dist/index.js
```

### Frontend (Vercel / Netlify / Cloudflare Pages)
```bash
npm run build
# Deploy the dist/ folder
```
