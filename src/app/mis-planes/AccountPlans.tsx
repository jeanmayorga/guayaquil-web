"use client";
import Link from "next/link";
import { CloudCheck, Heart, RefreshCw } from "lucide-react";
import { useState } from "react";
import { metricsAllowed } from "@/lib/city/acquisition";
import { request } from "../publicar/client";
import { setOrganizerHint } from "../publicar/organizer-hint";
import {
  beforeLogout,
  signalAccountChange,
  importGuest,
  refreshPlans,
  setSharing,
  usePlansState,
} from "./store";

export function AccountPlans() {
  const { account, ready, guest, error, busy } = usePlansState();
  const [message, setMessage] = useState("");
  const [leaving, setLeaving] = useState(false);
  async function leave() {
    setLeaving(true);
    try {
      await beforeLogout();
      await request("/acceso", undefined, "DELETE");
      setOrganizerHint(false);
      signalAccountChange();
      window.location.replace("/mis-planes");
    } catch (err) {
      setMessage((err as Error).message);
      setLeaving(false);
    }
  }
  async function update(action: "import" | "sharing") {
    setMessage("");
    try {
      if (action === "import") {
        await importGuest();
        setMessage("Los favoritos de este navegador ya están en tu cuenta.");
      } else {
        await setSharing(!account?.sharing);
        setMessage(
          account?.sharing
            ? "Origen e historial eliminados. Conservas tus favoritos."
            : "Actividad compartida a partir de ahora.",
        );
      }
    } catch {
      /* The shared store displays the error and keeps the local list. */
    }
  }
  return (
    <section
      className="paper mt-5 space-y-4 p-5 md:p-6"
      aria-label="Dónde se guardan tus planes"
    >
      {error && (
        <div role="alert" className="text-sm font-bold text-destructive">
          {error}{" "}
          <button className="underline" onClick={() => void refreshPlans()}>
            Reintentar
          </button>
        </div>
      )}
      {!ready && !error && <p role="status">Buscando tus favoritos…</p>}
      {account ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-xl">
                <CloudCheck className="sea shrink-0" size={22} />
                {busy ? "Guardando…" : "Favoritos en tu cuenta"}
              </h2>
              <p className="mt-1 break-all text-sm text-muted-foreground">
                {account.email} · {account.saved.length}{" "}
                {account.saved.length === 1 ? "favorito" : "favoritos"}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className="chip"
                disabled={busy || leaving}
                onClick={() => void refreshPlans()}
              >
                <RefreshCw size={16} /> Actualizar
              </button>
              <button
                type="button"
                className="link-more text-sm"
                disabled={busy || leaving}
                onClick={leave}
              >
                Cerrar sesión
              </button>
            </div>
          </div>
          {!!guest.length && (
            <div className="rounded-xl bg-secondary p-4">
              <p className="mb-3 text-sm">
                {guest.length === 1
                  ? "Hay un favorito de invitado en este navegador. Si es tuyo, puedes moverlo a tu cuenta."
                  : "Hay " +
                    guest.length +
                    " favoritos de invitado en este navegador. Si son tuyos, puedes moverlos a tu cuenta sin duplicarlos."}{" "}
                La copia local se borrará solo después de la importación.
              </p>
              <button
                type="button"
                className="pill"
                disabled={busy || leaving}
                onClick={() => update("import")}
              >
                Importar a mi cuenta
              </button>
            </div>
          )}
          <details className="text-sm">
            <summary className="cursor-pointer font-bold">
              Privacidad de mi actividad ·{" "}
              {account.sharing ? "Compartida" : "Privada"}
            </summary>
            <p className="my-3">
              Si lo permites, el equipo podrá ver tus favoritos y tus últimas 30
              acciones en páginas públicas para mejorar la web. Al desactivarlo,
              eliminamos el origen y el historial. Tus favoritos se mantienen
              sincronizados.
            </p>
            {!metricsAllowed() && !account.sharing ? (
              <p>Tu navegador tiene desactivada la medición.</p>
            ) : (
              <button
                className="chip"
                type="button"
                disabled={busy || leaving}
                onClick={() => update("sharing")}
              >
                {account.sharing
                  ? "Dejar de compartir y borrar historial"
                  : "Compartir mi actividad"}
              </button>
            )}
            <Link
              href="/politica-de-privacidad"
              className="ml-3 inline-block py-2 underline"
            >
              Más información
            </Link>
          </details>
        </>
      ) : (
        <>
          <h2 className="flex items-center gap-2 text-xl">
            <Heart className="sea shrink-0" size={21} /> Lleva tus planes
            contigo
          </h2>
          <p className="text-sm text-muted-foreground">
            Sin iniciar sesión, tus favoritos se guardan en este navegador.
            Entra para importarlos y verlos también en tus otros dispositivos.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link className="pill" href="/login?volver=mis-planes">
              Iniciar sesión
            </Link>
            <Link className="chip" href="/publicar?volver=mis-planes">
              Crear cuenta
            </Link>
          </div>
        </>
      )}
      {message && (
        <p role="status" className="text-sm font-bold">
          {message}
        </p>
      )}
    </section>
  );
}
