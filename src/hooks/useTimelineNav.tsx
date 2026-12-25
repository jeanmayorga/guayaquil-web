"use client";

import { slugify } from "@/lib/utils";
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
export function useTimelineNav(cities: string[], now: string) {
  const search = useSyncExternalStore(subscribe, snapshot, () => "");
  const url = new URL("/eventos" + search, "https://www.guayaquil.app");
  const params = url.searchParams;
  const tab = url.hash.slice(1) || params.get("tab") || "";
  const zone = params.get("zona") || "";
  const dia = params.get("dia") || "";
  const date = new Date(dia + "T00:00:00Z");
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
    zona: cities.find((city) => slugify(city) === slugify(zone)) || "",
    dia:
      tab !== "past" &&
      /^20\d\d-\d\d-\d\d$/.test(dia) &&
      dia >= now.slice(0, 10) &&
      Number.isFinite(+date) &&
      date.toISOString().slice(0, 10) === dia
        ? dia
        : "",
    franja:
      ["manana", "tarde", "noche"].find((k) => params.get("franja") === k) ||
      "",
    vista:
      ["mapa", "calendario"].find((k) => params.get("vista") === k) || "lista",
    pagina:
      tab === "past" && /^[1-9]\d{0,2}$/.test(params.get("pagina") || "")
        ? params.get("pagina")!
        : "1",
  };
  function update(change: Partial<Filters>) {
    const updated = { ...filters, ...change };
    if (change.tab) updated.dia = "";
    if (change.dia) updated.tab = "all";
    if (change.q !== undefined || change.tab) updated.pagina = "1";
    if (updated.tab === "past")
      Object.assign(updated, {
        categoria: "",
        zona: "",
        precio: "",
        dia: "",
        franja: "",
        vista: "lista",
      });
    const next = new URLSearchParams();
    for (const key of Object.keys(defaults) as (keyof Filters)[]) {
      if (updated[key] !== defaults[key]) next.set(key, updated[key]);
    }
    window.history.replaceState(
      null,
      "",
      "/eventos" + (next.size ? "?" + next : ""),
    );
    window.dispatchEvent(new Event("agenda-filter"));
  }
  return {
    items,
    filters,
    update,
    invalid:
      !!zone && !filters.zona
        ? "Localidad no reconocida. Mostramos todas las localidades."
        : !!dia && !filters.dia
          ? "La fecha ya pasó o no es válida. Elige otro día."
          : "",
  };
}
