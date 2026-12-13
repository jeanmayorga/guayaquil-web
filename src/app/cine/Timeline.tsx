"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { chain, cinemaName, fullCinema } from "@/lib/city/cinema-links";
import {
  hourLabel,
  labelWidth,
  languageLabel,
  minuteOfDay,
  placeTimes,
  timeScale,
} from "@/lib/city/cinema-timeline";
import type { Option, Venue } from "./Compare";
import styles from "./timeline.module.css";

export function Timeline({
  title,
  groups,
  clock,
  selected,
  choose,
  allDay,
  children,
}: {
  title: string;
  groups: Venue[];
  clock: string;
  selected?: Option;
  choose: (s: Option) => void;
  allDay: boolean;
  children: ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const corner = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [width, setWidth] = useState(0);
  const [arrows, setArrows] = useState({ left: false, right: false });
  const scale = timeScale(
    groups.flatMap((g) => g.times.map((s) => s.time)),
    clock,
    width,
  );
  const current = scale.x(minuteOfDay(clock));
  const inRange = current >= 0 && current < scale.width - labelWidth;
  const scrollable = arrows.left || arrows.right;
  function open(show: Option) {
    choose(show);
    dialog.current?.showModal();
  }
  function updateArrows() {
    const view = scroller.current;
    if (!view) return;
    const left = view.scrollLeft > 1;
    const right = view.scrollLeft + view.clientWidth < view.scrollWidth - 1;
    setArrows((old) =>
      old.left === left && old.right === right ? old : { left, right },
    );
  }
  useEffect(() => {
    const view = scroller.current;
    const label = corner.current;
    if (!view || !label) return;
    const observer = new ResizeObserver(() => {
      if (!view.isConnected) return;
      setWidth(view.clientWidth - label.offsetWidth);
      updateArrows();
    });
    observer.observe(view);
    observer.observe(label);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    updateArrows();
  }, [scale.width]);
  function move(delta: number) {
    const view = scroller.current;
    if (!view) return;
    const step = Math.max(scale.hourWidth, width - labelWidth);
    view.scrollTo({
      left: delta ? view.scrollLeft + delta * step : Math.max(0, current - 12),
      behavior: "auto",
    });
  }
  const marker = inRange && (
    <span aria-hidden className={styles.marker} style={{ left: current }} />
  );
  return (
    <div className="paper min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3 py-2 text-xs sm:px-5 sm:text-sm">
        <div className="flex flex-wrap items-center gap-3 font-medium">
          <span className="flex items-center gap-1.5">
            <i className="size-2.5 rounded-sm bg-[#1c9b87]" />
            Español
          </span>
          <span className="flex items-center gap-1.5">
            <i className="size-2.5 rounded-sm bg-[#e49a23]" />
            Subtitulada
          </span>
          {allDay && (
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <i className="size-2.5 rounded-sm bg-gray-400" />
              Ya empezó
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 max-sm:grow max-sm:justify-end">
          {inRange && (
            <button
              type="button"
              className="inline-flex items-center gap-1.5 py-2 font-bold tabular-nums text-[var(--flame)] max-sm:mr-auto"
              onClick={() => move(0)}
            >
              <span className="size-2 rounded-full bg-current" />
              Ahora {clock.slice(11, 16)}
            </button>
          )}
          {scrollable && (
            <>
              <button
                type="button"
                className={styles.pan}
                disabled={!arrows.left}
                aria-label="Ver horas anteriores"
                onClick={() => move(-1)}
              >
                <ChevronLeft size={17} />
              </button>
              <button
                type="button"
                className={styles.pan}
                disabled={!arrows.right}
                aria-label="Ver horas posteriores"
                onClick={() => move(1)}
              >
                <ChevronRight size={17} />
              </button>
            </>
          )}
        </div>
      </div>
      <div
        ref={scroller}
        onScroll={updateArrows}
        className={styles.viewport}
        tabIndex={0}
        role="region"
        aria-label={"Horarios de " + title + " por cine"}
      >
        <div
          className={styles.grid}
          style={{ gridTemplateColumns: "var(--venue) " + scale.width + "px" }}
        >
          <div ref={corner} className={styles.corner}>
            Cine
          </div>
          <div className={styles.hours} aria-hidden>
            {scale.hours.map((hour, i) => (
              <span key={hour} style={{ left: i * scale.hourWidth }}>
                {hourLabel(hour * 60)}
              </span>
            ))}
            {marker}
          </div>
          {groups.map(({ cinema, times, km, next }) => {
            const { items, lanes } = placeTimes(times, scale.x);
            return (
              <div
                className="contents"
                key={cinema}
                role="group"
                aria-label={fullCinema(cinema)}
              >
                <div className={styles.name}>
                  <strong>
                    {cinemaName(cinema).replace(/^Supercines /, "")}
                  </strong>
                  <span>
                    {chain(cinema)}
                    {km != null &&
                      " · " + km.toFixed(1).replace(".", ",") + " km"}
                  </span>
                  {scrollable && next && (
                    <button
                      type="button"
                      className="sea mt-1 inline-flex items-center self-start text-xs font-bold"
                      aria-label={
                        "Próxima función en " +
                        fullCinema(cinema) +
                        " a las " +
                        next.time.slice(11, 16)
                      }
                      onClick={() => {
                        scroller.current?.scrollTo({
                          left: Math.max(
                            0,
                            scale.x(minuteOfDay(next.time)) - 12,
                          ),
                        });
                        open(next);
                      }}
                    >
                      Próx. {next.time.slice(11, 16)}{" "}
                      <ChevronRight size={12} aria-hidden />
                    </button>
                  )}
                </div>
                <div
                  className={styles.track}
                  style={{
                    minHeight: lanes * 44 + 16,
                    backgroundSize: scale.hourWidth + "px 100%",
                  }}
                >
                  {marker}
                  {items.map(({ show: s, left, lane }) => {
                    const time = s.time.slice(11, 16);
                    const language = languageLabel(s.format);
                    const label =
                      fullCinema(cinema) +
                      " · " +
                      time +
                      " · " +
                      s.format +
                      (s.screen ? " · Sala " + s.screen : "") +
                      (s.vipUrl ? " · Estándar y VIP" : "");
                    return (
                      <button
                        key={s.id}
                        type="button"
                        className={styles.slot}
                        title={label}
                        aria-label={label}
                        data-language={language}
                        disabled={s.time < clock}
                        aria-pressed={selected?.id === s.id}
                        style={{
                          width: labelWidth,
                          left,
                          top:
                            "calc(50% + " +
                            ((lane - lanes / 2) * 44 + 2) +
                            "px)",
                        }}
                        onClick={() => open(s)}
                      >
                        <b>{time}</b>
                        {language && <span>{language}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {allDay && (
        <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
          Algunos cines retiran las funciones que ya empezaron. Aquí aparecen
          los horarios que siguen publicados para hoy.
        </p>
      )}
      <dialog
        ref={dialog}
        aria-labelledby="show-title"
        className={styles.dialog}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="grid gap-3 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-2">
            <h3 className="self-center text-xl font-extrabold" id="show-title">
              {title}
            </h3>
            <button
              type="button"
              className={styles.pan}
              aria-label="Cerrar"
              onClick={() => dialog.current?.close()}
            >
              <X size={17} />
            </button>
          </div>
          {selected ? (
            <>
              <div className="rounded-xl bg-secondary px-4 py-3">
                <p className="font-bold">{fullCinema(selected.cinema)}</p>
                <p className="my-1 flex flex-wrap items-baseline gap-x-2 tabular-nums">
                  <strong className="text-2xl">
                    {selected.time.slice(11, 16)}
                  </strong>
                  {selected.minutes && (
                    <span className="text-sm">
                      Fin aprox.{" "}
                      {hourLabel(minuteOfDay(selected.time) + selected.minutes)}
                      {minuteOfDay(selected.time) + selected.minutes >= 1440 &&
                        " del día siguiente"}
                    </span>
                  )}
                </p>
                <p className="text-sm">{selected.format}</p>
              </div>
              {children}
            </>
          ) : (
            <p>Esta función ya empezó. Elige otro horario.</p>
          )}
        </div>
      </dialog>
    </div>
  );
}
