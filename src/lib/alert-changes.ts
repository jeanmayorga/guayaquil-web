import { followsMatch, isMatch } from "../app/futbol/clubs";
import { eventDate, period } from "../app/events/calendar";
import { performers } from "../app/events/event-seo";
import { slugify } from "./utils";
import { classify, heading, venue } from "../app/events/discover";
import { sessionLabel, sessions } from "../app/events/sessions";
import type { AlertEvent } from "../app/events/types";

export function snapshot(events: AlertEvent[]) {
  return Object.fromEntries(
    events.map((e) => [
      e.slug,
      {
        date: e.start_at,
        times: sessions(e).join(","),
        status: e.sale_status || "unknown",
        presale: !!e.tickets?.some(
          (t) => !t.soldOut && /preventa/i.test(t.name + " " + t.title),
        ),
        prices: !!e.tickets?.some((t) => !t.soldOut && Number(t.price) > 0),
      },
    ]),
  );
}
type Snapshot = ReturnType<typeof snapshot>;
export function changes(
  events: AlertEvent[],
  before: Snapshot,
  saved: string[],
  news: boolean,
) {
  const after = snapshot(events);
  const messages: { slug: string; title: string; body: string }[] = [];
  for (const event of events) {
    const slug = event.slug,
      now = after[slug],
      old = before[slug];
    const following = followsMatch(event, saved) || followEvent(event, saved);
    const favorite = following || saved.includes(slug);
    const concert = classify(event.name, event.slug).includes("musica");
    let title = "";
    if (following && !old && now.status !== "postponed") {
      title = !isMatch(slug)
        ? "Nuevo evento de tus favoritos"
        : now.status === "available"
          ? "Nuevo partido con venta anunciada"
          : "Nuevo partido en Guayaquil";
    } else if (
      favorite &&
      old &&
      now.status === "postponed" &&
      old.status !== now.status
    )
      title = "Nueva fecha por confirmar";
    else if (
      favorite &&
      old &&
      (now.date !== old.date ||
        now.times !== old.times ||
        (old.status === "postponed" && now.status !== old.status))
    )
      title = isMatch(slug)
        ? "Cambio de horario del partido"
        : "Cambio de fecha o función";
    else if (
      favorite &&
      old &&
      now.status === "sold_out" &&
      old.status !== now.status
    )
      title = "Entradas agotadas";
    else if (
      (favorite || news) &&
      now.presale &&
      !old?.presale &&
      now.status !== "sold_out" &&
      now.status !== "postponed"
    )
      title = "Nueva preventa publicada";
    else if (
      favorite &&
      old &&
      now.status === "available" &&
      old.status !== now.status
    )
      title = "Venta anunciada";
    else if (favorite && old && now.prices && !old.prices)
      title = "Nuevos precios publicados";
    else if (news && concert && !old && now.status !== "postponed")
      title = "Nuevo concierto";
    if (title)
      messages.push({
        slug,
        title,
        body:
          heading(event.name).slice(0, 120) +
          (isMatch(slug) && now.status !== "postponed"
            ? " · " + sessionLabel(event.start_at)
            : ""),
      });
  }
  return messages;
}

export function followEvent(
  e: Pick<AlertEvent, "slug" | "location_name" | "organizer" | "information">,
  saved: string[],
) {
  const names = [
    venue(e),
    e.organizer,
    e.information?.match(/^Organiza ([^\r\n]+)/)?.[1],
    ...(performers.get(e.slug) || []).map((p) => p.name),
  ];
  return names.some(
    (n) => n && saved.includes("seguir-" + slugify(n).slice(0, 200)),
  );
}
export function weekendDigest(
  events: AlertEvent[],
  now: string,
  last?: string,
) {
  const day = now.slice(0, 10);
  if (
    eventDate(now).getDay() !== 4 ||
    now.slice(11, 16) < "10:00" ||
    last === day
  )
    return;
  const { start, until } = period("weekend", now);
  const featured = events.filter(
    (e) =>
      !["sold_out", "postponed", "inactive"].includes(e.sale_status || "") &&
      [e.start_at, ...sessions(e)].some((t) => t >= start && t <= until!),
  );
  if (!featured.length) return;
  return {
    title: "Este fin de semana en Guayaquil",
    slug: "",
    weekend: true,
    body: [...new Set(featured.map((e) => heading(e.name).slice(0, 55)))]
      .slice(0, 3)
      .join(" · "),
  };
}
