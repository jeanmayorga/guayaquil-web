import { test, expect } from "bun:test";
import { superShows, combineShows } from "../src/lib/city/supercines";
import { coverage } from "../src/lib/city/coverage";
import { bookingUrl } from "../src/lib/city/cinema-links";
import { directory } from "../src/lib/city/catalog";
import { deals } from "../src/lib/city/dining";
import { readPlan, combinations, nearNow, shift } from "../src/lib/city/today";
import { sectors } from "../src/lib/city/locations";
const day = "2026-12-12",
  now = day + "T11:00:00";
const slot = {
  SessionId: 567,
  Time: "12:00",
  AvailableShowtime: true,
  AvailableSold: true,
};
const format = {
  MovieId: "HO00001234",
  Format: "2D",
  Language: "Doblada",
  Category: "standard",
  Schedules: [
    slot,
    { ...slot, SessionId: 568, AvailableSold: false },
    { ...slot, SessionId: 569, Time: "25:00" },
  ],
};
const movie = {
  Id: "Abcdefg12345",
  Title: "La película ",
  CinemaId: 213,
  DateRequest: day,
  Image: "https://falso.local/b.jpg",
  Tecnologies: [{ ...format, Category: "vip" }, format],
};
test("Supercines conserva la sesión y el formato vendible sin duplicar butacas ni aceptar datos ajenos", () => {
  const data = {
    ResponseType: "Data",
    Content: [movie, { ...movie, Id: "../invalido" }],
  };
  const list = superShows(data, 213, day);
  expect(list).toHaveLength(1);
  expect(list[0].poster).toBeUndefined();
  expect(list[0].priceCents).toBeUndefined();
  expect(bookingUrl(list[0])).toBe(
    "https://www.supercines.com/comprar-entradas/2026-12-12/213/HO00001234/567/standard/Abcdefg12345",
  );
  expect(superShows(data, 212, day)).toEqual([]);
  expect(superShows(data, 213, "2026-12-13")).toEqual([]);
  const base = {
    time: day + "T13:00:00",
    title: "LA PELICULA",
    cinema: "San Marino",
    priceCents: 540,
    previousPrice: true,
  };
  const all = combineShows(
    [base, ...[{ ...base, time: "2026-12-11T22:00:00" }]],
    list,
    day,
  );
  expect(all.map((i) => i.title)).toEqual(["LA PELICULA", "LA PELICULA"]);
  const health = coverage(all, now);
  expect(
    health.sources.find((s) => s.cinema === "San Marino").prices.previous,
  ).toBe(1);
  expect(health.sources.find((s) => s.cinema.includes("Ceibos")).prices).toBe(
    "login",
  );
  expect(combineShows([base], list, "2026-12-13")).toBeEmpty();
});
const point = sectors["San Marino"];
const params = readPlan(
  "Somos dos, tenemos $30 y queremos cenar y ver una película después de las 7 cerca de San Marino.",
);
const cinema = {
  name: "Estreno",
  id: "uno",
  point,
  start: day + "T20:20:00",
  price: 7.5,
  duration: 110,
};
const restaurant = {
  id: "comida",
  name: "Restaurante",
  point,
  kind: "Restaurante",
  price: 6.99,
  hours: Array(7).fill("12:00-21:00"),
};
test("interpreta hora, grupo, presupuesto y sector sin compartir ubicación", () => {
  expect(params).toMatchObject({
    area: "San Marino",
    people: 2,
    budget: 30,
    from: "19:00",
    order: "before",
  });
  expect(readPlan("con mi novia después de las 7 pm con $40")).toMatchObject({
    people: 2,
    budget: 40,
    from: "19:00",
  });
  expect(
    readPlan(
      "Cine y luego cena para tres personas a las 18:15 con 15,50 dólares por persona",
    ),
  ).toMatchObject({ people: 3, budget: 46.5, from: "18:15", order: "after" });
});
test("presupuesto de grupo, tiempo para cenar, traslado y costos no publicados", () => {
  const run = (m = cinema, r = restaurant, p = params) =>
    combinations([m], [r], p, point, now);
  expect(run()[0]).toMatchObject({
    total: 28.98,
    meal: day + "T19:20:00",
    depart: day + "T19:15:00",
    foodCost: 13.98,
    movieCost: 15,
  });
  expect(run({ ...cinema, price: null })[0]).toMatchObject({
    total: null,
    known: 13.98,
  });
  expect(run({ ...cinema, price: 9 })).toBeEmpty();
  expect(run({ ...cinema, start: day + "T19:45:00" })).toBeEmpty();
  expect(
    run(cinema, { ...restaurant, hours: Array(7).fill("10:00-20:00") }),
  ).toBeEmpty();
  const late = { ...restaurant, hours: Array(7).fill("14:00-02:00") };
  const after = { ...params, order: "after" };
  expect(run({ ...cinema, duration: undefined }, late, after)).toBeEmpty();
  expect(
    run({ ...cinema, start: day + "T22:20:00" }, late, after)[0].meal,
  ).toBe("2026-12-13T00:25:00");
});
test("cercanía excluye cerrados y funciones inalcanzables o a más de dos horas", () => {
  const i = { point, tags: ["cine"], zone: "cine", name: "Película" };
  expect(
    nearNow(
      [1, 20, 40, 121].map((min) => ({ ...i, start: shift(now, min) })),
      point,
      now,
      1,
    )[0].item.start,
  ).toBe(shift(now, 20));
  expect(
    nearNow([{ ...restaurant, tags: ["comer"] }], point, now, 1),
  ).toHaveLength(0);
  expect(
    nearNow([{ ...restaurant, tags: ["comer"] }], point, shift(now, 100), 1),
  ).toHaveLength(1);
});
test("las promociones expiran y respetan los días de aplicación locales", () => {
  expect(deals(directory(), now)).toHaveLength(4);
  expect(deals(directory(), "2026-12-15T13:00:00")).toHaveLength(6);
  expect(deals(directory(), "2027-01-01T00:00:00")).toBeEmpty();
  expect(deals(directory(), "2026-10-10T00:00:00")).toBeEmpty();
});
