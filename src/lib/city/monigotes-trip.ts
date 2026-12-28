import { distance } from "@/app/events/venues";
import { monigotesStops, type Stop } from "./monigotes";
import { walk } from "./monigotes-walk";
export type Trip = ReturnType<typeof walk>;
export function visits(raw: string) {
  const values: unknown = JSON.parse(raw);
  return monigotesStops
    .filter((s) => Array.isArray(values) && values.includes(s.id))
    .map((s) => s.id);
}
export function legs({ path, stops }: Trip) {
  let cursor = 0;
  return stops.slice(1).map((stop) => {
    let km = 0;
    while (cursor < path.length - 1 && path[cursor] !== stop.point) {
      km += distance(path[cursor], path[cursor + 1]);
      cursor++;
    }
    return km;
  });
}
// Up to three intermediate waypoints on mobile browsers.
export function segments(stops: Stop[]) {
  const links = [];
  for (let i = 0; i < stops.length - 1; i += 4) {
    const part = stops.slice(i, i + 5);
    const params = new URLSearchParams({
      api: "1",
      travelmode: "walking",
      origin: part[0].point.join(","),
      destination: part[part.length - 1].point.join(","),
    });
    if (part.length > 2)
      params.set(
        "waypoints",
        part
          .slice(1, -1)
          .map((s) => s.point.join(","))
          .join("|"),
      );
    links.push({
      label: i + 1 + "–" + (i + part.length),
      href: "https://www.google.com/maps/dir/?" + params,
    });
  }
  return links;
}
