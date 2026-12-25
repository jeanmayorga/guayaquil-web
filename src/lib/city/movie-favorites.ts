import { fullCinema } from "./cinema-links";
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
  venues?: string[];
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

// El catálogo ya excluye las funciones que comenzaron. Un solo resumen por
// dispositivo, aunque la misma película esté en varios cines guardados.
export function cinemaDigest(
  saved: string[],
  catalog: MovieStatus[],
  now: string,
  last?: string,
) {
  const day = now.slice(0, 10);
  if (
    last === day ||
    new Date(day + "T12:00:00Z").getUTCDay() !== 4 ||
    now.slice(11, 16) < "10:00"
  )
    return;
  const venues = new Set<string>();
  const movies = new Set<string>();
  for (const film of catalog) {
    if (film.phase !== "cartelera") continue;
    for (const venue of film.venues ?? []) {
      if (!saved.includes(cinemaSave(venue))) continue;
      venues.add(venue);
      movies.add(film.name);
    }
  }
  if (!movies.size) return;
  const first = [...venues][0];
  return {
    slug: "resumen-cines",
    title:
      venues.size === 1
        ? "Hoy en " + fullCinema(first)
        : "Hoy en tus cines favoritos",
    body: [...movies]
      .slice(0, 3)
      .map((name) => name.slice(0, 55))
      .join(" · "),
    path: venues.size === 1 ? venuePath(first) : "/cine",
  };
}
