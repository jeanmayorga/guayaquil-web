import { slugify } from "@/lib/utils";
import type { Idea } from "./catalog";
import { cinemaPoints } from "./locations";
import { chain, fullCinema, posterUrl, type SuperTicket } from "./cinema-links";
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
const localTime = z.iso
  .datetime({ local: true })
  .refine((t) => t.length === 19);
const filmId = z.string().regex(/^HO\d{8}$/);
const age = z.int().min(-18).max(21);
const title = z.string().min(1).max(160);
const session = z.object({
  cinemaId: z.string(),
  showtime: localTime,
  seatsAvailable: z.number().optional(),
  allowTicketSales: z.boolean().optional(),
});
const tariffInfo = z.object({
  cinemaId: z.string(),
  sessionId: z.string().regex(/^\d+$/),
  priceGroupCode: z.string().regex(/^[a-f\d]{32}$/),
  areaCategoryCodes: z.array(z.string().regex(/^\d+$/)).min(1),
});
export type Tariff = {
  cinemaId: string;
  sessionId: string;
  group: string;
  areas: string[];
};
const film = z.object({
  title,
  externalId: filmId.optional().catch(undefined),
  duration: z
    .number()
    .min(60000)
    .max(60000 * 660)
    .optional()
    .catch(undefined),
  genre: z.string().trim().max(55).optional().catch(undefined),
  ageRestriction: z.object({ age }).optional().catch(undefined),
  synopsis: z.string().optional().catch(undefined),
  trailerUrl: z.string().optional().catch(undefined),
  todaySessions: z.array(
    z.object({
      name: z.string().max(50),
      theaterTypes: z.array(
        z.object({
          name: z.string().max(80).optional().catch(undefined),
          sessions: z.array(z.unknown()),
        }),
      ),
    }),
  ),
});
export const show = z.strictObject({
  cinema: z.enum(Object.keys(theatres)),
  title,
  format: z.string().max(50),
  time: localTime,
  filmId: filmId.optional(),
  minutes: z.int().positive().max(660).optional(),
  genre: z.string().max(55).optional(),
  age: age.optional(),
  synopsis: z.string().max(250).optional(),
  trailerId: z
    .string()
    .regex(/^[a-zA-Z0-9_-]{11}$/)
    .optional(),
  room: z.string().max(80).optional(),
  specialCents: z.int().positive().max(10000).optional(),
  priceCents: z.int().positive().max(10000).optional(),
});
export type Showing = z.infer<typeof show> & {
  publicPath?: string;
  super?: SuperTicket;
  sourceTitle?: string;
  poster?: string;
  previousPrice?: boolean;
};
export type Candidate = Showing & { tariff?: Tariff };

export function movieSummary(text?: string) {
  const clean = text?.replace(/\s+/g, " ").trim();
  if (!clean || clean.length <= 250) return clean || undefined;
  return clean.slice(0, 249).replace(/\s+\S*$/, "") + "…";
}
export function readShows(input: unknown, cinema: string, day: string) {
  const shows = new Map<string, Candidate>();
  if (!Array.isArray(input) || !Object.hasOwn(theatres, cinema)) return [];
  for (const movie of input) {
    const parsed = film.safeParse(movie);
    if (!parsed.success) continue;
    const m = parsed.data;
    const details = {
      title: m.title,
      cinema,
      filmId: m.externalId,
      genre: m.genre,
      age: m.ageRestriction?.age,
      minutes: m.duration ? Math.round(m.duration / 60000) : undefined,
      trailerId: m.trailerUrl?.match(
        /^https:\/\/(?:www\.)?youtube\.com\/embed\/([a-zA-Z0-9_-]{11})(?:[?#]|$)/,
      )?.[1],
      synopsis: movieSummary(m.synopsis),
    };
    for (const group of m.todaySessions)
      for (const theatre of group.theaterTypes)
        for (const item of theatre.sessions) {
          const s = session.safeParse(item);
          if (
            !s.success ||
            s.data.cinemaId !== theatres[cinema] ||
            !s.data.showtime.startsWith(day + "T") ||
            s.data.allowTicketSales === false ||
            (s.data.seatsAvailable != null && s.data.seatsAvailable <= 0)
          )
            continue;
          const time = s.data.showtime,
            format = group.name,
            room = theatre.name;
          const info = tariffInfo.safeParse(item).data;
          shows.set(JSON.stringify([m.title, format, room, time]), {
            ...details,
            format,
            room,
            time,
            tariff: info && {
              cinemaId: info.cinemaId,
              sessionId: info.sessionId,
              group: info.priceGroupCode,
              areas: info.areaCategoryCodes,
            },
          });
        }
  }
  return [...shows.values()].sort((a, b) => a.time.localeCompare(b.time));
}

export function formatName(s: Showing) {
  const room = s.room
    ?.replace(/^SALA /, "")
    .replace("PANTALLA GIGANTE MCX", "MCX")
    .replace("EXPERIENCIA INMERSIVA - ICE", "ICE")
    .replace("NORMAL Y ", "Normal y ")
    .replace("DBOX", "D-BOX");
  return [
    s.format
      .split(/\s+/)
      .map((value) =>
        value === "ESP" ? "Español" : value === "SUB" ? "Subtitulada" : value,
      )
      .join(" · "),
    room && room !== "NORMAL" && !s.format.includes(room) ? room : null,
  ]
    .filter(Boolean)
    .join(" · ")
    .replace(/\binfinity[\s·]+vision\b/gi, "Infinity Vision");
}
export const movieUrl = (film: Pick<Showing, "title" | "publicPath">) =>
  film.publicPath ?? "/cine?pelicula=" + encodeURIComponent(film.title);
export const showKey = (s: Showing) =>
  slugify(
    ["cine", s.cinema, s.title, s.format, s.time, s.room]
      .filter(Boolean)
      .join("-"),
  );
export const upcoming = (s: Showing, now: string) =>
  s.time >= now && s.time.slice(0, 10) === now.slice(0, 10);
export function movieIdeas(shows: Showing[], now: string): Idea[] {
  return shows
    .filter((s) => upcoming(s, now))
    .map((s) => ({
      id: showKey(s),
      start: s.time,
      name: s.title,
      info: s.cinema + " · " + formatName(s),
      address: fullCinema(s.cinema) + ", Ecuador",
      point: cinemaPoints[s.cinema],
      href: movieUrl(s),
      tags: ["cine", "lluvia", "pareja", "amigos"],
      zone: s.cinema,
      photo: s.poster ?? posterUrl(s.filmId),
      price: s.priceCents ? s.priceCents / 100 : null,
      estimate: !!s.priceCents,
    }));
}

export type CinemaFilters = {
  pelicula?: string;
  sala?: string;
  q?: string;
  desde?: string;
  cadena?: string;
};
export function selectedChain(value?: string) {
  const name = typeof value === "string" ? value.toLowerCase() : "";
  return name === "supercines" || name === "multicines" ? name : "";
}
export function matchingShows(
  shows: Showing[],
  now: string,
  filters: CinemaFilters,
) {
  const title = typeof filters.pelicula === "string" ? filters.pelicula : "";
  const query =
    typeof filters.q === "string"
      ? slugify(filters.q).split("-").filter(Boolean)
      : [];
  const sala = typeof filters.sala === "string" ? filters.sala : "";
  const desde = typeof filters.desde === "string" ? filters.desde : "";
  const cadena = selectedChain(filters.cadena);
  // Buscar el título de cualquiera de las dos cadenas conserva todas las salas.
  const aliases = new Map<string, string>();
  if (!title && query.length)
    for (const s of shows)
      if (s.sourceTitle && upcoming(s, now))
        aliases.set(s.title, s.sourceTitle);
  return shows.filter((film) => {
    if (!upcoming(film, now)) return false;
    if (cadena && chain(film.cinema).toLowerCase() !== cadena) return false;
    if ((sala && film.cinema !== sala) || film.time.slice(11, 16) < desde)
      return false;
    if (title) return film.title === title;
    if (!query.length) return true;
    const slug = slugify(film.title + " " + (aliases.get(film.title) ?? ""));
    return query.every((word) => slug.includes(word));
  });
}
export function cartelera(
  shows: Showing[],
  now: string,
  filters: CinemaFilters,
) {
  const movies = new Map<string, Map<string, Showing[]>>();
  for (const film of matchingShows(shows, now, filters)) {
    if (!movies.has(film.title)) movies.set(film.title, new Map());
    const groups = movies.get(film.title)!;
    const key = [film.cinema, film.format, film.room]
      .filter(Boolean)
      .join(" · ");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(film);
  }
  return movies;
}

// Si la boletería no responde, solo se conserva la referencia de la misma
// función del mismo día. Una función retirada nunca vuelve al listado.
export function keepDailyPrices(fresh: Showing[], previous: Showing[]) {
  const key = (s: Showing) =>
    JSON.stringify([s.time, s.cinema, s.title, s.filmId, s.format, s.room]);
  const prices = new Map(
    previous.filter((s) => s.priceCents).map((s) => [key(s), s.priceCents]),
  );
  return fresh.map((s) => {
    const known = prices.get(key(s));
    return !s.priceCents && !s.specialCents && known
      ? { ...s, priceCents: known, previousPrice: true }
      : s;
  });
}
