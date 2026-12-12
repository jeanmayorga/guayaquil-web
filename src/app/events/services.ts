import { safeEvent } from "./sanitize";
import { TZDate } from "@date-fns/tz";
import { supabase } from "@/lib/supabase";
import { cache } from "react";
import { eventFields } from "./actions";
import type { EventType } from "./types";

export interface GetEventResult {
  event: EventType | null;
  lastCacheUpdate: string;
}

// Consulta Supabase directamente (sin pasar por /api/event), para que el
// detalle se pueda prerenderizar en build + ISR sin self-fetch.
export const getEvent = cache(async (slug: string): Promise<GetEventResult> => {
  const { data, error } = await supabase
    .from("events")
    .select(eventFields)
    .eq("slug", slug)
    .neq("sale_status", "inactive")
    .maybeSingle<EventType>();
  if (error) throw error;

  const lastCacheUpdate = new TZDate(
    new Date(),
    "America/Guayaquil",
  ).toISOString();

  return { event: data ? safeEvent(data) : null, lastCacheUpdate };
});
