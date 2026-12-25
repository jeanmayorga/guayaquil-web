import { slugify } from "@/lib/utils";
import { fullCinema } from "./cinema-links";
import { cinemaPoints } from "./locations";
import type { Showing } from "./cinema";

const reserved = new Set([
  "estrenos",
  "supercines",
  "multicines",
  ...Object.keys(cinemaPoints).map((n) => slugify(fullCinema(n))),
]);
// Al cambiar de cadena puede cambiar la ortografía. Respetar números de secuela y edición.
export function movieKey(value: string) {
  const name = value
    .trim()
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase();
  return reserved.has(slugify(name)) ? "PELICULA " + name : name;
}
export function movieName(value: string) {
  if (value !== value.toUpperCase()) return value;
  return value.toLocaleLowerCase("es").replace(/[\p{L}\d]+/gu, (w, i) => {
    if (/^(iii?|iv|vi{0,3}|ix|2d|3d|4d|imax|bts)$/.test(w))
      return w.toUpperCase();
    if (i && /^(del?|la|las|los|el|en|y|a|al|con|un|una)$/.test(w)) return w;
    return w[0].toUpperCase() + w.slice(1);
  });
}
export function movieLabel(rows: Showing[]) {
  const first = rows[0];
  return movieName(
    rows.every((s) => s.super)
      ? (first.sourceTitle ?? first.title)
      : first.title,
  );
}

export function commonRuntime(rows: Showing[]) {
  const values = new Set(rows.flatMap((s) => (s.minutes ? [s.minutes] : [])));
  return values.size === 1 ? [...values][0] : undefined;
}
const genres = new Map([
  ["animada", "Animación"],
  ["animacion", "Animación"],
  ["accion", "Acción"],
  ["ciencia-fi", "Ciencia ficción"],
  ["sci-fi", "Ciencia ficción"],
  ["heroe", "Superhéroes"],
  ["horror", "Terror"],
  ["fantasia", "Fantasía"],
]);
export function movieGenre(genre?: string) {
  return (
    genre &&
    (genres.get(slugify(genre)) ?? genre[0] + genre.slice(1).toLowerCase())
  );
}
