import { NextResponse } from "next/server";
import { fetchMovieDetail } from "@/lib/tmdb";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await params;
  const id = parseInt(rawId, 10);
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
