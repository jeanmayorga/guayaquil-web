import { describe, expect, test } from "bun:test";
import { load } from "cheerio";
import { safeEvent } from "../src/app/events/sanitize";
import {
  classify,
  defaults,
  matches,
  priceLabel,
  locationOf,
} from "../src/app/events/discover";
import { period } from "../src/app/events/calendar";
import {
  sameShow,
  spanishDate,
  ticketplusDetail,
} from "../src/scripts/partners";
import { requestFor, windows } from "../src/scripts/adsense-report";

const row = {
  name: "Concierto de Navidad",
  location_name: "Teatro Sánchez Aguilar, Guayaquil",
  slug: "ts-concierto",
  start_at: "2026-12-19T20:00:00",
  tickets: null,
};
describe("Descubrimiento y disponibilidad", () => {
  test("incluye el viernes y no retrocede al comienzo de un fin de semana en curso", () => {
    expect(period("weekend", "2026-12-07T11:00:00")).toEqual({
      start: "2026-12-11T00:00:00",
      until: "2026-12-13T23:59:59.999",
    });
    expect(period("weekend", "2026-12-13T11:00:00").start).toBe(
      "2026-12-13T11:00:00",
    );
  });
  test("filtra varios temas y localidades con o sin tildes", () => {
    expect(classify(row.name)).toEqual(["musica", "familias"]);
    expect(locationOf(row)).toBe("Samborondón");
    expect(
      matches(row, {
        ...defaults,
        q: "sanchez",
        categoria: "musica",
        zona: "Samborondón",
      }),
    ).toBe(true);
    expect(matches(row, { ...defaults, categoria: "teatro" })).toBe(false);
  });
  test("un valor no publicado, una localidad agotada o un canje no son entrada libre", () => {
    for (const tickets of [
      null,
      [],
      [{ price: null }],
      [{ price: "" }],
      [{ soldOut: true, price: 0 }],
    ])
      expect(
        matches({ ...row, tickets }, { ...defaults, precio: "gratis" }),
      ).toBe(false);
    expect(
      matches(
        { ...row, tickets: [{ price: 0 }] },
        { ...defaults, precio: "gratis" },
      ),
    ).toBe(true);
    expect(
      matches(
        { ...row, tickets: [{ price: 0 }], sale_status: "exchange" },
        { ...defaults, precio: "gratis" },
      ),
    ).toBe(false);
    expect(
      priceLabel({
        ...row,
        tickets: [
          { price: 15, soldOut: true },
          { price: 20, charges: "+ IVA" },
        ],
      }),
    ).toBe("$20 + cargos");
  });
  test("no deja pasar HTML ejecutable, imágenes de terceros ni enlaces falsos", () => {
    const safe = safeEvent({
      ...row,
      description:
        '<p onclick="bad()">Texto <strong>útil</strong></p><script>bad()</script>',
      url: "https://www.ticketshow.com.ec.fake.test/",
      cover_image: "javascript:bad()",
    });
    expect(safe.description).toBe("<p>Texto <strong>útil</strong></p>");
    expect(safe.url).toBe("");
    expect(safe.cover_image).toBe("");
  });
});
describe("Nuevas fuentes", () => {
  test("usa la hora indicada, descarta fechas inválidas y convierte la zona local", () => {
    expect(
      spanishDate("12 de diciembre de 2026", "Inicio 20:00").getTime(),
    ).toBe(Date.parse("2026-12-13T01:00:00Z"));
    expect(spanishDate("31 de febrero de 2027", "20:00")).toBeNull();
  });
  test("una reprogramación anunciada pesa más que la fecha anterior en JSON-LD", () => {
    const info = {
      name: "Función",
      image: "https://example.com/1",
      location: { address: { addressLocality: "Guayaquil" } },
      startDate: "2027-01-08T01:00:00Z",
      offers: { lowPrice: "24" },
    };
    const doc = load(
      '<script type="application/ld+json">' +
        JSON.stringify(info) +
        "</script><h2>Teatro</h2>El evento será reprogramado",
    );
    const result = ticketplusDetail(
      "smart",
      "https://www.smarticket.ec/events/show",
      doc,
    );
    expect(result.sale_status).toBe("postponed");
    expect(result.tickets).toBeNull();
    expect(result.start_at).toBe("2027-01-07T20:00:00");
  });
  test("elimina el duplicado en otra fuente pero conserva una función adicional", () => {
    expect(
      sameShow(row, { ...row, name: "Concierto de Navidad - Guayaquil 2026" }),
    ).toBe(true);
    expect(sameShow(row, { ...row, start_at: "2026-12-19T21:00:00" })).toBe(
      false,
    );
  });
});
test("el reporte compara dos semanas sin incluir el día de cambio y filtra el sitio", () => {
  const [a, b] = windows("2026-12-11");
  expect([a.start, a.end, b.start, b.end]).toEqual([
    "2026-12-04",
    "2026-12-10",
    "2026-12-12",
    "2026-12-18",
  ]);
  const url = requestFor(a.start, a.end);
  expect(url.searchParams.get("filters")).toBe(
    "OWNED_SITE_DOMAIN_NAME==guayaquil.app",
  );
  expect(url.searchParams.getAll("metrics")).toContain("ESTIMATED_EARNINGS");
});
