"use client";
import { eventPath, uniqueEvents } from "@/lib/urls";

import { SavePlan } from "./SavePlan";
import { sessions } from "../sessions";
import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import { MapPin } from "lucide-react";
import Link from "next/link";
import { categories, classify, heading, priceLabel, venue } from "../discover";
import { cardTiming, eventDate } from "../calendar";
import type { EventCard } from "../types";
import { NearViewport } from "./NearViewport";
import { Poster } from "./Poster";
import { useAgendaClock } from "./useAgendaClock";

const badges = {
  today: { label: "Hoy", colors: "bg-[#006d66] text-white" },
  tomorrow: { label: "Mañana", colors: "bg-[#ffe7c7] text-[#843509]" },
  live: { label: "En curso", colors: "bg-[#b42a42] text-white" },
};

function EventItem({
  event,
  now,
  deferPoster,
  archived = false,
  priceFilter = "",
}: {
  event: EventCard;
  now: string;
  deferPoster?: boolean;
  archived?: boolean;
  priceFilter?: string;
}) {
  const poster = <Poster src={event.cover_image} />;
  const postponed = event.sale_status === "postponed";
  const times = sessions(event);
  const next = times.find((time) => time >= now);
  const start = next ?? event.start_at;
  const date = eventDate(start);
  // Las funciones tienen hora de inicio, pero no una duración conocida.
  const timing =
    archived || postponed || !now || (times.length && !next)
      ? null
      : cardTiming(start, next ?? event.end_at, now);
  const badge = timing && badges[timing];
  const category =
    categories[classify(event.name, event.slug, event.category)[0]] || "Evento";
  const multi = start.slice(0, 10) !== event.end_at.slice(0, 10);
  const detail = postponed
    ? "Fecha por confirmar"
    : archived
      ? format(date, "yyyy")
      : multi
        ? "Hasta el " + format(eventDate(event.end_at), "d MMM", { locale: es })
        : !badge && format(date, "EEE · HH:mm", { locale: es });
  return (
    <article className="plan-card relative w-full min-w-0">
      <Link
        href={eventPath(event, next)}
        prefetch={false}
        data-slug={event.slug}
        className="event-tile"
      >
        <div className="tile-art">
          {deferPoster ? (
            <NearViewport className="absolute inset-0">{poster}</NearViewport>
          ) : (
            poster
          )}
          {!postponed && (
            <time className="date-tab" dateTime={start + "-05:00"}>
              <b>{format(date, "dd")}</b>
              <span>{format(date, "MMM", { locale: es })}</span>
            </time>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm font-bold">
          <span className="sea">{category}</span>
          {badge && (
            <span
              className={
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs " +
                badge.colors
              }
            >
              {timing === "live" && (
                <span
                  aria-hidden
                  className="size-1.5 rounded-full bg-current"
                />
              )}
              {badge.label} · {format(date, "HH:mm")}
            </span>
          )}
          {detail && (
            <span className="font-medium text-muted-foreground">
              {!badge && <span className="mr-2 text-[var(--flame)]">·</span>}
              {detail}
            </span>
          )}
        </div>
        <h3 className="mt-1.5 break-words text-[1.32rem] leading-tight">
          {heading(event.name)}
        </h3>
        <p className="mt-1.5 flex items-center gap-1.5 [overflow-wrap:anywhere] text-sm text-muted-foreground">
          <MapPin size={15} className="shrink-0" />
          {venue(event)}
        </p>
        <p className="mt-2 text-sm font-bold">
          {archived ? "Finalizado" : priceLabel(event, priceFilter)}
        </p>
      </Link>
      {!archived && <SavePlan slug={event.slug} name={event.name} compact />}
    </article>
  );
}
export function Cards({
  rows,
  now: initialNow = "",
  initialPosters = 2,
  archived = false,
  priceFilter = "",
}: {
  rows: EventCard[];
  now?: string;
  initialPosters?: number;
  archived?: boolean;
  priceFilter?: string;
}) {
  const now = useAgendaClock(initialNow);
  return (
    <div className="tile-grid">
      {uniqueEvents(rows).map((e, index) => (
        <EventItem
          key={e.id}
          event={e}
          now={now}
          deferPoster={index >= initialPosters}
          archived={archived}
          priceFilter={priceFilter}
        />
      ))}
    </div>
  );
}
