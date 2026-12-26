"use client";
import Link from "next/link";
import { CloudCheck, Heart, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Privacy } from "../cuenta/Privacy";
import { useLogout } from "../cuenta/logout";
import { importGuest, refreshPlans, usePlansState } from "./store";

export function AccountPlans() {
  const { account, ready, guest, error, busy } = usePlansState();
  const [message, setMessage] = useState("");
  const { leaving, leave, error: logoutError } = useLogout("/mis-planes");
  async function moveGuestPlans() {
    setMessage("");
    try {
      await importGuest();
      setMessage("Los favoritos de este navegador ya están en tu cuenta.");
    } catch {
      // El aviso de error se actualiza desde el store.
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
            <div className="flex flex-wrap items-center gap-3">
              <Link href="/cuenta" className="link-more text-sm">
                Administrar mi cuenta
              </Link>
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
                onClick={moveGuestPlans}
              >
                Importar a mi cuenta
              </button>
            </div>
          )}
          <Privacy />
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
            <Link className="chip" href="/login?registro=1&volver=mis-planes">
              Crear cuenta
            </Link>
          </div>
        </>
      )}
      {logoutError && (
        <p role="alert" className="text-sm text-destructive">
          {logoutError}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm font-bold">
          {message}
        </p>
      )}
    </section>
  );
}
