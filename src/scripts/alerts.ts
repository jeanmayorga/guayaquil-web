import { movieUpdates, type MovieStatus } from "../lib/city/movie-favorites";
import { isDeepStrictEqual } from "node:util";
import { sendNotification } from "web-push";
import { alertEvents } from "../app/events/actions";
import { localNow } from "../app/events/calendar";
import { changes, snapshot, weekendDigest } from "../lib/alert-changes";
import { writer } from "./writer";

export function validEndpoint(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      url.pathname.length > 1 &&
      /^(?:fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/.test(
        url.hostname,
      )
    );
  } catch {
    return false;
  }
}

export async function deliver({
  database = writer,
  eventsForAlerts = alertEvents,
  filmsForAlerts = async (now: string) =>
    (await import("./movie-alerts")).movieAvailability(now),
  send = sendNotification,
  clock = localNow,
} = {}) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) throw Error("Falta configuración de avisos");
  const events = await eventsForAlerts();
  if (!events.length) return;
  const now = clock();
  const latest = snapshot(events);
  let availability: Promise<MovieStatus[]> | undefined;
  let cursor = "",
    sent = 0,
    failed = 0;
  for (;;) {
    const { data, error } = await database
      .from("agenda_push")
      .select("*")
      .gt("owner_hash", cursor)
      .order("owner_hash")
      .limit(10);
    if (error) throw error;
    if (!data.length) break;
    cursor = data.at(-1)!.owner_hash;
    await Promise.all(
      data.map(async (sub) => {
        const movies = sub.saved.some((k: string) => k.startsWith("pelicula-"))
          ? await (availability ??= filmsForAlerts(now).catch(() => {
              console.warn("No se pudieron revisar los avisos de cine");
              return [];
            }))
          : [];
        const { messages: cinema, seen } = movieUpdates(
          sub.saved,
          sub.snapshot.$cine,
          movies,
        );
        const next = Object.keys(seen).length
          ? { ...latest, $cine: seen }
          : latest;
        const messages = changes(events, sub.snapshot, sub.saved, sub.news);
        messages.push(...cinema);
        const digest = sub.weekly
          ? weekendDigest(events, now, sub.last_week)
          : null;
        if (digest) messages.unshift(digest);
        const table = database.from("agenda_push");
        if (messages.length) {
          const payload =
            messages.length === 1
              ? messages[0]
              : {
                  title: messages.length + " novedades en la agenda",
                  body: messages
                    .slice(0, 3)
                    .map((m) => m.body)
                    .join(" · "),
                  slug: "",
                  weekend: !!digest,
                };
          try {
            if (!validEndpoint(sub.endpoint)) throw Error("Destino no válido");
            await send(
              { endpoint: sub.endpoint, keys: sub.keys },
              JSON.stringify({
                ...payload,
                path:
                  cinema.find((m) => m.slug === payload.slug)?.path ??
                  (cinema.length && messages.length > 1
                    ? "/mis-planes"
                    : events.find((e) => e.slug === payload.slug)?.public_path),
              }),
              {
                vapidDetails: {
                  subject: "https://www.guayaquil.app/contacto",
                  publicKey,
                  privateKey,
                },
                TTL: 21600,
                timeout: 5000,
              },
            );
            sent++;
          } catch (e) {
            if (
              [404, 410].includes(
                Number((e as { statusCode?: number }).statusCode),
              )
            ) {
              const result = await table
                .delete()
                .eq("owner_hash", sub.owner_hash)
                .eq("updated_at", sub.updated_at);
              if (result.error) failed++;
            } else failed++;
            return;
          }
        }
        if (digest || !isDeepStrictEqual(next, sub.snapshot)) {
          const result = await table
            .update({
              snapshot: next,
              ...(digest ? { last_week: now.slice(0, 10) } : {}),
            })
            .eq("owner_hash", sub.owner_hash)
            .eq("updated_at", sub.updated_at);
          if (result.error) failed++;
        }
      }),
    );
    if (data.length < 10) break;
  }
  console.log("agenda_alerts", { sent, failed });
  return { sent, failed };
}
