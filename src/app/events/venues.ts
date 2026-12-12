import { slugify } from "@/lib/utils";
import { stadiumFor } from "../futbol/clubs";
import { venue } from "./discover";
import type { EventCard } from "./types";

export type Point = [number, number];
// Referencias de los recintos, no coordenadas de la puerta de ingreso.
const places: [RegExp, string, number, number][] = [
  // Municipio, Revista Obras #8, p. 5. Mosquera y Sígsig, nodo OSM 411746551.
  [/^calle-38-y-la-g$/, "Suburbio", -2.214302, -79.9372559],
  [/^av-abdon-calderon-y-cacique-tomala$/, "Guasmo", -2.283368, -79.883963],
  [/^av-loja-y-malecon$/, "Centro", -2.185676, -79.876858],
  [/^centro-cultural-olmedo$/, "Centro", -2.200625, -79.882177],
  [/^teatro-centro-civico/, "Parque Forestal", -2.21114, -79.89469],
  [/^sociedad-anonima$/, "Samborondón", -2.139552, -79.865567],
  [/teatro-las-camaras/, "Kennedy", -2.15795, -79.89708],
  [/centro-cristiano-de-guayaquil/, "Juan Tanca Marengo", -2.14382, -79.91397],
  [/palacio-de-cristal/, "Centro", -2.201963, -79.882716],
  [/santa-ana-garden/, "Puerto Santa Ana", -2.17397, -79.87694],
  [/museo-nacional-del-cacao/, "Centro", -2.18818, -79.87896],
  [/paladines-polo/, "Kennedy", -2.18022, -79.89289],
  [/alberto-spencer/, "Kennedy", -2.178861, -79.894369],
  [/sanchez-aguilar/, "Samborondón", -2.14228, -79.86741],
  [/cino-fabiani/, "Las Peñas", -2.18351, -79.87531],
  [/centro-de-convenciones/, "Aeropuerto", -2.15856, -79.88722],
  [/fedenador/, "Vía a la Costa", -2.16189, -79.92552],
  [/teatro-centro-de-arte/, "Vía a la Costa", -2.16103, -79.92625],
  [/alhambra/, "Samborondón", -2.13222, -79.86363],
  [/arena-park/, "Samborondón", -2.03911, -79.8496],
  [/guayarte/, "Estero Salado", -2.1798, -79.90344],
  [/playita-del-guasmo/, "Guasmo", -2.28513, -79.88404],
];
export function position(e: EventCard) {
  if (e.locationPin) return e.locationPin;
  const name = venue(e);
  const stadium = stadiumFor(name);
  if (stadium)
    return { sector: stadium.sector, point: [...stadium.point] as Point };
  const key = slugify(name);
  const match = places.find(([rx]) => rx.test(key));
  return match
    ? { sector: match[1], point: [match[2], match[3]] as Point }
    : null;
}
export function distance(a: Point, b: Point) {
  const radians = Math.PI / 180;
  const y = (b[0] - a[0]) * radians;
  const x = (b[1] - a[1]) * radians * Math.cos(((a[0] + b[0]) * radians) / 2);
  return Math.hypot(x, y) * 6371;
}
