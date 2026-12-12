"use client";

import { useSyncExternalStore } from "react";
import { localNow } from "../calendar";

// Todas las listas comparten un reloj que se sincroniza al volver a la pestaña.
const listeners = new Set<() => void>();
let timer: number;
let now = "";

function refresh() {
  window.clearTimeout(timer);
  if (document.hidden) return;
  now = localNow();
  timer = window.setTimeout(refresh, 60_000 - (Date.now() % 60_000));
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) {
    document.addEventListener("visibilitychange", refresh);
    refresh();
  }
  return () => {
    listeners.delete(notify);
    if (!listeners.size) {
      document.removeEventListener("visibilitychange", refresh);
      window.clearTimeout(timer);
      now = "";
    }
  };
}

export function useAgendaClock(initial: string) {
  return useSyncExternalStore(
    subscribe,
    () => now || initial,
    () => initial,
  );
}
