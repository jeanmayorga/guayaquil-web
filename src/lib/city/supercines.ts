import { z } from "zod";
import { localNow } from "@/app/events/calendar";
import { slugify } from "@/lib/utils";
import type { Showing } from "./cinema";
import { superVenues } from "./locations";

const feature = z.object({
  Id: z.string().regex(/^[A-Za-z0-9_-]{10,512}$/),
  CinemaId: z.int(),
  DateRequest: z.string(),
  Title: z.string().trim().min(1).max(160),
  Genre: z.string().optional().catch(undefined),
  Image: z
    .string()
    .regex(
      /^https:\/\/supercines\.dspimagenes\.com\/MovieImages\/[a-zA-Z0-9/_-]+\.(jpg|png|webp)$/i,
    )
    .optional()
    .catch(undefined),
  Rating: z.string().optional().catch(undefined),
  RunTime: z.string().optional().catch(undefined),
  Synopsis: z.string().optional().catch(undefined),
  TrailerUrl: z
    .string()
    .regex(/^[\w-]{11}$/)
    .optional()
    .catch(undefined),
  Tecnologies: z.array(z.unknown()),
});
const format = z.object({
  MovieId: z.string().regex(/^HO\d{8}$/),
  Format: z.string().max(24),
  Language: z.string().max(30),
  Category: z.enum(["standard", "vip"]),
  MovieFormats: z.array(z.object({ Name: z.string().max(32) })).nullish(),
  Schedules: z.array(z.unknown()),
});
const session = z.object({
  SessionId: z.int().positive(),
  Room: z.int().positive().optional().catch(undefined),
  Time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  AvailableShowtime: z.boolean(),
  AvailableSold: z.literal(true),
});
// La misma distribuidora puede publicar subtítulos distintos para un estreno.
const titles: Record<string, string> = {
  HO00005578: "SPIDERMAN UN NUEVO DIA EXTENDIDA",
  HO00005552: "HECHIZO",
  HO00005477: "LOS JUEGOS DEL HAMBRE 6",
  HO00005478: "LOS JUEGOS DEL HAMBRE 6",
  HO00005567: "EBENEZER",
};
export function superShows(
  input: unknown,
  id: number,
  day: string,
  now?: string,
): Showing[] {
  const cinema = superVenues[id];
  const response = z
    .object({ ResponseType: z.literal("Data"), Content: z.array(z.unknown()) })
    .safeParse(input);
  if (!cinema || !response.success || !z.iso.date().safeParse(day).success)
    return [];
  const shows = new Map<number, Showing>();
  for (const item of response.data.Content) {
    const movie = feature.safeParse(item).data;
    if (!movie || movie.CinemaId !== id || movie.DateRequest !== day) continue;
    const minutes = parseInt(movie.RunTime ?? "");
    const rating = movie.Rating?.replace(/\s/g, "");
    const age = rating === "TodoPúblico" ? 0 : parseInt(rating ?? "");
    for (const t of movie.Tecnologies) {
      const group = format.safeParse(t).data;
      if (!group) continue;
      const description = [
        group.Format,
        group.Language,
        ...(group.MovieFormats ?? []).map((f) => f.Name),
      ].join(" ");
      for (const s of group.Schedules) {
        const row = session.safeParse(s).data;
        if (!row) continue;
        const time = day + "T" + row.Time + ":00";
        // Supercines marca como cerradas las horas que ya pasaron. Solo se
        // conservan para la vista del día si el reloj del servidor lo confirma.
        if (
          !row.AvailableShowtime &&
          (!now?.startsWith(day + "T") || time >= now)
        )
          continue;
        // Se cuenta una sola función aunque se vendan dos tipos de butaca.
        const old = shows.get(row.SessionId);
        if (old?.super) {
          if (
            old.super.movieId === group.MovieId &&
            old.super.key === movie.Id &&
            old.time === time &&
            old.format === description &&
            old.super.screen === row.Room &&
            old.super.category !== group.Category
          ) {
            old.super.category = "standard";
            old.super.alsoVip = true;
            old.room = undefined;
          }
          continue;
        }
        shows.set(row.SessionId, {
          title: titles[group.MovieId] ?? movie.Title.toUpperCase(),
          sourceTitle: movie.Title,
          cinema,
          poster: movie.Image,
          time,
          format: description,
          room: group.Category === "vip" ? "VIP" : undefined,
          genre: movie.Genre,
          synopsis: movie.Synopsis?.replace(/\s+/g, " ").trim().slice(0, 250),
          trailerId: movie.TrailerUrl,
          age: Math.abs(age) <= 21 ? age : undefined,
          minutes: minutes > 0 && minutes <= 660 ? minutes : undefined,
          super: {
            id,
            movieId: group.MovieId,
            sessionId: row.SessionId,
            category: group.Category,
            screen: row.Room,
            key: movie.Id,
          },
        });
      }
    }
  }
  return [...shows.values()].sort((a, b) => a.time.localeCompare(b.time));
}

export function combineShows(multi: Showing[], extra: Showing[], day: string) {
  const today = multi.filter((s) => s.time.startsWith(day + "T"));
  const names = new Map(today.map((s) => [slugify(s.title), s.title]));
  return [
    ...today,
    ...extra
      .filter((s) => s.time.startsWith(day + "T"))
      .map((s) => ({ ...s, title: names.get(slugify(s.title)) ?? s.title })),
  ].sort((a, b) => a.time.localeCompare(b.time));
}
export async function fetchSuper(id: number, day: string) {
  const response = await fetch(
    "https://www.supercines.com/api/proxy-cache/movies/grouped/searcher/" +
      day +
      "/web/" +
      id +
      ".json",
    { signal: AbortSignal.timeout(5500), cache: "no-store" },
  );
  if (!response.ok) throw Error("Supercines " + id + " · " + response.status);
  const rows = superShows(await response.json(), id, day, localNow());
  if (!rows.length) throw Error("Supercines sin funciones · " + id);
  return rows;
}
