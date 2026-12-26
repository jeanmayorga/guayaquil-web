import { expect, test } from "bun:test";
import {
  monigotesStops,
  stopPath,
  stopUrl,
  routeResult,
} from "../src/lib/city/monigotes";
import {
  guideGraph,
  notes,
} from "../src/app/planes/ruta-monigotes-gigantes-2026/guide";
import { nearRoute } from "../src/app/planes/ruta-monigotes-gigantes-2026/route-ideas";
import {
  newYearSeason,
  openNewYearGuide,
  newYearQuery,
  celebrations,
  newYearPath,
} from "../src/lib/city/new-year";
import { calendarInvite } from "../src/app/events/invite";
import { defaults, matches } from "../src/app/events/discover";
import { alternatives } from "../src/app/events/alternatives";
import { domain } from "../src/lib/urls";

test("cada parada tiene una URL propia, coordenadas, referencia y enlace de mapa compatible", () => {
  const paths = monigotesStops.map(stopPath);
  expect(new Set(paths).size).toBe(11);
  const list = guideGraph()["@graph"][1];
  expect(list.numberOfItems).toBe(11);
  for (const [index, stop] of monigotesStops.entries()) {
    expect(paths[index]).toMatch(
      /^\/planes\/ruta-monigotes-gigantes-2026\/[a-z0-9-]+$/,
    );
    expect(stopUrl(stop.id)).toEndWith("?parada=" + stop.id);
    const [crumbs, place] = guideGraph(stop)["@graph"];
    expect(crumbs.itemListElement.at(-1).item).toBe(domain + paths[index]);
    expect(place).toEqual(list.itemListElement[index].item);
    expect(place.address.streetAddress).toBe(stop.address);
    expect(place.geo.latitude).toBe(stop.point[0]);
    expect(notes[stop.id].length).toBeGreaterThan(70);
  }
  expect(routeResult("Cómo llegar al año viejo de Doctor Doom").id).toBe(
    "doom",
  );
  expect(routeResult("dirección del monigote de Roblox").id).toBe("roblox");
});

test("celebraciones de 2026 se retiran en la mañana del 1 y respetan la hora local", () => {
  expect(newYearSeason("2026-12-31T23:59:59")).toBe(true);
  expect(newYearSeason("2027-01-01T02:30:00")).toBe(true);
  expect(newYearSeason("2027-01-01T08:00:00")).toBe(false);
  expect(newYearSeason("2027-12-31T12:00:00")).toBe(false);
  for (const q of [
    "fiesta de año nuevo",
    "31 de diciembre",
    "31/12",
    "cenas de fin de año",
    "midnight glam",
  ])
    expect(newYearQuery(q)).toBe(true);
  expect(newYearQuery("fin de semana")).toBe(false);
  expect(newYearQuery("fin de año 2025")).toBe(false);
  expect(newYearQuery("31 de diciembre de 2027")).toBe(false);
  expect(openNewYearGuide("fiestas de fin de año")).toBe(true);
  expect(openNewYearGuide("En su salsa fin de año")).toBe(false);
  const party = celebrations.find((x) => x.id === "silver-party");
  const { ics, google } = calendarInvite(
    { name: party.title, slug: party.id, location_name: party.venue },
    party.start,
    party.end,
    domain + newYearPath + "#" + party.id,
  );
  expect(ics).toContain("DTSTART:20270101T010000Z");
  expect(ics).toContain("DTEND:20270101T080000Z");
  expect(new URL(google).searchParams.get("dates")).toBe(
    "20270101T010000Z/20270101T080000Z",
  );
});

test("los planes cercanos utilizan distancias y nunca inventan ubicaciones", () => {
  const stop = monigotesStops[0],
    point = stop.point;
  const events = [
    { href: "/eventos/uno", start: "2026-12-30", point },
    { href: "/eventos/dos", start: "2026-12-29", point },
  ];
  const list = nearRoute(
    [
      ...events,
      { href: "/lugares/parque", point },
      { href: "/comer/lejos", kind: "Restaurante", point: [-2.28, -80] },
      { href: "/comer/sin-coordenadas", kind: "Restaurante" },
    ],
    stop,
  );
  expect(list.map((i) => i.href)).toEqual(["/eventos/dos", "/lugares/parque"]);
  expect(list[0].km).toBe(0);
});

const now = "2026-12-25T12:00:00";
const concert = {
  name: "En su Salsa",
  location_name: "Teatro Sánchez Aguilar",
  slug: "salsa",
  start_at: "2026-12-28T19:00:00",
  end_at: "2026-12-28T22:00:00",
  tickets: [{ price: 12 }],
};
test("buscar por lugar y nombre admite palabras en otro orden y mantiene la localidad y precio", () => {
  const f = {
    ...defaults,
    q: "sanchez salsa",
    zona: "Samborondón",
    precio: "20",
  };
  expect(matches(concert, f)).toBe(true);
  expect(matches(concert, { ...f, precio: "gratis" })).toBe(false);
  expect(matches(concert, { ...f, zona: "Guayaquil" })).toBe(false);
  const result = alternatives(
    [
      concert,
      { ...concert, sale_status: "sold_out" },
      { ...concert, sale_status: "postponed" },
    ],
    { ...f, dia: "2026-12-31" },
    now,
  );
  expect(result.options).toHaveLength(1);
  expect(result.options[0].change).toEqual({ tab: "all", dia: "" });
  expect(result.suggested).toEqual([concert]);
});

test("una alternativa de horario conserva el día, también para eventos con varias funciones", () => {
  const e = {
    ...concert,
    tickets: [
      { price: 12, session: "2026-12-27T10:00:00" },
      { price: 12, session: "2026-12-28T20:00:00" },
    ],
  };
  const result = alternatives(
    [e],
    { ...defaults, dia: "2026-12-28", franja: "manana" },
    now,
  );
  expect(result.options[0].change).toEqual({ franja: "" });
  expect(result.suggested[0].start_at).toBe("2026-12-28T20:00:00");
  expect(result.suggested[0].tickets).toHaveLength(1);
});
