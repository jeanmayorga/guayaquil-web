import { expect, test } from "bun:test";
import { load } from "cheerio";
import config from "../next.config.mjs";
import { eventSchema, organizerName } from "../src/app/events/event-seo";
import { saleStart, withOrganizer } from "../src/lib/event-source";
import { ticketplusDetail } from "../src/scripts/partners";

const now = "2026-12-01T11:00:00";
const general = { name: "General", price: 25 };
const event = {
  name: "Homenaje a Guns N’ Roses",
  slug: "m2g-homenajeagunsnrosesgye",
  location_name: "Las Peñas, Casa Cino Fabiani, Guayaquil",
  information:
    "Organiza Casa Cino Fabiani\nNo se permite el ingreso de bebidas.",
  description: null,
  start_at: "2026-12-18T19:00:00",
  end_at: "2026-12-18T22:00:00",
  sale_status: "available",
  url: "https://www.meet2go.com/ev/homenajeagunsnrosesgye",
  tickets: [general],
};

test("el crédito del homenaje es para el grupo que toca y no para el original", () => {
  const ld = eventSchema(event, now);
  expect(ld.performer).toEqual([
    { "@type": "PerformingGroup", name: "Caprice" },
  ]);
  expect(ld.organizer).toEqual({
    "@type": "Organization",
    name: "Casa Cino Fabiani",
    url: "https://www.meet2go.com/organizer/casacinofabiani",
  });
  expect(ld.offers[0].url).toBe(event.url);
  expect(ld.description).toContain("18 de diciembre de 2026");
  expect(ld.location.name).toBe("Casa Cino Fabiani");
  expect(ld.offers[0].validFrom).toBeUndefined();
  const other = eventSchema(
    { ...event, slug: "ts-otro", information: null },
    now,
  );
  expect(other.organizer).toBeUndefined();
  expect(other.performer).toBeUndefined();
});

test("usa la página acreditada de cada organizador, también si es una persona", () => {
  for (const [slug, name, type, url] of [
    [
      "ts-rels-b-guayaquil-2027",
      "OUTPUT S.A.",
      "Organization",
      "https://www.output.ec/",
    ],
    [
      "exito-el-cascanueses-y-el-rey-de-los-ratones-guayaquil",
      "Alex Gonzales",
      "Person",
      "https://ticketexito.com/companies/alex-gonzales",
    ],
    [
      "m2g-mercevillegasecuador",
      "Erika Chacón",
      "Person",
      "https://www.meet2go.com/organizer/mercevillegasecuador",
    ],
  ]) {
    const ld = eventSchema({ ...event, slug, organizer: name }, now);
    expect(ld.organizer).toEqual({ "@type": type, name, url });
  }
});

test("sin URL comprobada conserva el crédito visible y omite organizer del JSON-LD", () => {
  for (const row of [
    { ...event, organizer: "Otra productora" },
    { ...event, information: "Organiza Otra productora\nIngreso libre" },
    { ...event, slug: "org-otra-ficha", organizer: "Casa Cino Fabiani" },
    {
      ...event,
      slug: "ts-katseye-el-gran-concierto-en-guayaquil-2027",
      organizer: "Persona",
    },
  ]) {
    expect(organizerName(row)).toBe(row.organizer ?? "Otra productora");
    const ld = JSON.parse(JSON.stringify(eventSchema(row, now)));
    expect(ld).not.toHaveProperty("organizer");
    expect(ld.offers[0].url).toBe(event.url);
  }
});

test("los créditos municipales y deportivos mantienen su dominio con o sin nombre importado", () => {
  for (const [slug, name, source, url] of [
    [
      "municipio-arbol-38-2026",
      "Municipio de Guayaquil",
      "https://guayaquil.gob.ec/agenda/",
      "https://guayaquil.gob.ec/",
    ],
    [
      "running-last-of-the-year-2026",
      "Running Coast",
      "https://runningecuador.com/",
      "https://runningcoastec.com/",
    ],
  ]) {
    for (const organizer of [null, name]) {
      const row = { ...event, slug, organizer, information: null, url: source };
      expect(eventSchema(row, now).organizer).toEqual({
        "@type": "Organization",
        name,
        url,
      });
    }
  }
});

test("fechas publicadas por localidad, sin deducirlas a partir del rastreo", () => {
  const sale = saleStart("2026-12-08T12:00:00", true);
  expect(sale).toBe("2026-12-08T12:00:00-05:00");
  expect(saleStart("2026-12-08T12:00:00")).toBeUndefined();
  expect(saleStart("2026-02-31T12:00:00", true)).toBeUndefined();
  const ld = eventSchema(
    {
      ...event,
      tickets: [
        { ...general, validFrom: sale },
        { ...general, price: 0, validFrom: "2030-05-06T12:00:00Z" },
        { ...general, price: null },
        { ...general, price: -10 },
        { ...general, restricted: true },
        { ...general, session: "2026-10-01T08:00:00" },
      ],
    },
    now,
  );
  expect(ld.offers).toHaveLength(2);
  expect(ld.offers[0].validFrom).toBe(sale);
  expect(ld.offers[0].availability).toBeUndefined();
  expect(ld.offers[1].validFrom).toBeUndefined();
  expect(ld.offers[1].price).toBe(0);
});

test("reprogramados conservan la fecha original sin ofrecer entradas", () => {
  const postponed = eventSchema({ ...event, sale_status: "postponed" }, now);
  expect(postponed.startDate).toBe(event.start_at + "-05:00");
  expect(postponed.eventStatus).toEndWith("/EventPostponed");
  expect(postponed.offers).toBeUndefined();
  expect(eventSchema(event, "2027-01-01T00:00:00").offers).toBeUndefined();
  expect(
    eventSchema({ ...event, sale_status: "exchange" }, now).offers,
  ).toBeUndefined();
  expect(
    eventSchema({ ...event, sale_status: "sold_out" }, now).offers[0]
      .availability,
  ).toEndWith("/SoldOut");
});

test("la fuente identifica al organizador y señala cuándo se abre la venta", () => {
  const data = {
    name: "Función",
    startDate: "2026-12-16T18:00-05:00",
    image: "https://example.org/1.jpg",
    location: { address: { addressLocality: "Guayaquil" } },
    organizer: { name: "Productora del Puerto" },
    offers: { lowPrice: 30, validFrom: "2026-10-31T14:50-05:00" },
  };
  const $ = load(
    '<h2>Teatro, Guayaquil</h2><script type="application/ld+json">' +
      JSON.stringify(data) +
      "</script>",
  );
  const row = ticketplusDetail(
    "exito",
    "https://ticketexito.com/events/funcion",
    $,
  );
  expect(row.information).toBe("Organiza Productora del Puerto");
  expect(row.tickets[0].validFrom).toBe(data.offers.validFrom);
  expect(withOrganizer("Ingreso a las 18h00", "EVENTO")).toBe(
    "Ingreso a las 18h00",
  );
  expect(withOrganizer(null, "<script>")).toBeNull();
  expect(withOrganizer(null, "persona@example.org")).toBeNull();
});

test("los enlaces anteriores tienen sustitutos concretos", async () => {
  const rules = await config.redirects();
  for (const [source, destination] of [
    [
      "/eventos/november-fest",
      "/events/ts-november-fest-santana-garden-guayaquil-2026",
    ],
    [
      "/eventos/la-reina-del-flow-daule",
      "/events/ts-la-reina-del-flow-daule-2026",
    ],
    ["/favicon.ico", "/icon.svg"],
  ])
    expect(rules).toContainEqual({ source, destination, permanent: true });
});
