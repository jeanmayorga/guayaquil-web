import { slugify } from "@/lib/utils";
import { type Point, distance } from "@/app/events/venues";
import { type Idea, isOpen } from "./catalog";
import { closeFood } from "./dining";
import { sectors } from "./locations";
import { clock, minutes } from "./route";

export type Slot = Pick<
  Idea,
  "id" | "name" | "zone" | "point" | "price" | "address" | "info" | "href"
> & { start: string; duration?: number; buy: string };
export type RequestPlan = {
  people: number;
  budget: number | null;
  from: string;
  order: "before" | "after" | "either";
  title: string;
  radius: number;
};
const counts: Record<string, number> = {
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
};
export function readPlan(text: string, names: string[] = []) {
  const words = slugify(text).replaceAll("-", " ");
  const amount =
    text.match(
      /(?:\$|presupuesto(?: de)?|tenemos|tengo|hasta)\s*(\d+(?:[.,]\d{1,2})?)(?!\d|\s*(?:personas|amigos|horas))/i,
    )?.[1] ?? text.match(/(\d+(?:[.,]\d{1,2})?)\s*(?:d[oó]lares|usd|\$)/i)?.[1];
  const number =
    words.match(/(\w+) (?:personas|amigos|adultos)/)?.[1] ??
    words.match(/(?:\bsomos |\bpara )(\w+)/)?.[1];
  const people =
    (number && (counts[number] || Number(number))) ||
    (/\b(pareja|novi[oa]|espos[oa]|dos)\b/.test(words) ? 2 : 1);
  const time =
    text.match(
      /(?:\blas?\s+|desde\s+|despu[eé]s de\s+|\b)(\d{1,2})(?:(?::|h)(\d\d)|(?=\s*[ap]\.?m\b))/i,
    ) ?? text.match(/(?:\blas?\s+|desde\s+|despu[eé]s de\s+)(\d{1,2})\b/i);
  let from = "";
  if (time) {
    let h = Number(time[1]);
    const m = Number(time[2] || 0);
    const am = /\d\s*a\.?m\.?|de la mañana/i.test(text);
    if (h === 12 && am) h = 0;
    else if (
      h < 12 &&
      !am &&
      (h <= 8 || /\d\s*p\.?m|noche|tarde|cenar|cena/i.test(text))
    )
      h += 12;
    if (h < 24 && m < 60) from = clock(h * 60 + m);
  }
  const area = Object.keys(sectors)
    .sort((a, b) => b.length - a.length)
    .find((n) =>
      (" " + words + " ").includes(" " + slugify(n).replaceAll("-", " ") + " "),
    );
  const title = names.find((n) =>
    words.includes(slugify(n).replaceAll("-", " ")),
  );
  const order: RequestPlan["order"] =
    /(?:cine|pelicula).*?(?:luego|despues|y|antes de).*?(?:comer|cenar|cena|almorzar)|(?:comer|cenar|cena) despues del cine/.test(
      words,
    )
      ? "after"
      : /(?:comer|cenar|cena|almorzar).*?(?:cine|pelicula)/.test(words)
        ? "before"
        : "either";
  const budget = amount ? Number(amount.replace(",", ".")) : null;
  return {
    area,
    people: Math.min(20, Math.max(1, people)),
    budget:
      budget != null && /por persona|cada uno/.test(words)
        ? budget * people
        : budget,
    from,
    order,
    title: title ?? "",
    radius: 3,
  };
}

const travel = (km: number) => (km < 0.15 ? 5 : Math.ceil(10 + km * 6));
const minuteOf = (time: string) => minutes(time.slice(11, 16));
export function nearNow(
  ideas: Idea[],
  point: Point,
  now: string,
  radius: number,
  topic = "",
) {
  const seen = new Set<string>();
  return ideas
    .flatMap((i) => {
      if (
        !i.point ||
        (topic === "gratis" && i.price !== 0) ||
        (topic && topic !== "gratis" && !i.tags.includes(topic))
      )
        return [];
      const km = distance(i.point, point);
      if (km > radius) return [];
      const arrival = shift(now, travel(km));
      if (
        i.start
          ? i.start < arrival || i.start > shift(now, 120)
          : !isOpen(i.hours, now) || !isOpen(i.hours, arrival)
      )
        return [];
      const key = i.tags.includes("cine") ? i.name + i.zone : i.id;
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ item: i, km }];
    })
    .sort(
      (a, b) =>
        a.km - b.km || (a.item.start ?? "").localeCompare(b.item.start ?? ""),
    );
}
// Aritmética de hora civil. Ecuador continental mantiene la misma zona todo el año.
export function shift(t: string, m: number) {
  return new Date(Date.parse(t.slice(0, 19) + "Z") + m * 60000)
    .toISOString()
    .slice(0, 19);
}
function openFor(i: Idea, start: string, span: number) {
  if (!isOpen(i.hours, start) || !isOpen(i.hours, shift(start, span - 1)))
    return false;
  // Un local con dos turnos puede cerrar durante la comida.
  if (!i.hours?.some((range) => range.includes(","))) return true;
  for (let n = 1; n < span - 1; n++)
    if (!isOpen(i.hours, shift(start, n))) return false;
  return true;
}
type Combo = {
  movie: Slot;
  food: Idea;
  meal: string;
  depart: string;
  end: string;
  transfer: number;
  km: number;
  before: boolean;
  foodCost: number | null;
  movieCost: number | null;
  total: number | null;
  known: number;
};
export function combinations(
  slots: Slot[],
  food: Idea[],
  params: RequestPlan,
  point: Point,
  now: string,
  selected = "",
) {
  const plans: Combo[] = [];
  const { from, people, budget, title, radius, order } = params;
  const start =
    from && minutes(from) > minuteOf(now)
      ? now.slice(0, 11) + from + ":00"
      : now;
  const restaurants = closeFood(food, point, radius);
  for (const movie of slots) {
    if (
      !movie.point ||
      movie.start < start ||
      !movie.start.startsWith(now.slice(0, 10)) ||
      (selected && movie.id !== selected) ||
      (title && movie.name !== title) ||
      distance(point, movie.point) > radius
    )
      continue;
    for (const { place, km } of restaurants) {
      const gap = distance(movie.point, place.point!);
      if (gap > 2) continue;
      const transfer = travel(gap);
      const foodCost =
        place.price == null
          ? null
          : (Math.round(place.price * 100) * people) / 100;
      const movieCost =
        movie.price == null
          ? null
          : (Math.round(movie.price * 100) * people) / 100;
      const known =
        Math.round(((movieCost ?? 0) + (foodCost ?? 0)) * 100) / 100;
      const total = foodCost != null && movieCost != null ? known : null;
      if (
        budget != null &&
        (known > budget || (known === budget && total == null))
      )
        continue;
      for (const before of [true, false]) {
        if (
          (before && order === "after") ||
          (!before && (order === "before" || !movie.duration))
        )
          continue;
        const end = movie.duration ? shift(movie.start, movie.duration) : "";
        const meal = before
          ? shift(movie.start, -45 - transfer - 10)
          : shift(end, 10 + transfer);
        const first = before ? meal : shift(movie.start, -10);
        const depart = shift(
          first,
          -travel(before ? km : distance(movie.point, point)),
        );
        if (depart < start || !openFor(place, meal, 45)) continue;
        plans.push({
          movie,
          food: place,
          meal,
          depart,
          end,
          transfer,
          km: gap,
          before,
          foodCost,
          movieCost,
          total,
          known,
        });
      }
    }
  }
  plans.sort(
    (a, b) =>
      Number(a.total == null) - Number(b.total == null) ||
      Number(a.foodCost == null) - Number(b.foodCost == null) ||
      Number(a.movieCost == null) - Number(b.movieCost == null) ||
      a.km - b.km ||
      a.depart.localeCompare(b.depart) ||
      a.known - b.known,
  );
  const results: Combo[] = [];
  for (const item of plans)
    if (
      results.length < 3 &&
      !results.some((p) => p.movie.name === item.movie.name)
    )
      results.push(item);
  for (const item of plans)
    if (
      results.length < 3 &&
      !results.some(
        (p) =>
          p.movie.id === item.movie.id &&
          p.food.id === item.food.id &&
          p.before === item.before,
      )
    )
      results.push(item);
  return results;
}
