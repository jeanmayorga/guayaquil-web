"use client";
import { useState } from "react";
import { Download, Clock, ExternalLink } from "lucide-react";
import {
  periodLabel,
  styles,
  venueUrl,
  studioPath,
  type Order,
} from "@/lib/weekly/model";
import { requestApi } from "../../publicar/client";
import { localNow } from "../../events/calendar";
const api = "/api/carteleras";
const labels = {
  paid: "Pagado",
  pending: "Pendiente",
  failed: "Sin completar",
};
function Purchase({
  order: o,
  reload,
}: {
  order: Order;
  reload: () => Promise<void>;
}) {
  const [edit, setEdit] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const rows = o.poster.entries,
    place = rows[0].venue;
  const url = api + "/archivo?id=" + o.id + "&format=";
  const now = localNow();
  async function update(hours?: string[]) {
    setBusy(true);
    setMessage("");
    try {
      const res = await requestApi<{ status?: string }>(
        api,
        hours
          ? { action: "correct", id: o.id, hours }
          : { action: "check", id: o.id },
      );
      await reload();
      setEdit(false);
      setMessage(
        hours
          ? "Horas actualizadas. Descarga y comparte los archivos de nuevo."
          : res.status === "pending"
            ? "El pago sigue pendiente. Si cerraste PayPhone, verifica otra vez cuando hayan pasado 15 minutos desde el inicio del pedido."
            : res.status === "failed"
              ? "Pago sin completar. Puedes volver al diseño e iniciar otro pago."
              : "Pago confirmado. Ya puedes descargar tus archivos.",
      );
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const purchase = new URLSearchParams({ estilo: o.poster.style });
  rows.forEach((r) => purchase.append("fecha", r.key));
  return (
    <article className="paper mb-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl">{place}</h3>
        <span className="rounded-full bg-secondary px-3 py-1 text-sm font-bold">
          {labels[o.status]} · $15
        </span>
      </div>
      <p className="my-2 text-sm">
        {periodLabel(rows)} · {styles[o.poster.style].name} · {rows.length}{" "}
        {rows.length === 1 ? "función" : "funciones"}
      </p>
      <p className="mb-4 break-all text-xs text-muted-foreground">
        Referencia {o.reference}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {o.status === "paid" ? (
          <>
            <a className="pill" href={url + "story"} download>
              <Download size={16} />
              Historia PNG
            </a>
            <a className="pill" href={url + "pdf"} download>
              <Download size={16} />
              PDF interactivo
            </a>
            <a
              className="chip"
              href={venueUrl(place)}
              target="_blank"
              rel="noopener"
            >
              Agenda del lugar <ExternalLink size={14} />
            </a>
            {!o.updated_once && rows.some((e) => e.at > now) && (
              <button className="chip" onClick={() => setEdit(!edit)}>
                <Clock size={16} />
                {edit ? "Cancelar" : "Corregir horario"}
              </button>
            )}
            {o.updated_once && (
              <span className="text-sm">Corrección utilizada</span>
            )}
          </>
        ) : (
          <>
            {o.status === "pending" && (
              <button className="pill" disabled={busy} onClick={() => update()}>
                Verificar pago
              </button>
            )}
            <a className="link-more" href={studioPath + "?" + purchase}>
              {o.status === "pending"
                ? "Revisar y continuar"
                : "Volver al diseño"}
            </a>
          </>
        )}
      </div>
      {edit && (
        <form
          className="mt-5 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void update(
              new FormData(e.currentTarget).getAll("hora").map(String),
            );
          }}
        >
          <p className="font-semibold">
            Puedes guardar las correcciones una sola vez. Los cambios solo se
            aplican a tus archivos.
          </p>
          {rows.map((row) => (
            <label
              key={row.key}
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <span>
                {row.at.slice(0, 10)} · {row.name}
              </span>
              <input
                className="field-input !w-auto"
                type="time"
                name="hora"
                required
                readOnly={row.at <= now}
                defaultValue={row.at.slice(11, 16)}
              />
            </label>
          ))}
          <button className="pill" disabled={busy}>
            Guardar la única corrección
          </button>
        </form>
      )}
      <p className="mt-2 text-sm font-semibold" role="status">
        {message}
      </p>
    </article>
  );
}
export function Purchases({
  orders,
  reload,
}: {
  orders: Order[];
  reload: () => Promise<void>;
}) {
  if (!orders.length)
    return <p>Aquí encontrarás tus archivos después de pagar.</p>;
  return orders.map((o) => <Purchase order={o} key={o.id} reload={reload} />);
}
