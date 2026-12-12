import { SavePlan } from "./SavePlan";
import { sessions } from "../sessions";
import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import { MapPin } from "lucide-react";
import Link from "next/link";
import { categories, classify, heading, priceLabel, venue } from "../discover";
import { eventDate } from "../calendar";
import type { EventCard } from "../types";
import { NearViewport } from "./NearViewport";
import { Poster } from "./Poster";

export function EventItem({
  event,
  deferPoster,
  archived = false,
  priceFilter = "",
}: {
  event: EventCard;
  deferPoster?: boolean;
  archived?: boolean;
  priceFilter?: string;
}) {
  const poster = <Poster src={event.cover_image} />;
  const date = eventDate(event.start_at);
  const postponed = event.sale_status === "postponed";
  const category =
    categories[classify(event.name, event.slug, event.category)[0]] || "Evento";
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
          {deferPoster ? (
            <NearViewport className="absolute inset-0">{poster}</NearViewport>
          ) : (
            poster
          )}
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
  initialPosters = 2,
  archived = false,
  priceFilter = "",
}: {
  rows: EventCard[];
  initialPosters?: number;
  archived?: boolean;
  priceFilter?: string;
}) {
  return (
    <div className="tile-grid">
      {rows.map((e, index) => (
        <EventItem
          key={e.id}
          event={e}
          deferPoster={index >= initialPosters}
          archived={archived}
          priceFilter={priceFilter}
        />
      ))}
    </div>
  );
}
