import { eventPath, uniqueEvents } from "@/lib/urls";
import { eventDate, period } from "../calendar";
import { classify, priceLabel } from "../discover";
import { practical, practicalLine } from "../editorial";
import { forPeriod, sessionLabel, sessions } from "../sessions";
import type { EventCard, EventType } from "../types";

// No descartar las condiciones de inscripción, los cupos ni las tarifas mixtas.
export function isFree(event: EventType) {
  return (
    priceLabel(event) === "Gratis" &&
    !!event.tickets?.every(
      (ticket) =>
        ticket.price != null &&
        Number(ticket.price) === 0 &&
        !ticket.charges &&
        !ticket.note &&
        !ticket.restricted &&
        !ticket.soldOut,
    )
  );
}

export function practicalRows(event: EventType) {
  const info = practical[event.slug] || {};
  const facts = [event.description, event.information].join("\n");
  const duration = Math.round(
    (+eventDate(event.end_at) - +eventDate(event.start_at)) / 60000,
  );
  const showDuration =
    event.sale_status !== "postponed" &&
    !sessions(event).length &&
    duration > 0;
  const rows = [
    [
      "Edad",
      info.age ||
        practicalLine(
          facts,
          /niños a partir de|edad mínima|mayores de \d|evento \+18/i,
        ),
    ],
    [
      "Apertura de puertas",
      info.doors ??
        event.information?.match(/Apertura de puertas (\d{1,2}:\d{2})/)?.[1],
    ],
    [
      "Duración",
      !showDuration
        ? undefined
        : duration >= 24 * 60
          ? "Hasta el " + sessionLabel(event.end_at)
          : [
              duration >= 60 && Math.floor(duration / 60) + " h",
              duration % 60 && (duration % 60) + " min",
            ]
              .filter(Boolean)
              .join(" "),
    ],
    [
      "Accesibilidad",
      info.access ||
        practicalLine(
          facts,
          /accesibilidad|silla(s)? de ruedas|acceso adaptado/i,
        ),
    ],
    [
      "Estacionamiento",
      info.parking || practicalLine(facts, /parqueo|estacionamiento/i),
    ],
    [
      "Cargos",
      event.slug.startsWith("running-")
        ? "IVA incluido"
        : event.tickets?.some((t) => t.charges)
          ? "Ver detalle por localidad"
          : undefined,
    ],
  ];
  return rows.filter((row): row is [string, string] => Boolean(row[1]));
}

const simultaneous = [
  "municipio-arbol-playita-2026",
  "municipio-arbol-38-2026",
];

export function destinations(event: EventCard, rows: EventCard[]) {
  if (!event.location_name) return [];
  const places = [event.location_name];
  if (simultaneous.includes(event.slug) && event.sale_status !== "postponed") {
    const other = rows.find(
      (e) =>
        e.slug !== event.slug &&
        simultaneous.includes(e.slug) &&
        e.start_at === event.start_at &&
        e.sale_status !== "postponed" &&
        e.location_name,
    );
    if (other) places.push(other.location_name);
  }
  return places;
}

export function suggestions(
  event: EventCard,
  rows: EventCard[],
  now: string,
  organizer: string | undefined,
  organizers: Record<string, string>,
) {
  const topics = classify(event.name, event.slug, event.category);
  const options = uniqueEvents(
    rows.filter(
      (e) =>
        e.id !== event.id &&
        eventPath(e) !== eventPath(event) &&
        e.sale_status !== "postponed" &&
        e.sale_status !== "sold_out",
    ),
  );
  const matchesTopic = (e: EventCard) =>
    classify(e.name, e.slug, e.category).some((k) => topics.includes(k));
  const isSameOrganizer = (e: EventCard) =>
    Boolean(organizer && organizers[e.slug] === organizer);
  const { start, until } = period("weekend", now);
  const weekend = options
    .filter(matchesTopic)
    .flatMap((e) => forPeriod(e, start, until) ?? []);
  const independent = weekend.filter((e) => !isSameOrganizer(e));
  const thisWeekend = (independent.length ? independent : weekend).slice(0, 4);
  const sameOrganizer = options
    .filter(
      (e) => isSameOrganizer(e) && !thisWeekend.some((w) => w.id === e.id),
    )
    .slice(0, 4);
  const others = options.filter((e) => !sameOrganizer.includes(e));
  const similar = others.filter(matchesTopic);
  return {
    sameOrganizer,
    related: thisWeekend.length
      ? thisWeekend
      : (similar.length ? similar : others).slice(0, 4),
    weekend: thisWeekend.length > 0,
  };
}
