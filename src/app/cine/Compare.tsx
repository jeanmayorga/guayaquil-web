"use client";
import { useState } from "react";
import Link from "next/link";
import { Plus, Ticket, Utensils } from "lucide-react";
import { track } from "@/components/analytics";
import { chain, fullCinema } from "@/lib/city/cinema-links";
import { cinemaPoints } from "@/lib/city/locations";
import { distance } from "../events/venues";
import { OriginPicker, type Origin } from "../hoy/Origin";
import { useAgendaClock } from "../events/components/useAgendaClock";

export type Option = {
  id: string;
  cinema: string;
  time: string;
  price?: number;
  previous?: boolean;
  special?: number;
  format: string;
  url: string;
  vipUrl?: string;
  screen?: number;
};
type Quote = { price: number; vip: number };
function tariffLabel(s: Option, q?: Quote) {
  if (q)
    return [
      q.price && (s.vipUrl ? "Estándar " : "") + amount(q.price),
      q.vip && "VIP " + amount(q.vip),
      "tu dato",
    ]
      .filter(Boolean)
      .join(" · ");
  if (s.price)
    return amount(s.price) + (s.previous ? " · referencia anterior" : "");
  if (s.vipUrl) return "Estándar y VIP";
  if (chain(s.cinema) === "Supercines")
    return s.format.includes("VIP") ? "" : "Estándar";
  return s.special
    ? "Especial " + amount(s.special) + " · confirma condiciones"
    : "Consultar precio";
}
function amount(n: number) {
  return "$" + (n / 100).toFixed(2).replace(".", ",");
}
const lowest = (a: Option[]) => Math.min(...a.map((s) => s.price ?? Infinity));
export function Compare({
  rows,
  now,
  title,
}: {
  rows: Option[];
  now: string;
  title: string;
}) {
  const clock = useAgendaClock(now);
  const [sort, setSort] = useState("hora"),
    [filter, setFilter] = useState(""),
    [format, setFormat] = useState(""),
    [origin, setOrigin] = useState<Origin>();
  const [picked, pick] = useState(""),
    [quotes, quote] = useState<Record<string, Quote>>({});
  const upcoming = rows.filter((s) => s.time >= clock);
  const chains = new Set(upcoming.map((s) => chain(s.cinema)));
  const available = upcoming.filter(
    (s) => !filter || chain(s.cinema) === filter,
  );
  const filtered = available
    .filter((s) => !format || s.format === format)
    .map((s) => {
      const q = quotes[s.id];
      return q
        ? { ...s, price: Math.min(q.price || Infinity, q.vip || Infinity) }
        : s;
    });
  const groups = [...Map.groupBy(filtered, (s) => s.cinema)]
    .map(([cinema, times]) => ({
      cinema,
      times,
      km: origin ? distance(origin.point, cinemaPoints[cinema]) : undefined,
      price: lowest(times),
    }))
    .sort(
      (a, b) =>
        (sort === "precio"
          ? a.price - b.price
          : sort === "cerca" && origin
            ? a.km! - b.km!
            : 0) || a.times[0].time.localeCompare(b.times[0].time),
    );
  const min = lowest(filtered);
  return (
    <div className="grid gap-3">
      <div className="flex gap-2 text-sm">
        {(chains.size > 1 || filter) && (
          <select
            className="field-input"
            value={filter}
            aria-label="Cadena"
            onChange={(e) => {
              setFilter(e.target.value);
              setFormat("");
            }}
          >
            <option value="">Ambas cadenas</option>
            <option>Multicines</option>
            <option>Supercines</option>
          </select>
        )}
        <select
          className="field-input"
          value={format}
          aria-label="Idioma y formato"
          onChange={(e) => setFormat(e.target.value)}
        >
          <option value="">Idioma y formato</option>
          {[...new Set(available.map((s) => s.format))].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {[
          ["hora", "Próxima"],
          ["precio", "Precio"],
          ["cerca", "Distancia"],
        ].map(([key, text]) => (
          <button
            key={key}
            className="chip"
            aria-pressed={sort === key}
            onClick={() => {
              setSort(key);
              track("cine_compare", { order: key });
            }}
          >
            {text}
          </button>
        ))}
      </div>
      {sort === "cerca" && (
        <OriginPicker origin={origin} onChange={setOrigin} />
      )}
      {sort === "precio" && (
        <p className="text-sm">
          Las funciones sin tarifa van al final. Si ya consultaste un precio,
          añádelo en esa función para comparar.
        </p>
      )}
      {!groups.length && (
        <p role="status" className="paper p-5">
          No quedan funciones con esta selección. Prueba otro formato o cadena.
        </p>
      )}
      {groups.map(({ cinema, times, km, price }) => {
        const name = fullCinema(cinema);
        const active =
          times.find((s) => s.id === picked) ??
          (sort === "precio" && isFinite(price)
            ? times.find((s) => s.price === price)!
            : times[0]);
        const label = active.time.slice(11, 16);
        const metrics = { "data-title": title, "data-cinema": name };
        const byFormat = Map.groupBy(times, (s) =>
          [s.format, tariffLabel(s, quotes[s.id])].filter(Boolean).join(" · "),
        );
        return (
          <article className="paper grid min-w-0 gap-3 p-4 sm:p-5" key={cinema}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-extrabold">
                {name}
                {km != null && (
                  <span className="sea text-sm"> · {km.toFixed(1)} km</span>
                )}
              </h3>
              {isFinite(price) && (
                <span
                  className={
                    "rounded-lg px-2 py-1 text-sm font-bold " +
                    (min === price
                      ? "bg-[#ccefe4] text-[#0b3441]"
                      : "bg-secondary")
                  }
                >
                  Desde {amount(price)}
                </span>
              )}
            </div>
            {[...byFormat].map(([group, options]) => (
              <div key={group}>
                <p className="mb-1.5 text-sm text-muted-foreground">{group}</p>
                <div className="flex flex-wrap gap-1.5">
                  {options.map((s) => (
                    <button
                      className="chip !px-3 tabular-nums"
                      key={s.id}
                      aria-pressed={s.id === active.id}
                      onClick={() => {
                        pick(s.id);
                        track("cine_choose", {
                          film: title,
                          cinema: name,
                          time: s.time.slice(11, 16),
                        });
                      }}
                    >
                      {s.time.slice(11, 16)}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-3 border-t pt-3 text-sm">
              {chain(cinema) === "Supercines" && (
                <p className="basis-full text-muted-foreground">
                  {active.screen && "Sala " + active.screen + " · "}
                  {active.vipUrl
                    ? "Elige el tipo de entrada"
                    : "Compra en Supercines"}
                </p>
              )}
              <a
                className="pill"
                aria-label={
                  active.vipUrl
                    ? "Comprar entrada estándar a las " + label
                    : undefined
                }
                data-action="cine_buy"
                {...metrics}
                href={active.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Ticket size={16} />
                {active.vipUrl ? "Estándar" : "Comprar entradas"} · {label}
              </a>
              {active.vipUrl && (
                <a
                  className="pill bg-[#ffdb96] text-[#0b3441]"
                  aria-label={"Comprar entrada VIP a las " + label}
                  data-action="cine_buy"
                  {...metrics}
                  href={active.vipUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Ticket size={16} />
                  VIP · {label}
                </a>
              )}
              <Link
                prefetch={false}
                data-action="cine_add"
                {...metrics}
                className="link-more"
                href={"/armar-plan?idea=" + active.id}
              >
                <Plus size={16} />
                Mi ruta
              </Link>
              <Link
                prefetch={false}
                data-action="cine_meal"
                {...metrics}
                className="link-more"
                href={"/hoy?funcion=" + active.id}
              >
                <Utensils size={15} />
                Comer cerca
              </Link>
            </div>
            {(!active.price || quotes[active.id]) && (
              <details className="text-sm" key={active.id}>
                <summary className="cursor-pointer">
                  Añadir precio para las {label}
                </summary>
                <form
                  className="mt-2 flex flex-wrap gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = new FormData(e.currentTarget);
                    const price = Math.round(Number(form.get("price")) * 100);
                    const vip = Math.round(Number(form.get("vip")) * 100);
                    const next = { ...quotes };
                    if (price || vip) next[active.id] = { price, vip };
                    else delete next[active.id];
                    quote(next);
                    setSort("precio");
                    pick(active.id);
                  }}
                >
                  {(["price", "vip"] as const).map((field) => {
                    if (field === "vip" && !active.vipUrl) return null;
                    const label =
                      field === "vip"
                        ? "VIP"
                        : active.vipUrl
                          ? "Estándar"
                          : "Entrada";
                    const cents = quotes[active.id]?.[field];
                    return (
                      <label key={field} className="grid gap-1">
                        {label} (USD)
                        <input
                          className="field-input !w-32"
                          type="number"
                          placeholder="Por persona"
                          name={field}
                          min="0.01"
                          max="100"
                          step=".01"
                          defaultValue={cents ? cents / 100 : ""}
                        />
                      </label>
                    );
                  })}
                  <button className="chip self-end">Comparar</button>
                  <p className="basis-full text-muted-foreground">
                    Solo para esta función y mientras tengas abierta esta
                    página. Deja vacío para borrar.
                  </p>
                </form>
              </details>
            )}
          </article>
        );
      })}
    </div>
  );
}
