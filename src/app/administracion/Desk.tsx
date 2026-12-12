"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { community } from "@/lib/city/social";
import { venue } from "../events/discover";
import { position } from "../events/venues";
import type { EventCard } from "../events/types";
import { slugify } from "@/lib/utils";
type Row = {
  id: string;
  kind: string;
  contact: string;
  target: string;
  status: string;
  created_at: string;
  details: {
    name?: string;
    title?: string;
    message?: string;
    address?: string;
    fields?: { name: string };
    images?: string[];
  };
};
type Report = {
  contributors: {
    email: string;
    verified: boolean;
    published: number;
    pending: number;
  }[];
  pins: Record<string, { sector: string; point: [number, number] }>;
  rows: Row[];
  hidden: { slug: string; reason: string }[];
  history: {
    id: number;
    target: string;
    action: string;
    note: string;
    created_at: string;
  }[];
  commissions: {
    id: number;
    offer: string;
    units: number;
    subtotal: number;
    rate: number;
  }[];
  runs: {
    provider: string;
    created_at: string;
    ok: boolean;
    imported: number;
    failed: number;
    missing_prices: number;
    quality_warnings: number;
    duplicates: number;
  }[];
};
type Listing = EventCard;
const fieldLabels: Record<string, string> = {
  name: "Nombre",
  title: "Anuncio",
  product: "Producto",
  rate: "Comisión propuesta (%)",
  address: "Dirección",
  menu: "Menú",
  promo: "Promoción",
  phone: "WhatsApp",
  kind: "Tipo",
  cuisine: "Cocina",
  hours: "Horarios",
  zone: "Sector",
  info: "Descripción",
  price: "USD",
  until: "Vence",
  photo: "Foto",
  organizer: "Organizador",
  category: "Categoría",
  start: "Inicio",
  end: "Cierre",
  location: "Lugar",
  description: "Descripción",
  field: "Campo",
  message: "Reporte",
  url: "Enlace",
};
const tabs: Record<string, string> = {
  event: "Propuestas",
  report: "Reportes",
  business: "Negocios",
  campaign: "Publicidad",
  agenda: "Cartelera",
  map: "Ubicaciones",
  contributors: "Organizadores",
  duplicates: "Duplicados",
  sources: "Fuentes",
  audit: "Historial",
};
export function Desk() {
  const [state, setState] = useState<Report>(),
    [list, setList] = useState<Listing[]>([]),
    [tab, setTab] = useState("event"),
    [q, setQ] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function load() {
    const desk = await community<Report>({ action: "desk" });
    setState(desk);
    const rows: Listing[] = [];
    for (let page = 1; ; page++) {
      const r = await fetch("/api/events?view=cards&limit=200&page=" + page);
      if (!r.ok) throw Error("No se pudo cargar la agenda.");
      const data = await r.json();
      rows.push(...data.events);
      if (data.events.length < 200) break;
    }
    setList(rows);
  }
  useEffect(() => {
    void load().catch((e) => setMessage(e.message));
  }, []);
  async function syncFootball() {
    setBusy(true);
    setMessage("Consultando la agenda de LigaPro…");
    try {
      const { total } = await community<{ total: number }>({
        action: "football",
      });
      setMessage("Sincronización completada. Partidos importados · " + total);
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
      await load().catch((e) => setMessage(e.message));
    }
  }
  async function decide(action: string, id: string, details?: object) {
    const reason = window.prompt("Motivo de la decisión (mínimo 3 caracteres)");
    if (!reason) return;
    setBusy(true);
    try {
      await community({
        action,
        reason,
        details,
        ...(["hide", "restore", "pin", "unpin"].includes(action)
          ? { target: id }
          : { id }),
      });
      await load();
      setMessage("Decisión registrada.");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!state)
    return (
      <section className="paper p-7">
        <p role="status">{message || "Comprobando permisos…"}</p>
        <Link href="/login" className="link-more mt-3">
          Iniciar sesión
        </Link>
      </section>
    );
  const match = (s: string) => slugify(s).includes(slugify(q));
  const queue = state.rows.filter(
    (i) => i.kind === tab && match(JSON.stringify(i)),
  );
  const identical = (a: Listing, b: Listing) =>
    a.slug !== b.slug &&
    a.start_at === b.start_at &&
    (slugify(a.name) === slugify(b.name) ||
      slugify(a.location_name) === slugify(b.location_name));
  const locations = new Map(
    list.map((e) => [
      slugify(venue(e)),
      { name: venue(e), address: e.location_name, pin: position(e) },
    ]),
  );
  for (const row of state.rows) {
    if (
      row.kind === "business" &&
      row.status === "approved" &&
      row.details.name &&
      row.details.address
    )
      locations.set(row.target, {
        name: row.details.name,
        address: row.details.name + ", " + row.details.address,
        pin: null,
      });
  }
  const events = list.filter(
    (i) =>
      match(i.name + " " + i.slug + " " + i.location_name) &&
      (tab !== "duplicates" || list.some((other) => identical(i, other))),
  );
  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2">
        {Object.entries(tabs).map(([k, n]) => (
          <button
            key={k}
            className="chip"
            aria-pressed={tab === k}
            onClick={() => {
              setTab(k);
              setQ("");
              setMessage("");
            }}
          >
            {n}{" "}
            {state.rows.filter((i) => i.kind === k && i.status === "pending")
              .length || ""}
          </button>
        ))}
        <Link className="chip" href="/tickets/revision">
          Revisar tickets ↗
        </Link>
      </div>
      <p role="status" className="my-3 font-bold">
        {message}
      </p>
      {!["sources", "audit"].includes(tab) && (
        <input
          type="search"
          placeholder="Buscar en esta sección"
          aria-label="Buscar"
          className="field-input mb-5"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      )}
      {queue.map((i) => (
        <article className="paper mb-4 break-words p-5" key={i.id}>
          <p className="eyebrow">
            {i.status === "pending" ? "Por revisar" : "Aprobado"} ·{" "}
            {i.created_at.slice(0, 10)}
          </p>
          <h2 className="my-2 text-xl">
            {i.details.name ||
              i.details.title ||
              i.details.fields?.name ||
              i.target}
          </h2>
          <p>
            {i.contact} · {i.target}
          </p>
          {i.kind === "report" && (
            <Link
              className="link-more"
              href={"/events/" + encodeURIComponent(i.target)}
            >
              Ver ficha
            </Link>
          )}
          <dl className="my-4 grid gap-2 rounded-xl bg-secondary p-4 text-sm">
            {Object.entries(i.details.fields || i.details)
              .filter(([key, value]) => key !== "images" && value !== "")
              .map(([key, value]) => (
                <div
                  key={key}
                  className="flex flex-wrap justify-between gap-2 border-b pb-1"
                >
                  <dt className="font-bold">{fieldLabels[key] || key}</dt>
                  <dd className="max-w-full break-words">
                    {Array.isArray(value)
                      ? value
                          .map(
                            (h, n) =>
                              ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"][
                                n
                              ] +
                              " " +
                              (h || "Cerrado"),
                          )
                          .join(" · ")
                      : String(value)}
                  </dd>
                </div>
              ))}
          </dl>
          {i.details.images?.map((name) => (
            <a
              className="chip mr-2"
              key={name}
              href={"/api/afiches/" + name}
              target="_blank"
              rel="noreferrer"
            >
              Abrir afiche
            </a>
          ))}
          <div className="mt-3 flex flex-wrap gap-3">
            {i.status === "pending" ? (
              <>
                <button
                  className="pill"
                  disabled={busy}
                  onClick={() => decide("approve", i.id)}
                >
                  {i.kind === "report" ? "Marcar resuelto" : "Aprobar"}
                </button>
                <button
                  className="chip"
                  disabled={busy}
                  onClick={() => decide("reject", i.id)}
                >
                  Devolver
                </button>
              </>
            ) : (
              <button
                disabled={busy}
                className="chip"
                onClick={() => decide("close", i.id)}
              >
                Retirar
              </button>
            )}
            {i.kind === "report" && (
              <button
                className="chip"
                disabled={busy}
                onClick={() => decide("hide", i.target)}
              >
                Ocultar ficha
              </button>
            )}
          </div>
        </article>
      ))}
      {["agenda", "duplicates"].includes(tab) && (
        <>
          {tab === "duplicates" && (
            <p className="mb-5">
              Coincidencias por hora y nombre o lugar. Confirma la función y
              oculta solo la copia.
            </p>
          )}
          {state.hidden
            .filter((i) => match(i.slug))
            .map((i) => (
              <div className="paper mb-3 p-4" key={i.slug}>
                {i.slug} · {i.reason}{" "}
                <button
                  disabled={busy}
                  className="chip"
                  onClick={() => decide("restore", i.slug)}
                >
                  Restaurar
                </button>
              </div>
            ))}
          {events.map((i) => (
            <article
              key={i.slug}
              className="paper mb-3 flex flex-wrap items-center justify-between gap-3 p-4"
            >
              <div>
                <Link className="link-more" href={"/events/" + i.slug}>
                  {i.name}
                </Link>
                <p>
                  {i.location_name} · {i.start_at} · {i.slug}
                </p>
              </div>
              <button
                className="chip"
                disabled={busy}
                onClick={() => decide("hide", i.slug)}
              >
                Ocultar
              </button>
            </article>
          ))}
          {!events.length && <p>Sin coincidencias.</p>}
        </>
      )}
      {tab === "contributors" && (
        <>
          <p className="mb-4">
            Cuentas con eventos o solicitudes en la plataforma.
          </p>
          {state.contributors
            .filter((c) => match(c.email))
            .map((c) => (
              <article key={c.email} className="paper mb-3 break-words p-4">
                <b>{c.email}</b>
                <p>
                  {c.verified ? "Correo confirmado" : "Sin confirmar"} ·{" "}
                  {c.published} eventos publicados · {c.pending} propuestas
                  pendientes
                </p>
              </article>
            ))}
        </>
      )}
      {tab === "map" && (
        <>
          <p className="mb-4">
            Verifica el punto en el mapa antes de guardarlo. El cambio se aplica
            a los eventos del recinto o al negocio aprobado en las búsquedas
            cercanas.
          </p>
          {[...locations]
            .filter(([id, e]) => id && match(e.name))
            .sort(
              ([a, e], [b, f]) =>
                Number(!!(state.pins[a] || e.pin)) -
                Number(!!(state.pins[b] || f.pin)),
            )
            .map(([id, e]) => {
              const pin = state.pins[id] || e.pin;
              return (
                <details
                  key={id + JSON.stringify(pin)}
                  className="paper mb-3 p-4"
                >
                  <summary className="font-bold">
                    {e.name} · {pin?.sector || "Sin punto verificado"}
                  </summary>
                  <a
                    className="link-more my-3"
                    target="_blank"
                    rel="noreferrer"
                    href={
                      "https://www.google.com/maps/search/?api=1&query=" +
                      encodeURIComponent(e.address + ", Guayaquil")
                    }
                  >
                    Buscar en Google Maps ↗
                  </a>
                  <form
                    className="grid gap-3 sm:grid-cols-3"
                    onSubmit={(ev) => {
                      ev.preventDefault();
                      const form = new FormData(ev.currentTarget);
                      void decide("pin", id, {
                        sector: form.get("sector"),
                        point: [
                          Number(form.get("latitude")),
                          Number(form.get("longitude")),
                        ],
                      });
                    }}
                  >
                    <label>
                      Sector
                      <input
                        className="field-input"
                        name="sector"
                        minLength={2}
                        maxLength={60}
                        defaultValue={pin?.sector}
                        required
                      />
                    </label>
                    <label>
                      Latitud
                      <input
                        className="field-input"
                        name="latitude"
                        type="number"
                        min={-5}
                        max={2}
                        step="any"
                        required
                        defaultValue={pin?.point[0]}
                      />
                    </label>
                    <label>
                      Longitud
                      <input
                        className="field-input"
                        name="longitude"
                        type="number"
                        min={-82}
                        max={-75}
                        step="any"
                        required
                        defaultValue={pin?.point[1]}
                      />
                    </label>
                    <button className="pill" disabled={busy}>
                      Guardar punto
                    </button>
                    {state.pins[id] && (
                      <button
                        type="button"
                        className="chip"
                        onClick={() => decide("unpin", id)}
                        disabled={busy}
                      >
                        Quitar corrección
                      </button>
                    )}
                  </form>
                </details>
              );
            })}
        </>
      )}
      {tab === "sources" && (
        <>
          <button
            type="button"
            disabled={busy}
            className="pill mb-4 mr-4"
            onClick={syncFootball}
          >
            Sincronizar LigaPro
          </button>
          <Link className="link-more mb-4" href="/api/events/health">
            Estado de la agenda ↗
          </Link>
          <Link className="link-more mb-4 ml-3" href="/api/cine/health">
            Cobertura de cines y precios ↗
          </Link>
          {["m2g", "ts", "ligapro", "exito", "smart", "bp", "omt"]
            .filter((key) => !state.runs.some((r) => r.provider === key))
            .map((key) => (
              <p key={key} className="paper mb-3 p-4">
                {key} · Aún no hay una sincronización registrada
              </p>
            ))}
          {state.runs.map((r) => (
            <article key={r.provider} className="paper mb-3 p-4">
              <b>
                {r.provider} ·{" "}
                {r.ok && Date.now() - Date.parse(r.created_at) < 50400000
                  ? "Al día"
                  : "Revisar"}
              </b>
              <p>
                {r.created_at} · {r.imported} importados · {r.duplicates}{" "}
                duplicados · {r.failed} fallos · {r.quality_warnings} alertas ·{" "}
                {r.missing_prices} sin precio
              </p>
            </article>
          ))}
        </>
      )}
      {tab === "audit" &&
        state.history.map((i) => (
          <p key={i.id} className="paper mb-2 break-all p-4">
            {i.created_at} · {i.action} · {i.target} · {i.note}
          </p>
        ))}
      {["business", "campaign", "event", "report"].includes(tab) &&
        !queue.length && <p>Nada pendiente en esta sección.</p>}
      {tab === "campaign" && (
        <>
          <h2 className="my-5 text-2xl">Comisiones estimadas · Sin cobro</h2>
          {state.commissions.map((c) => (
            <p key={c.id}>
              {c.offer} · {c.units} tickets · {c.rate}% · $
              {((c.rate * c.subtotal) / 10000).toFixed(2)}
            </p>
          ))}
        </>
      )}
    </>
  );
}
