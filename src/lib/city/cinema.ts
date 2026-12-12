import { slugify } from "@/lib/utils";
import type { Idea } from "./catalog";
import { z } from "zod";
export const theatres: Record<string, string> = {
  "Mall Del Sol": "751",
  "San Marino": "53",
  "Mall Del Sur": "752",
  "Mall Del Rio Gye": "51",
  "City Mall": "2500",
  "Mall Del Norte": "52",
  "Village Plaza": "2503",
};
const session = z.object({
  cinemaId: z.string(),
  showtime: z.iso.datetime({ local: true }).refine((t) => t.length === 19),
  seatsAvailable: z.number().optional(),
  allowTicketSales: z.boolean().optional(),
});
const film = z.object({
  title: z.string().min(1).max(160),
  todaySessions: z.array(
    z.object({
      name: z.string().max(50),
      theaterTypes: z.array(z.object({ sessions: z.array(z.unknown()) })),
    }),
  ),
});
export const show = z.strictObject({
  cinema: z.enum(Object.keys(theatres)),
  title: z.string().min(1).max(160),
  format: z.string().max(50),
  time: z.iso.datetime({ local: true }).refine((t) => t.length === 19),
});
export type Showing = z.infer<typeof show>;
export function readShows(input: unknown, cinema: string, day: string) {
  const shows = new Map<string, Showing>();
  if (!Array.isArray(input) || !Object.hasOwn(theatres, cinema)) return [];
  for (const movie of input) {
    const parsed = film.safeParse(movie);
    if (!parsed.success) continue;
    const { title, todaySessions } = parsed.data;
    for (const group of todaySessions)
      for (const theatre of group.theaterTypes)
        for (const item of theatre.sessions) {
          const s = session.safeParse(item);
          if (
            !s.success ||
            s.data.cinemaId !== theatres[cinema] ||
            !s.data.showtime.startsWith(day + "T") ||
            s.data.allowTicketSales === false ||
            s.data.seatsAvailable === 0
          )
            continue;
          const time = s.data.showtime,
            format = group.name;
          shows.set(JSON.stringify([title, format, time]), {
            title,
            format,
            time,
            cinema,
          });
        }
  }
  return [...shows.values()].sort((a, b) => a.time.localeCompare(b.time));
}

export function movieIdeas(shows: Showing[], now: string): Idea[] {
  return shows
    .filter((s) => s.time >= now && s.time.slice(0, 10) === now.slice(0, 10))
    .map((s) => ({
      id: slugify(
        "cine-" + s.cinema + "-" + s.title + "-" + s.format + "-" + s.time,
      ),
      start: s.time,
      name: s.title,
      info: s.cinema + " · " + s.format,
      address: "Multicines " + s.cinema + ", Guayaquil",
      href: "/cine?pelicula=" + encodeURIComponent(s.title),
      tags: ["cine", "lluvia", "pareja", "amigos"],
      zone: s.cinema,
      price: null,
    }));
}

export function cartelera(
  shows: Showing[],
  now: string,
  filters: { pelicula?: string; sala?: string; q?: string; desde?: string },
) {
  const movies = new Map<string, Map<string, Idea[]>>();
  const title = typeof filters.pelicula === "string" ? filters.pelicula : "";
  const query = typeof filters.q === "string" ? slugify(filters.q) : "";
  const sala = typeof filters.sala === "string" ? filters.sala : "";
  const desde = typeof filters.desde === "string" ? filters.desde : "";
  for (const film of movieIdeas(shows, now)) {
    if (
      title
        ? film.name !== title
        : !slugify(film.name).includes(query) ||
          (sala && film.zone !== sala) ||
          film.start!.slice(11, 16) < desde
    )
      continue;
    if (!movies.has(film.name)) movies.set(film.name, new Map());
    const groups = movies.get(film.name)!;
    if (!groups.has(film.info)) groups.set(film.info, []);
    groups.get(film.info)!.push(film);
  }
  return movies;
}
