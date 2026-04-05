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

  const handleReroll = useCallback(() => {
    if (!pool.length) return;
    const nextIdx = (idx + 1) % pool.length;
    setIdx(nextIdx);
    loadDetail(pool[nextIdx], genreMap);
  }, [pool, idx, genreMap, loadDetail]);

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 text-center">
        <p className="text-[#444] text-[10px] uppercase tracking-[4px] mb-2">Top Rated</p>
        <h2 className="text-[#a78bfa] text-2xl font-bold uppercase tracking-[6px]">
          Watch This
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

      <p className="mt-12 text-[#333] text-[10px] uppercase tracking-widest">
        Powered by TMDB
      </p>
    </main>
  );
}
