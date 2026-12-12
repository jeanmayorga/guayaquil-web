import { test, expect } from "bun:test";
import { parseSchedule } from "../src/lib/ligapro";
import { fixtureRow, changesForSchedule } from "../src/scripts/football";
import { barcelonaSale, emelecSale } from "../src/scripts/football-tickets";
import { clubs, followsMatch } from "../src/app/futbol/clubs";
import { changes, snapshot } from "../src/lib/alert-changes";
import {
  defaults,
  matches,
  priceLabel,
  venue,
} from "../src/app/events/discover";
import { safeEvent } from "../src/app/events/sanitize";
import { position } from "../src/app/events/venues";
import { eventSchema } from "../src/app/events/event-seo";
import { invitation } from "../src/app/events/invite";

const now = "2026-09-10T14:00:00";
const fixture = {
  idPartido: "abc123",
  estadoComet: "Fixture",
  fechaPartido: "2026-09-13",
  horaPartido: "18:00:00",
  clubLocal: { razonSocialLocal: "Barcelona SC", scoreLocal: "-" },
  clubVisitante: { razonSocialVisitante: "CS Emelec", scoreVisitante: "-" },
  estadio: { estadio: "Estadio Monumental Banco Pichincha" },
};
function parse(...partidos) {
  return parseSchedule({ result: [{ partidos }] });
}
const [game] = parse(fixture);
const event = fixtureRow(game, now);

test("LigaPro conserva la hora local, el rival y el identificador en una reprogramación", () => {
  expect(event).toMatchObject({
    slug: "ligapro-abc123",
    name: "Barcelona SC vs. Emelec",
    start_at: "2026-09-13T18:00:00",
    end_at: "2026-09-13T18:00:00",
    sale_status: "unknown",
    tickets: null,
  });
  expect(priceLabel(event)).toBe("Precio por confirmar");
  expect(invitation(event, event.start_at).ics).toContain(
    "DTSTART:20260913T230000Z",
  );
  expect(fixtureRow({ ...game, start: "2026-09-14T17:00:00" }, now).slug).toBe(
    event.slug,
  );
  expect(game.homeScore).toBeNull();
  expect(matches(event, { ...defaults, q: "clasico del astillero" })).toBe(
    true,
  );
  expect(
    matches(event, { ...defaults, q: "futbol", categoria: "deportes" }),
  ).toBe(true);
  expect(matches(event, { ...defaults, q: "Emelec", precio: "gratis" })).toBe(
    false,
  );
});

test("ubica los estadios por sede real, incluso si el local cambia de cancha", () => {
  const names = [
    "Estadio Monumental Banco Pichincha",
    "Estadio George Capwell Banco del Austro",
    "Estadio Christian Benítez Betancourt",
  ];
  names.forEach((name, i) => {
    const [m] = parse({ ...fixture, estadio: { estadio: name } });
    const row = fixtureRow(m, now);
    expect(venue(row)).toBe(clubs[i].stadium);
    expect(position(row).point).toEqual(clubs[i].point);
    expect(safeEvent(row).cover_image).toBe(
      "/estadios/" + clubs[i].slug + ".jpg",
    );
    expect(safeEvent(row).url).toBe(clubs[0].ticketUrl);
  });
  expect(
    safeEvent({ ...event, url: "https://tickets.eventum.ec.ejemplo.com/" }).url,
  ).toBe("");
});

test("omite visitantes fuera de la ciudad, partidos jugados, fechas inválidas y horas por definir", () => {
  for (const patch of [
    { estadio: { estadio: "Estadio Banco Guayaquil" } },
    { estadio: null },
    { estadoComet: "Played" },
    { estadoComet: "Playing" },
    { estadoComet: "Postponed" },
    { horaPartido: "00:00:00" },
    { horaPartido: "25:00" },
    { fechaPartido: "2026-02-30" },
    { fechaPartido: "2026-09-10", horaPartido: "14:00:00" },
  ]) {
    expect(fixtureRow(parse({ ...fixture, ...patch })[0], now)).toBeNull();
  }
  expect(() => parse()).toThrow();
  expect(() => parse(fixture, fixture)).toThrow();
  expect(() => parse({ ...fixture, idPartido: "../../otra" })).toThrow();
});

test("una fecha sin partidos locales es válida y una omisión no retira la ficha", () => {
  const previous = [event.slug];
  const moved = parse({ ...fixture, estadio: { estadio: "Estadio Jocay" } });
  expect(changesForSchedule(moved, [], now)).toEqual({
    fixtures: [],
    pending: [],
    inactive: [],
    postponed: [],
  });
  expect(changesForSchedule(moved, previous, now).inactive).toEqual(previous);
  expect(changesForSchedule([], previous, now).pending).toEqual(previous);
  expect(
    changesForSchedule([{ ...game, status: "Suspended" }], previous, now)
      .postponed,
  ).toEqual(previous);
  expect(
    changesForSchedule([{ ...game, status: "Cancelled" }], previous, now)
      .inactive,
  ).toEqual(previous);
});

const post = {
  date: "2026-09-10T09:00:00",
  link: "https://www.barcelonasc.com.ec/2026/09/10/ejemplo/",
  title: { rendered: "Barcelona SC vs Emelec" },
  content: {
    rendered: `<p>Estadio Banco Pichincha, 13 de septiembre a las 18:00. Las puertas se abrirán a las 16:00. Venta de entradas</p>
  <a href="https://tickets.eventum.ec/">Comprar</a>
  <table><thead><tr><th>Localidad</th><th>Socios</th><th>Hinchas</th></tr></thead>
  <tbody><tr><td>General Norte</td><td>$2,50</td><td>$5,00</td></tr>
  <tr><td>Tribuna Este</td><td>$5</td><td>$10</td></tr>
  <tr><td>Suite</td><td>$10</td><td>N/A</td></tr></tbody></table>`,
  },
};
test("Barcelona solo anuncia la venta del rival y fecha correctos, sin mezclar los descuentos de socios", () => {
  const sale = barcelonaSale(game, [post]);
  const row = fixtureRow(game, now, sale);
  expect(row.url).toBe(post.link);
  expect(row.sale_status).toBe("available");
  expect(row.information).toBe("Apertura de puertas 16:00");
  expect(row.tickets.map((t) => t.price)).toEqual([5, 10]);
  expect(priceLabel(row)).toBe("Desde $5");
  expect(barcelonaSale({ ...game, away: "Delfín" }, [post])).toBeUndefined();
  expect(
    barcelonaSale({ ...game, start: "2026-09-03T18:00:00" }, [post]),
  ).toBeUndefined();
  expect(
    barcelonaSale({ ...game, start: "2026-09-13T19:00:00" }, [post]),
  ).toBeUndefined();
  expect(
    barcelonaSale(game, [{ ...post, date: "2025-09-10T00:00:00" }]),
  ).toBeUndefined();
  expect(
    barcelonaSale(game, [
      {
        ...post,
        content: { rendered: post.content.rendered.split("<table>")[0] },
      },
    ]).tickets,
  ).toBeNull();
});
test("Emelec requiere un enlace oficial con el rival y la fecha en la misma ficha", () => {
  const home = {
    ...game,
    home: "Emelec",
    away: "Barcelona SC",
    stadium: clubs[1],
  };
  const card =
    '<div class="card">Emelec vs Barcelona SC 13/09/2026 <a href="/comprar-boletos/123">Comprar</a></div>';
  expect(emelecSale(home, card).url).toBe(
    "https://app.emelec.com.ec/comprar-boletos/123",
  );
  for (const html of [
    "No existe un Evento Activo",
    card.replace("13/09", "14/09"),
    card.replace("Barcelona SC", "Macará"),
    card.replace("/comprar", "https://otro.test/comprar"),
    card.replace("Comprar", "Agotado"),
  ])
    expect(emelecSale(home, html)).toBeUndefined();
});
test("seguir al visitante también avisa, sin duplicar el clásico ni anunciar un concierto en el estadio", () => {
  expect(followsMatch(event, ["equipo-emelec"])).toBe(true);
  const saved = clubs.map((c) => c.key).concat(event.slug);
  expect(changes([event], {}, saved, false)).toHaveLength(1);
  expect(changes([event], {}, ["equipo-guayaquil-city"], false)).toEqual([]);
  expect(
    changes([{ ...event, slug: "ts-concierto-emelec" }], {}, saved, false),
  ).toEqual([]);
  const old = snapshot([event]);
  expect(changes([event], old, saved, false)).toEqual([]);
  const update = (patch) =>
    changes([{ ...event, ...patch }], old, saved, false)[0];
  expect(update({ start_at: "2026-09-13T19:30:00" }).body).toContain("19:30");
  expect(update({ sale_status: "postponed" }).body).not.toContain("18:00");
  expect(update({ sale_status: "available" }).title).toBe("Venta anunciada");
});

test("el marcado del partido conserva los equipos y no promete disponibilidad ni venta tras la hora de inicio", () => {
  const row = fixtureRow(game, now, barcelonaSale(game, [post]));
  const schema = eventSchema(row, now);
  expect(schema).toMatchObject({
    "@type": "SportsEvent",
    homeTeam: { name: "Barcelona SC" },
    awayTeam: { name: "Emelec" },
    startDate: "2026-09-13T18:00:00-05:00",
  });
  expect(schema.offers[0].availability).toBeUndefined();
  expect(eventSchema(row, row.start_at).offers).toBeUndefined();
});
