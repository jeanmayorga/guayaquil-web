import { cinema } from "@/lib/city/data";
import { premieres } from "@/lib/city/premiere-data";
import { movieLabel } from "@/lib/city/movie-identity";
import type { MovieStatus } from "@/lib/city/movie-favorites";
export async function movieAvailability(now: string): Promise<MovieStatus[]> {
  const [current, future] = await Promise.all([
    cinema(now.slice(0, 10)),
    premieres().catch(() => {
      console.warn("Preventas sin actualizar");
      return [];
    }),
  ]);
  const entries: MovieStatus[] = [];
  for (const [path, rows] of Map.groupBy(current, (s) => s.publicPath)) {
    const venues = [
      ...new Set(rows.filter((s) => s.time >= now).map((s) => s.cinema)),
    ];
    if (path && venues.length)
      entries.push({
        path,
        name: movieLabel(rows),
        phase: "cartelera",
        venues,
      });
  }
  for (const movie of future) {
    if (movie.shows.length)
      entries.push({ path: movie.path, name: movie.name, phase: "preventa" });
  }
  return entries;
}
