import { venuePath } from "./cinema-venues";
import { slugify } from "@/lib/utils";
export const movieSave = (path: string) =>
  "pelicula-" + path.slice("/cine/".length);
export const cinemaSave = (venue: string) =>
  "salacine-" + venuePath(venue).slice("/cine/".length);
export function favoriteOrder(a: string, b: string, saved: string[]) {
  if (!saved.length || a === b) return 0;
  const score = (v: string) => {
    const index = saved.indexOf(cinemaSave(v));
    return index < 0 ? Infinity : index;
  };
  return score(a) - score(b) || 0;
}
export type Suggestion = {
  path: string;
  name: string;
  genre?: string;
  venues: string[];
};
export function suggestions(
  items: Suggestion[],
  saved: string[],
  current?: Suggestion,
) {
  const genres = new Set(
    [
      ...items.filter((i) => saved.includes(movieSave(i.path))),
      current,
    ].flatMap((i) => (i?.genre ? [slugify(i.genre)] : [])),
  );
  return items
    .filter(
      (i) => i.path !== current?.path && !saved.includes(movieSave(i.path)),
    )
    .map((i) => {
      const venue = i.venues.find((v) => saved.includes(cinemaSave(v)));
      const related = !!i.genre && genres.has(slugify(i.genre));
      return { ...i, venue, score: Number(related) * 2 + Number(!!venue) };
    })
    .filter((i) => i.score || current)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
export type MovieStatus = {
  path: string;
  name: string;
  phase: "preventa" | "cartelera";
};
export type Seen = Partial<Record<string, MovieStatus["phase"]>>;
export function movieUpdates(
  saved: string[],
  before: Seen = {},
  catalog: MovieStatus[],
) {
  const seen: Seen = {};
  const messages = [];
  for (const id of new Set(saved.filter((s) => s.startsWith("pelicula-")))) {
    const movie = catalog.find((m) => movieSave(m.path) === id);
    const previous = before[id];
    if (previous) seen[id] = previous;
    if (!movie || previous === "cartelera" || movie.phase === previous)
      continue;
    seen[id] = movie.phase;
    messages.push({
      slug: id,
      title:
        movie.phase === "preventa"
          ? "Preventa disponible"
          : "Ya está en cartelera",
      body: movie.name + " · Ver horarios en Guayaquil",
      path: movie.path,
    });
  }
  return { messages, seen };
}
