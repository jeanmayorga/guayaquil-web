"use client";

import { useSyncExternalStore } from "react";
import {
  categories,
  defaults,
  priceOptions,
  type Filters,
} from "@/app/events/discover";

const items = [
  ["all", "Todos los próximos"],
  ["today", "Hoy"],
  ["weekend", "Fin de semana"],
  ["this-week", "Esta semana"],
  ["this-month", "Este mes"],
  ["next-month", "Próximo mes"],
  ["past", "Pasados"],
];
function subscribe(notify: () => void) {
  const events = ["popstate", "hashchange", "agenda-filter"];
  events.forEach((key) => window.addEventListener(key, notify));
  return () => events.forEach((key) => window.removeEventListener(key, notify));
}
function snapshot() {
  return window.location.search + window.location.hash;
}
export function useTimelineNav() {
  const search = useSyncExternalStore(subscribe, snapshot, () => "");
  const url = new URL("/events" + search, "https://www.guayaquil.app");
  const params = url.searchParams;
  const tab = url.hash.slice(1) || params.get("tab") || "";
  const filters: Filters = {
    tab:
      items.some((x) => x[0] === tab) || /^20\d\d-(0[1-9]|1[012])$/.test(tab)
        ? tab
        : "all",
    q: (params.get("q") ?? "").slice(0, 120),
    categoria:
      Object.keys(categories).find((k) => params.get("categoria") === k) ?? "",
    precio:
      Object.keys(priceOptions).find((k) => params.get("precio") === k) ?? "",
    zona: params.get("zona") ?? "",
  };
  function update(change: Partial<Filters>) {
    const updated = { ...filters, ...change };
    if (updated.tab === "past")
      Object.assign(updated, { categoria: "", zona: "", precio: "" });
    const next = new URLSearchParams();
    for (const key of Object.keys(defaults) as (keyof Filters)[]) {
      if (updated[key] !== defaults[key]) next.set(key, updated[key]);
    }
    window.history.replaceState(
      null,
      "",
      "/events" + (next.size ? "?" + next : ""),
    );
    window.dispatchEvent(new Event("agenda-filter"));
  }
  return { items, filters, update };
}
