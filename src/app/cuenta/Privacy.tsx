"use client";
import { useState } from "react";
import Link from "next/link";
import { metricsAllowed } from "@/lib/city/acquisition";
import { setSharing, usePlansState } from "../mis-planes/store";

export function Privacy() {
  const { account, busy } = usePlansState();
  const [message, setMessage] = useState("");
  async function update() {
    setMessage("");
    try {
      await setSharing(!account?.sharing);
      setMessage(
        account?.sharing
          ? "Origen e historial eliminados. Conservas tus favoritos."
          : "Actividad compartida a partir de ahora.",
      );
    } catch {
      // El aviso de error de la página se actualiza desde el store.
    }
  }
  if (!account) return null;
  return (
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
          className="chip min-h-11 whitespace-normal"
          type="button"
          disabled={busy}
          onClick={update}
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
      {message && (
        <p role="status" className="mt-2 font-semibold">
          {message}
        </p>
      )}
    </details>
  );
}
