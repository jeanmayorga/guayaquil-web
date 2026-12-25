import { distance, type Point } from "@/app/events/venues";
import { monigotesStops, type Stop } from "./monigotes";

// Giros entre dos paradas consecutivas siguiendo las calles del plano OSM.
// En las cuadras de Gollum, Carlitos y Roblox el pin indica el tramo.
const turns: Record<string, Point[]> = {
  avatar: [[-2.193026, -79.911522]], // Ayacucho y la 15
  jorgito: [[-2.192359, -79.911322]], // Pedro Pablo Gómez y la 15
  rugrats: [[-2.195337, -79.913198]], // Febres Cordero y la 16
  doom: [[-2.19556, -79.912322]], // Febres Cordero y la 15
  gollum: [[-2.193958, -79.911816]], // Medardo Ángel Silva y la 15
  koopa: [
    [-2.193711, -79.912718],
    [-2.192869, -79.915753],
  ], // Medardo Ángel Silva hacia la 20
};
function lengthOf(line: Point[]) {
  return line.reduce(
    (km, point, i) => (i ? km + distance(line[i - 1], point) : 0),
    0,
  );
}
export function closest(stops: Stop[], origin: Point) {
  return stops.reduce((best, s) =>
    distance(origin, s.point) < distance(origin, best.point) ? s : best,
  );
}
export function walk(short: boolean, start?: string) {
  const list = short ? monigotesStops.slice(3, 9) : monigotesStops;
  const line: Point[] = [];
  const positions = list.map((stop, i) => {
    if (i) line.push(...(turns[stop.id] ?? []));
    return line.push(stop.point) - 1;
  });
  const first = Math.max(
    0,
    list.findIndex((s) => s.id === start),
  );
  const left = line.slice(0, positions[first] + 1);
  const right = line.slice(positions[first]);
  const back = lengthOf(left) <= lengthOf(right);
  // Si comienza a mitad del trayecto, recorre primero el extremo más
  // cercano y regresa por las mismas calles. Cada parada se anuncia una vez.
  const stops = back
    ? [...list.slice(0, first + 1).reverse(), ...list.slice(first + 1)]
    : [...list.slice(first), ...list.slice(0, first).reverse()];
  const path = back
    ? [...left.reverse(), ...line.slice(1)]
    : [...right, ...line.slice(0, -1).reverse()];
  const km = lengthOf(path);
  return { stops, path, km, minutes: Math.ceil(km * 15) };
}
export function formatKm(km: number) {
  return km < 1
    ? Math.round(km * 100) * 10 + " m"
    : km.toFixed(1).replace(".", ",") + " km";
}
