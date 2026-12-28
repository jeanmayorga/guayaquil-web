import { routeSpace } from "@/lib/local/monigotes-ad";
import { barrios } from "./barrios";
import type { Ad } from "@/lib/city/input";
export const sections = [
  ["/barrios", "Mi barrio"],
  ["/huecas", "Huecas"],
  ["/hecho-en-guayaquil", "Hecho en Guayaquil"],
  ["/ayuda", "Guayaquil ayuda"],
  ["/empleo", "Trabajo en Guayaquil"],
  ["/pasaporte", "Pasaporte digital"],
  ["/planes/gratis", "Guayaquil gratis"],
];
export const routeLabels = {
  historia: "Historia junto al río",
  huecas: "Diez sabores de Guayaquil",
  museos: "Cinco museos",
  parques: "Parques de barrio",
  arte: "Murales y arte urbano",
  mercados: "Mercados y oficios",
};
export const placements = [
  ...sections.map(([path, name]) => ({
    path,
    name,
    id: "gye-" + path.slice(1).replace("/", "-"),
  })),
  ...barrios.map((b) => ({
    path: "/barrios/" + b.slug,
    id: "gye-barrio-" + b.slug,
    name: "Barrio · " + b.name,
  })),
  ...Object.entries(routeLabels).map(([slug, name]) => ({
    path: "/pasaporte#" + slug,
    id: "gye-ruta-" + slug,
    name: "Ruta · " + name,
  })),
];
export const destination = (key: string | null) =>
  placements.find((p) => p.id === key);
export const sponsorLink = (id: string) =>
  id === routeSpace.id
    ? "/publicidad/monigotes"
    : "/publicidad?espacio=" + encodeURIComponent(id);
export const sponsors = (ads: Ad[], id: string) =>
  ads
    .filter((a) => a.product === "sponsor" && a.target === id)
    .map((a) => a.title);
