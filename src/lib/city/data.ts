import { combineShows, fetchSuper } from "./supercines";
import { superVenues } from "./locations";
import { itemKey } from "./social";
import { unstable_cache } from "next/cache";
import { writer } from "@/scripts/writer";
import {
  business,
  directory,
  eventIdeas,
  type Idea,
  type Business,
} from "./catalog";
import { upcomingCards } from "@/app/events/listing";
import { localNow } from "@/app/events/calendar";
import { slugify } from "@/lib/utils";
import { type Ad } from "./input";
import { movieIdeas, type Showing } from "./cinema";
import snapshot from "./showings.json";
import { performers } from "@/app/events/event-seo";

import { venue } from "@/app/events/discover";
import type { EventCard } from "@/app/events/types";
type Pins = Record<string, NonNullable<EventCard["locationPin"]>>;
export function applyPins(rows: EventCard[], pins: Pins) {
  return rows.map((e) => {
    const key = slugify(venue(e));
    return Object.hasOwn(pins, key) ? { ...e, locationPin: pins[key] } : e;
  });
}
type ToolLink = { target: string; product: "menu" | "booking"; id: string };
type Directory = {
  links?: ToolLink[];
  pins: Pins;
  businesses: { id: string; data: Business }[];
  ads: Ad[];
  top: Record<string, number>;
};
export function approvedDining({
  businesses,
  pins,
  links = [],
}: Pick<Directory, "businesses" | "pins" | "links">) {
  return businesses.map((b) => ({
    ...business(b.id, b.data),
    ...Object.fromEntries(
      links
        .filter((l) => l.target === b.id)
        .map((l) => [l.product, "/s/" + l.id]),
    ),
    point: pins[b.id]?.point,
  }));
}
export const cityData = unstable_cache(
  async (): Promise<Directory> => {
    const { data, error } = await writer.rpc("city_public", {
      input: { action: "directory" },
    });
    if (error) {
      console.warn("Directorio editorial sin actualización", error.code);
      return { businesses: [], ads: [], top: {}, pins: {} };
    }
    const { data: links } = await writer.rpc("service_public", {
      input: { action: "links" },
    });
    return { ...data, links: links ?? [] };
  },
  ["city-directory-v3"],
  { revalidate: 300, tags: ["ciudad"] },
);
const multicines = unstable_cache(
  async (): Promise<Showing[]> => {
    const { data, error } = await writer.rpc("city_public", {
      input: { action: "movies" },
    });
    const feed: Showing[] = error ? [] : data.flat();
    const updated = new Set(feed.map((s) => s.cinema + s.time.slice(0, 10)));
    return [
      ...feed,
      ...snapshot.filter((s) => !updated.has(s.cinema + s.time.slice(0, 10))),
    ].sort((a, b) => a.time.localeCompare(b.time));
  },
  ["city-cinema-v3"],
  { revalidate: 900, tags: ["cine"] },
);
const byVenue = unstable_cache(fetchSuper, ["supercines-v3"], {
  revalidate: 900,
  tags: ["cine"],
});
export async function cinema(day = localNow().slice(0, 10)) {
  const [base, ...supercines] = await Promise.all([
    multicines(),
    ...Object.keys(superVenues).map((id) =>
      byVenue(Number(id), day).catch(() => {
        console.warn("Sin cartelera de Supercines", id);
        return [] as Showing[];
      }),
    ),
  ]);
  return combineShows(base, supercines.flat(), day);
}
export async function catalog(now = localNow()) {
  const [events, city, shows] = await Promise.all([
    upcomingCards(now),
    cityData(),
    cinema(),
  ]);
  const entries = eventIdeas(applyPins(events, city.pins), now);
  const attractions = [...directory(), ...approvedDining(city)];
  const ideas = [...entries, ...attractions, ...movieIdeas(shows, now)];
  for (const i of ideas) {
    const key = itemKey(i);
    const promo = city.ads.find(
      (a) =>
        a.target === key &&
        ["premium", "promo", "featured", "home"].includes(a.product),
    );
    if (promo) i.highlight = promo.title;
    if (i.start && i.id.startsWith("evento-"))
      i.artist = performers
        .get(key)
        ?.map((x) => x.name)
        .join(" · ");
  }
  return { ideas, ads: city.ads, top: city.top, now, shows };
}
