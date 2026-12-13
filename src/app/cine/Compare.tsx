"use client";

import { useState } from "react";
import Link from "next/link";
import { ChartGantt, List, MapPin, Plus, Ticket, Utensils } from "lucide-react";
import { track } from "@/components/analytics";
import { chain, fullCinema } from "@/lib/city/cinema-links";
import { languageLabel, minuteOfDay } from "@/lib/city/cinema-timeline";
import { cinemaPoints } from "@/lib/city/locations";
import { distance } from "../events/venues";
import { OriginPicker, type Origin } from "../hoy/Origin";
import { useAgendaClock } from "../events/components/useAgendaClock";
import { Timeline } from "./Timeline";

export type Option = {
  id: string;
  cinema: string;
  time: string;
  minutes?: number;
  format: string;
  url: string;
  vipUrl?: string;
  screen?: number;
};

export type Venue = {
  cinema: string;
  times: Option[];
  km?: number;
  next?: Option;
};

function Booking({ active, title }: { active: Option; title: string }) {
  const label = active.time.slice(11, 16);
  const metrics = {
    "data-title": title,
    "data-cinema": fullCinema(active.cinema),
  };
  return (
    <div className="flex flex-wrap items-center gap-3 border-t pt-3 text-sm">
      <p className="basis-full text-muted-foreground">
        {active.screen && "Sala " + active.screen + " · "}
        {active.vipUrl
          ? "Elige el tipo de entrada"
          : chain(active.cinema) === "Multicines"
            ? "Confirma la hora al comprar en Multicines."
            : "Compra en Supercines"}
      </p>
      <a
        className="pill"
        aria-label={
          active.vipUrl ? "Comprar entrada estándar a las " + label : undefined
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
        <Plus size={16} /> Mi ruta
      </Link>
      <Link
        prefetch={false}
        data-action="cine_meal"
        {...metrics}
        className="link-more"
        href={"/hoy?funcion=" + active.id}
      >
        <Utensils size={15} /> Comer cerca
      </Link>
    </div>
  );
}

export function Compare({
  rows,
  now,
  title,
  from,
}: {
  rows: Option[];
  now: string;
  title: string;
  from: string;
}) {
  const deviceClock = useAgendaClock(now);
  const clock = deviceClock > now ? deviceClock : now;
  const [timeline, setTimeline] = useState(true);
  const [allDay, setAllDay] = useState(!rows.some((s) => s.time >= now));
  const [near, setNear] = useState(false);
  const [filter, setFilter] = useState("");
  const [format, setFormat] = useState("");
  const [origin, setOrigin] = useState<Origin>();
  const [picked, pick] = useState("");
  const chains = new Set(rows.map((s) => chain(s.cinema)));
  const available = rows.filter((s) => !filter || chain(s.cinema) === filter);
  const matches = available.filter(
    (s) => !format || s.format === format || languageLabel(s.format) === format,
  );
  const upcoming = matches.filter(
    (s) => s.time >= clock && s.time.slice(11, 16) >= from,
  );
  const visible = timeline && allDay ? matches : upcoming;
  const groups = [...Map.groupBy(visible, (s) => s.cinema)]
    .map(([cinema, times]) => ({
      cinema,
      times,
      km:
        near && origin
          ? distance(origin.point, cinemaPoints[cinema])
          : undefined,
      next: times.find((s) => s.time >= clock),
    }))
    .sort(
      (a, b) =>
        (a.km ?? 0) - (b.km ?? 0) ||
        (a.next ? minuteOfDay(a.next.time) : Infinity) -
          (b.next ? minuteOfDay(b.next.time) : Infinity) ||
        a.cinema.localeCompare(b.cinema, "es"),
    );
  const selected = visible.find((s) => s.id === picked && s.time >= clock);
  function choose(s: Option) {
    pick(s.id);
    track("cine_choose", {
      film: title,
      cinema: fullCinema(s.cinema),
      time: s.time.slice(11, 16),
    });
  }

  return (
    <section className="grid min-w-0 gap-3" aria-label="Horarios por cine">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl bg-muted p-1 text-sm font-bold max-sm:w-full">
          {(
            [
              ["Línea de tiempo", ChartGantt],
              ["Lista", List],
            ] as const
          ).map(([name, Icon], i) => (
            <button
              type="button"
              key={name}
              aria-pressed={timeline === (i === 0)}
              className="inline-flex flex-auto items-center justify-center gap-2 rounded-[10px] px-4 py-2.5 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              onClick={() => {
                setTimeline(i === 0);
                track("cine_compare", {
                  order: i === 0 ? "timeline" : "lista",
                });
              }}
            >
              <Icon size={18} aria-hidden />
              {name}
            </button>
          ))}
        </div>
        <div className="flex min-w-0 gap-2 max-sm:w-full">
          {chains.size > 1 && (
            <select
              className="field-input !min-h-10 max-sm:!px-2 max-sm:!text-sm sm:!w-auto"
              value={filter}
              aria-label="Cadena"
              onChange={(e) => {
                setFilter(e.target.value);
                setFormat("");
              }}
            >
              <option value="">Cadena</option>
              <option>Multicines</option>
              <option>Supercines</option>
            </select>
          )}
          <select
            className="field-input !min-h-10 max-sm:!px-2 max-sm:!text-sm sm:!w-auto sm:max-w-[15rem]"
            value={format}
            aria-label="Idioma y formato"
            onChange={(e) => setFormat(e.target.value)}
          >
            <option value="">Formato</option>
            {available.some((s) => languageLabel(s.format) === "ESP") && (
              <option value="ESP">Español</option>
            )}
            {available.some((s) => languageLabel(s.format) === "SUB") && (
              <option value="SUB">Subtitulada</option>
            )}
            <optgroup label="Por tipo de sala e idioma">
              {[...new Set(available.map((s) => s.format))].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </optgroup>
          </select>
          <button
            type="button"
            className="chip !rounded-xl"
            aria-pressed={near}
            aria-label="Ordenar por distancia"
            onClick={() => {
              setNear(!near);
              track("cine_compare", { order: near ? "hora" : "cerca" });
            }}
          >
            <MapPin size={16} aria-hidden />
            <span className="hidden sm:inline">Distancia</span>
          </button>
        </div>
      </div>
      {near && <OriginPicker origin={origin} onChange={setOrigin} />}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <h2 className="text-lg font-extrabold sm:text-xl" aria-live="polite">
          {visible.length} {visible.length === 1 ? "función" : "funciones"} en{" "}
          {groups.length} {groups.length === 1 ? "cine" : "cines"}
          {from && !(timeline && allDay) ? " desde las " + from : ""}
        </h2>
        {timeline && (
          <label className="flex cursor-pointer items-center gap-1.5 font-bold">
            <input
              className="size-4 accent-[var(--sea)]"
              type="checkbox"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
            />
            Todo el día
          </label>
        )}
      </div>
      {!groups.length ? (
        <p role="status" className="paper p-5">
          No quedan funciones con esta selección. Prueba otro formato o cadena.
        </p>
      ) : timeline ? (
        <Timeline
          key={JSON.stringify([filter, format, allDay])}
          title={title}
          groups={groups}
          clock={clock}
          selected={selected}
          choose={choose}
          allDay={allDay}
        >
          {selected && <Booking active={selected} title={title} />}
        </Timeline>
      ) : (
        groups.map(({ cinema, times, km }) => {
          const active = times.find((s) => s.id === picked) ?? times[0];
          const byFormat = Map.groupBy(
            times,
            (s) => s.format + (s.vipUrl ? " · Estándar y VIP" : ""),
          );
          return (
            <article
              className="paper grid min-w-0 gap-3 p-4 sm:p-5"
              key={cinema}
            >
              <h3 className="text-lg font-extrabold">
                {fullCinema(cinema)}
                {km != null && (
                  <span className="sea text-sm"> · {km.toFixed(1)} km</span>
                )}
              </h3>
              {[...byFormat].map(([group, options]) => (
                <div key={group}>
                  <p className="mb-1.5 text-sm text-muted-foreground">
                    {group}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {options.map((s) => (
                      <button
                        type="button"
                        className="chip !px-3 tabular-nums"
                        key={s.id}
                        aria-pressed={s.id === active.id}
                        onClick={() => choose(s)}
                      >
                        {s.time.slice(11, 16)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <Booking active={active} title={title} />
            </article>
          );
        })
      )}
    </section>
  );
}
