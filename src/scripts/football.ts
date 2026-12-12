import { localNow } from "../app/events/calendar";
import type { EventType } from "../app/events/types";
import { calendarUrl, clubFor, photo } from "../app/futbol/clubs";
import { schedule, type Match } from "../lib/ligapro";
import { salesFor } from "./football-tickets";
import { writer } from "./writer";

type Row = Omit<EventType, "id" | "created_at">;
type Sale = Pick<Row, "url" | "tickets" | "information">;
export function fixtureRow(match: Match, now: string, sale?: Sale): Row | null {
  const { slug, home, away, stadium, start } = match;
  if (!stadium || !start || start <= now || match.status !== "Fixture")
    return null;
  const host = clubFor(home);
  const [date, time] = start.split("T");
  return {
    slug,
    source_id: slug,
    name: home + " vs. " + away,
    location_name: stadium.stadium + ", " + stadium.address + ", Guayaquil",
    start_at: start,
    end_at: start,
    start_date: date,
    end_date: date,
    start_time: time,
    end_time: time,
    description:
      home +
      " recibe a " +
      away +
      " por la LigaPro en el " +
      stadium.stadium +
      ". Horario de Ecuador continental.",
    cover_image: photo(stadium),
    last_updated: new Date().toISOString(),
    url: sale?.url ?? host?.ticketUrl ?? calendarUrl,
    sale_status: sale ? "available" : "unknown",
    tickets: sale?.tickets ?? null,
    information: sale?.information ?? null,
  };
}

export function changesForSchedule(
  games: Match[],
  current: string[],
  now: string,
) {
  const bySlug = new Map(games.map((m) => [m.slug, m]));
  const inactive: string[] = [],
    postponed: string[] = [],
    pending: string[] = [];
  for (const slug of current) {
    const m = bySlug.get(slug);
    // Un calendario parcial no equivale a una cancelación.
    if (!m) {
      pending.push(slug);
      continue;
    }
    if (
      m.status === "Played" ||
      m.status === "Playing" ||
      (m.status === "Fixture" && m.start && m.start <= now) ||
      m.status === "Cancelled" ||
      m.status === "Canceled" ||
      (m.venue && !m.stadium && /estadio/i.test(m.venue))
    )
      inactive.push(slug);
    else if (
      !m.stadium ||
      !m.start ||
      ["Suspended", "Postponed"].includes(m.status)
    )
      postponed.push(slug);
    else if (m.status !== "Fixture") pending.push(slug);
  }
  const fixtures = games.filter(
    (m) => m.stadium && m.status === "Fixture" && m.start && m.start > now,
  );
  return { fixtures, inactive, postponed, pending };
}

export async function syncFootball(dry = false) {
  const games = await schedule();
  const now = localNow();
  const { data, error } = await writer
    .from("events")
    .select("slug")
    .like("slug", "ligapro-%")
    .neq("sale_status", "inactive")
    .gt("start_at", now);
  if (error) throw error;
  const { fixtures, inactive, postponed, pending } = changesForSchedule(
    games,
    data.map((row) => row.slug),
    now,
  );
  const sales = await salesFor(fixtures);
  const rows = fixtures.map((m) => fixtureRow(m, now, sales.get(m.slug))!);
  if (dry) {
    console.log({
      partidos: games.length,
      locales: games.filter((m) => m.stadium).length,
      proximos: rows.length,
      inactive,
      postponed,
      pending,
    });
    console.table(
      rows.map((r) => [
        r.start_at,
        r.name,
        r.location_name,
        r.url,
        r.tickets?.length,
      ]),
    );
  } else {
    if (rows.length) {
      const { error } = await writer
        .from("events")
        .upsert(rows, { onConflict: "slug" });
      if (error) throw error;
    }
    for (const [sale_status, ids] of Object.entries({ inactive, postponed })) {
      if (!ids.length) continue;
      const { error } = await writer
        .from("events")
        .update({
          sale_status,
          tickets: null,
          url: calendarUrl,
          information: null,
          last_updated: new Date().toISOString(),
        })
        .in("slug", ids);
      if (error) throw error;
    }
  }
  return {
    imported: rows.length + inactive.length + postponed.length,
    duplicates: 0,
    pending,
  };
}
