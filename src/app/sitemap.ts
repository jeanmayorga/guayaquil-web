import { newYearPath, newYearEnd } from "@/lib/city/new-year";
import { premieres } from "@/lib/city/premiere-data";
import { cinemaPages } from "@/lib/city/cinema-venues";
import { eventPath } from "@/lib/urls";
import { publicRoutes } from "@/lib/public-routes";
import { directory } from "@/lib/city/catalog";
import { food, foodPath } from "@/lib/local/food";
import { cinema } from "@/lib/city/data";
import { localNow } from "./events/calendar";
import { barrios } from "@/lib/local/barrios";
import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { upcomingIndex } from "./events/actions";
import { listingTag } from "./events/listing";
import { clubs } from "./futbol/clubs";
import { pages } from "./planes/pages";
import { places } from "./sobre-guayaquil/places";
import { monigotesPath, monigotesStops, stopPath } from "@/lib/city/monigotes";

// La cartelera se obtiene en ejecución. Una caída durante la compilación
// no debe dejar fuera del sitemap a toda una cadena o a los estrenos.
export const dynamic = "force-dynamic";
const indexEntries = unstable_cache(
  async () => Promise.all([upcomingIndex(), publicRoutes()]),
  ["sitemap-agenda-directorio-v1"],
  { revalidate: 300, tags: [listingTag, "ciudad"] },
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const domain = "https://www.guayaquil.app";

  const [[events, routes], shows, soon] = await Promise.all([
    indexEntries(),
    cinema(),
    premieres(),
  ]);
  const now = localNow();
  const day = now.slice(0, 10);

  // last_updated indica una consulta a la fuente. No es la fecha de edición.
  // Omitir lastmod hasta disponer de una fecha de cambio real del contenido.
  const paths = [
    "/",
    "/eventos",
    monigotesPath,
    ...(now < newYearEnd ? [newYearPath] : []),
    ...monigotesStops.map(stopPath),
    "/descubrir",
    "/huecas",
    "/hecho-en-guayaquil",
    "/ayuda",
    "/empleo",
    "/pasaporte",
    "/barrios",
    ...barrios.map((b) => "/barrios/" + b.slug),
    "/comer",
    "/hoy",
    "/cine",
    "/cine/estrenos",
    ...soon.map((f) => f.path),
    ...cinemaPages.map((p) => p.path),
    "/negocios",
    "/publicidad",
    "/espacios",
    "/invitaciones",
    "/negocios/cartelera",
    "/servicios",
    "/servicios/afiche",
    "/servicios/menu",
    "/servicios/organizadores",
    "/servicios/reservas",
    "/futbol",
    "/tickets",
    "/tickets/vender",
    ...clubs.map(({ slug }) => "/futbol/" + slug),
    "/sobre-guayaquil",
    "/sobre-guayaquil/gastronomia",
    "/sobre-guayaquil/guayaquil-en-un-dia",
    "/quienes-somos",
    "/contacto",
    "/politica-de-privacidad",
    "/terminos",
    ...Object.keys(pages).map((slug) => "/planes/" + slug),
    ...places.map(({ slug }) => "/lugares/" + slug),
    ...events.map((e) => eventPath(e)),
    ...routes.filter((r) => r.kind !== "service").map((r) => r.path),
    ...directory()
      .filter((i) => i.kind)
      .map((i) => i.href),
    ...food.map(foodPath),
    ...shows.flatMap((s) =>
      s.publicPath && s.time.startsWith(day) ? [s.publicPath] : [],
    ),
  ];
  return [...new Set(paths)].map((path) => ({ url: domain + path }));
}
