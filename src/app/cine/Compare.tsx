"use client";

import { useState, useRef, useEffect } from "react";
import { useSaved } from "../events/components/SavePlan";
import { favoriteOrder } from "@/lib/city/movie-favorites";
import Link from "next/link";
import { matchesCinema } from "@/lib/city/cinema-places";
import { slugify } from "@/lib/utils";
import { CinemaIdentity } from "./CinemaIdentity";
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
  const [resetKey, setResetKey] = useState(0);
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
  const words = slugify(filters.query).split("-").filter(Boolean);
  const matching = new Set(venues.filter((v) => matchesCinema(v, words)));
  const hasInfinity = rows.some((s) => s.format.includes("Infinity Vision"));
  const visible = rows.filter(
    (s) =>
      ((timeline && allDay) ||
        (s.time >= clock && s.time.slice(11, 16) >= filters.from)) &&
      matching.has(s.cinema) &&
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
    const parts = s.format.split(" · ");
    const base = [parts.find((f) => /^[234]D$/.test(f)), lang]
      .filter(Boolean)
      .join(" · ");
    const extras = [
      "IMAX",
      "MCX",
      "ICE",
      "D-BOX",
      "VIP",
      "Infinity Vision",
    ].filter((f) => parts.includes(f));
    return (
      <button
        key={slotToken(s)}
        className="flex min-h-14 min-w-0 flex-col items-center gap-0.5 rounded-xl bg-[#e3f4ef] px-0.5 py-2 text-[#0b6056] hover:bg-[#c5e8dd] focus-visible:ring-2 dark:bg-[#194640] dark:text-[#bcf9e8]"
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
        <b className="text-[17px] leading-tight tabular-nums">
          {s.time.slice(11, 16)}
        </b>
        <span className="text-[11px] font-bold leading-tight [overflow-wrap:anywhere]">
          {base || (!extras.length && s.format)}
          {extras.length > 0 && (
            <span className="mt-0.5 block text-balance">
              {extras.join(" · ")}
            </span>
          )}
        </span>
        {s.cents && (
          <span className="mt-auto pt-0.5 text-[11px] font-semibold leading-tight tabular-nums">
            Desde {dollars(s.cents)}
          </span>
        )}
      </button>
    );
  }
  const change = (v: Partial<Filters>) => {
    if (v.sub && format !== "Infinity Vision") setFormat("");
    if (v.cheap) setTimeline(false);
    setFilters((old) => ({ ...old, ...v }));
  };
  function reset() {
    setResetKey((k) => k + 1);
    setOrigin(undefined);
    setFormat("");
    change({
      query: "",
      venue: "",
      chain: "",
      sub: false,
      from: "",
      cheap: false,
    });
  }
  return (
    <section className="min-w-0" aria-label="Horarios por cine">
      <QuickFilters
        key={resetKey}
        finder={{
          infinity: hasInfinity,
          selected: format === "Infinity Vision",
          toggleInfinity: () => {
            setFormat(format === "Infinity Vision" ? "" : "Infinity Vision");
            track("cine_compare", { order: "infinity_vision" });
          },
        }}
        filters={filters}
        change={change}
        origin={origin}
        setOrigin={setOrigin}
        venues={venues}
        prices={rows.some((s) => s.cents)}
      >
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
          {hasInfinity && (
            <option value="Infinity Vision">
              Infinity Vision · Todos los idiomas
            </option>
          )}
          {[...new Set(rows.map((s) => s.format))].map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
      </QuickFilters>
      <div className="my-3 flex flex-wrap items-center justify-between gap-2 text-sm max-[359px]:text-xs">
        <h2 className="font-extrabold" aria-live="polite">
          {visible.length} {visible.length === 1 ? "función" : "funciones"} en{" "}
          {groups.length} {groups.length === 1 ? "cine" : "cines"}
        </h2>
        <button
          className="link-more min-h-8 max-[359px]:text-xs"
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
        filters.query ||
        filters.chain ||
        filters.venue ||
        filters.from ||
        filters.sub ||
        origin ||
        filters.cheap) && (
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {filters.venue && (
            <span className="font-semibold">{fullCinema(filters.venue)}</span>
          )}
          {format && format !== "Infinity Vision" && <span>{format}</span>}
          {filters.from && filters.from !== "19:00" && (
            <span>Desde las {filters.from}</span>
          )}
          <button className="link-more min-h-8" onClick={reset}>
            <X size={14} aria-hidden /> Quitar filtros
          </button>
        </div>
      )}
      {!groups.length ? (
        <p className="paper p-5" role="status">
          {ended
            ? "Las funciones publicadas para hoy ya empezaron. "
            : !matching.size
              ? "No encontramos ese cine. Prueba con el nombre del centro comercial o el sector. "
              : "No quedan funciones con esta selección. "}
          {ended && !(timeline && allDay) && (
            <button
              type="button"
              className="link-more"
              onClick={() => {
                reset();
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
            <article
              className="paper grid min-w-0 gap-3 px-3.5 pb-3 pt-2 sm:px-4"
              key={cinema}
            >
              <CinemaIdentity cinema={cinema} km={km} />
              <div className="grid grid-cols-4 gap-1.5 max-[380px]:grid-cols-2">
                {times.slice(0, 4).map(button)}
              </div>
              {times.length > 4 && (
                <details className="group">
                  <summary className="sea cursor-pointer py-1 text-sm font-bold">
                    <span className="group-open:hidden">
                      Ver {times.length - 4}{" "}
                      {times.length === 5 ? "horario más" : "horarios más"}
                    </span>
                    <span className="hidden group-open:inline">
                      Mostrar menos
                    </span>
                  </summary>
                  <div className="mt-2 grid grid-cols-4 gap-1.5 max-[380px]:grid-cols-2">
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
                <CinemaIdentity cinema={active.cinema} />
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
