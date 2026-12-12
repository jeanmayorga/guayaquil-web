import { test, expect } from "bun:test";
import {
  cartelera,
  keepDailyPrices,
  readShows,
  show,
  showKey,
  formatName,
  movieIdeas,
  theatres,
} from "../src/lib/city/cinema";
import {
  bookingUrl,
  posterUrl,
  ticketStores,
} from "../src/lib/city/cinema-links";
import {
  generalPrice,
  specialPrice,
  fillPrices,
} from "../src/scripts/cinema-prices";

const group = "a".repeat(32);
const tariff = { cinemaId: "2500", sessionId: "3", group, areas: ["01"] };
const session = {
  cinemaId: "2500",
  sessionId: "3",
  priceGroupCode: group,
  areaCategoryCodes: ["01"],
  showtime: "2026-12-12T10:50:00",
};
const film = {
  title: "La película",
  externalId: "HO00001725",
  duration: 7800000,
  genre: "ANIMADA",
  ageRestriction: { age: 0 },
  trailerUrl: "https://www.youtube.com/embed/6HRWxu2VHvA?si=123",
  synopsis: "Viaje ".repeat(90),
  todaySessions: [
    {
      name: "2D ESP",
      theaterTypes: [{ name: "SALA NORMAL", sessions: [session] }],
    },
  ],
};
const day = "2026-12-12",
  now = day + "T09:00:00";
const [candidate] = readShows([film], "City Mall", day);
const ticket = {
  name: "2D VERMOUTH",
  prices: { NORMAL: { symbol: "$", netPrice: 3.75 } },
  additionalInfo: { ticketTypeCode: "0958" },
  attributes: { externalId: group + "-01-0958", showInMenu: true },
  outOfService: false,
  outOfStock: false,
  available: true,
  ticketsQuantity: 1,
  areaCategoryCode: "01",
};
const menu = (...products) => ({
  areas: [{ areaCategoryCode: "01", seatsAvailable: 43, products }],
});

test("los datos opcionales no descartan funciones válidas ni permiten enlaces externos arbitrarios", () => {
  expect(candidate).toMatchObject({
    filmId: film.externalId,
    minutes: 130,
    age: 0,
    trailerId: "6HRWxu2VHvA",
    tariff,
  });
  expect(candidate.synopsis.length).toBeLessThanOrEqual(250);
  const [legacy] = readShows(
    [
      {
        ...film,
        externalId: "../falso",
        duration: null,
        ageRestriction: null,
        trailerUrl: "https://otro.test/embed/6HRWxu2VHvA",
      },
    ],
    "City Mall",
    day,
  );
  expect(legacy.filmId).toBeUndefined();
  expect(legacy.trailerId).toBeUndefined();
  expect(legacy.minutes).toBeUndefined();
  expect(posterUrl("../falso")).toBeUndefined();
  expect(new URL(bookingUrl(legacy)).pathname).toBe("/");
  expect(show.safeParse(candidate).success).toBeFalse();
  const { tariff: privateInfo, ...publicShow } = candidate;
  expect(privateInfo).toBeDefined();
  expect(show.safeParse(publicShow).success).toBeTrue();
  for (const change of [
    { priceCents: 1.5 },
    { priceCents: -3 },
    { filmId: "//otro" },
    { trailerId: "https://otro.test/" },
  ])
    expect(show.safeParse({ ...publicShow, ...change }).success).toBeFalse();
});
test("la compra abre el mismo título y el complejo seleccionado, sin estado de sesión", () => {
  expect(Object.keys(ticketStores).sort()).toEqual(
    Object.keys(theatres).sort(),
  );
  expect(new Set(Object.values(ticketStores)).size).toBe(
    Object.keys(theatres).length,
  );
  const link = new URL(bookingUrl(candidate));
  expect(link.origin + link.pathname).toBe(
    "https://www.multicines.com.ec/movie/la-pelicula/HO00001725",
  );
  expect(Object.fromEntries(link.searchParams)).toEqual({
    cityId: "12",
    storeId: "3569",
    modality: "All",
  });
  expect(
    new URL(
      bookingUrl({ ...candidate, cinema: "Village Plaza" }),
    ).searchParams.get("storeId"),
  ).toBe("3570");
});
test("los convenios y descuentos no cuentan como precio general ni se cruzan tarifas de otras zonas", () => {
  const cheap = {
    ...ticket,
    prices: { NORMAL: { symbol: "$", netPrice: 2.99 } },
  };
  const excluded = [
    { ...cheap, additionalInfo: { alliance_code: "BANCO" } },
    { ...cheap, name: "2D DISC-3RA EDAD" },
    { ...cheap, name: "4D PRECIO ESPECIAL" },
    { ...cheap, outOfService: true },
    { ...cheap, outOfStock: true },
    { ...cheap, ticketsQuantity: 2 },
    { ...cheap, available: false },
    { ...cheap, areaCategoryCode: "02" },
  ];
  expect(generalPrice(menu(...excluded), tariff)).toBeUndefined();
  expect(generalPrice(menu(...excluded, ticket), tariff)).toBe(375);
  expect(
    generalPrice(menu(ticket), { ...tariff, group: "b".repeat(32) }),
  ).toBeUndefined();
  expect(
    generalPrice(menu(ticket), { ...tariff, areas: ["02"] }),
  ).toBeUndefined();
  expect(generalPrice(null, tariff)).toBeUndefined();
});
test("el recolector consulta una vez por tarifa, respeta horarios y mantiene las funciones sin precio", async () => {
  const shows = [
    { ...candidate },
    { ...candidate, title: "Otra", time: day + "T11:30:00" },
    { ...candidate, time: day + "T08:00:00" },
    { ...candidate, tariff: { ...tariff, areas: ["02"] } },
    {
      ...candidate,
      cinema: "San Marino",
      tariff: { ...tariff, cinemaId: "53" },
    },
  ];
  let n = 0;
  await fillPrices(shows, now, async (s) => {
    n++;
    return s.cinema === "City Mall" ? menu(ticket) : undefined;
  });
  expect(n).toBe(3);
  expect(shows.map((s) => s.priceCents)).toEqual([
    375,
    375,
    undefined,
    undefined,
    undefined,
  ]);
  const ideas = movieIdeas(shows, now);
  expect(ideas[0]).toMatchObject({
    id: showKey(candidate),
    price: 3.75,
    estimate: true,
    photo: posterUrl(film.externalId),
  });
  expect(ideas.at(-1).price).toBeNull();
  expect(
    formatName({
      ...candidate,
      format: "2D SUB",
      room: "PANTALLA GIGANTE MCX",
    }),
  ).toBe("2D · Subtitulada · MCX");
});

test("la búsqueda admite palabras separadas y conserva el cine y el horario al abrir una ficha filtrada", () => {
  const title = "SPIDERMAN UN NUEVO DIA EXTENDIDA";
  const rows = [
    { ...candidate, title },
    { ...candidate, title, cinema: "Village Plaza", time: day + "T16:00:00" },
    { ...candidate, title, time: day + "T18:00:00" },
  ];
  expect([...cartelera(rows, now, { q: "Spider-Man día" }).keys()]).toEqual([
    title,
  ]);
  const matches = cartelera(rows, now, {
    pelicula: title,
    sala: "City Mall",
    desde: "15:00",
  });
  expect([...matches.get(title).values()].flat()).toEqual([rows[2]]);
});

test("solo recupera el precio anterior de una función idéntica sin reponer horas retiradas", () => {
  const fresh = [
    candidate,
    { ...candidate, priceCents: 420 },
    { ...candidate, cinema: "San Marino" },
    { ...candidate, room: "SALA VIP" },
    { ...candidate, time: "2026-12-13T10:50:00" },
    { ...candidate, format: "2D SUB" },
  ];
  const previous = [
    { ...candidate, priceCents: 375 },
    { ...candidate, time: "2026-12-12T22:15:00", priceCents: 790 },
  ];
  expect(keepDailyPrices(fresh, previous).map((s) => s.priceCents)).toEqual([
    375,
    420,
    undefined,
    undefined,
    undefined,
    undefined,
  ]);
});

test("separa el precio especial 4D de la tarifa general y de los convenios", () => {
  const special = {
    ...ticket,
    name: "4D PRECIO ESPECIAL",
    prices: { NORMAL: { symbol: "$", netPrice: 9.9 } },
  };
  expect(generalPrice(menu(special), tariff)).toBeUndefined();
  expect(specialPrice(menu(special), tariff)).toBe(990);
  expect(
    specialPrice(
      menu({ ...special, additionalInfo: { alliance_code: "BANCO" } }),
      tariff,
    ),
  ).toBeUndefined();
});
