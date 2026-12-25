import type { Metadata } from "next";
import { chain, posterUrl } from "@/lib/city/cinema-links";
import { languageLabel } from "@/lib/city/cinema-timeline";
import type { Showing } from "@/lib/city/cinema";
import { movieLabel, movieName } from "@/lib/city/movie-identity";

export function cinemaMeta(
  path: string,
  title: string,
  description: string,
  image?: string,
  index = true,
): Metadata {
  const images = [image || "/portada.jpg"];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "es_EC",
      siteName: "Guayaquil.app",
      title,
      description,
      url: path,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
    ...(!index ? { robots: { index: false, follow: true } } : {}),
  };
}
export const listingMeta = cinemaMeta(
  "/cine",
  "Cartelera de cine en Guayaquil hoy | Horarios y entradas",
  "Encuentra películas y horarios de hoy en Supercines y Multicines de Guayaquil. Compara cines, funciones subtituladas, formatos y precios disponibles.",
);
export function filmMeta(path: string, title: string, rows: Showing[]) {
  const name = rows.length ? movieLabel(rows) : movieName(title);
  if (!rows.length)
    return cinemaMeta(
      path,
      name + " en Guayaquil | Cartelera de cine",
      "Sin funciones confirmadas de " +
        name +
        " para hoy. Consulta otras películas en Guayaquil.",
      undefined,
      false,
    );
  const venues = [...new Set(rows.map((s) => chain(s.cinema)))]
    .sort()
    .join(" y ");
  const langs = new Set(rows.map((s) => languageLabel(s.format)));
  const versions = [
    langs.has("ESP") && "en español",
    langs.has("SUB") && "subtituladas",
  ]
    .filter(Boolean)
    .join(" y ");
  const img =
    rows.find((s) => s.poster)?.poster ??
    posterUrl(rows.find((s) => s.filmId)?.filmId);
  return cinemaMeta(
    path,
    name + " en Guayaquil | Horarios y entradas",
    "Consulta los horarios de " +
      name +
      " en " +
      venues +
      " de Guayaquil. Revisa funciones" +
      (versions ? " " + versions : "") +
      ", formatos y enlaces a boletería.",
    img,
  );
}
