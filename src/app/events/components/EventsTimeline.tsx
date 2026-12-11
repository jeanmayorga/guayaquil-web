"use client";

import { useEffect, useState, type ComponentPropsWithoutRef } from "react";
import { Search, CalendarX2, ChevronDown, Share2, X } from "lucide-react";
import { useTimelineNav } from "@/hooks/useTimelineNav";
import { Button } from "@/components/ui/button";
import { track } from "@/components/analytics";
import type { EventCard } from "../types";
import { eventMonths, monthLabel, period } from "../calendar";
import {
  categories,
  defaults,
  locationOf,
  matches,
  priceOptions,
} from "../discover";
import { Cards } from "./EventItem";
import { EventItemSkeleton } from "./EventItemSkeleton";

function FilterSelect(props: ComponentPropsWithoutRef<"select">) {
  return (
    <div className="relative min-w-0">
      <select
        {...props}
        className="field-input block cursor-pointer appearance-none truncate pr-10 max-sm:pl-2.5 max-sm:pr-8 max-sm:text-sm forced-colors:appearance-auto forced-colors:pr-3"
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground max-sm:right-2.5 forced-colors:hidden"
      />
    </div>
  );
}

export function EventsTimeline({
  initial,
  now,
}: {
  initial: EventCard[];
  now: string;
}) {
  const { items, filters, update } = useTimelineNav();
  const [shared, setShared] = useState("");
  const { q, tab, precio, zona, categoria } = filters;
  const archive = tab === "past";
  const live = initial.filter((e) => e.sale_status !== "postponed");
  const pending =
    tab === "all"
      ? initial.filter(
          (e) => e.sale_status === "postponed" && matches(e, filters),
        )
      : [];
  const months = eventMonths(live, now);
  if (/^20\d\d-\d\d$/.test(tab) && !months.includes(tab)) {
    months.push(tab);
    months.sort();
  }
  const cities = [...new Set(initial.map(locationOf))].sort();
  const { start, until } = period(tab, now);
  const groups = new Map<string, EventCard[]>();
  let total = 0;
  for (const e of live) {
    if (
      e.end_at < start ||
      (until && e.start_at > until) ||
      !matches(e, filters)
    )
      continue;
    const month = (e.start_at < start ? start : e.start_at).slice(0, 7);
    if (!groups.has(month)) groups.set(month, []);
    groups.get(month)!.push(e);
    total++;
  }
  const count = total + pending.length;
  useEffect(() => {
    if (archive || !(q || categoria || precio || zona || tab !== "all")) return;
    const timer = setTimeout(() => {
      const info = {
        tab,
        category: categoria,
        price: precio,
        has_zone: Number(!!zona),
        has_query: Number(!!q),
        result_count: count,
      };
      track("agenda_filter", info);
      if (!count) track("search_no_results", info);
    }, 600);
    return () => clearTimeout(timer);
  }, [q, tab, categoria, precio, zona, count, archive]);

  async function share() {
    try {
      await navigator.clipboard.writeText(location.href);
      setShared("Enlace copiado");
      track("agenda_share");
    } catch {
      setShared("Copia la URL del navegador");
    }
    setTimeout(() => setShared(""), 2500);
  }
  return (
    <>
      <div className="mb-8 google-auto-adsense-exclude">
        <nav className="mb-5 flex flex-wrap gap-2" aria-label="Fechas">
          {items.map(([key, label]) => (
            <button
              key={key}
              className="chip"
              aria-pressed={tab === key}
              onClick={() => update({ tab: key })}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="grid grid-cols-1 gap-3 max-sm:gap-x-2 min-[360px]:grid-cols-2 lg:grid-cols-[2fr_minmax(11.25rem,1.1fr)_repeat(3,minmax(9.75rem,1fr))]">
          <label className="relative col-span-full min-w-0 lg:col-span-1">
            <Search className="absolute left-3.5 top-3.5 size-5 text-muted-foreground" />
            <input
              aria-label="Buscar por evento o lugar"
              type="search"
              className="field-input pl-11 text-base"
              placeholder={
                archive ? "Buscar por nombre" : "Artista, evento o lugar"
              }
              maxLength={120}
              value={q}
              onChange={(e) => update({ q: e.target.value })}
            />
          </label>
          {!archive && (
            <>
              <FilterSelect
                aria-label="Filtrar por mes"
                value={months.includes(tab) ? tab : ""}
                onChange={(e) => update({ tab: e.target.value || "all" })}
              >
                <option value="">Todos los meses</option>
                {months.map((m) => (
                  <option key={m} value={m}>
                    {monthLabel(m)}
                  </option>
                ))}
              </FilterSelect>
              <FilterSelect
                aria-label="Categoría"
                value={categoria}
                onChange={(e) => update({ categoria: e.target.value })}
              >
                <option value="">Categoría</option>
                {Object.entries(categories).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </FilterSelect>
              <FilterSelect
                aria-label="Localidad"
                value={zona}
                onChange={(e) => update({ zona: e.target.value })}
              >
                <option value="">Localidad</option>
                {cities.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </FilterSelect>
              <FilterSelect
                aria-label="Precio"
                value={precio}
                onChange={(e) => update({ precio: e.target.value })}
              >
                <option value="">Precio</option>
                {Object.entries(priceOptions).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </FilterSelect>
            </>
          )}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          {!archive && (
            <span className="text-muted-foreground" role="status">
              {total} {total === 1 ? "evento" : "eventos"}
              {pending.length ? " · " + pending.length + " por confirmar" : ""}
            </span>
          )}
          {(q || categoria || precio || zona || tab !== "all") && (
            <button className="link-more" onClick={() => update(defaults)}>
              <X size={15} />
              Limpiar
            </button>
          )}
          <button className="link-more ml-auto" onClick={share}>
            <Share2 size={16} />
            {shared || "Compartir"}
          </button>
        </div>
      </div>
      {archive ? (
        <Archive key={q} query={q.trim()} />
      ) : (
        <div className="space-y-12">
          {!count && <Empty reset={() => update(defaults)} />}
          {[...groups].map(([month, rows]) => (
            <section key={month}>
              <h2 className="section-title mb-5 flex items-center gap-3">
                {monthLabel(month)}
                <span className="rounded-full bg-secondary px-3 py-1 text-sm tracking-normal">
                  {rows.length}
                </span>
              </h2>
              <Cards rows={rows} />
            </section>
          ))}
          {!!pending.length && (
            <section>
              <h2 className="section-title mb-5">
                Nuevas fechas por confirmar
              </h2>
              <Cards rows={pending} />
            </section>
          )}
        </div>
      )}
    </>
  );
}

function Empty({ reset }: { reset?: () => void }) {
  return (
    <div className="my-14 flex flex-col items-center gap-4 text-center">
      <CalendarX2 className="size-8 text-muted-foreground" />
      <p>No encontramos eventos con estos filtros.</p>
      {reset && (
        <Button variant="outline" onClick={reset}>
          Ver todos los próximos
        </Button>
      )}
    </div>
  );
}

function Archive({ query }: { query: string }) {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<EventCard[]>([]);
  const [status, setStatus] = useState<"loading" | "more" | "end" | "error">(
    "loading",
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        const params = new URLSearchParams({
          tab: "past",
          page: String(page),
          limit: "12",
          query,
        });
        try {
          const response = await fetch("/api/events?" + params, {
            signal: controller.signal,
          });
          if (!response.ok) throw new Error("Archivo no disponible");
          const data = await response.json();
          if (controller.signal.aborted) return;
          setRows((prev) => [...prev, ...data.events]);
          setStatus(data.events.length === 12 ? "more" : "end");
        } catch {
          if (!controller.signal.aborted) setStatus("error");
        }
      },
      query && page === 1 ? 300 : 0,
    );
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [page, query, attempt]);

  return (
    <section className="mb-10">
      <h2 className="mb-4 text-xl font-semibold">Eventos pasados</h2>
      <Cards rows={rows} archived />
      {status === "loading" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <EventItemSkeleton key={i} />
          ))}
        </div>
      )}
      {status === "end" && !rows.length && <Empty />}
      {(status === "more" || status === "error") && (
        <Button
          className="mx-auto mt-6 block"
          variant="outline"
          onClick={() => {
            setStatus("loading");
            if (status === "error") setAttempt((n) => n + 1);
            else setPage((n) => n + 1);
          }}
        >
          {status === "error" ? "Reintentar" : "Ver más eventos pasados"}
        </Button>
      )}
    </section>
  );
}
