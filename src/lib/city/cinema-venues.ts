import { slugify } from "@/lib/utils";
import { cinemaPoints } from "./locations";
import { chain, fullCinema } from "./cinema-links";

export const chains = ["Supercines", "Multicines"] as const;
export const venuePath = (venue: string) =>
  "/cine/" + slugify(fullCinema(venue));
export const chainPath = (name: string) => "/cine/" + name.toLowerCase();
export type CinemaPage = {
  name: string;
  path: string;
  brand: string;
  venue?: string;
};
export const cinemaPages: CinemaPage[] = [
  ...chains.map((name) => ({ name, brand: name, path: chainPath(name) })),
  ...Object.keys(cinemaPoints).map((venue) => ({
    name: fullCinema(venue),
    venue,
    brand: chain(venue),
    path: venuePath(venue),
  })),
];
export const cinemaPage = (slug: string) =>
  cinemaPages.find((p) => p.path === "/cine/" + slug);
export const inScope = (page: CinemaPage, venue: string) =>
  page.venue ? page.venue === venue : chain(venue) === page.brand;
