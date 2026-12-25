import { test, expect } from "bun:test";
import { deliver } from "../src/scripts/alerts";
import { snapshot } from "../src/lib/alert-changes";

test("cambios, resumen semanal y baja usan una suscripción aislada sin duplicar envíos", async () => {
  const original = [
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY,
  ];
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "prueba";
  process.env.VAPID_PRIVATE_KEY = "prueba";
  try {
    const event = {
      slug: "concierto-prueba",
      name: "Concierto",
      start_at: "2026-12-12T20:00:00",
      location_name: "Teatro",
      sale_status: "available",
    };
    const sub = {
      owner_hash: "local",
      updated_at: "2026-12-01",
      endpoint: "https://fcm.googleapis.com/prueba",
      snapshot: snapshot([{ ...event, start_at: "2026-12-11T20:00:00" }]),
      saved: [event.slug],
      weekly: true,
      keys: {},
    };
    const rows = [sub];
    const database = {
      from() {
        let remove = false,
          patch;
        return {
          select() {
            return this;
          },
          gt() {
            return this;
          },
          order() {
            return this;
          },
          limit() {
            return { data: rows };
          },
          delete() {
            remove = true;
            return this;
          },
          update(data) {
            patch = data;
            return this;
          },
          eq(key, value) {
            if (key === "updated_at" && value === sub.updated_at) {
              if (remove) rows.pop();
              else Object.assign(sub, patch);
            }
            return this;
          },
        };
      },
    };
    const sent = [];
    const movies = [];
    const run = (time, errorStatus = 0, channel = "agenda") =>
      deliver({
        database,
        channel,
        eventsForAlerts: async () => {
          if (channel === "cine")
            throw Error("No debe depender de la sincronización de eventos");
          return [event];
        },
        filmsForAlerts: async () => {
          expect(channel).toBe("cine");
          return movies;
        },
        clock: () => time,
        send: async (_, message) => {
          if (errorStatus) throw { statusCode: errorStatus };
          sent.push(JSON.parse(message));
        },
      });
    await run("2026-12-09T13:00:00");
    await run("2026-12-09T13:00:00");
    expect(sent.length).toBe(1);
    expect(sent[0].title).toContain("Cambio");
    await run("2026-12-10T13:00:00");
    await run("2026-12-10T13:10:00");
    expect(sent.length).toBe(2);
    expect(sent[1].weekend).toBeTrue();
    sub.saved.push("pelicula-prueba");
    movies.push({ name: "Prueba", path: "/cine/prueba", phase: "preventa" });
    await run("2026-12-10T13:12:00", 0, "cine");
    await run("2026-12-10T13:13:00", 0, "cine");
    expect(sent).toHaveLength(3);
    expect(sent[2].path).toBe("/cine/prueba");
    expect(sent[2].title).toContain("Preventa");
    movies[0].phase = "cartelera";
    await run("2026-12-10T13:14:00", 0, "cine");
    await run("2026-12-10T13:15:00", 0, "cine");
    expect(sent).toHaveLength(4);
    expect(sent[3].title).toContain("cartelera");
    expect(sub.snapshot[event.slug].date).toBe(event.start_at);
    sub.saved.push("salacine-supercines-ceibos");
    movies[0].venues = ["Supercines Ceibos"];
    await run("2026-12-10T13:16:00", 0, "cine");
    expect(sent).toHaveLength(4);
    sub.snapshot.$cinemaWeek = { enabled: true };
    const retry = await run("2026-12-10T13:16:30", 503, "cine");
    expect(retry.failed).toBe(1);
    expect(sub.snapshot.$cinemaWeek.last).toBeUndefined();
    await run("2026-12-10T13:17:00", 0, "cine");
    await run("2026-12-10T13:18:00");
    await run("2026-12-10T13:19:00", 0, "cine");
    expect(sent).toHaveLength(5);
    expect(sent[4].path).toBe("/cine/supercines-ceibos");
    expect(sub.snapshot.$cinemaWeek.last).toBe("2026-12-10");
    expect(sub.snapshot.$cine["pelicula-prueba"]).toBe("cartelera");
    event.sale_status = "sold_out";
    await run("2026-12-10T13:20:00", 410);
    expect(rows).toBeEmpty();
    await run("2026-12-10T13:30:00");
    expect(sent.length).toBe(5);
  } finally {
    for (const [i, key] of [
      "NEXT_PUBLIC_VAPID_PUBLIC_KEY",
      "VAPID_PRIVATE_KEY",
    ].entries())
      if (original[i] == null) delete process.env[key];
      else process.env[key] = original[i];
  }
});
