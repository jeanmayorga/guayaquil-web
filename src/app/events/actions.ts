import { isMatch } from "../futbol/clubs";
import { normalizeTicket } from "./sessions";
import { safeCover, safeEvent } from "./sanitize";
import { organizerFor } from "./event-seo";
import { supabase } from "@/lib/supabase";
import { localNow, period } from "./calendar";
import type { AlertEvent, EventType, EventCard } from "./types";

interface GetEventsOptions {
  query?: string;
  tab?: string;
  page?: number;
  limit?: number;
  now?: string;
}

const cardFields =
  "id,name,slug,category,location_name,start_at,end_at,cover_image,created_at,sale_status,tickets";
export const eventFields =
  cardFields +
  ",source_id,url,start_date,start_time,end_date,end_time,last_updated,description,information,visible_until,organizer,gallery";

type CardRow = Omit<EventCard, "tickets"> & Pick<EventType, "tickets">;
type EventIndex = Pick<EventType, "slug">;

async function pageOf<T>(
  fields: string,
  {
    query,
    page = 1,
    limit = 10,
    tab = "all",
    now = localNow(),
  }: GetEventsOptions,
): Promise<T[]> {
  let client = supabase
    .from("events")
    .select(fields)
    .neq("sale_status", "inactive");
  if (tab === "past") {
    client = client.lt("visible_until", now);
  } else {
    if (tab !== "all") client = client.neq("sale_status", "postponed");
    const { start, until } = period(tab, now);
    client = client.gte("visible_until", start);
    if (until) client = client.lte("start_at", until);
  }
  if (query) client = client.ilike("name", "%" + query + "%");
  const from = (page - 1) * limit;
  const { data, error } = await client
    .order("start_at", { ascending: tab !== "past" })
    .order("name")
    .order("id")
    .range(from, from + limit - 1)
    .returns<T[]>();
  if (error) throw error;
  return data;
}

export async function getEvents(options: GetEventsOptions) {
  return (await pageOf<EventType>(eventFields, options)).map(safeEvent);
}

function toCard(row: CardRow): EventCard {
  return cardData({
    ...row,
    cover_image: safeCover(row.cover_image),
    tickets: row.tickets?.map(normalizeTicket) ?? null,
  });
}
export async function getCards(options: GetEventsOptions) {
  return (await pageOf<CardRow>(cardFields, options)).map(toCard);
}

// Usar la misma hora en todas las páginas para que la ventana no cambie
// durante la generación del sitemap o de la cartelera.
async function allPages<T>(fields: string, now = localNow()) {
  const events: T[] = [];
  const limit = 200;
  for (let page = 1; ; page++) {
    const data = await pageOf<T>(fields, { limit, page, now });
    events.push(...data);
    if (data.length < limit) return events;
  }
}

export const upcomingIndex = () => allPages<EventIndex>("slug");
// La boletería no siempre es quien organiza. No enviar la información
// completa del proveedor en cada tarjeta de la agenda.
export async function upcomingOrganizers() {
  const rows = await allPages<Parameters<typeof organizerFor>[0]>(
    "slug,organizer,url,information",
  );
  return Object.fromEntries(
    rows.flatMap((row) => {
      const name = organizerFor(row)?.name;
      return name ? [[row.slug, name]] : [];
    }),
  );
}
export async function readUpcomingCards(now = localNow()) {
  return (await allPages<CardRow>(cardFields, now)).map(toCard);
}
// La comparación de avisos siempre lee la última sincronización, sin la caché de la web.
export async function alertEvents() {
  const now = localNow();
  const rows = await allPages<AlertEvent>(
    "slug,name,start_at,sale_status,tickets",
    now,
  );
  return rows
    .filter((row) => !isMatch(row.slug) || row.start_at > now)
    .map((row) => ({
      ...row,
      tickets: row.tickets?.map(normalizeTicket) ?? null,
    }));
}

export function cardData(event: CardRow): EventCard {
  const {
    id,
    name,
    slug,
    category,
    location_name,
    start_at,
    end_at,
    cover_image,
    created_at,
    sale_status,
  } = event;
  return {
    id,
    name,
    slug,
    category,
    location_name,
    start_at,
    end_at,
    cover_image,
    created_at,
    sale_status,
    tickets:
      event.tickets?.map(
        ({ price, charges, soldOut, session, restricted, name, note }) => ({
          price,
          charges,
          soldOut,
          session,
          restricted,
          name,
          note,
        }),
      ) ?? null,
  };
}
