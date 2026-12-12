"use client";
import { useState } from "react";
import { community } from "@/lib/city/social";
export function Report({ target }: { target: string }) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <details className="mt-5">
      <summary className="sea font-bold">Reportar un dato</summary>
      <form
        className="mt-3 grid gap-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          setBusy(true);
          try {
            const item = await community<{ id: string }>({
              action: "report",
              target,
              details: Object.fromEntries(new FormData(form)),
            });
            setMessage("Recibimos tu reporte. Referencia " + item.id);
            form.reset();
          } catch (err) {
            setMessage((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <select
          name="field"
          aria-label="Dato por corregir"
          className="field-input"
        >
          {[
            "Horario",
            "Cancelación",
            "Precio",
            "Duplicado",
            "Enlace",
            "Ubicación",
            "Otro",
          ].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <label>
          Corrección y fuente, sin datos personales
          <input
            name="message"
            required
            minLength={8}
            maxLength={480}
            className="field-input"
          />
        </label>
        <button disabled={busy} className="chip">
          Enviar al equipo
        </button>
        <p role="status" className="break-words text-sm">
          {message}
        </p>
      </form>
    </details>
  );
}
