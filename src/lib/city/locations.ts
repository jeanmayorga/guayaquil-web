import type { Point } from "@/app/events/venues";

export const superVenues: Record<number, string> = {
  213: "Supercines Ceibos",
  236: "Supercines El Dorado",
  212: "Supercines Entre Ríos",
  211: "Supercines Norte",
  484: "Supercines Orellana",
  214: "Supercines Sur",
  209: "Supercines 9 de Octubre",
};
// Puntos de referencia de cada complejo. Las distancias son en línea recta.
export const cinemaPoints: Record<string, Point> = {
  "Village Plaza": [-2.1390524, -79.86417],
  "Mall Del Sol": [-2.1557, -79.8941],
  "San Marino": [-2.16876876, -79.8986255],
  "Mall Del Sur": [-2.2281, -79.8987],
  "Mall Del Rio Gye": [-2.12486, -79.90536],
  "City Mall": [-2.139357, -79.9093226],
  "Mall Del Norte": [-2.0946971, -79.9126333],
  [superVenues[213]]: [-2.1753, -79.9443],
  [superVenues[236]]: [-2.0524, -79.873],
  [superVenues[212]]: [-2.1414, -79.8651],
  [superVenues[211]]: [-2.1272, -79.907],
  [superVenues[484]]: [-2.1685, -79.8975],
  [superVenues[214]]: [-2.2416, -79.8951],
  [superVenues[209]]: [-2.1905, -79.8856],
};
export const sectors: Record<string, Point> = {
  ...cinemaPoints,
  Centro: [-2.193, -79.882],
  "Puerto Santa Ana": [-2.174, -79.877],
  "Las Peñas": [-2.18351, -79.87531],
  Urdesa: [-2.17, -79.911],
  Kennedy: cinemaPoints["San Marino"],
  Samborondón: cinemaPoints["Village Plaza"],
  Ceibos: cinemaPoints["Supercines Ceibos"],
  Alborada: cinemaPoints["Supercines Norte"],
  "Vía a la Costa": [-2.16103, -79.92625],
  "Parque Forestal": [-2.21114, -79.89469],
};
