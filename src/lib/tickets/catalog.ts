import type { EventCard } from "@/app/events/types";
import { heading, venue } from "@/app/events/discover";
import { sessions } from "@/app/events/sessions";

export function ticketTimes(event: EventCard, now: string) {
  if (
    ["inactive", "postponed", "exchange"].includes(event.sale_status ?? "") ||
    (event.tickets?.length &&
      event.tickets.every((t) => t.price != null && Number(t.price) === 0))
  )
    return [];
  const times = sessions(event);
  return (times.length ? times : [event.start_at]).filter((t) => t > now);
}

export function ticketEvents(rows: EventCard[], now: string) {
  return rows.flatMap((event) => {
    const times = ticketTimes(event, now);
    return times.length
      ? [
          {
            slug: event.slug,
            public_path: event.public_path,
            name: heading(event.name),
            venue: venue(event),
            cover: event.cover_image,
            times,
          },
        ]
      : [];
  });
}

export type TicketEvent = ReturnType<typeof ticketEvents>[number];
export type Offer = {
  id: string;
  slug: string;
  starts_at: string;
  sector: string;
  quantity: number;
  cents: number;
};
export type Contact = { name: string; phone: string };
export type Inquiry = Contact & {
  id: string;
  quantity: number;
  handled: boolean;
};
export type Submission = Offer &
  Contact & {
    public_path?: string | null;
    event_name: string;
    status: "pending" | "approved" | "rejected" | "closed" | "sold";
    current: boolean;
    inquiries: Inquiry[];
  };

export const usd = (cents: number) => "$" + (cents / 100).toFixed(2);
export const countLabel = (n: number) => n + (n === 1 ? " ticket" : " tickets");
