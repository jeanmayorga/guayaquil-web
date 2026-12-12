import type { Plan } from "./input";
import { type Idea, addressForMaps, isOpen, matchesIdea } from "./catalog";
export function routeUrl(items: Idea[]) {
  const addresses = items.map(addressForMaps);
  const args = new URLSearchParams({
    api: "1",
    destination: addresses.at(-1) || "",
  });
  if (addresses.length > 1) args.set("origin", addresses[0]);
  if (addresses.length > 2)
    args.set("waypoints", addresses.slice(1, -1).join("|"));
  return "https://www.google.com/maps/dir/?" + args;
}
export const minutes = (t: string) =>
  Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const clock = (m: number) =>
  String(Math.floor(m / 60)).padStart(2, "0") +
  ":" +
  String(m % 60).padStart(2, "0");
export function suggest(
  ideas: Idea[],
  plan: Plan,
  topic: string,
  now: string,
  earliest = "",
) {
  const { people, budget, date } = plan;
  if (
    date < now.slice(0, 10) ||
    !Number.isInteger(people) ||
    people < 1 ||
    people > 20 ||
    budget < 0
  )
    return [];
  const start = Math.max(
    earliest ? minutes(earliest) : 0,
    date === now.slice(0, 10) ? minutes(now.slice(11, 16)) + 15 : 0,
  );
  let left = Math.floor((budget * 100) / people);
  const free = ideas.filter(
    (i) =>
      i.price != null &&
      i.price * 100 <= left &&
      matchesIdea(i, topic, "", now) &&
      (!i.start ||
        (i.start.startsWith(date) && minutes(i.start.slice(11, 16)) >= start)),
  );
  const picks: Plan["stops"] = [];
  const center = ["Centro", "Las Peñas", "Puerto Santa Ana"];
  const anchor =
    free.find(
      (i) =>
        i.start &&
        center.includes(i.zone) &&
        minutes(i.start.slice(11, 16)) >= start + 180,
    ) ?? free.find((i) => i.start);
  const end = anchor
    ? minutes(anchor.start!.slice(11, 16))
    : Math.min(1440 + 90, Math.max(earliest ? 0 : 18 * 60, start + 180));
  function add(i: Idea | undefined, m: number) {
    if (
      !i ||
      m < start ||
      m >= 1440 ||
      i.price == null ||
      Math.round(i.price * 100) > left
    )
      return;
    left -= Math.round(i.price * 100);
    picks.push({ id: i.id, at: clock(m) });
  }
  add(anchor, end);
  const nearby = (i: Idea) =>
    i.zone === anchor?.zone ||
    (center.includes(i.zone) && (!anchor || center.includes(anchor.zone)));
  const sorted = free
    .filter((i) => !i.start)
    .sort((a, b) => Number(nearby(b)) - Number(nearby(a)));
  for (const [food, at] of [
    [false, end - 180],
    [true, end - 90],
  ] as const) {
    if (at < start || at + 45 >= 1440) continue;
    add(
      sorted.find(
        (i) =>
          !!i.kind === food &&
          !i.tags.includes("escapadas") &&
          i.price! * 100 <= left &&
          (!i.hours?.some(Boolean) ||
            (isOpen(i.hours, date + "T" + clock(at) + ":00") &&
              isOpen(i.hours, date + "T" + clock(at + 45) + ":00"))),
      ),
      at,
    );
  }
  return picks.sort((a, b) => a.at.localeCompare(b.at));
}
