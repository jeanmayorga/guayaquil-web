"use client";
import { routeSpace, routeUntil } from "@/lib/local/monigotes-ad";
import { eventPath } from "@/lib/urls";
import { Creative } from "@/app/publicidad/monigotes/Slot";
import { Moderate } from "../planes/ruta-monigotes-gigantes-2026/Community";
import { useEffect, useState } from "react";
import { destination } from "@/lib/local/sponsors";
import { Board } from "@/components/Board";
import { Accounts } from "./Accounts";
import { Weekly } from "./Weekly";
import { useSearchParams } from "next/navigation";
import { RefreshCw, Search, LockKeyhole } from "lucide-react";
import type { Metrics } from "@/lib/city/metrics";
import {
  SideNav,
  Summary,
  MetricsView,
  dateTime,
  providers,
  sourceOK,
  decisions,
  titles,
  DecisionDialog,
  type Decision,
  type CinemaStatus,
} from "./Panel";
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
  notification?: string;
  target: string;
  status: string;
  created_at: string;
  details: {
    name?: string;
    title?: string;
    message?: string;
    product?: string;
    order?: string;
    address?: string;
    fields?: { name: string };
    images?: string[];
    link?: string;
    image?: string;
  };
};
export type Report = {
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
  publicSlug: "Enlace solicitado",
  handle: "Perfil solicitado",
  linkProfiles: "Enlazar perfiles públicos",
};
const queues = ["business", "campaign", "event", "report"];
async function agenda() {
  const rows: Listing[] = [];
  for (let page = 1; ; page++) {
    const r = await fetch("/api/events?view=cards&limit=200&page=" + page, {
      cache: "no-store",
    });
    if (!r.ok) throw Error("No se pudo cargar la agenda.");
    const data = await r.json();
    rows.push(...data.events);
    if (data.events.length < 200) return rows;
  }
}
async function snapshot() {
  const state = await community<Report>({ action: "desk" });
  const [list, stats, cinema] = await Promise.all([
    agenda().catch(() => undefined),
    fetch("/api/metricas", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<Metrics>) : undefined))
      .catch(() => undefined),
    fetch("/api/cine/health")
      .then(async (r) => {
        const health = (await r.json()) as CinemaStatus;
        return Array.isArray(health?.sources) ? health : undefined;
      })
      .catch(() => undefined),
  ]);
  return { state, list, stats, cinema, updated: new Date().toISOString() };
}
export function Desk() {
  const choice = useSearchParams().get("seccion") ?? "resumen";
  const tab = Object.hasOwn(titles, choice) ? choice : "resumen";
  const [data, setData] = useState<Awaited<ReturnType<typeof snapshot>>>(),
    [filter, setFilter] = useState("all"),
    [decision, setDecision] = useState<Decision>(),
    [q, setQ] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(true);
  const { state, list = [], stats, cinema, updated } = data ?? {};
  function go(key: string) {
    if (key !== tab)
      window.history.pushState(
        null,
        "",
        key === "resumen"
          ? "/administracion"
          : "/administracion?seccion=" + key,
      );
    setQ("");
    setFilter("all");
    setMessage("");
    window.scrollTo(0, 0);
  }
  async function load() {
    try {
      setData(await snapshot());
    } catch (e) {
      setData(undefined);
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
    function reset() {
      setQ("");
      setMessage("");
      setFilter("all");
      setDecision(undefined);
    }
    window.addEventListener("popstate", reset);
    return () => window.removeEventListener("popstate", reset);
  }, []);
  function refresh() {
    setBusy(true);
    setMessage("");
    void load();
  }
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
      await load();
    }
  }
  function decide(action: string, id: string, details?: object) {
    const item = state?.rows.find((row) => row.id === id);
    const subject =
      item?.details.fields?.name ||
      item?.details.name ||
      item?.details.title ||
      item?.target ||
      list.find((e) => e.slug === id)?.name ||
      locations.get(id)?.name ||
      id;
    setDecision({
      id,
      action,
      details,
      subject,
      label:
        action === "approve" && item?.kind === "report"
          ? "Marcar resuelto"
          : decisions[action],
    });
  }
  async function submit(reason: string) {
    if (!decision) return;
    const { action, id, details } = decision;
    setDecision(undefined);
    setBusy(true);
    try {
      const result = await community<{ notification?: string }>({
        action,
        reason,
        details,
        ...(["hide", "restore", "pin", "unpin"].includes(action)
          ? { target: id }
          : { id }),
      });
      setMessage(
        result?.notification === "sent"
          ? "Anuncio aprobado. Se envió el correo con el enlace para pagar $100."
          : "Decisión registrada.",
      );
      await load();
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!state)
    return (
      <section className="paper mx-auto max-w-lg p-7">
        <LockKeyhole className="sea mb-3" />
        <h1 className="mb-2 text-2xl font-bold">Administración</h1>
        <p role="status">{message || "Comprobando permisos…"}</p>
        {!busy && (
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/login?volver=administracion" className="pill">
              Iniciar sesión
            </Link>
            <button className="chip" onClick={refresh}>
              Reintentar
            </button>
          </div>
        )}
      </section>
    );
  const match = (s: string) => slugify(s).includes(slugify(q));
  const queue = state.rows
    .filter(
      (i) =>
        i.kind === tab &&
        (filter === "all" || filter === i.status) &&
        match(JSON.stringify(i)),
    )
    .sort(
      (a, b) =>
        Number(b.status === "pending") - Number(a.status === "pending") ||
        a.created_at.localeCompare(b.created_at),
    );
  const duplicateSet = new Set<Listing>();
  const seen = new Map<string, Listing>();
  for (const event of list) {
    for (const field of ["name", "location_name"] as const) {
      const value = slugify(event[field]);
      if (!value) continue;
      const key = [event.start_at, field, value].join("|");
      const previous = seen.get(key);
      if (previous && previous.slug !== event.slug) {
        duplicateSet.add(previous);
        duplicateSet.add(event);
      }
      seen.set(key, event);
    }
  }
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
      (tab !== "duplicates" || duplicateSet.has(i)),
  );
  const counts: Record<string, number> = {
    map: [...locations].filter(([id, l]) => !!id && !state.pins[id] && !l.pin)
      .length,
    duplicates: duplicateSet.size,
    sources: Object.keys(providers).filter(
      (k) => !state.runs.some((r) => r.provider === k && sourceOK(r)),
    ).length,
  };
  for (const item of state.rows)
    if (item.status === "pending" && queues.includes(item.kind))
      counts[item.kind] = (counts[item.kind] ?? 0) + 1;
  const missing = [
    !data?.list && "la agenda",
    !stats && "las métricas",
    !cinema && "los cines",
  ].filter(Boolean);
  const search = ![
    "resumen",
    "metricas",
    "usuarios",
    "sources",
    "weekly",
    "comunidad",
  ].includes(tab);
  const audit = state.history.filter((i) =>
    match([decisions[i.action] || i.action, i.note, i.target].join(" ")),
  );
  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[204px_minmax(0,1fr)] lg:gap-8">
      <SideNav
        tab={tab}
        go={go}
        counts={counts}
        tickets={
          stats?.tickets
            ? stats.tickets.pending + stats.tickets.inquiries
            : undefined
        }
      />
      <div className="min-w-0">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Administración</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {titles[tab]}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs text-muted-foreground">
              {updated && "Actualizado · " + dateTime(updated)}
            </p>
            <button disabled={busy} className="chip !text-sm" onClick={refresh}>
              <RefreshCw className={busy ? "animate-spin" : ""} size={16} />
              {busy ? "Actualizando…" : "Actualizar"}
            </button>
          </div>
        </div>
        {!!missing.length && (
          <p
            className="mb-4 rounded-xl bg-amber-100 p-4 text-sm text-amber-950"
            role="alert"
          >
            No pudimos cargar {missing.join(", ")}.{" "}
            <button
              className="font-bold underline"
              disabled={busy}
              onClick={refresh}
            >
              Reintentar
            </button>
          </p>
        )}
        {message && (
          <p
            role="status"
            className="my-3 rounded-xl bg-secondary p-4 font-semibold"
          >
            {message}
          </p>
        )}
        {tab === "resumen" && (
          <Summary
            state={state}
            stats={stats}
            cinema={cinema}
            counts={counts}
            total={data?.list?.length ?? null}
            go={go}
          />
        )}
        {tab === "comunidad" && <Board key={updated} />}
        {tab === "usuarios" && <Accounts key={updated} />}
        {tab === "weekly" && <Weekly key={updated} />}
        {tab === "metricas" && (
          <>
            <MetricsView stats={stats} />
            <Moderate />
          </>
        )}
        {search && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <label className="relative min-w-0 flex-[1_1_200px]">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                type="search"
                placeholder="Buscar en esta sección"
                aria-label="Buscar"
                className="field-input !pl-10"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            {["business", "campaign"].includes(tab) && (
              <select
                className="field-input !w-auto"
                aria-label="Estado"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">Todos los estados</option>
                <option value="pending">Por revisar</option>
                <option value="approved">Aprobados</option>
              </select>
            )}
          </div>
        )}
        {queue.map((i) => (
          <article className="paper mb-4 break-words p-5" key={i.id}>
            <p className="eyebrow">
              {i.status === "pending" ? "Por revisar" : "Aprobado"} ·{" "}
              {dateTime(i.created_at)}
            </p>
            <h2 className="my-2 text-xl">
              {i.details.name ||
                i.details.title ||
                i.details.fields?.name ||
                i.target}
            </h2>
            <p>
              {[i.contact, destination(i.target)?.name || i.target]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {i.target === routeSpace.id && (
              <>
                <p>
                  {routeSpace.name} · {routeUntil}
                </p>
                <Creative {...i.details} />
                <p>{i.details.link}</p>
              </>
            )}
            {i.kind === "campaign" && i.details.product === "sponsor" && (
              <p className="mt-2 font-semibold">
                {i.status === "pending"
                  ? "Al aprobar, enviaremos al anunciante un correo para pagar $100. El anuncio se publicará cuando PayPhone confirme el pago."
                  : i.details.order
                    ? i.target === routeSpace.id
                      ? "Anuncio pagado"
                      : "Anuncio pagado · 30 días"
                    : i.notification === "sent"
                      ? "Aprobado · Correo enviado · Pago pendiente"
                      : i.notification === "queued"
                        ? "Aprobado · Correo en cola · Pago pendiente"
                        : i.notification === "failed"
                          ? "Aprobado · No se pudo enviar el correo. Revisa el contacto del anunciante."
                          : "Aprobado · En espera del pago"}
              </p>
            )}
            {i.kind === "report" && (
              <Link
                className="link-more"
                href={eventPath(
                  list.find((e) => e.slug === i.target) ?? { slug: i.target },
                )}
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
                                [
                                  "Dom",
                                  "Lun",
                                  "Mar",
                                  "Mié",
                                  "Jue",
                                  "Vie",
                                  "Sáb",
                                ][n] +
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
            {tab === "agenda" &&
              state.hidden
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
                className="paper mb-3 flex flex-wrap items-center justify-between gap-3 break-words p-4"
              >
                <div>
                  <Link className="link-more" href={eventPath(i)}>
                    {i.name}
                  </Link>
                  <p>
                    {i.location_name} ·{" "}
                    {dateTime(i.start_at.replace(" ", "T") + "-05:00")}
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
            {!state.contributors.some((c) => match(c.email)) && (
              <p>No hay organizadores que mostrar.</p>
            )}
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
              Verifica el punto en el mapa antes de guardarlo. El cambio se
              aplica a los eventos del recinto o al negocio aprobado en las
              búsquedas cercanas.
            </p>
            {![...locations].some(([id, e]) => id && match(e.name)) && (
              <p>No hay ubicaciones que mostrar.</p>
            )}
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
            {cinema && (
              <section className="paper my-4 p-5">
                <h2 className="mb-2 text-xl font-bold">
                  Cartelera de cine · {cinema.day}
                </h2>
                <p className="mb-3 text-sm text-muted-foreground">
                  Los precios corresponden a las funciones que aún no han
                  empezado.
                </p>
                <ul className="divide-y">
                  {cinema.sources.map((s) => (
                    <li
                      key={s.cinema}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <b>{s.cinema}</b>
                      <span
                        className={
                          s.state === "missing" || s.state === "partial"
                            ? "font-bold text-[var(--flame)]"
                            : ""
                        }
                      >
                        {!s.sessions
                          ? "Sin horarios"
                          : !s.upcoming
                            ? "Funciones terminadas"
                            : s.upcoming +
                              " próximas · " +
                              (typeof s.prices === "string"
                                ? "Precio al iniciar sesión"
                                : s.prices.fresh +
                                  s.prices.special +
                                  " con precio vigente" +
                                  (s.prices.previous
                                    ? " · " +
                                      s.prices.previous +
                                      " con precio anterior"
                                    : "") +
                                  (s.prices.unknown
                                    ? " · " + s.prices.unknown + " sin precio"
                                    : ""))}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <h2 className="my-4 text-xl font-bold">Fuentes de eventos</h2>
            {Object.keys(providers)
              .filter((key) => !state.runs.some((r) => r.provider === key))
              .map((key) => (
                <p key={key} className="paper mb-3 p-4">
                  {providers[key]} · Aún no hay una sincronización registrada
                </p>
              ))}
            {state.runs.map((r) => (
              <article key={r.provider} className="paper mb-3 p-4">
                <b>
                  {providers[r.provider] || r.provider} ·{" "}
                  {sourceOK(r) ? "Al día" : "Revisar"}
                </b>
                <p>
                  {dateTime(r.created_at)} · {r.imported} importados ·{" "}
                  {r.duplicates} duplicados · {r.failed} fallos ·{" "}
                  {r.quality_warnings} alertas · {r.missing_prices} sin precio
                </p>
              </article>
            ))}
          </>
        )}
        {tab === "audit" &&
          audit.map((i) => (
            <p key={i.id} className="paper mb-2 break-words p-4">
              <b>{decisions[i.action] || i.action}</b> ·{" "}
              {dateTime(i.created_at)}
              <br />
              {i.target} · {i.note}
            </p>
          ))}
        {tab === "audit" && !audit.length && (
          <p>No hay decisiones que mostrar.</p>
        )}
        {queues.includes(tab) && !queue.length && (
          <p className="paper p-5">
            {q || filter !== "all"
              ? "No hay coincidencias con estos filtros."
              : "No hay solicitudes en esta sección."}
          </p>
        )}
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
      </div>
      {decision && (
        <DecisionDialog
          decision={decision}
          close={() => setDecision(undefined)}
          submit={submit}
        />
      )}
    </div>
  );
}
