"use client";
import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { clearVisit, metricsAllowed, publicPage } from "@/lib/city/acquisition";
import { setOrganizerHint } from "../publicar/organizer-hint";
import { settings, syncSaved, unsubscribe } from "./subscription";

export const localKey = "guayaquil:planes";
const sessionKey = "guayaquil:cambio-cuenta";
const changeKey = "guayaquil:cambio-planes";
type Account = {
  scope: string;
  email: string;
  sharing: boolean;
  saved: string[];
};
type State = {
  account: Account | null;
  guest: string[];
  busy: boolean;
  ready: boolean;
  error: string;
};
const initial: State = {
  account: null,
  guest: [],
  busy: false,
  ready: false,
  error: "",
};
let state = initial;
let generation = 0;
let pendingRefresh = false;
const listeners = new Set<() => void>();
function listen(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function update(changes: Partial<State>) {
  state = { ...state, ...changes };
  listeners.forEach((fn) => fn());
}
export const usePlansState = () =>
  useSyncExternalStore(
    listen,
    () => state,
    () => initial,
  );
export function useSaved() {
  const { account, guest } = usePlansState();
  return account?.saved ?? guest;
}

export function localPlans() {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(localKey) || "[]");
    return Array.isArray(list)
      ? Array.from(
          new Set<string>(
            list.filter(
              (s) => typeof s === "string" && /^[a-z0-9_-]{1,240}$/i.test(s),
            ),
          ),
        )
      : [];
  } catch {
    return [];
  }
}

function notifyTabs(key: string) {
  try {
    localStorage.setItem(key, crypto.randomUUID());
  } catch {}
}
function reset() {
  generation++;
  pendingRefresh = false;
  lastPage = "";
  update(initial);
}
export function signalAccountChange() {
  reset();
  notifyTabs(sessionKey);
}
export async function beforeLogout() {
  clearVisit();
  if (settings()?.scope) {
    // A temporary push outage must not prevent the user from signing out.
    try {
      await unsubscribe();
    } catch {
      try {
        const registration = await navigator.serviceWorker?.getRegistration();
        const sub = await registration?.pushManager.getSubscription();
        await sub?.unsubscribe();
      } catch {}
    }
  }
}

const endpoint = "/api/mis-planes";
const offline = "No se pudo conectar. Reintenta en Mis planes.";
async function request(
  body?: object,
  epoch = generation,
): Promise<Account | null> {
  const response = await fetch(endpoint, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    credentials: "same-origin",
    headers: body
      ? {
          "Content-Type": "application/json",
          "X-Plan-Privacy": metricsAllowed() ? "0" : "1",
        }
      : {},
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  const data = await response?.json().catch(() => null);
  if (!response?.ok || !data) {
    if (response?.status === 401 && epoch === generation) {
      reset();
      update({ error: data?.error || "Tu sesión venció. Vuelve a entrar." });
    }
    throw Error(data?.error || offline);
  }
  if (!body && !("account" in data)) throw Error(offline);
  return data.account ?? null;
}

export async function refreshPlans() {
  if (state.busy) {
    pendingRefresh = true;
    return;
  }
  const epoch = ++generation;
  try {
    const account = await request();
    if (epoch !== generation) return;
    const guest = localPlans();
    if (state.account?.scope !== account?.scope) setOrganizerHint(!!account);
    update({ account, guest, ready: true, error: "" });
  } catch (err) {
    if (epoch === generation || state === initial || !state.ready)
      update({ error: (err as Error).message });
  }
}

type Change =
  | { action: "add"; items: string[] }
  | { action: "remove"; item: string }
  | { action: "consent"; enabled: boolean };
async function change(input: Change, importing = false) {
  const { account } = state;
  if (!account || !state.ready || state.busy)
    throw Error("Actualiza tus planes para continuar.");
  const epoch = ++generation;
  update({ busy: true, error: "" });
  try {
    const next = await request({ ...input, scope: account.scope });
    if (epoch !== generation || !next || next.scope !== account.scope)
      throw Error("Cambió la sesión. Revisa Mis planes.");
    let error = "";
    if (importing && input.action === "add") {
      try {
        const remaining = localPlans().filter(
          (s) => !input.items.includes(s) || !next.saved.includes(s),
        );
        localStorage.setItem(localKey, JSON.stringify(remaining));
        // A guest alert subscription must not retain plans moved off this browser.
        void syncSaved(remaining).catch(() => {});
      } catch {
        error =
          "Se importaron tus favoritos pero no se pudo borrar la copia del navegador.";
      }
    }
    update({ account: next, guest: localPlans(), error });
    notifyTabs(changeKey);
    return next.saved;
  } catch (err) {
    if (epoch === generation || !state.ready)
      update({ error: (err as Error).message });
    throw err;
  } finally {
    if (epoch === generation) {
      update({ busy: false });
      if (pendingRefresh) {
        pendingRefresh = false;
        void refreshPlans();
      }
    }
  }
}
export function setSharing(enabled: boolean) {
  return change({ action: "consent", enabled });
}
export function importGuest() {
  return change({ action: "add", items: localPlans() }, true);
}

export async function togglePlan(item: string, saved: boolean) {
  if (!state.ready || state.busy)
    throw Error("Espera a que se carguen tus planes.");
  if (state.account)
    return change(
      saved ? { action: "remove", item } : { action: "add", items: [item] },
    );
  try {
    const current = localPlans();
    const guest = current.filter((s) => s !== item);
    if (!saved) guest.unshift(item);
    localStorage.setItem(localKey, JSON.stringify(guest));
    update({ guest, error: "" });
    return guest;
  } catch {
    throw Error("Permite guardar datos en este navegador o inicia sesión.");
  }
}

let lastPage = "";
export function PlansSession() {
  const path = usePathname();
  const { account, ready } = usePlansState();
  useEffect(() => {
    void refreshPlans();
    function visible() {
      if (document.visibilityState === "visible") void refreshPlans();
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) {
        reset();
        void refreshPlans();
      }
    }
    function storage(event: StorageEvent) {
      if (event.key === sessionKey || event.key === null) {
        clearVisit();
        reset();
        void refreshPlans();
      } else if (event.key === changeKey) void refreshPlans();
      else if (event.key === localKey) update({ guest: localPlans() });
    }
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", restore);
    window.addEventListener("online", visible);
    document.addEventListener("visibilitychange", visible);
    return () => {
      window.removeEventListener("storage", storage);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("online", visible);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);
  useEffect(() => {
    if (!ready || !account?.sharing || !metricsAllowed()) {
      lastPage = "";
      return;
    }
    const page = publicPage(path);
    if (!page || page === "/login" || page === "/publicar") {
      lastPage = "";
      return;
    }
    function view() {
      if (
        !account ||
        document.visibilityState !== "visible" ||
        lastPage === account.scope + page
      )
        return;
      lastPage = account.scope + page;
      void request({ scope: account.scope, action: "view", page }).catch(
        () => {},
      );
    }
    view();
    document.addEventListener("visibilitychange", view);
    return () => document.removeEventListener("visibilitychange", view);
  }, [path, account, ready]);
  return null;
}
