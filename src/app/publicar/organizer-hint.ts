import { useSyncExternalStore } from "react";

// Solo cambia el texto del encabezado. La sesión se comprueba en el servidor.
const key = "guayaquil:organizador";

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}

function snapshot() {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function useOrganizerHint() {
  return useSyncExternalStore(subscribe, snapshot, () => false);
}

export function setOrganizerHint(active: boolean) {
  try {
    if (active) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
    window.dispatchEvent(new Event(key));
  } catch {
    // El portal también funciona cuando el navegador bloquea localStorage.
  }
}
