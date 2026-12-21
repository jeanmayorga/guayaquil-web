import { z } from "zod";
import { slugify } from "@/lib/utils";
import { movieGenre, movieKey } from "./movie-identity";
import type { Showing } from "./cinema";

const release = z.object({
  Title: z.string().trim().min(1).max(160),
  OpeningDate: z.iso.date(),
  HasSession: z.boolean(),
  Genre: z.string().trim().max(80).optional().catch(undefined),
  TrailerUrl: z
    .string()
    .regex(/^[\w-]{11}$/)
    .optional()
    .catch(undefined),
  Image: z
    .string()
    .regex(
      /^https:\/\/supercines\.dspimagenes\.com\/MovieImages\/[\w/-]+\.(jpg|png|webp)$/i,
    )
    .optional()
    .catch(undefined),
});
const source = z.object({
  ResponseType: z.literal("Data"),
  Content: z.array(z.object({ Releases: z.array(z.unknown()) })),
});
export function readPremieres(input: unknown, today: string) {
  const data = source.parse(input);
  return data.Content.flatMap((m) => m.Releases).flatMap((value) => {
    const film = release.safeParse(value).data;
    return film && film.OpeningDate > today && slugify(film.Title)
      ? [film]
      : [];
  });
}
// Tráileres de los distribuidores para anuncios que llegan sin vídeo.
const trailers = new Map([
  ["jumanji-en-el-mundo-real", "ynYeK7nVE3U"],
  ["angry-birds-3-la-pelicula", "4mYvhHe8bz0"],
  ["la-era-del-hielo-mundo-de-lava", "XaSkYbItiKk"],
  ["werwulf", "RFJcgicqEfA"],
]);
export type Premiere = {
  name: string;
  path: string;
  poster?: string;
  opening: string;
  genre?: string;
  trailer?: string;
  shows: Showing[];
};
export function premiereList(
  sources: { id: number; items: ReturnType<typeof readPremieres> }[],
) {
  const groups = new Map<
    string,
    { item: z.infer<typeof release>; venues: Set<number> }
  >();
  for (const { id, items } of sources)
    for (const item of items) {
      const key = movieKey(item.Title);
      const group = groups.get(key) ?? { item, venues: new Set<number>() };
      if (group.item.OpeningDate !== item.OpeningDate) continue;
      if (item.HasSession) group.venues.add(id);
      groups.set(key, group);
    }
  return [...groups.values()].sort((a, b) =>
    a.item.OpeningDate.localeCompare(b.item.OpeningDate),
  );
}
export function toPremiere(
  item: z.infer<typeof release>,
  path: string,
  rows: Showing[],
): Premiere {
  const shows = rows
    .filter(
      (s) =>
        s.time.startsWith(item.OpeningDate + "T") &&
        [s.sourceTitle, s.title].some(
          (v) => v && movieKey(v) === movieKey(item.Title),
        ),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
  return {
    name: item.Title,
    path,
    opening: item.OpeningDate,
    genre: movieGenre(item.Genre),
    poster: item.Image,
    trailer:
      item.TrailerUrl ??
      shows.find((s) => s.trailerId)?.trailerId ??
      trailers.get(slugify(item.Title)),
    shows,
  };
}
export function releaseDate(day: string) {
  return new Intl.DateTimeFormat("es-EC", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Guayaquil",
  }).format(new Date(day + "T12:00:00-05:00"));
}
