import { useState, useEffect } from "react";
import Link from "next/link";
import { requestApi } from "../publicar/client";
import { studioPath } from "@/lib/weekly/model";
import { dateTime } from "./Panel";
const stages = {
  sent: "Propuesta enviada",
  interested: "Interesado",
  declined: "Descartado",
};
type Proposal = {
  venue: string;
  stage: keyof typeof stages;
  note: string;
  created_at: string;
};
type Report = {
  leads: { venue: string; count: number; path: string }[];
  proposals: Proposal[];
  orders: {
    email: string;
    status: "paid" | "pending" | "failed";
    venue: string;
    reference: string;
    created_at: string;
    paid_at: string | null;
    cents: number;
    updated_once: boolean;
  }[];
};
const api = "/api/carteleras?equipo=1";
export function Weekly() {
  const [copied, setCopied] = useState("");
  const [since] = useState(() => Date.now() - 14 * 86400000);
  const [data, setData] = useState<Report>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [edit, setEdit] = useState<Proposal>();
  useEffect(() => {
    let active = true;
    requestApi<Report>(api)
      .then((d) => {
        if (active) setData(d);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  const sent =
    data?.proposals.filter((p) => Date.parse(p.created_at) >= since).length ??
    0;
  const paid =
    data?.orders.filter(
      (o) => o.status === "paid" && o.paid_at && Date.parse(o.paid_at) >= since,
    ) || [];
  const buyers = new Map<string, number>();
  for (const o of paid) buyers.set(o.email, (buyers.get(o.email) ?? 0) + 1);
  const repeated = [...buyers.values()].filter((n) => n > 1).length;
  const candidates =
    data?.leads.filter(
      (l) =>
        l.count > 1 &&
        !data.proposals.some((p) => p.venue === l.venue) &&
        !data.orders.some((o) => o.venue === l.venue && o.status === "paid"),
    ) ?? [];
  return (
    <div className="grid min-w-0 gap-5">
      {error && <p role="alert">{error}</p>}
      {!data && !error && <p>Consultando pedidos…</p>}
      {data && (
        <>
          <div className="paper p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl">Prueba comercial</h2>
              <Link className="link-more" href={studioPath}>
                Crear muestra
              </Link>
            </div>
            <p className="mt-3">Resultados de los últimos 14 días</p>
            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                [sent + " / 20", "Locales contactados"],
                [buyers.size + " / 3", "Clientes que pagaron"],
                [repeated + " / 2", "Clientes que repitieron"],
                [
                  "$" + paid.reduce((sum, o) => sum + o.cents, 0) / 100,
                  "Ventas brutas",
                ],
              ].map(([number, label]) => (
                <div key={label} className="rounded-xl bg-secondary p-3">
                  <dt className="text-sm">{label}</dt>
                  <dd className="display mt-1 text-2xl">{number}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-muted-foreground">
              Las metas son de prueba. Cada cuenta con dos o más pedidos pagados
              cuenta una vez como cliente que repitió.
            </p>
          </div>
          {candidates.length > 0 && (
            <section className="paper p-5">
              <h3 className="text-xl">Locales con varias funciones</h3>
              <p className="mt-1 text-sm">
                Revisa la muestra antes de enviarla. Copiar el texto no registra
                un contacto.
              </p>
              {candidates.map((l) => (
                <div
                  key={l.venue}
                  className="mt-3 flex flex-wrap items-center gap-3 border-t pt-3"
                >
                  <strong className="mr-auto">
                    {l.venue} · {l.count} funciones
                  </strong>
                  <Link className="link-more" href={l.path} target="_blank">
                    Ver muestra
                  </Link>
                  <button
                    type="button"
                    className="chip"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          "Hola, equipo de " +
                            l.venue +
                            ". En Guayaquil.app preparamos una muestra con sus " +
                            l.count +
                            " próximas funciones. Pueden verla aquí " +
                            location.origin +
                            l.path +
                            "\nPor $15 les entregamos la historia de Instagram y el PDF con enlaces para enviar por WhatsApp. Incluye una corrección de horario. ¿Les interesa para estas fechas?",
                        );
                        setCopied(l.venue);
                      } catch {
                        setError(
                          "No se pudo copiar. Abre la muestra para compartir el enlace.",
                        );
                      }
                    }}
                  >
                    {copied === l.venue
                      ? "Propuesta copiada"
                      : "Copiar propuesta"}
                  </button>
                </div>
              ))}
            </section>
          )}
          <form
            className="paper grid gap-3 p-5"
            key={edit?.venue || "new"}
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              setBusy(true);
              setError("");
              try {
                setData({
                  ...data,
                  ...(await requestApi<Omit<Report, "leads">>(api, {
                    action: "proposal",
                    ...Object.fromEntries(new FormData(form)),
                  })),
                });
                form.reset();
                setEdit(undefined);
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <h3 className="text-xl">Registrar un contacto</h3>
            <label>
              Local
              <input
                className="field-input"
                list="places"
                name="venue"
                required
                minLength={2}
                maxLength={160}
                readOnly={!!edit}
                defaultValue={edit?.venue}
              />
            </label>
            <datalist id="places">
              {data.leads.map(({ venue: v }) => (
                <option key={v} value={v} />
              ))}
            </datalist>
            <label>
              Estado
              <select
                name="stage"
                className="field-input"
                defaultValue={edit?.stage}
              >
                {Object.entries(stages).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Observaciones sin datos personales
              <input
                name="note"
                className="field-input"
                maxLength={240}
                defaultValue={edit?.note}
              />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button disabled={busy} className="pill">
                Guardar registro
              </button>
              {edit && (
                <button
                  type="button"
                  className="chip"
                  onClick={() => setEdit(undefined)}
                >
                  Cancelar
                </button>
              )}
              <span className="text-sm">Guardar no envía mensajes.</span>
            </div>
          </form>
          {data.proposals.map((p) => (
            <div className="paper break-words p-4" key={p.venue}>
              <strong>{p.venue}</strong> · {stages[p.stage]} ·{" "}
              {dateTime(p.created_at)}
              <p>{p.note}</p>
              <div className="mt-2 flex flex-wrap gap-3">
                <button className="chip" onClick={() => setEdit(p)}>
                  Actualizar estado
                </button>
                <Link
                  href={studioPath + "?sala=" + encodeURIComponent(p.venue)}
                  className="link-more"
                >
                  Preparar muestra
                </Link>
              </div>
            </div>
          ))}
          <h2 className="text-2xl">Pedidos de los últimos 90 días</h2>
          {!data.orders.length && <p>Todavía no hay pedidos.</p>}
          {data.orders.map((o) => (
            <article className="paper break-words p-5" key={o.reference}>
              <strong>{o.venue}</strong> ·{" "}
              {
                {
                  paid: "Pagado",
                  pending: "Pendiente",
                  failed: "Sin completar",
                }[o.status]
              }{" "}
              · ${o.cents / 100}
              <p>
                {o.email} · {dateTime(o.paid_at || o.created_at)}{" "}
                {o.updated_once ? "· Corregida" : ""}
              </p>
              <p className="break-all text-sm">{o.reference}</p>
            </article>
          ))}
        </>
      )}
    </div>
  );
}
