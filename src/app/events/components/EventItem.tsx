import { SavePlan } from "./SavePlan";
import { sessions } from "../sessions";
import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import { MapPin } from "lucide-react";
import Link from "next/link";
import { categories, classify, heading, priceLabel, venue } from "../discover";
import { eventDate } from "../calendar";
import type { EventCard } from "../types";
import { Poster } from "./Poster";

export function EventItem({
  event,
  archived = false,
  priceFilter = "",
}: {
  event: EventCard;
  archived?: boolean;
  priceFilter?: string;
}) {
  const date = eventDate(event.start_at);
  const postponed = event.sale_status === "postponed";
  const category = categories[classify(event.name, event.slug)[0]] || "Evento";
  const multi = event.start_at.slice(0, 10) !== event.end_at.slice(0, 10);
  return (
    <article className="plan-card relative w-full min-w-0">
      <Link
        href={
          "/events/" +
          event.slug +
          (sessions(event).length
            ? "?funcion=" + encodeURIComponent(event.start_at)
            : "")
        }
        prefetch={false}
        className="event-tile"
      >
        <div className="tile-art">
          <Poster src={event.cover_image} />
          {!postponed && (
            <time className="date-tab" dateTime={event.start_at + "-05:00"}>
              <b>{format(date, "dd")}</b>
              <span>{format(date, "MMM", { locale: es })}</span>
            </time>
          )}
        </div>
        <div className="mt-3 flex items-center gap-2 text-sm font-bold">
          <span className="sea">{category}</span>
          <span className="text-[var(--flame)]">·</span>
          <span className="font-medium text-muted-foreground">
            {postponed
              ? "Fecha por confirmar"
              : archived
                ? format(date, "yyyy")
                : multi
                  ? "Hasta el " +
                    format(eventDate(event.end_at), "d MMM", { locale: es })
                  : format(date, "EEE · HH:mm", { locale: es })}
          </span>
        </div>
        <h3 className="mt-1.5 text-[1.32rem] leading-tight">
          {heading(event.name)}
        </h3>
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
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
  archived = false,
  priceFilter = "",
}: {
  rows: EventCard[];
  archived?: boolean;
  priceFilter?: string;
}) {
  return (
    <div className="tile-grid">
      {rows.map((e) => (
        <EventItem
          key={e.id}
          event={e}
          archived={archived}
          priceFilter={priceFilter}
        />
      ))}
    </div>
  );
}
