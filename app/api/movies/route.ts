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
