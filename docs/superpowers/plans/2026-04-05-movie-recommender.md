# Movie Recommender Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and deploy a dark-cinema-styled single-page movie recommender that shows one top-rated film at a time with a reroll button, pulling data from TMDB and linking through to IMDB.

**Architecture:** Next.js 14 App Router with two server-side API routes that proxy TMDB (keeping the API key secret). The client fetches a shuffled pool of 100 movies on load, picks one to display, then fetches full details (director + IMDB ID) for that specific movie. Reroll cycles through the cached pool without refetching.

**Tech Stack:** Next.js 14, TypeScript, Tailwind CSS, TMDB REST API, Vercel (deployment)

---

## File Map

| File | Responsibility |
|------|---------------|
| `app/layout.tsx` | Root layout — dark bg, font, metadata |
| `app/globals.css` | Global resets + dark cinema theme vars |
| `app/page.tsx` | Client component — orchestrates pool fetch, detail fetch, reroll state |
| `app/api/movies/route.ts` | GET `/api/movies` — fetches TMDB top_rated pages 1-5, returns shuffled pool |
| `app/api/movie/[id]/route.ts` | GET `/api/movie/:id` — fetches TMDB detail + credits, returns enriched movie |
| `lib/tmdb.ts` | TMDB fetch helpers + TypeScript types |
| `components/MovieCard.tsx` | Card UI — poster, tags, description, reroll button, IMDB link |
| `components/TagBadge.tsx` | Small purple pill badge |
| `components/RerollButton.tsx` | Animated reroll button |
| `.env.local.example` | Template showing required env vars |

---

## Chunk 1: Project Scaffold + TMDB Client

### Task 1: Scaffold Next.js project

**Files:**
- Create: `projects/movie_recommender/` (entire project)

- [ ] **Step 1: Create Next.js app**

```bash
cd /home/lij/dev/projects
npx create-next-app@14 movie_recommender \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --no-src-dir \
  --import-alias "@/*"
```

Accept all prompts with defaults.

- [ ] **Step 2: Verify it runs**

```bash
cd /home/lij/dev/projects/movie_recommender
npm run dev &
sleep 3
curl -s http://localhost:3000 | grep -c "html" && kill %1
```

Expected: prints `1` (valid HTML returned), dev server killed.

- [ ] **Step 3: Clean out boilerplate**

Replace `app/page.tsx` with a minimal placeholder:

```tsx
export default function Home() {
  return <main>Loading...</main>;
}
```

Replace `app/globals.css` with just the Tailwind directives:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 4: Commit scaffold**

```bash
git add -A
git commit -m "chore: scaffold Next.js 14 app with TypeScript + Tailwind"
```

---

### Task 2: TMDB client + types

**Files:**
- Create: `lib/tmdb.ts`
- Create: `.env.local.example`
- Create: `.env.local` (local dev, gitignored)

- [ ] **Step 1: Create `.env.local.example`**

```bash
cat > .env.local.example << 'EOF'
# Get a free API key at https://www.themoviedb.org/settings/api
TMDB_API_KEY=your_tmdb_api_key_here
EOF
```

- [ ] **Step 2: Create `.env.local` with a real key**

Go to https://www.themoviedb.org/settings/api, copy your API key (v3 auth), then:

```bash
echo "TMDB_API_KEY=YOUR_ACTUAL_KEY" > .env.local
```

- [ ] **Step 3: Write `lib/tmdb.ts`**

```typescript
// lib/tmdb.ts
// All TMDB API access goes through this module.
// Never import this in client components — only in API routes (server-side).

const BASE = "https://api.themoviedb.org/3";
const IMG_BASE = "https://image.tmdb.org/t/p";

function apiKey() {
  const key = process.env.TMDB_API_KEY;
  if (!key) throw new Error("TMDB_API_KEY is not set");
  return key;
}

async function tmdbGet<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${BASE}${path}`);
  url.searchParams.set("api_key", apiKey());
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`TMDB ${path} → ${res.status}`);
  return res.json();
}

export function posterUrl(path: string | null, size: "w342" | "w500" | "original" = "w342"): string | null {
  return path ? `${IMG_BASE}/${size}${path}` : null;
}

// ── Types ──────────────────────────────────────────────────────────────────

export interface TmdbGenre {
  id: number;
  name: string;
}

export interface TmdbMovieSummary {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string; // "YYYY-MM-DD"
  vote_average: number;
  genre_ids: number[];
  overview: string;
}

export interface TmdbMovieDetail {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
  vote_average: number;
  genres: TmdbGenre[];
  overview: string;
  imdb_id: string | null;
}

export interface TmdbCredits {
  crew: Array<{ job: string; name: string }>;
}

// ── Exported shape for our app ─────────────────────────────────────────────

export interface MoviePoolItem {
  id: number;
  title: string;
  posterUrl: string | null;
  year: number;
  genreIds: number[];
  score: number;
  overview: string;
}

export interface MovieDetail {
  id: number;
  title: string;
  posterUrl: string | null;
  year: number;
  genres: string[];
  score: number;
  overview: string;
  director: string | null;
  imdbId: string | null;
}

// ── API calls ──────────────────────────────────────────────────────────────

export async function fetchTopRatedPage(page: number): Promise<TmdbMovieSummary[]> {
  const data = await tmdbGet<{ results: TmdbMovieSummary[] }>("/movie/top_rated", {
    page: String(page),
    language: "en-US",
  });
  return data.results;
}

export async function fetchGenreMap(): Promise<Record<number, string>> {
  const data = await tmdbGet<{ genres: TmdbGenre[] }>("/genre/movie/list", {
    language: "en-US",
  });
  return Object.fromEntries(data.genres.map((g) => [g.id, g.name]));
}

export async function fetchMovieDetail(id: number): Promise<MovieDetail> {
  const [detail, credits] = await Promise.all([
    tmdbGet<TmdbMovieDetail>(`/movie/${id}`, { language: "en-US" }),
    tmdbGet<TmdbCredits>(`/movie/${id}/credits`),
  ]);
  const director = credits.crew.find((c) => c.job === "Director")?.name ?? null;
  return {
    id: detail.id,
    title: detail.title,
    posterUrl: posterUrl(detail.poster_path, "w500"),
    year: detail.release_date ? new Date(detail.release_date).getFullYear() : 0,
    genres: detail.genres.map((g) => g.name),
    score: Math.round(detail.vote_average * 10) / 10,
    overview: detail.overview,
    director,
    imdbId: detail.imdb_id,
  };
}
```

- [ ] **Step 4: Commit**

```bash
git add lib/tmdb.ts .env.local.example
git commit -m "feat: add TMDB client with types and fetch helpers"
```

---

## Chunk 2: API Routes

### Task 3: `/api/movies` pool endpoint

**Files:**
- Create: `app/api/movies/route.ts`

- [ ] **Step 1: Write the route**

```typescript
// app/api/movies/route.ts
// Returns a shuffled pool of 100 top-rated movies (no director, no IMDB — fast).
// Runs server-side so TMDB_API_KEY is never exposed to the client.

import { NextResponse } from "next/server";
import { fetchTopRatedPage, fetchGenreMap, MoviePoolItem } from "@/lib/tmdb";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function GET() {
  try {
    const [page1, page2, page3, page4, page5, genreMap] = await Promise.all([
      fetchTopRatedPage(1),
      fetchTopRatedPage(2),
      fetchTopRatedPage(3),
      fetchTopRatedPage(4),
      fetchTopRatedPage(5),
      fetchGenreMap(),
    ]);

    const all = [...page1, ...page2, ...page3, ...page4, ...page5];
    const pool: MoviePoolItem[] = all
      .filter((m) => m.poster_path && m.vote_average >= 7.5)
      .map((m) => ({
        id: m.id,
        title: m.title,
        posterUrl: `https://image.tmdb.org/t/p/w500${m.poster_path}`,
        year: m.release_date ? new Date(m.release_date).getFullYear() : 0,
        genreIds: m.genre_ids,
        score: Math.round(m.vote_average * 10) / 10,
        overview: m.overview,
      }));

    return NextResponse.json({ pool: shuffle(pool), genreMap });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch movies" }, { status: 500 });
  }
}
```

- [ ] **Step 2: Test the endpoint manually**

```bash
npm run dev &
sleep 4
curl -s http://localhost:3000/api/movies | python3 -m json.tool | head -40
kill %1
```

Expected: JSON with `pool` array of movies and `genreMap` object.

- [ ] **Step 3: Commit**

```bash
git add app/api/movies/route.ts
git commit -m "feat: add /api/movies pool endpoint (TMDB top-rated, shuffled)"
```

---

### Task 4: `/api/movie/[id]` detail endpoint

**Files:**
- Create: `app/api/movie/[id]/route.ts`

- [ ] **Step 1: Write the route**

```typescript
// app/api/movie/[id]/route.ts
// Returns full movie detail including director (from credits) and IMDB ID.

import { NextResponse } from "next/server";
import { fetchMovieDetail } from "@/lib/tmdb";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: "Invalid movie ID" }, { status: 400 });
  }
  try {
    const movie = await fetchMovieDetail(id);
    return NextResponse.json(movie);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch movie detail" }, { status: 500 });
  }
}
```

- [ ] **Step 2: Test with a real TMDB ID (278 = The Shawshank Redemption)**

```bash
npm run dev &
sleep 4
curl -s http://localhost:3000/api/movie/278 | python3 -m json.tool
kill %1
```

Expected: JSON with `title`, `director` ("Frank Darabont"), `imdbId` ("tt0111161"), `genres`, etc.

- [ ] **Step 3: Commit**

```bash
git add app/api/movie/[id]/route.ts
git commit -m "feat: add /api/movie/[id] detail endpoint with director + IMDB ID"
```

---

## Chunk 3: UI Components

### Task 5: TagBadge component

**Files:**
- Create: `components/TagBadge.tsx`

- [ ] **Step 1: Write TagBadge**

```tsx
// components/TagBadge.tsx
// Small purple pill — used for genre, score, year, director tags.

interface TagBadgeProps {
  label: string;
  icon?: string;
}

export function TagBadge({ label, icon }: TagBadgeProps) {
  return (
    <span className="inline-flex items-center gap-1 bg-[#1e1e3f] text-[#a78bfa] px-3 py-1 rounded-sm text-[11px] font-medium uppercase tracking-wider whitespace-nowrap">
      {icon && <span>{icon}</span>}
      {label}
    </span>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/TagBadge.tsx
git commit -m "feat: add TagBadge component"
```

---

### Task 6: RerollButton component

**Files:**
- Create: `components/RerollButton.tsx`

- [ ] **Step 1: Write RerollButton**

```tsx
// components/RerollButton.tsx

"use client";

interface RerollButtonProps {
  onClick: () => void;
  loading?: boolean;
}

export function RerollButton({ onClick, loading = false }: RerollButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="
        mt-6 inline-flex items-center gap-2
        bg-[#a78bfa] hover:bg-[#7c3aed] disabled:opacity-50
        text-[#0a0a0a] font-bold text-[11px] uppercase tracking-[2px]
        px-5 py-2.5 rounded-sm
        transition-colors duration-150
        cursor-pointer disabled:cursor-not-allowed
      "
    >
      <span
        className={loading ? "animate-spin inline-block" : "inline-block"}
        style={{ display: "inline-block" }}
      >
        ⟳
      </span>
      {loading ? "Loading..." : "Reroll"}
    </button>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/RerollButton.tsx
git commit -m "feat: add RerollButton component with loading state"
```

---

### Task 7: MovieCard component

**Files:**
- Create: `components/MovieCard.tsx`

- [ ] **Step 1: Write MovieCard**

```tsx
// components/MovieCard.tsx
// The main card: poster left, metadata right. Click anywhere on card → IMDB.
// Reroll button triggers parent callback.

"use client";

import Image from "next/image";
import { TagBadge } from "./TagBadge";
import { RerollButton } from "./RerollButton";
import type { MovieDetail } from "@/lib/tmdb";

interface MovieCardProps {
  movie: MovieDetail;
  onReroll: () => void;
  loading?: boolean;
}

export function MovieCard({ movie, onReroll, loading = false }: MovieCardProps) {
  const imdbUrl = movie.imdbId
    ? `https://www.imdb.com/title/${movie.imdbId}/`
    : `https://www.imdb.com/find?q=${encodeURIComponent(movie.title)}`;

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Card */}
      <a
        href={imdbUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group block bg-[#111] border border-[#1e1e1e] rounded-md overflow-hidden hover:border-[#a78bfa] transition-colors duration-200"
      >
        <div className="flex gap-0">
          {/* Poster */}
          <div className="relative w-[160px] flex-shrink-0 bg-[#0d0d0d]">
            {movie.posterUrl ? (
              <Image
                src={movie.posterUrl}
                alt={movie.title}
                width={160}
                height={240}
                className="w-full h-full object-cover"
                priority
              />
            ) : (
              <div className="w-[160px] h-[240px] flex items-center justify-center text-[#333] text-xs uppercase tracking-widest">
                No Poster
              </div>
            )}
          </div>

          {/* Metadata */}
          <div className="flex-1 p-5 flex flex-col justify-between min-h-[240px]">
            {/* Title */}
            <div>
              <h1 className="text-white font-bold text-lg uppercase tracking-wide leading-tight mb-3 group-hover:text-[#a78bfa] transition-colors">
                {movie.title}
              </h1>

              {/* Tags */}
              <div className="flex flex-wrap gap-2 mb-4">
                {movie.genres[0] && <TagBadge label={movie.genres[0]} />}
                <TagBadge label={`★ ${movie.score}`} />
                {movie.year > 0 && <TagBadge label={String(movie.year)} />}
                {movie.director && <TagBadge label={movie.director} />}
              </div>

              {/* Description */}
              <p className="text-[#888] text-[13px] leading-relaxed line-clamp-4">
                {movie.overview}
              </p>
            </div>

            {/* IMDB hint */}
            <p className="text-[#444] text-[10px] uppercase tracking-widest mt-2">
              Click to open on IMDB ↗
            </p>
          </div>
        </div>
      </a>

      {/* Reroll — outside the link */}
      <div className="mt-4 flex justify-center">
        <RerollButton onClick={onReroll} loading={loading} />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add components/MovieCard.tsx
git commit -m "feat: add MovieCard component with poster, tags, description, IMDB link"
```

---

## Chunk 4: Page, Theme, and Deployment

### Task 8: Global theme and layout

**Files:**
- Modify: `app/globals.css`
- Modify: `app/layout.tsx`
- Modify: `tailwind.config.ts`

- [ ] **Step 1: Update `app/globals.css`**

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body {
  background-color: #0a0a0a;
  color: #fff;
  min-height: 100vh;
}

/* Smooth poster fade-in */
img {
  transition: opacity 0.3s ease;
}
```

- [ ] **Step 2: Update `app/layout.tsx`**

```tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Movie Recommender",
  description: "Discover top-rated films, one at a time.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-[#0a0a0a] text-white`}>
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 3: Add `line-clamp` to Tailwind config**

In `tailwind.config.ts`, confirm plugins array includes `require('@tailwindcss/line-clamp')` — or if using Tailwind v3.3+, it's built-in and no change needed. Verify version:

```bash
npx tailwindcss --version
```

If ≥ 3.3, skip. If < 3.3, install and add to config:

```bash
npm install @tailwindcss/line-clamp
```

- [ ] **Step 4: Commit**

```bash
git add app/globals.css app/layout.tsx tailwind.config.ts
git commit -m "feat: apply dark cinema theme globally"
```

---

### Task 9: Main page

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: Write `app/page.tsx`**

```tsx
// app/page.tsx
// Client component: fetches pool, shows one movie, handles reroll.

"use client";

import { useEffect, useState, useCallback } from "react";
import { MovieCard } from "@/components/MovieCard";
import type { MovieDetail, MoviePoolItem } from "@/lib/tmdb";

interface PoolResponse {
  pool: MoviePoolItem[];
  genreMap: Record<number, string>;
}

export default function Home() {
  const [pool, setPool] = useState<MoviePoolItem[]>([]);
  const [genreMap, setGenreMap] = useState<Record<number, string>>({});
  const [currentMovie, setCurrentMovie] = useState<MovieDetail | null>(null);
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch full detail for a pool item and set as current movie
  const loadDetail = useCallback(async (item: MoviePoolItem, gMap: Record<number, string>) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/movie/${item.id}`);
      if (!res.ok) throw new Error("detail fetch failed");
      const detail: MovieDetail = await res.json();
      // Merge pool genres as fallback if detail genres empty
      if (!detail.genres.length && item.genreIds.length) {
        detail.genres = item.genreIds.map((id) => gMap[id]).filter(Boolean);
      }
      setCurrentMovie(detail);
    } catch {
      // Fallback: show pool data without director/IMDB
      setCurrentMovie({
        id: item.id,
        title: item.title,
        posterUrl: item.posterUrl,
        year: item.year,
        genres: item.genreIds.map((id) => gMap[id]).filter(Boolean),
        score: item.score,
        overview: item.overview,
        director: null,
        imdbId: null,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load: fetch pool, then load first movie detail
  useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/api/movies");
        if (!res.ok) throw new Error("pool fetch failed");
        const { pool: fetchedPool, genreMap: fetchedGenreMap }: PoolResponse = await res.json();
        setPool(fetchedPool);
        setGenreMap(fetchedGenreMap);
        if (fetchedPool.length > 0) {
          await loadDetail(fetchedPool[0], fetchedGenreMap);
        }
      } catch {
        setError("Couldn't load movies. Check your TMDB_API_KEY.");
        setLoading(false);
      }
    }
    init();
  }, [loadDetail]);

  // Reroll: advance index, load next movie detail
  const handleReroll = useCallback(() => {
    if (!pool.length) return;
    const nextIdx = (idx + 1) % pool.length;
    setIdx(nextIdx);
    loadDetail(pool[nextIdx], genreMap);
  }, [pool, idx, genreMap, loadDetail]);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      {/* Header */}
      <div className="mb-8 text-center">
        <p className="text-[#444] text-[10px] uppercase tracking-[4px] mb-2">Top Rated</p>
        <h2 className="text-[#a78bfa] text-2xl font-bold uppercase tracking-[6px]">
          Watch This
        </h2>
      </div>

      {/* Card area */}
      {error ? (
        <p className="text-red-400 text-sm">{error}</p>
      ) : loading && !currentMovie ? (
        <div className="text-[#444] text-sm uppercase tracking-widest animate-pulse">
          Loading...
        </div>
      ) : currentMovie ? (
        <MovieCard movie={currentMovie} onReroll={handleReroll} loading={loading} />
      ) : null}

      {/* Footer */}
      <p className="mt-12 text-[#333] text-[10px] uppercase tracking-widest">
        Powered by TMDB
      </p>
    </main>
  );
}
```

- [ ] **Step 2: Run dev server and verify**

```bash
npm run dev
```

Open http://localhost:3000. You should see:
- Dark background
- "Watch This" header
- A movie card with poster, purple tags, description
- "Reroll →" button that cycles to next movie
- Clicking card opens IMDB in new tab

- [ ] **Step 3: Commit**

```bash
git add app/page.tsx
git commit -m "feat: add main page with pool fetch, movie detail, and reroll"
```

---

### Task 10: Next.js image domain config

**Files:**
- Modify: `next.config.js` (or `next.config.ts`)

- [ ] **Step 1: Allow TMDB image domain**

```javascript
// next.config.js
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.tmdb.org",
        pathname: "/t/p/**",
      },
    ],
  },
};

module.exports = nextConfig;
```

- [ ] **Step 2: Verify no image errors in dev**

```bash
npm run dev
```

Check browser console — should be no Next.js image domain errors.

- [ ] **Step 3: Commit**

```bash
git add next.config.js
git commit -m "chore: allow TMDB image domain in Next.js config"
```

---

### Task 11: Production build check

**Files:** none new

- [ ] **Step 1: Run build**

```bash
npm run build
```

Expected: `✓ Compiled successfully` with no TypeScript errors.

- [ ] **Step 2: Fix any type errors**

If TS errors appear, fix them. Common issue: `params` in Next.js 14 route handlers needs `Promise<{id:string}>` for dynamic segments in some versions. If so:

```typescript
// Fix for Next.js 14 dynamic route params
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  ...
}
```

- [ ] **Step 3: Commit build fix if needed**

```bash
git add -A
git commit -m "fix: resolve TypeScript build errors"
```

---

### Task 12: Deploy to Vercel

- [ ] **Step 1: Init git repo (if not already)**

```bash
cd /home/lij/dev/projects/movie_recommender
git log --oneline -3
```

If no commits, the earlier tasks should have handled this.

- [ ] **Step 2: Install Vercel CLI globally**

```bash
npm install -g vercel
```

- [ ] **Step 3: Login to Vercel**

```bash
vercel login
```

Follow the browser auth flow.

- [ ] **Step 4: Deploy with environment variable**

```bash
vercel --yes \
  --env TMDB_API_KEY="$(grep TMDB_API_KEY .env.local | cut -d= -f2)"
```

Expected: Vercel builds and returns a deployment URL like `https://movie-recommender-xxxx.vercel.app`.

- [ ] **Step 5: Set env var for production (persistent)**

```bash
vercel env add TMDB_API_KEY production
```

Paste the API key when prompted. Then redeploy:

```bash
vercel --prod
```

- [ ] **Step 6: Verify live site**

Open the production URL. Click Reroll a few times. Click a movie to confirm IMDB opens.

- [ ] **Step 7: Final commit**

```bash
git add -A
git commit -m "chore: add .vercel config"
```

---

## Quick Reference

| Command | Purpose |
|---------|---------|
| `npm run dev` | Local development at localhost:3000 |
| `npm run build` | Production build check |
| `vercel` | Deploy to preview URL |
| `vercel --prod` | Deploy to production |

**TMDB API key:** https://www.themoviedb.org/settings/api (free account, v3 auth key)
