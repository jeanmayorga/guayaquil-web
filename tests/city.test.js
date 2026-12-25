import { expect, test } from "bun:test";
import {
  matchesIdea,
  directory,
  isOpen,
  eventIdeas,
} from "../src/lib/city/catalog";
import { actions, businessInput, planSchema } from "../src/lib/city/input";
import { suggest, routeUrl } from "../src/lib/city/route";
import { readShows, cartelera, movieIdeas } from "../src/lib/city/cinema";
import { weekendDigest, changes } from "../src/lib/alert-changes";
const now = "2026-12-12T10:00:00";
const event = {
  slug: "m2g-dapawnenvivogye",
  name: "Da Pawn",
  start_at: "2026-12-12T20:00:00",
  location_name: "Teatro Fedenador",
  tickets: [{ price: 12 }, { price: 3, soldOut: true }],
};
test("busca en la guía sin tildes y diferencia entrada libre y precio pendiente", () => {
  const ideas = directory();
  expect(
    ideas
      .filter((i) => matchesIdea(i, "", "calle panama", now))
      .some((i) => i.name === "Calle Panamá"),
  ).toBeTrue();
  expect(
    ideas
      .filter((i) => matchesIdea(i, "gratis", "", now))
      .every((i) => i.price === 0),
  ).toBeTrue();
  const rows = eventIdeas([event, { ...event, sale_status: "sold_out" }], now);
  expect(rows.length).toBe(1);
  expect(matchesIdea(rows[0], "economico", "", now)).toBeFalse();
  expect(matchesIdea(rows[0], "noche", "", now)).toBeTrue();
});
test("respeta el horario local, cierres y cruces de medianoche", () => {
  const hours = ["", "", "", "", "", "", "10:00-13:00,21:00-02:00"];
  expect(isOpen(hours, now)).toBeTrue();
  expect(isOpen(hours, "2026-12-12T13:00:00")).toBeFalse();
  expect(isOpen(hours, "2026-12-13T01:59:00")).toBeTrue();
  expect(isOpen(hours, "2026-12-13T02:00:00")).toBeFalse();
});
test("el plan sugerido respeta presupuesto, día, hora y el recorrido", () => {
  const ideas = [...eventIdeas([event], now), ...directory()];
  for (const budget of [0, 10, 20, 40, 300]) {
    const plan = { people: 2, budget, date: "2026-12-12", stops: [] };
    const stops = suggest(ideas, plan, "pareja", now);
    expect(planSchema.safeParse({ ...plan, stops }).success).toBeTrue();
    const items = stops.map((s) => ideas.find((i) => i.id === s.id));
    expect(
      items.reduce((total, i) => total + i.price * 2, 0),
    ).toBeLessThanOrEqual(budget);
    expect(stops.every((s) => s.at > "10:00" && s.at < "24:00")).toBeTrue();
    expect(new URL(routeUrl(items)).searchParams.get("destination")).toContain(
      items.at(-1).address,
    );
  }
});
test("no acepta acciones privadas de verificación, enlaces inseguros ni votos fuera de rango", () => {
  for (const input of [
    { action: "confirmed", email: "test@example.invalid" },
    { action: "vote", id: crypto.randomUUID(), choice: 10 },
    { action: "desk", team: true },
  ])
    expect(actions.safeParse(input).success).toBeFalse();
  const local = {
    name: "Mi Café",
    kind: "Cafetería",
    zone: "Sur",
    address: "Calle 4",
    info: "Café y postres",
    price: 5,
    phone: "",
    menu: "https://example.org",
    photo: "",
    promo: "",
    until: "",
    hours: Array(7).fill("10:00-18:00"),
  };
  expect(businessInput.safeParse(local).success).toBeTrue();
  for (const v of [
    { menu: "javascript:void(0)" },
    { hours: Array(7).fill("25:00-15:00") },
    { promo: "Happy hour" },
  ])
    expect(businessInput.safeParse({ ...local, ...v }).success).toBeFalse();
});
test("cine separa complejos y descarta fechas anteriores, ventas cerradas y sesiones repetidas", () => {
  const session = { cinemaId: "751", showtime: "2026-12-12T12:00:00" };
  const sessions = [
    session,
    session,
    { ...session, cinemaId: "53" },
    { ...session, showtime: "2026-12-11T14:00:00" },
    { ...session, seatsAvailable: 0, showtime: "2026-12-12T13:00:00" },
  ];
  expect(
    readShows(
      [
        {
          title: "Película",
          todaySessions: [{ name: "2D", theaterTypes: [{ sessions }] }],
        },
      ],
      "Mall Del Sol",
      "2026-12-12",
    ),
  ).toHaveLength(1);
});
test("resumen de jueves una vez y seguimiento de artistas, recinto y organizador", () => {
  const thursday = "2026-12-10T13:00:00";
  expect(weekendDigest([event], thursday)?.body).toContain("Da Pawn");
  expect(weekendDigest([event], thursday, "2026-12-10")).toBeUndefined();
  expect(weekendDigest([event], now)).toBeUndefined();
  for (const slug of ["da-pawn", "teatro-fedenador", "teatro-uno"])
    expect(
      changes(
        [{ ...event, organizer: "Teatro Uno" }],
        {},
        ["seguir-" + slug],
        false,
      ),
    ).toHaveLength(1);
});
test("la cocina, el horario inicial y el punto de cada recinto se validan", () => {
  const ideas = directory();
  const food = ideas.filter((i) => matchesIdea(i, "comer", "Mexicana", now));
  expect(food.length).toBeGreaterThan(0);
  expect(food.every((i) => i.cuisine === "Mexicana")).toBeTrue();
  const plan = { date: "2026-12-12", people: 2, budget: 30, stops: [] };
  const picks = suggest(ideas, plan, "", now, "16:30");
  expect(picks.length).toBeGreaterThan(0);
  expect(picks.every((i) => i.at >= "16:30")).toBeTrue();
  expect(suggest(ideas, { ...plan, people: 0 }, "", now)).toEqual([]);
  const pin = {
    action: "pin",
    target: "teatro",
    reason: "Confirmado en sitio",
    details: { sector: "Centro", point: [-2.1, -79.9] },
  };
  expect(actions.safeParse(pin).success).toBeTrue();
  expect(
    actions.safeParse({
      ...pin,
      details: { ...pin.details, point: [-79.9, -2.1] },
    }).success,
  ).toBeFalse();
});

test("reconoce sedes y cruces verificados sin adivinar otros puntos", () => {
  const rows = [
    ["Av. Abdón Calderón y Cacique Tomalá, Guasmo, Guayaquil", "Guasmo"],
    ["Av. Loja y Malecón, Guayaquil", "Centro"],
    ["Teatro Centro Cívico “Eloy Alfaro”, Guayaquil", "Parque Forestal"],
    ["Centro Cultural Olmedo, Guayaquil", "Centro"],
    ["Sociedad Anónima, Samborondón", "Samborondón"],
    ["Calle 38 y la G, Guayaquil", "Suburbio"],
    ["Calle 38 y la H, Guayaquil", undefined],
  ];
  for (const [location_name, sector] of rows) {
    const [row] = eventIdeas(
      [{ ...event, slug: "municipio-evento", location_name }],
      now,
    );
    if (sector) {
      expect(row.zone).toBe(sector);
      expect(row.point).toHaveLength(2);
    } else expect(row.point).toBeUndefined();
  }
});

test("abrir un título desde Descubrir muestra todas sus salas y solo ese título", () => {
  const shows = [
    {
      title: "Mi película",
      cinema: "San Marino",
      format: "2D ESP",
      time: "2026-12-12T11:30:00",
    },
    {
      title: "Mi película",
      cinema: "Mall Del Sol",
      format: "2D ESP",
      time: "2026-12-12T13:30:00",
    },
    {
      title: "Mi película",
      cinema: "Mall Del Sol",
      format: "2D SUB",
      time: "2026-12-12T16:30:00",
    },
    {
      title: "Mi película 2",
      cinema: "City Mall",
      format: "2D ESP",
      time: "2026-12-12T17:00:00",
    },
  ];
  const film = movieIdeas(shows, now)[0];
  const params = new URL(film.href, "https://example.org").searchParams;
  expect(params.has("sala")).toBeFalse();
  const results = cartelera(shows, now, Object.fromEntries(params));
  expect([...results.keys()]).toEqual(["Mi película"]);
  expect([...results.get(film.name).keys()]).toEqual([
    "San Marino · 2D ESP",
    "Mall Del Sol · 2D ESP",
    "Mall Del Sol · 2D SUB",
  ]);
  expect([
    ...cartelera(shows, now, {
      sala: "Mall Del Sol",
      q: "pelicula",
      desde: "15:00",
    })
      .get(film.name)
      .keys(),
  ]).toEqual(["Mall Del Sol · 2D SUB"]);
});
