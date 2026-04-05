# 🎬 Movie Recommender

Can't decide what to watch? Let fate pick for you.

**Live:** [movie-recommender-psi-eight.vercel.app](https://movie-recommender-psi-eight.vercel.app/)

Surfaces one highly-rated film at a time — poster, genre, score, year, director — with a reroll button and share links. Every page load picks a different random movie from TMDB's top-rated list.

## Stack

- [Next.js 14](https://nextjs.org) (App Router)
- [Tailwind CSS](https://tailwindcss.com)
- [TMDB API](https://www.themoviedb.org/documentation/api) for movie data
- Deployed on [Vercel](https://vercel.com)

## Running locally

```bash
npm install
```

Create a `.env.local` file (see `.env.local.example`):

```
TMDB_API_KEY=your_key_here
```

Get a free key at [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api).

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
