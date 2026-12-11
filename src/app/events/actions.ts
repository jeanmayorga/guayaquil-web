import { safeEvent } from "./sanitize";
import { supabase } from "@/lib/supabase";
import { localNow, period } from "./calendar";
import type { EventType, EventCard } from "./types";

interface GetEventsOptions {
  query?: string;
  tab?: string;
  page?: number;
  limit?: number;
  now?: string;
}

export async function getEvents({
  query,
  page = 1,
  limit = 10,
  tab = "all",
  now = localNow(),
}: GetEventsOptions): Promise<EventType[]> {
  let client = supabase
    .from("events")
    .select("*")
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
    .range(from, from + limit - 1);
  if (error) throw error;
  return (data as EventType[]).map(safeEvent);
}

// Usar la misma hora en todas las páginas para que la ventana no cambie
// durante la generación del sitemap o de la cartelera.
export async function upcoming(now = localNow()) {
  const events: EventType[] = [];
  const limit = 200;
  for (let page = 1; ; page++) {
    const data = await getEvents({ limit, page, now });
    events.push(...data);
    if (data.length < limit) return events;
  }
}

export function cardData(event: EventType): EventCard {
  const {
    id,
    name,
    slug,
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
