import { favoriteOrder } from "./movie-favorites";
import { slugify } from "@/lib/utils";
import { chain } from "./cinema-links";
import { matchesCinema } from "./cinema-places";
import { languageLabel } from "./cinema-timeline";
import type { Showing } from "./cinema";
import { cinemaPoints } from "./locations";
import { distance, type Point } from "@/app/events/venues";
import type { Query } from "@/lib/urls";

export type Slot = {
  time: string;
  cinema: string;
  format: string;
  cents?: number;
  session?: number;
};
export type Film = {
  title: string;
  label: string;
  info: string;
  alias?: string;
  matchedVenue?: string;
  matchedChain?: string;
  matchedQuery?: string;
  poster?: string;
  filmId?: string;
  href: string;
  times: Slot[];
};
export function priceFor(s: Showing) {
  return s.previousPrice ? undefined : s.priceCents;
}
export const dollars = (n: number) => "$" + (n / 100).toFixed(2);
export function getFilters(q: Query) {
  const str = (k: string) => (typeof q[k] === "string" ? q[k] : "");
  const from = str("desde");
  const brand = str("cadena").toLowerCase();
  const selectedChain = ["supercines", "multicines"].includes(brand)
    ? brand
    : "";
  const venue = str("sala");
  return {
    from: /^([01]\d|2[0-3]):[0-5]\d$/.test(from) ? from : "",
    query: str("q").slice(0, 160),
    venue:
      Object.hasOwn(cinemaPoints, venue) &&
      (!selectedChain || chain(venue).toLowerCase() === selectedChain)
        ? venue
        : "",
    chain: selectedChain,
    sub: q.idioma === "sub",
    cheap: q.orden === "precio",
    selected: str("funcion"),
    timeline: q.vista === "timeline",
  };
}
export type Filters = ReturnType<typeof getFilters>;
export function filmHref(film: Film, filters: Filters, selected?: Slot) {
  const params = new URLSearchParams();
  const venue = filters.venue || film.matchedVenue;
  const brand = filters.chain || film.matchedChain;
  if (venue) params.set("sala", venue);
  if (brand) params.set("cadena", brand);
  if (!venue && film.matchedQuery) params.set("q", film.matchedQuery);
  if (filters.sub) params.set("idioma", "sub");
  if (filters.from) params.set("desde", filters.from);
  if (filters.cheap) params.set("orden", "precio");
  // El índice cambia al actualizar los horarios. Compartir la identidad de la función.
  if (selected) params.set("funcion", slotToken(selected));
  return (
    film.href +
    (params.size ? (film.href.includes("?") ? "&" : "?") + params : "")
  );
}
export function slotToken(s: Slot) {
  return slugify(
    [s.time, s.cinema, s.format, s.session].filter(Boolean).join("-"),
  );
}
export function compareSlots(a: Slot, b: Slot, cheap: boolean, point?: Point) {
  if (cheap) {
    const diff = (a.cents ?? Infinity) - (b.cents ?? Infinity);
    if (diff) return diff;
  }
  if (point) {
    const diff =
      distance(point, cinemaPoints[a.cinema]) -
      distance(point, cinemaPoints[b.cinema]);
    if (diff) return diff;
  }
  return a.time.localeCompare(b.time);
}
export function findFilms(
  films: Film[],
  filters: Filters,
  now: string,
  point?: Point,
  saved: string[] = [],
) {
  const words = slugify(filters.query).split("-").filter(Boolean);
  return films
    .flatMap((film) => {
      const title = slugify([film.title, film.label, film.alias].join(" "));
      const terms = words.filter((word) => !title.includes(word));
      const times = film.times.filter(
        (s) =>
          s.time >= now &&
          s.time.slice(0, 10) === now.slice(0, 10) &&
          s.time.slice(11, 16) >= filters.from &&
          (!filters.sub || languageLabel(s.format) === "SUB") &&
          (!filters.venue || s.cinema === filters.venue) &&
          (!filters.chain || chain(s.cinema).toLowerCase() === filters.chain) &&
          (!terms.length || matchesCinema(s.cinema, terms)),
      );
      times.sort(
        (a, b) =>
          (!point &&
            !filters.cheap &&
            favoriteOrder(a.cinema, b.cinema, saved)) ||
          compareSlots(a, b, filters.cheap, point),
      );
      if (!times.length) return [];
      const venue = times[0].cinema;
      const brand = chain(venue);
      const match =
        terms.length && times.every((t) => t.cinema === venue)
          ? { matchedVenue: venue }
          : terms.length && times.every((t) => chain(t.cinema) === brand)
            ? { matchedChain: brand.toLowerCase() }
            : {};
      // Si la búsqueda abarca varias sedes, conserva el sector al abrir la película.
      const matchedQuery =
        terms.length && !match.matchedVenue ? terms.join(" ") : undefined;
      return [{ ...film, times, ...match, matchedQuery }];
    })
    .sort((a, b) => compareSlots(a.times[0], b.times[0], filters.cheap, point));
}
