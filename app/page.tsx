"use client";

import { useEffect, useState, useCallback } from "react";
import { MovieCard } from "@/components/MovieCard";
import type { MovieDetail, MoviePoolItem } from "@/lib/tmdb";

interface PoolResponse {
  pool: MoviePoolItem[];
  genreMap: Record<number, string>;
}

function clientShuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function Home() {
  const [pool, setPool] = useState<MoviePoolItem[]>([]);
  const [genreMap, setGenreMap] = useState<Record<number, string>>({});
  const [currentMovie, setCurrentMovie] = useState<MovieDetail | null>(null);
  const [idx, setIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async (item: MoviePoolItem, gMap: Record<number, string>) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/movie/${item.id}`);
      if (!res.ok) throw new Error("detail fetch failed");
      const detail: MovieDetail = await res.json();
      if (!detail.genres.length && item.genreIds.length) {
        detail.genres = item.genreIds.map((id) => gMap[id]).filter(Boolean);
      }
      setCurrentMovie(detail);
    } catch {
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
        tagline: null,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const res = await fetch("/api/movies");
        if (!res.ok) throw new Error("pool fetch failed");
        const { pool: fetchedPool, genreMap: fetchedGenreMap }: PoolResponse = await res.json();
        // Shuffle client-side so every page load starts with a different order
        const shuffled = clientShuffle(fetchedPool);
        const startIdx = Math.floor(Math.random() * shuffled.length);
        setPool(shuffled);
        setGenreMap(fetchedGenreMap);
        setIdx(startIdx);
        if (shuffled.length > 0) {
          await loadDetail(shuffled[startIdx], fetchedGenreMap);
        }
      } catch {
        setError("Couldn't load movies. Check your TMDB_API_KEY.");
        setLoading(false);
      }
    }
    init();
  }, [loadDetail]);

  const handleReroll = useCallback(() => {
    if (!pool.length) return;
    // Pick a random index that isn't the current one
    let nextIdx = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && nextIdx === idx) {
      nextIdx = (nextIdx + 1) % pool.length;
    }
    setIdx(nextIdx);
    loadDetail(pool[nextIdx], genreMap);
  }, [pool, idx, genreMap, loadDetail]);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 text-center max-w-xl px-2">
        <p className="text-[#555] text-[11px] tracking-[3px] mb-3">not sure what to watch?</p>
        <h2 className="text-[#a78bfa] text-2xl font-bold leading-snug italic">
          &ldquo;{currentMovie?.tagline || "Let fate decide."}&rdquo;
        </h2>
      </div>

      {error ? (
        <p className="text-red-400 text-sm">{error}</p>
      ) : loading && !currentMovie ? (
        <div className="text-[#444] text-sm uppercase tracking-widest animate-pulse">
          Loading...
        </div>
      ) : currentMovie ? (
        <MovieCard movie={currentMovie} onReroll={handleReroll} loading={loading} />
      ) : null}

      <p className="mt-12 text-[#2a2a2a] text-[10px] uppercase tracking-widest">
        Powered by TMDB
      </p>
    </main>
  );
}
