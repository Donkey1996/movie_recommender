# Movie Recommender — Design Spec
**Date:** 2026-04-05

## Overview
A single-page web app that surfaces one highly-rated movie at a time with a "Reroll" button. Dark cinema aesthetic. Deploys to Vercel.

## Visual Style
- **Dark Cinema**: near-black background (`#0a0a0a`), deep purple accents (`#a78bfa`), uppercase sans-serif
- Layout: centered card, full movie poster left, metadata right
- Tags: genre, score, year, director — styled as small purple pill badges
- Reroll button: purple accent, prominent

## Data Source
- **TMDB API** (free, structured): `/movie/top_rated` for the pool of films (~500 movies across pages 1–25)
- Movie details include: title, overview, poster, release year, genres, vote average, IMDB ID
- Director fetched via `/movie/{id}/credits` (crew, `job === "Director"`)
- Click-through: link to `https://www.imdb.com/title/{imdb_id}/`

## Architecture
- **Next.js 14 App Router** deployed on Vercel
- **`/api/movies` route**: server-side TMDB fetch, keeps API key secret, returns shuffled pool
- **`/api/movie/[id]` route**: fetches full details + credits for a single movie
- **Client**: fetches pool on load, picks random index, reroll increments index (no re-fetch)
- **Env var**: `TMDB_API_KEY` set in Vercel dashboard

## Pages / Components
- `app/page.tsx` — root page, renders `<MovieCard>`
- `app/api/movies/route.ts` — returns shuffled list of top-rated movie IDs + basic metadata
- `app/api/movie/[id]/route.ts` — returns full detail for one movie ID
- `components/MovieCard.tsx` — poster, tags, description, reroll button
- `components/TagBadge.tsx` — reusable pill badge

## Key Constraints
- TMDB API key must be set as `TMDB_API_KEY` env var
- No database — stateless, all data fetched from TMDB at request time
- Pool cached in-memory on client (no re-fetch on reroll)
