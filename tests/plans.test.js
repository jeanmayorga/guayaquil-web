import { test, expect } from "bun:test";
import { load } from "cheerio";
import { batches } from "../src/scripts/scrap-ticketshow-events";
import { buenPlanPrices, omtPrices } from "../src/scripts/partners";
import { readTickets } from "../src/lib/ticketshow";
import {
  venue,
  prices,
  priceLabel,
  classify,
  matches,
  defaults,
} from "../src/app/events/discover";
import {
  normalizeTicket,
  sessions,
  forPeriod,
} from "../src/app/events/sessions";
import { visibleUntil } from "../src/app/events/calendar";
import { changes, snapshot } from "../src/lib/alert-changes";
import { validEndpoint } from "../src/scripts/alerts";
import { invitation } from "../src/app/events/invite";
const first = "2026-12-14T16:00:00",
  last = "2026-12-15T18:00:00";
const event = {
  slug: "m2g-belen",
  name: "Bienvenidos a Belén",
  start_at: first,
  end_at: last,
  location_name: "Teatro Sánchez Aguilar, Guayaquil",
  tickets: ["Preventa_" + last, "General_" + first, "General_" + last].map(
    (name) => normalizeTicket({ name, price: 10 }),
  ),
};

test("un detalle lento y otro fallido no bloquean las otras 12 fichas", async () => {
  const pending = [],
    calls = [];
  const rows = await batches(
    Array.from({ length: 13 }, (_, i) => i),
    String,
    async (n) => {
      calls.push(n);
      if (n === 0) await Bun.sleep(30);
      if (n === 1) throw Error("simulado");
      return n;
    },
    pending,
    AbortSignal.timeout(1000),
  );
  expect(rows.length).toBe(12);
  expect(new Set(rows).size).toBe(12);
  expect(calls.filter((n) => n === 1).length).toBe(2);
  expect(pending).toEqual(["1"]);
});
test("no acepta un palco dudoso ni una tarifa condicionada como mínimo", () => {
  const tickets = readTickets(
    [
      { nombre: "Palco", precio: 1 },
      { nombre: "Grada", precio: 33 },
    ],
    "LOCALIDAD\nGrada\n$33 - $30 + IVA\nNO NUMERADO",
  );
  expect(prices({ tickets })).toEqual([33]);
  expect(matches({ ...event, tickets }, { ...defaults, precio: "20" })).toBe(
    false,
  );
  const promo = normalizeTicket({ title: "PROMO 2X20$", price: 10 });
  const member = normalizeTicket({ name: "Estudiantes", price: 5 });
  expect(priceLabel({ tickets: [promo, member, { price: 15 }] })).toBe("$15");
});
test("lee localidades, IVA y el aviso de agotado de la misma fila", () => {
  const tickets = buenPlanPrices(
    load(
      "<div><div>VIP- Localidad por aforo.$35,00+ $5,25 IVA</div><div>Tribuna- Localidad por aforo.$65,00+ $9,75 IVA</div><div><b>Agotado</b>Palco- Localidad por aforo.$85,00+ $12,75 IVA</div></div>",
    ),
  );
  expect(tickets[2]).toMatchObject({ name: "Palco", soldOut: true, price: 85 });
  expect(priceLabel({ tickets }, "mayor")).toBe("Tribuna · $65 + cargos");
  expect(
    omtPrices("General $60 VIP $85 Golden $120 Box $150").map((t) => t.price),
  ).toEqual([60, 85, 120, 150]);
  expect(
    omtPrices(
      "Congress Pass · Precio por persona $ 150.00 + impuestos y gastos de gestión",
    )[0].charges,
  ).toContain("impuestos");
});
test("horarios ordenados, sin códigos de fuente y filtrados por hora local", () => {
  expect(sessions(event)).toEqual([first, last]);
  expect(event.tickets[0].name).toBe("Preventa");
  expect(forPeriod(event, "2026-12-14T16:01:00", null, "tarde")).toBeNull();
  expect(
    forPeriod(event, "2026-12-15T00:00:00", null, "noche").tickets.length,
  ).toBe(2);
  expect(visibleUntil({ ...event, end_at: first })).toBe("2026-12-14T23:59:59");
});
test("búsqueda sin espacios ni tildes y nombres equivalentes de recintos", () => {
  expect(
    matches(
      { ...event, name: "Rels B" },
      { ...defaults, q: "relsb", zona: "Samborondon" },
    ),
  ).toBe(true);
  expect(matches(event, { ...defaults, q: "Samborondon" })).toBe(true);
  expect(classify("Sorteo de la lotería de Navidad")).not.toContain("familias");
  expect(
    venue({
      ...event,
      location_name: "Teatro Centro de Arte Guayaquil, Guayaquil",
    }),
  ).toBe("Teatro Centro de Arte");
  expect(
    venue({ ...event, location_name: "Auditorio CC. Alhambra, Samborondón" }),
  ).toBe(venue({ ...event, location_name: "Alhambra, Samborondón" }));
});
test("el archivo ICS conserva la función, escapa texto, pliega UTF-8 y no inventa la hora de fin", () => {
  const { ics, google } = invitation(
    { ...event, name: "Belén,\n" + "ñ".repeat(80) },
    last,
  );
  expect(ics).toContain("DTSTART:20261215T230000Z");
  expect(ics).not.toContain("DTEND");
  expect(ics).toContain("Belén\\,\\n");
  expect(
    Math.max(...ics.split("\r\n").map((line) => Buffer.byteLength(line))),
  ).toBeLessThanOrEqual(75);
  expect(new URL(google).searchParams.get("dates")).toStartWith(
    "20261215T230000Z/",
  );
  expect(invitation({ ...event, tickets: null }, first).ics).toContain(
    "DTEND:20261215T230000Z",
  );
});
test("avisos solo por cambios, con preferencias independientes", () => {
  const old = snapshot([event]);
  expect(changes([event], old, [event.slug], true)).toEqual([]);
  const moved = { ...event, start_at: last };
  expect(changes([moved], old, [], false)).toEqual([]);
  expect(changes([moved], old, [event.slug], false)[0].title).toContain(
    "fecha",
  );
  const concert = {
    ...event,
    slug: "ts-rels-b",
    name: "Rels B",
    tickets: null,
  };
  expect(changes([concert], old, [], true)[0].title).toBe("Nuevo concierto");
  expect(changes([concert], old, [], false)).toEqual([]);
  expect(
    changes(
      [event],
      snapshot([{ ...event, tickets: event.tickets.slice(1) }]),
      [],
      true,
    )[0].title,
  ).toContain("preventa");
  expect(validEndpoint("https://fcm.googleapis.com/fcm/send/test")).toBe(true);
  expect(validEndpoint("https://otra.example/subscription")).toBe(false);
});

test("la clasificación editorial excluye una obra para mayores de 16 años", () => {
  expect(
    classify("Un cuento de Navidad", "m2g-uncuentodenavidad11dic"),
  ).toEqual(["teatro"]);
});
