"use client";

import { useState, useRef, useEffect } from "react";
import { useSaved } from "../events/components/SavePlan";
import { favoriteOrder } from "@/lib/city/movie-favorites";
import Link from "next/link";
import { venuePath } from "@/lib/city/cinema-venues";
import { ChartGantt, List, Plus, Ticket, Utensils } from "lucide-react";
import { track } from "@/components/analytics";
import { chain, fullCinema } from "@/lib/city/cinema-links";
import { languageLabel, minuteOfDay } from "@/lib/city/cinema-timeline";
import { cinemaPoints } from "@/lib/city/locations";
import { distance } from "../events/venues";
import { type Origin } from "../hoy/Origin";
import { useAgendaClock } from "../events/components/useAgendaClock";
import dynamic from "next/dynamic";
import { X, Share2 } from "lucide-react";
import { domain } from "@/lib/urls";
import { QuickFilters } from "./Filters";
import {
  compareSlots,
  dollars,
  slotToken,
  type Filters,
} from "@/lib/city/cinema-search";
import { hourLabel } from "@/lib/city/cinema-timeline";
import styles from "./timeline.module.css";
const Timeline = dynamic(() => import("./Timeline").then((m) => m.Timeline));

export type Option = {
  id: string;
  cinema: string;
  time: string;
  minutes?: number;
  format: string;
  url: string;
  vipUrl?: string;
  screen?: number;
  cents?: number;
  session?: number;
};

export type Venue = {
  cinema: string;
  times: Option[];
  km?: number;
  next?: Option;
};

function Booking({
  active,
  title,
  path,
}: {
  active: Option;
  title: string;
  path: string;
}) {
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
      <a
        className="link-more"
        target="_blank"
        rel="noopener noreferrer"
        href={
          "https://wa.me/?text=" +
          encodeURIComponent(
            [
              title,
              fullCinema(active.cinema),
              active.time.slice(0, 10),
              label,
              active.format,
              domain +
                path +
                (path.includes("?") ? "&" : "?") +
                "funcion=" +
                slotToken(active),
            ].join(" · "),
          )
        }
        onClick={() => track("cine_share", { film: title })}
      >
        <Share2 size={15} />
        WhatsApp
      </a>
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
  path,
  initial,
}: {
  rows: Option[];
  now: string;
  title: string;
  path: string;
  initial: Filters;
}) {
  const device = useAgendaClock(now);
  const clock = device > now ? device : now;
  const [filters, setFilters] = useState(initial);
  const [timeline, setTimeline] = useState(initial.timeline);
  const [allDay, setAllDay] = useState(!rows.some((s) => s.time >= now));
  const ended = rows.length > 0 && rows.every((s) => s.time < clock);
  const [origin, setOrigin] = useState<Origin>();
  const [format, setFormat] = useState("");
  const [picked, setPicked] = useState(initial.selected);
  const dialog = useRef<HTMLDialogElement>(null);
  const active = picked
    ? rows.find((s) => slotToken(s) === picked && s.time >= clock)
    : undefined;
  const venues = [...new Set(rows.map((s) => s.cinema))];
  const visible = rows.filter(
    (s) =>
      ((timeline && allDay) ||
        (s.time >= clock && s.time.slice(11, 16) >= filters.from)) &&
      (!filters.venue || s.cinema === filters.venue) &&
      (!filters.chain || chain(s.cinema).toLowerCase() === filters.chain) &&
      (!filters.sub || languageLabel(s.format) === "SUB") &&
      (!format ||
        s.format === format ||
        languageLabel(s.format) === format ||
        (format === "Infinity Vision" && s.format.includes(format))),
  );
  const saved = useSaved();
  const groups = [...Map.groupBy(visible, (s) => s.cinema)]
    .map(([cinema, times]) => {
      if (!timeline && filters.cheap)
        times.sort((a, b) => compareSlots(a, b, true));
      return {
        cinema,
        times,
        km: origin ? distance(origin.point, cinemaPoints[cinema]) : undefined,
        next: times.find((s) => s.time >= clock),
      };
    })
    .sort(
      (a, b) =>
        (!origin &&
          !filters.cheap &&
          favoriteOrder(a.cinema, b.cinema, saved)) ||
        compareSlots(
          a.next ?? a.times[0],
          b.next ?? b.times[0],
          !timeline && filters.cheap,
          origin?.point,
        ),
    );
  function choose(s: Option) {
    setPicked(slotToken(s));
    track("cine_choose", {
      film: title,
      cinema: fullCinema(s.cinema),
      time: s.time.slice(11, 16),
    });
    dialog.current?.showModal();
  }
  useEffect(() => {
    if (initial.selected) dialog.current?.showModal();
  }, [initial.selected]);

  function button(s: Option) {
    const lang = languageLabel(s.format);
    const short = [
      s.format.split(" · ")[0],
      lang,
      ...["IMAX", "MCX", "ICE", "D-BOX", "Infinity Vision"].filter((f) =>
        s.format.includes(f),
      ),
      s.format.split(" · ").includes("VIP") ? "VIP" : "",
    ]
      .filter((v, i, a) => v && v !== "Español" && a.indexOf(v) === i)
      .join(" · ");
    return (
      <button
        key={slotToken(s)}
        className="grid min-h-12 min-w-0 place-content-center gap-0.5 rounded-xl bg-[#e3f4ef] px-2 py-1.5 text-[#0b6056] hover:bg-[#c5e8dd] focus-visible:ring-2 dark:bg-[#194640] dark:text-[#bcf9e8]"
        aria-label={
          fullCinema(s.cinema) +
          ", " +
          s.time.slice(11, 16) +
          ", " +
          s.format +
          (s.cents ? ", general desde " + dollars(s.cents) : "")
        }
        onClick={() => choose(s)}
      >
        <b className="tabular-nums">{s.time.slice(11, 16)}</b>
        <span className="text-[11px] font-bold [overflow-wrap:anywhere]">
          {short || s.format}
          {s.cents && <span className="block">Desde {dollars(s.cents)}</span>}
        </span>
      </button>
    );
  }
  const change = (v: Partial<Filters>) => {
    if (v.sub && format !== "Infinity Vision") setFormat("");
    if (v.cheap) setTimeline(false);
    setFilters((old) => ({ ...old, ...v }));
  };
  return (
    <section className="min-w-0" aria-label="Horarios por cine">
      <QuickFilters
        filters={filters}
        change={change}
        origin={origin}
        setOrigin={setOrigin}
        venues={venues}
        prices={rows.some((s) => s.cents)}
      >
        <select
          className="field-input"
          aria-label="Cadena"
          value={filters.chain}
          onChange={(e) => change({ chain: e.target.value, venue: "" })}
        >
          <option value="">Todas las cadenas</option>
          <option value="supercines">Supercines</option>
          <option value="multicines">Multicines</option>
        </select>
        <select
          className="field-input max-w-full"
          aria-label="Idioma y formato"
          value={format}
          onChange={(e) => {
            setFormat(e.target.value);
            if (e.target.value !== "Infinity Vision") change({ sub: false });
          }}
        >
          <option value="">Todos los formatos</option>
          <option value="ESP">Español</option>
          <option value="SUB">Subtitulada</option>
          {rows.some((s) => s.format.includes("Infinity Vision")) && (
            <option value="Infinity Vision">
              Infinity Vision · Todos los idiomas
            </option>
          )}
          {[...new Set(rows.map((s) => s.format))].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </QuickFilters>
      <div className="my-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <h2 className="font-extrabold" aria-live="polite">
          {visible.length} {visible.length === 1 ? "función" : "funciones"} en{" "}
          {groups.length} {groups.length === 1 ? "cine" : "cines"}
        </h2>
        <button
          className="link-more min-h-8"
          onClick={() => {
            change({ cheap: false });
            setTimeline(!timeline);
            track("cine_compare", { order: timeline ? "lista" : "timeline" });
          }}
        >
          {timeline ? <List size={16} /> : <ChartGantt size={16} />}
          {timeline ? "Lista" : "Línea de tiempo"}
        </button>
        {timeline && (
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
            />
            Todo el día
          </label>
        )}
      </div>
      {(format ||
        filters.chain ||
        filters.venue ||
        filters.from ||
        filters.sub ||
        origin ||
        filters.cheap) && (
        <button
          className="link-more mb-3 text-sm"
          onClick={() => {
            setOrigin(undefined);
            setFormat("");
            change({
              venue: "",
              chain: "",
              sub: false,
              from: "",
              cheap: false,
            });
          }}
        >
          Ver todos los cines y horarios
        </button>
      )}
      {!groups.length ? (
        <p className="paper p-5" role="status">
          {ended
            ? "Las funciones publicadas para hoy ya empezaron. "
            : "No quedan funciones con esta selección. "}
          {ended && !(timeline && allDay) && (
            <button
              type="button"
              className="link-more"
              onClick={() => {
                setFormat("");
                change({
                  venue: "",
                  chain: "",
                  sub: false,
                  from: "",
                  cheap: false,
                });
                setTimeline(true);
                setAllDay(true);
              }}
            >
              Ver horarios del día
            </button>
          )}{" "}
          Consulta la{" "}
          <Link href="/cine" className="link-more">
            cartelera de hoy
          </Link>
          .
        </p>
      ) : timeline ? (
        <Timeline
          title={title}
          groups={groups}
          clock={clock}
          selected={active}
          choose={choose}
          allDay={allDay}
        />
      ) : (
        <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
          {groups.map(({ cinema, times, km }) => (
            <article className="paper grid gap-2.5 p-3.5 sm:p-4" key={cinema}>
              <h3 className="text-lg font-extrabold">
                <Link
                  href={venuePath(cinema)}
                  className="hover:underline"
                  prefetch={false}
                >
                  {fullCinema(cinema)}
                </Link>
                {km !== undefined && (
                  <span className="sea text-sm"> · {km.toFixed(1)} km</span>
                )}
              </h3>
              <div className="grid grid-cols-4 gap-1.5">
                {times.slice(0, 4).map(button)}
              </div>
              {times.length > 4 && (
                <details>
                  <summary className="sea cursor-pointer text-sm font-bold">
                    Ver {times.length - 4} más
                  </summary>
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    {times.slice(4).map(button)}
                  </div>
                </details>
              )}
            </article>
          ))}
        </div>
      )}
      <dialog
        className={styles.dialog}
        ref={dialog}
        aria-labelledby="show-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        onClose={() => setPicked("")}
      >
        <div className="grid gap-4 p-5">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-xl font-extrabold" id="show-title">
              {title}
            </h3>
            <button
              className={styles.pan}
              aria-label="Cerrar"
              onClick={() => dialog.current?.close()}
            >
              <X size={17} />
            </button>
          </div>
          {active ? (
            <>
              <div className="rounded-xl bg-secondary px-4 py-3">
                <p className="font-bold">{fullCinema(active.cinema)}</p>
                <p className="my-1 flex flex-wrap items-baseline gap-2 tabular-nums">
                  <strong className="text-2xl">
                    {active.time.slice(11, 16)}
                  </strong>
                  {active.minutes && (
                    <span className="text-sm">
                      Fin aprox.{" "}
                      {hourLabel(minuteOfDay(active.time) + active.minutes)}
                      {minuteOfDay(active.time) + active.minutes >= 1440 &&
                        " del día siguiente"}
                    </span>
                  )}
                </p>
                <p className="text-sm">
                  {active.format}
                  {active.cents && " · General desde " + dollars(active.cents)}
                </p>
              </div>
              <Booking active={active} title={title} path={path} />
            </>
          ) : (
            <p>Esta función ya no está disponible. Elige otro horario.</p>
          )}
        </div>
      </dialog>
    </section>
  );
}
