"use client";

import { useEffect, useState } from "react";
import { Search, CalendarDays, CalendarX2 } from "lucide-react";
import { useTimelineNav } from "@/hooks/useTimelineNav";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn, slugify } from "@/lib/utils";
import type { EventCard } from "../types";
import { eventMonths, monthLabel, period } from "../calendar";
import { EventItem } from "./EventItem";
import { EventItemSkeleton } from "./EventItemSkeleton";

export function EventsTimeline({ initial, now }: { initial: EventCard[]; now: string }) {
  const [query, setQuery] = useState("");
  const { active, items, go } = useTimelineNav();
  const months = eventMonths(initial, now);
  const { start, until } = period(active, now);
  const search = slugify(query);
  const groups = new Map<string, EventCard[]>();
  let total = 0;

  for (const event of initial) {
    if (event.end_at < start || (until && event.start_at > until)) continue;
    if (search && !slugify(event.name + " " + event.location_name).includes(search)) continue;
    const month = (event.start_at < start ? start : event.start_at).slice(0, 7);
    if (!groups.has(month)) groups.set(month, []);
    groups.get(month)!.push(event);
    total++;
  }

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search aria-hidden className="absolute left-3.5 top-4 size-4 text-muted-foreground" />
          <Input type="search" aria-label="Buscar por evento o lugar" maxLength={120}
            placeholder={active === "past" ? "Buscar eventos pasados" : "Buscar por evento o lugar"}
            className="h-12 rounded-xl bg-background pl-10 text-base"
            value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        <label className="relative">
          <CalendarDays aria-hidden className="pointer-events-none absolute left-3.5 top-4 size-4 text-cyan-600" />
          <select aria-label="Filtrar por mes" value={months.includes(active) ? active : ""}
            onChange={e => go(e.target.value || "all")}
            className="h-12 w-full rounded-xl border bg-background pl-10 pr-6 text-sm font-medium sm:min-w-52">
            <option value="">Ir a un mes</option>
            {months.map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}
          </select>
        </label>
      </div>
      <nav aria-label="Fechas" className="mb-8 flex flex-wrap gap-2">
        {items.map(item => (
          <button key={item.key} type="button" onClick={() => go(item.key)}
            aria-pressed={active === item.key}
            className={cn("rounded-full border px-3.5 py-2 text-sm font-medium transition-colors",
              active === item.key ? "border-foreground bg-foreground text-background" : "bg-background hover:border-cyan-500")}>
            {item.label}
          </button>
        ))}
      </nav>
      {active === "past" ? <Archive key={query} query={query.trim()} /> : (
        <div className="mb-14 space-y-9">
          <p className="sr-only" role="status">{total} eventos encontrados</p>
          {total === 0 && <Empty reset={() => { setQuery(""); go("all"); }} />}
          {[...groups].map(([month, rows]) => (
            <section key={month}>
              <h2 className="mb-4 flex items-center gap-3 text-xl font-semibold tracking-tight">
                {monthLabel(month)}
                <span className="rounded-full border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">{rows.length}</span>
              </h2>
              <Cards rows={rows} />
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function Cards({ rows }: { rows: EventCard[] }) {
  return <div className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
    {rows.map((event, index) => <EventItem key={event.slug} event={event} idx={index % 6} />)}
  </div>;
}

function Empty({ reset }: { reset?: () => void }) {
  return <div className="my-14 flex flex-col items-center gap-4 text-center">
    <CalendarX2 className="size-8 text-muted-foreground" />
    <p>No encontramos eventos con estos filtros.</p>
    {reset && <Button variant="outline" onClick={reset}>Ver todos los próximos</Button>}
  </div>;
}

function Archive({ query }: { query: string }) {
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<EventCard[]>([]);
  const [status, setStatus] = useState<"loading" | "more" | "end" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ tab: "past", page: String(page), limit: "12", query });
      try {
        const response = await fetch("/api/events?" + params, { signal: controller.signal });
        if (!response.ok) throw new Error("Archivo no disponible");
        const data = await response.json();
        if (controller.signal.aborted) return;
        setRows(prev => [...prev, ...data.events]);
        setStatus(data.events.length === 12 ? "more" : "end");
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }, query && page === 1 ? 300 : 0);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [page, query, attempt]);

  return <section className="mb-10">
    <h2 className="mb-4 text-xl font-semibold">Eventos pasados</h2>
    <Cards rows={rows} />
    {status === "loading" && <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[1,2,3].map(i => <EventItemSkeleton key={i} />)}
    </div>}
    {status === "end" && !rows.length && <Empty />}
    {(status === "more" || status === "error") &&
      <Button className="mx-auto mt-6 block" variant="outline" onClick={() => {
        setStatus("loading");
        if (status === "error") setAttempt(n => n + 1);
        else setPage(n => n + 1);
      }}>{status === "error" ? "Reintentar" : "Ver más eventos pasados"}</Button>}
  </section>;
}
