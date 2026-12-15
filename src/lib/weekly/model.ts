import { z } from "zod";

export const priceCents = 1500;
export const studioPath = "/negocios/cartelera";
export const styles = {
  vinilo: {
    name: "Vinilo",
    ink: "#171735",
    base: "#293dd9",
    light: "#e4fc61",
    accent: "#ff6844",
  },
  sol: {
    name: "Atardecer",
    ink: "#351636",
    base: "#8b233c",
    light: "#ffdc83",
    accent: "#ff9573",
  },
  rio: {
    name: "Río",
    ink: "#06303b",
    base: "#006360",
    light: "#baf4e5",
    accent: "#ffa269",
  },
};
export const styleSchema = z.enum(["vinilo", "sol", "rio"]);
export const selection = z.strictObject({
  style: styleSchema,
  keys: z.array(z.string().min(1).max(300)).min(1).max(4),
});
export type Selection = z.infer<typeof selection>;
export type Entry = {
  key: string;
  slug: string;
  public_path?: string | null;
  name: string;
  venue: string;
  address: string;
  at: string;
  price: string;
  detail: string;
  url: string;
};
export type Poster = { style: Selection["style"]; entries: Entry[] };
export type Order = {
  id: string;
  reference: string;
  status: "pending" | "paid" | "failed";
  poster: Poster;
  created_at: string;
  paid_at: string | null;
  updated_once: boolean;
};
export const hour = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const input = z.discriminatedUnion("action", [
  selection.extend({
    action: z.literal("buy"),
    quote: z.string().regex(/^[0-9a-f]{64}$/),
    consent: z.literal(true),
  }),
  z.strictObject({ action: z.literal("check"), id: z.uuid() }),
  z.strictObject({
    action: z.literal("correct"),
    id: z.uuid(),
    hours: z.array(hour).min(1).max(4),
  }),
  z.strictObject({
    action: z.literal("proposal"),
    venue: z.string().trim().min(2).max(160),
    stage: z.enum(["sent", "interested", "declined"]),
    note: z.string().trim().max(240),
  }),
]);
export const venueUrl = (name: string) =>
  "https://www.guayaquil.app/eventos?" + new URLSearchParams({ q: name });
const day = (at: string) => Date.parse(at.slice(0, 10) + "T00:00:00Z");
export function fits(rows: Entry[], e: Entry) {
  const times = [...rows, e].map((r) => day(r.at));
  return (
    rows.length < 4 &&
    rows.every((r) => r.key !== e.key && r.venue === e.venue) &&
    Math.max(...times) - Math.min(...times) < 7 * 86400000
  );
}
export function choose(catalog: Entry[], draft: Selection): Poster | null {
  if (!draft.keys.length) return null;
  const entries: Entry[] = [];
  for (const key of draft.keys) {
    const entry = catalog.find((x) => x.key === key);
    if (!entry || !fits(entries, entry)) return null;
    entries.push(entry);
  }
  entries.sort(
    (a, b) => a.at.localeCompare(b.at) || a.key.localeCompare(b.key),
  );
  return { entries, style: draft.style };
}
// Prioriza variedad de eventos frente a varias sesiones de la misma obra.
export function optionsByVenue(catalog: Entry[]) {
  const groups = new Map<string, Entry[]>();
  for (const row of catalog) {
    const entries = groups.get(row.venue) ?? [];
    if (fits(entries, row)) entries.push(row);
    groups.set(row.venue, entries);
  }
  return [...groups]
    .map(([venue, entries]) => ({
      venue,
      distinct: new Set(entries.map((e) => e.slug)).size,
      keys: entries.map((e) => e.key),
    }))
    .sort(
      (a, b) =>
        b.distinct - a.distinct ||
        b.keys.length - a.keys.length ||
        a.venue.localeCompare(b.venue, "es"),
    );
}
export function periodLabel(entries: Entry[]) {
  const from = entries[0].at.slice(0, 10),
    to = entries.at(-1)!.at.slice(0, 10);
  const label = (s: string) =>
    new Intl.DateTimeFormat("es-EC", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    })
      .format(day(s))
      .replaceAll(".", "");
  return (
    (from === to
      ? ""
      : (from.slice(0, 7) === to.slice(0, 7)
          ? Number(from.slice(-2))
          : label(from)) + " al ") +
    label(to) +
    " de " +
    to.slice(0, 4)
  );
}
export function correct(
  poster: Poster,
  hours: string[],
  now: string,
): Poster | null {
  if (
    hours.length !== poster.entries.length ||
    hours.some((h) => !hour.safeParse(h).success)
  )
    return null;
  const entries = poster.entries.map((r, i) => ({
    ...r,
    at: r.at.slice(0, 11) + hours[i] + r.at.slice(16),
  }));
  const changes = entries.filter((r, i) => r.at !== poster.entries[i].at);
  if (
    !changes.length ||
    new Set(entries.map((e) => e.slug + "@" + e.at)).size !== entries.length ||
    entries.some(
      (r, i) =>
        r.at !== poster.entries[i].at &&
        (r.at <= now || poster.entries[i].at <= now),
    )
  )
    return null;
  return {
    ...poster,
    entries: entries.sort((a, b) => a.at.localeCompare(b.at)),
  };
}

export function shareLink(draft: Selection) {
  const query = new URLSearchParams({ estilo: draft.style });
  draft.keys.forEach((k) => query.append("fecha", k));
  return studioPath + "?" + query;
}
