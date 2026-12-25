import type { Metadata } from "next";
import { chain, posterUrl } from "@/lib/city/cinema-links";
import { languageLabel } from "@/lib/city/cinema-timeline";
import type { CinemaPage } from "@/lib/city/cinema-venues";
import { formatName, type Showing } from "@/lib/city/cinema";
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
  "Cine en Guayaquil hoy | Cartelera de Supercines y Multicines",
  "Compara horarios y precios publicados de Supercines y Multicines en Guayaquil. Filtra por cine, idioma y hora, y abre la boletería de tu función.",
);
const list = new Intl.ListFormat("es", { type: "conjunction" });
function formats(rows: Showing[]) {
  const names = rows.map(formatName);
  return ["Infinity Vision", "IMAX", "4D", "MCX", "ICE", "3D", "2D"]
    .filter((f) => names.some((n) => n.split(" · ").includes(f)))
    .slice(0, 3);
}
export function scopeMeta(page: CinemaPage, rows: Showing[]) {
  const location = page.venue ? page.name : page.brand + " Guayaquil";
  const title = location + " | Cartelera y horarios de hoy";
  const titles = new Set(rows.map((r) => r.publicPath || r.title));
  const details = formats(rows);
  const description = rows.length
    ? "Hoy en " +
      location +
      " hay " +
      titles.size +
      (titles.size === 1 ? " película" : " películas") +
      (details.length ? " con funciones en " + list.format(details) : "") +
      ". " +
      (page.venue
        ? "Revisa horarios, entradas y cómo llegar en Guayaquil."
        : "Elige tu cine y compara horarios, idiomas y entradas.")
    : "Consulta la cartelera de " +
      location +
      ", sus horarios en Guayaquil y los próximos estrenos. Aún no hay funciones publicadas para hoy.";
  return cinemaMeta(page.path, title, description);
}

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
  const langs = new Set(rows.map((s) => languageLabel(formatName(s))));
  const special = formats(rows);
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
    name + " en Guayaquil | Horarios de hoy y entradas",
    "Horarios de " +
      name +
      " en " +
      venues +
      ". " +
      (versions ? "Funciones " + versions + ". " : "") +
      (special.length ? "Ver horarios en " + list.format(special) + ". " : "") +
      "Elige tu cine y compra entradas.",
    img,
  );
}
