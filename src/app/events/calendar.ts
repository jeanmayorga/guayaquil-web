import { TZDate } from "@date-fns/tz";
import { addDays, addMonths, endOfWeek, format } from "date-fns";
import { es } from "date-fns/locale/es";

export const zone = "America/Guayaquil";

// Las columnas start_at y end_at son horas locales sin zona en Postgres.
export function localNow() {
  return format(new TZDate(new Date(), zone), "yyyy-MM-dd'T'HH:mm:ss");
}

export function eventDate(value: string) {
  return new TZDate(value.replace(" ", "T") + "-05:00", zone);
}

export function cardTiming(start: string, end: string, now: string) {
  if (start <= now && now < end) return "live";
  if (end > start && now >= end) return null;
  const day = start.slice(0, 10);
  if (day === now.slice(0, 10)) return "today";
  if (day === format(addDays(eventDate(now), 1), "yyyy-MM-dd"))
    return "tomorrow";
  return null;
}

export function monthLabel(month: string) {
  const date = eventDate(month + "-01T00:00:00");
  const label = format(date, "MMMM yyyy", { locale: es });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function period(tab: string, now: string) {
  const today = eventDate(now);
  if (tab === "today")
    return { start: now, until: now.slice(0, 10) + "T23:59:59.999" };
  if (tab === "weekend") {
    const sunday = endOfWeek(today, { weekStartsOn: 1 });
    const friday = format(addDays(sunday, -2), "yyyy-MM-dd") + "T00:00:00";
    return {
      start: friday > now ? friday : now,
      until: format(sunday, "yyyy-MM-dd'T'HH:mm:ss.SSS"),
    };
  }
  if (tab === "this-week") {
    return {
      start: now,
      until: format(
        endOfWeek(today, { weekStartsOn: 1 }),
        "yyyy-MM-dd'T'HH:mm:ss.SSS",
      ),
    };
  }
  if (
    tab === "this-month" ||
    tab === "next-month" ||
    /^\d{4}-(0[1-9]|1[012])$/.test(tab)
  ) {
    const month =
      tab === "this-month"
        ? now.slice(0, 7)
        : tab === "next-month"
          ? format(addMonths(today, 1), "yyyy-MM")
          : tab;
    const first = month + "-01T00:00:00";
    const next = addMonths(eventDate(first), 1);
    return {
      start: first > now ? first : now,
      until: format(new TZDate(+next - 1, zone), "yyyy-MM-dd'T'HH:mm:ss.SSS"),
    };
  }
  return { start: now, until: null };
}

export function eventMonths(
  rows: { start_at: string; end_at: string }[],
  now: string,
) {
  const months = new Set<string>();
  for (const row of rows) {
    const first = row.start_at > now ? row.start_at : now;
    for (
      let date = eventDate(first.slice(0, 7) + "-01T00:00:00");
      format(date, "yyyy-MM") <= row.end_at.slice(0, 7);
      date = addMonths(date, 1)
    ) {
      months.add(format(date, "yyyy-MM"));
    }
  }
  return [...months].sort();
}

export function visibleUntil(e: { start_at: string; end_at: string }) {
  return e.start_at === e.end_at
    ? e.start_at.slice(0, 10) + "T23:59:59"
    : e.end_at;
}
