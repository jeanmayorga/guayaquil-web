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
export function bookingUrl(film: {
  title: string;
  cinema: string;
  filmId?: string;
}) {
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
