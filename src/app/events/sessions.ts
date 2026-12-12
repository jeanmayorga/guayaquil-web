import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import type { EventCard, EventType } from "./types";
import { eventDate, visibleUntil } from "./calendar";
type Ticket = NonNullable<EventType["tickets"]>[number];
export function normalizeTicket(ticket: Ticket): Ticket {
  const match = ticket.name?.match(/^(.+?)_(20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d)$/);
  const restricted =
    /selecciona\s+\d+\s+ticket|(?:\d+\s*x\s*\$?\d+)|pareja|estudiantes?|miembros?|socios?\b/i.test(
      [ticket.title, ticket.name, ticket.description].join(" "),
    );
  return {
    ...ticket,
    ...(match && Number.isFinite(+eventDate(match[2]))
      ? { name: match[1], session: match[2] }
      : {}),
    ...(restricted && { restricted: true }),
  };
}
export function sessions(e: Pick<EventCard, "tickets">) {
  return [
    ...new Set(
      (e.tickets ?? []).flatMap((t) => (t.session ? [t.session] : [])),
    ),
  ].sort();
}
export const slots = { manana: "Mañana", tarde: "Tarde", noche: "Noche" };
export function slotOf(iso: string) {
  const hour = Number(iso.slice(11, 13));
  return hour < 12 ? "manana" : hour < 18 ? "tarde" : "noche";
}
export function forPeriod(
  e: EventCard,
  start: string,
  until: string | null,
  slot = "",
) {
  const times = sessions(e);
  if (times.length) {
    const selected = times.filter(
      (t) =>
        t >= start && (!until || t <= until) && (!slot || slotOf(t) === slot),
    );
    if (!selected.length) return null;
    return {
      ...e,
      start_at: selected[0],
      end_at: selected.at(-1)!,
      tickets: e.tickets!.filter(
        (t) => !t.session || selected.includes(t.session),
      ),
    };
  }
  if (
    visibleUntil(e) < start ||
    (until && e.start_at > until) ||
    (slot && slotOf(e.start_at) !== slot)
  )
    return null;
  return e;
}
export const sessionLabel = (s: string) =>
  format(eventDate(s), "EEE d MMM · HH:mm", { locale: es });
