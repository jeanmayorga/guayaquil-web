import { test, expect } from "bun:test";
import {
  destinations,
  isFree,
  practicalRows,
  suggestions,
} from "../src/app/events/[slug]/details";
import { safeCover } from "../src/app/events/sanitize";
import { organizerFor } from "../src/app/events/event-seo";

const now = "2026-12-12T13:00:00";
const playita = {
  id: 1,
  slug: "municipio-arbol-playita-2026",
  name: "Encendido del árbol de Navidad",
  location_name: "Playita del Guasmo, Guayaquil",
  url: "https://guayaquil.gob.ec/programa",
  start_at: "2026-12-13T18:00:00",
  end_at: "2026-12-13T18:00:00",
  sale_status: "unknown",
  tickets: [{ name: "Acceso libre", price: 0 }],
};
const other = {
  ...playita,
  id: 2,
  slug: "municipio-arbol-38-2026",
  location_name: "Calle 38 y la G, Guayaquil",
};

test("la entrada libre no oculta condiciones, cobros o falta de disponibilidad", () => {
  expect(isFree(playita)).toBe(true);
  for (const ticket of [
    { price: 8 },
    { price: null },
    { price: 0, note: "Cupos limitados" },
    { price: 0, restricted: true },
    { price: 0, charges: "IVA" },
    { price: 0, soldOut: true },
  ]) {
    expect(isFree({ ...playita, tickets: [...playita.tickets, ticket] })).toBe(
      false,
    );
  }
  for (const sale_status of ["sold_out", "exchange", "postponed"])
    expect(isFree({ ...playita, sale_status })).toBe(false);
  expect(isFree({ ...playita, tickets: null })).toBe(false);
  expect(safeCover("/encendido.svg")).toBe("/encendido-navidad.webp");
  expect(safeCover("/cualquier-archivo.webp")).toBe("");
});

test("solo se muestran datos prácticos publicados", () => {
  expect(practicalRows(playita)).toEqual([]);
  const event = {
    ...playita,
    end_at: "2026-12-13T19:30:00",
    information: "Apertura de puertas 17:00. Acceso adaptado.",
  };
  expect(practicalRows(event)).toEqual([
    ["Apertura de puertas", "17:00"],
    ["Duración", "1 h 30 min"],
    ["Accesibilidad", "Acceso adaptado"],
  ]);
  expect(
    practicalRows({ ...event, sale_status: "postponed" }).map((row) => row[0]),
  ).not.toContain("Duración");
});

test("el mapa comienza en la sede elegida y solo ofrece la otra si es simultánea", () => {
  expect(destinations(playita, [playita, other])).toEqual([
    playita.location_name,
    other.location_name,
  ]);
  expect(destinations(other, [playita])).toEqual([
    other.location_name,
    playita.location_name,
  ]);
  for (const diff of [
    { start_at: now },
    { sale_status: "postponed" },
    { slug: "municipio-desfile-2026" },
  ])
    expect(destinations(playita, [{ ...other, ...diff }])).toEqual([
      playita.location_name,
    ]);
  expect(destinations({ ...other, location_name: "" }, [playita])).toEqual([]);
});

test("las recomendaciones separan al organizador de las funciones afines del fin de semana", () => {
  const organizer = organizerFor(playita).name;
  const show = {
    ...playita,
    id: 3,
    slug: "m2g-musical",
    name: "Concierto de Navidad",
    tickets: [
      { session: playita.start_at, price: 8 },
      { session: "2026-12-14T18:00:00", price: 10 },
    ],
  };
  const rows = [
    playita,
    other,
    show,
    { ...show, id: 4, slug: "m2g-agotado", sale_status: "sold_out" },
    { ...show, id: 5, slug: "m2g-otra", sale_status: "postponed" },
  ];
  const result = suggestions(playita, rows, now, organizer, {
    [other.slug]: organizer,
  });
  expect(result.sameOrganizer).toEqual([other]);
  expect(result.weekend).toBe(true);
  expect(result.related.map((e) => e.id)).toEqual([show.id]);
  expect(result.related[0].tickets).toEqual([show.tickets[0]]);
  expect(suggestions(playita, rows, now, undefined, {}).sameOrganizer).toEqual(
    [],
  );
});

test("las recomendaciones no repiten la misma ficha publicada por otra boletería", () => {
  const current = { ...playita, public_path: "/eventos/encendido" };
  const next = { ...other, public_path: "/eventos/otro-encendido" };
  const options = [
    current,
    { ...current, id: 3, slug: "ts-encendido" },
    next,
    { ...next, id: 4, slug: "ts-otro-encendido" },
  ];
  const { related, sameOrganizer } = suggestions(
    current,
    options,
    now,
    undefined,
    {},
  );
  expect([...related, ...sameOrganizer].map((row) => row.public_path)).toEqual([
    next.public_path,
  ]);
});
