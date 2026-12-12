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
};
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
    [quotes, quote] = useState<Record<string, number>>({});
  const filtered = rows
    .filter(
      (s) =>
        s.time >= clock &&
        (!filter || chain(s.cinema) === filter) &&
        (!format || s.format === format),
    )
    .map((s) => (quotes[s.id] ? { ...s, price: quotes[s.id] } : s));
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
      <div className="grid grid-cols-2 gap-2 text-sm">
        <select
          className="field-input"
          value={filter}
          aria-label="Cadena"
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">Ambas cadenas</option>
          <option>Multicines</option>
          <option>Supercines</option>
        </select>
        <select
          className="field-input"
          value={format}
          aria-label="Idioma y formato"
          onChange={(e) => setFormat(e.target.value)}
        >
          <option value="">Idioma y formato</option>
          {[...new Set(rows.map((s) => s.format))].map((f) => (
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
          [
            s.format,
            s.price
              ? amount(s.price) +
                (quotes[s.id]
                  ? " · tu dato"
                  : s.previous
                    ? " · referencia anterior"
                    : "")
              : chain(cinema) === "Supercines"
                ? "Precio al iniciar sesión"
                : s.special
                  ? "Especial " + amount(s.special) + " · confirma condiciones"
                  : "Consultar precio",
          ].join(" · "),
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
              <a
                className="pill"
                data-action="cine_buy"
                {...metrics}
                href={active.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Ticket size={16} />
                Comprar entradas · {label}
              </a>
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
                    const n = Number(
                      new FormData(e.currentTarget).get("price"),
                    );
                    quote({ ...quotes, [active.id]: Math.round(n * 100) });
                    setSort("precio");
                    pick(active.id);
                  }}
                >
                  <input
                    aria-label="Precio por entrada en dólares"
                    className="field-input !w-40"
                    type="number"
                    placeholder="USD por persona"
                    name="price"
                    min="0.01"
                    max="100"
                    step=".01"
                    defaultValue={active.price ? active.price / 100 : ""}
                  />
                  <button className="chip">Comparar</button>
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
