import { slugify } from "@/lib/utils";
import { stadiumFor } from "../futbol/clubs";
import { venue } from "./discover";
import type { EventCard } from "./types";

export type Point = [number, number];
// Referencias de los recintos, no coordenadas de la puerta de ingreso.
const places: [RegExp, string, number, number][] = [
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
