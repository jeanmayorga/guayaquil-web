import { cache } from "react";
import { unstable_cache } from "next/cache";
import { movieRoutes } from "@/lib/public-routes";
import { localNow } from "@/app/events/calendar";
import { superVenues } from "./locations";
import { readPremieres, premiereList, toPremiere } from "./premieres";
import { byVenue } from "./data";

const announcements = unstable_cache(
  async (id: number, day: string) => {
    const res = await fetch(
      "https://www.supercines.com/api/proxy-cache/soons/grouped/web/" +
        id +
        ".json",
      { cache: "no-store", signal: AbortSignal.timeout(4200) },
    );
    if (!res.ok) throw Error("Estrenos no disponibles");
    return { id, items: readPremieres(await res.json(), day) };
  },
  ["cine-proximos-v1"],
  { revalidate: 1800, tags: ["cine"] },
);
export const premieres = cache(async () => {
  const day = localNow().slice(0, 10);
  const sources = await Promise.allSettled(
    Object.keys(superVenues).map((id) => announcements(Number(id), day)),
  );
  const titles = premiereList(
    sources.flatMap((s) => (s.status === "fulfilled" ? [s.value] : [])),
  );
  const pending = new Map<string, ReturnType<typeof byVenue>>();
  // Un día de preventa puede incluir varios títulos. Consultar la sede una sola vez.
  function lookup(id: number, date: string) {
    const key = id + "/" + date;
    if (!pending.has(key))
      pending.set(
        key,
        byVenue(id, date).catch(() => []),
      );
    return pending.get(key)!;
  }
  const [paths, details] = await Promise.all([
    movieRoutes(titles.map((t) => t.item.Title)),
    Promise.all(
      titles.map(async ({ item, venues }) =>
        (
          await Promise.all(
            [...venues].map((id) => lookup(id, item.OpeningDate)),
          )
        ).flat(),
      ),
    ),
  ]);
  return titles.flatMap(({ item }, i) =>
    Object.hasOwn(paths, item.Title)
      ? [toPremiere(item, paths[item.Title], details[i])]
      : [],
  );
});
