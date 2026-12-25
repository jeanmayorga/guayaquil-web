import { slugify } from "@/lib/utils";

// El identificador de la tienda de boletos difiere del identificador de la sala.
export const ticketStores: Record<string, string> = {
  "Mall Del Sol": "3567",
  "San Marino": "3576",
  "Mall Del Sur": "3568",
  "Mall Del Rio Gye": "3562",
  "City Mall": "3569",
  "Mall Del Norte": "3563",
  "Village Plaza": "3570",
};
export function cinemaName(name: string) {
  return name
    .replace("Mall Del Rio Gye", "Mall del Río")
    .replace("Mall Del ", "Mall del ");
}
export type SuperTicket = {
  id: number;
  movieId: string;
  sessionId: number;
  category: "standard" | "vip";
  alsoVip?: boolean;
  screen?: number;
  key: string;
};
export const chain = (cinema: string) =>
  cinema.startsWith("Supercines ") ? "Supercines" : "Multicines";
export const fullCinema = (name: string) =>
  chain(name) === "Supercines" ? name : "Multicines " + cinemaName(name);
export function vipBookingUrl(film: {
  title: string;
  cinema: string;
  time: string;
  super?: SuperTicket;
}) {
  if (!film.super?.alsoVip) return;
  return bookingUrl({ ...film, super: { ...film.super, category: "vip" } });
}
export function bookingUrl(film: {
  title: string;
  cinema: string;
  filmId?: string;
  time?: string;
  super?: SuperTicket;
}) {
  if (film.super && film.time) {
    const { id, movieId, sessionId, category, key } = film.super;
    return (
      "https://www.supercines.com/comprar-entradas/" +
      [film.time.slice(0, 10), id, movieId, sessionId, category, key]
        .map((v) => encodeURIComponent(v))
        .join("/")
    );
  }
  const url = new URL("https://www.multicines.com.ec/");
  url.searchParams.set("cityId", "12");
  if (Object.hasOwn(ticketStores, film.cinema))
    url.searchParams.set("storeId", ticketStores[film.cinema]);
  if (film.filmId && /^HO\d{8}$/.test(film.filmId) && slugify(film.title)) {
    url.pathname = "/movie/" + slugify(film.title) + "/" + film.filmId;
    url.searchParams.set("modality", "All");
  }
  return url.toString();
}
export function posterUrl(id?: string) {
  return id && /^HO\d{8}$/.test(id)
    ? "https://multicines-media-prod.x-mart.io/media/entity/get/FilmPosterGraphic/" +
        id +
        ".webp"
    : undefined;
}
