import {
  cinemaDigest,
  movieUpdates,
  type MovieStatus,
} from "../lib/city/movie-favorites";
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
  channel = "agenda" as "agenda" | "cine",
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
  const forCinema = channel === "cine";
  const events = forCinema ? [] : await eventsForAlerts();
  if (!forCinema && !events.length) return;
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
        // Cada cron actualiza solo su parte de la instantánea. Una fuente
        // de eventos caída no bloquea las preventas ni borra sus marcas.
        const { $cine, $cinemaWeek, ...agenda } = sub.snapshot;
        const wantsDigest =
          !!$cinemaWeek?.enabled &&
          sub.saved.some((k: string) => k.startsWith("salacine-"));
        const hasFilm = sub.saved.some((k: string) =>
          k.startsWith("pelicula-"),
        );
        if (forCinema && !hasFilm && !wantsDigest && !$cine) return;
        const movies =
          forCinema && (hasFilm || wantsDigest)
            ? await (availability ??= filmsForAlerts(now).catch(() => {
                console.warn("No se pudieron revisar los avisos de cine");
                return [];
              }))
            : [];
        const { messages: cinema, seen }: ReturnType<typeof movieUpdates> =
          forCinema
            ? movieUpdates(sub.saved, $cine, movies)
            : { messages: [], seen: $cine ?? {} };
        const schedule =
          forCinema && wantsDigest
            ? cinemaDigest(sub.saved, movies, now, $cinemaWeek.last)
            : undefined;
        if (schedule) cinema.push(schedule);
        const next = {
          ...(forCinema ? agenda : latest),
          ...(Object.keys(seen).length ? { $cine: seen } : {}),
          ...($cinemaWeek
            ? {
                $cinemaWeek: schedule
                  ? { ...$cinemaWeek, last: now.slice(0, 10) }
                  : $cinemaWeek,
              }
            : {}),
        };
        const messages: ReturnType<typeof changes> = forCinema
          ? [...cinema]
          : changes(events, sub.snapshot, sub.saved, sub.news);
        const digest =
          !forCinema && sub.weekly
            ? weekendDigest(events, now, sub.last_week)
            : null;
        if (digest) messages.unshift(digest);
        const table = database.from("agenda_push");
        if (messages.length) {
          const payload =
            messages.length === 1
              ? messages[0]
              : {
                  title:
                    messages.length +
                    (forCinema
                      ? " novedades de cine"
                      : " novedades en la agenda"),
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
  console.log("agenda_alerts", { channel, sent, failed });
  return { sent, failed };
}
