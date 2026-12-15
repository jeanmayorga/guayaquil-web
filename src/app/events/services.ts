import { safeEvent } from "./sanitize";
import { TZDate } from "@date-fns/tz";
import { supabase } from "@/lib/supabase";
import { cache } from "react";
import { eventFields, missingPathColumn } from "./actions";
import type { EventType } from "./types";

// Los paneles reciben slugs internos desde sus RPC. Consultar las rutas en
// lotes sin exponer el contenido de los borradores ni modificar los contratos.
export async function includeEventPaths<
  T extends { slug: string; published?: boolean },
>(db: typeof supabase, rows: T[]) {
  const slugs = [
    ...new Set(rows.filter((r) => r.published !== false).map((r) => r.slug)),
  ];
  const paths = new Map<string, string>();
  for (let i = 0; i < slugs.length; i += 40) {
    const { data } = await db
      .from("events")
      .select("slug,public_path")
      .in("slug", slugs.slice(i, i + 40));
    for (const r of data ?? []) paths.set(r.slug, r.public_path);
  }
  return rows.map((r) => ({ ...r, public_path: paths.get(r.slug) }));
}
export interface GetEventResult {
  event: EventType | null;
  alternatives: EventType[];
  lastCacheUpdate: string;
}

// Una ruta puede reunir varias boleterías, siempre sujetas a las políticas de visibilidad.
export const getEvent = cache(
  async (key: string, byPath = false): Promise<GetEventResult> => {
    const query = (fields: string) =>
      supabase
        .from("events")
        .select(fields)
        .eq(byPath ? "public_path" : "slug", key)
        .neq("sale_status", "inactive")
        .order("id")
        .returns<EventType[]>();
    let result = await query(eventFields);
    if (!byPath && missingPathColumn(result.error))
      result = await query(eventFields.replace("public_path,", ""));
    if (result.error) throw result.error;
    const [event, ...alternatives] = result.data.map(safeEvent);
    const lastCacheUpdate = new TZDate(
      new Date(),
      "America/Guayaquil",
    ).toISOString();
    return { event: event ?? null, alternatives, lastCacheUpdate };
  },
);
