import { slugify } from "@/lib/utils";
import type { Idea } from "./catalog";
export function itemKey(i: Idea) {
  if (i.eventSlug) return i.eventSlug;
  return i.href.startsWith("/events/") ? i.href.slice(8).split("?")[0] : i.id;
}
export function followKeys(i: Idea) {
  return [
    i.kind ? i.name : i.info,
    i.organizer,
    ...(i.artist?.split(" · ") || []),
  ]
    .filter(Boolean)
    .map((n) => "seguir-" + slugify(n!));
}
export async function community<T>(body: object): Promise<T> {
  const r = await fetch("/api/ciudad", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data)
    throw Error(data?.error || "No se pudo completar la acción.");
  return data;
}
