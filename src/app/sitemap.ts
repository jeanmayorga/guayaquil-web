import { barrios } from "@/lib/local/barrios";
import type { MetadataRoute } from "next";
import { upcomingIndex } from "./events/actions";
import { clubs } from "./futbol/clubs";
import { pages } from "./planes/pages";
import { places } from "./sobre-guayaquil/places";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const domain = "https://www.guayaquil.app";

  const events = await upcomingIndex();

  // last_updated indica una consulta a la fuente. No es la fecha de edición.
  // Omitir lastmod hasta disponer de una fecha de cambio real del contenido.
  const paths = [
    "/",
    "/events",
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
    ...places.map(({ slug }) => "/sobre-guayaquil/" + slug),
    ...events.map(({ slug }) => "/events/" + encodeURIComponent(slug)),
  ];
  return [...new Set(paths)].map((path) => ({ url: domain + path }));
}
