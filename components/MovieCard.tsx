"use client";

import Image from "next/image";
import { TagBadge } from "./TagBadge";
import { RerollButton } from "./RerollButton";
import { ShareButtons } from "./ShareButtons";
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
      <a
        href={imdbUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="group block bg-[#111] border border-[#1e1e1e] rounded-md overflow-hidden hover:border-[#a78bfa] transition-colors duration-200"
      >
        <div className="flex">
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
            <div>
              <h1 className="text-white font-bold text-lg uppercase tracking-wide leading-tight mb-3 group-hover:text-[#a78bfa] transition-colors">
                {movie.title}
              </h1>
              <div className="flex flex-wrap gap-2 mb-4">
                {movie.genres[0] && <TagBadge label={movie.genres[0]} />}
                <TagBadge label={`★ ${movie.score}`} />
                {movie.year > 0 && <TagBadge label={String(movie.year)} />}
                {movie.director && <TagBadge label={movie.director} />}
              </div>
              <p className="text-[#888] text-[13px] leading-relaxed line-clamp-4">
                {movie.overview}
              </p>
            </div>
            <p className="text-[#444] text-[10px] uppercase tracking-widest mt-2">
              Click to open on IMDB ↗
            </p>
          </div>
        </div>
      </a>

      <div className="mt-4 flex justify-center">
        <RerollButton onClick={onReroll} loading={loading} />
      </div>

      <ShareButtons title={movie.title} imdbUrl={imdbUrl} />
    </div>
  );
}
