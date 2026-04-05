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

export interface TmdbGenre {
  id: number;
  name: string;
}

export interface TmdbMovieSummary {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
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
  tagline: string | null;
}

export interface TmdbCredits {
  crew: Array<{ job: string; name: string }>;
}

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
  tagline: string | null;
}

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
    tagline: detail.tagline || null,
  };
}
