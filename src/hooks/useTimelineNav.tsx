"use client";

import { useSyncExternalStore } from "react";
import {
  Flame, CalendarRange, CalendarDays, CalendarPlus, History, CalendarClock,
} from "lucide-react";

export const TIMELINE_ITEMS = [
  { key: "all", label: "Todos los próximos", icon: CalendarClock },
  { key: "today", label: "Hoy", icon: Flame },
  { key: "this-week", label: "Esta semana", icon: CalendarRange },
  { key: "this-month", label: "Este mes", icon: CalendarDays },
  { key: "next-month", label: "Próximo mes", icon: CalendarPlus },
  { key: "past", label: "Pasados", icon: History },
];

function subscribe(notify: () => void) {
  window.addEventListener("hashchange", notify);
  window.addEventListener("popstate", notify);
  return () => {
    window.removeEventListener("hashchange", notify);
    window.removeEventListener("popstate", notify);
  };
}

function readFilter() {
  const url = new URL(window.location.href);
  const tab = url.hash.slice(1) || url.searchParams.get("tab") || "";
  return TIMELINE_ITEMS.some(x => x.key === tab) || /^20\d\d-(0[1-9]|1[012])$/.test(tab) ? tab : "all";
}

// Se mantienen los enlaces antiguos /events#today y /events?tab=this-week.
export function useTimelineNav() {
  const active = useSyncExternalStore(subscribe, readFilter, () => "all");
  function go(key: string) {
    window.location.hash = key;
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  return { items: TIMELINE_ITEMS, active, go };
}
