import { expect, test } from "bun:test";
import { barrios, belongs } from "../src/lib/local/barrios";
test("Diez sectores con páginas propias y lugares correctos", () => {
  expect(new Set(barrios.map((b) => b.slug)).size).toBe(10);
  const match = (slug, zone, address) =>
    belongs(
      barrios.find((b) => b.slug === slug),
      { zone, address, name: "" },
    );
  expect(match("las-penas", "Norte", "Numa Pompilio Llona 196")).toBeTrue();
  expect(match("centro", "Centro Sur", "Mall del Sur")).toBeFalse();
  expect(match("urdesa", "Urdesa Central", "")).toBeTrue();
  expect(match("alborada", "La Alborada", "")).toBeTrue();
});
import { food, withHuecas } from "../src/lib/local/food";
test("Las huecas muestran fuentes, precios conocidos y negocios aprobados", () => {
  expect(food.length).toBeGreaterThanOrEqual(10);
  expect(food.every((i) => i.source.startsWith("https://"))).toBeTrue();
  expect(new Set(food.map((r) => r.id)).size).toBe(food.length);
  expect(food.filter((r) => r.cents < 500)).toHaveLength(1);
  expect(
    withHuecas([
      { id: "negocio-7", kind: "Hueca", name: "Prueba", price: 4 },
    ]).at(-1).cents,
  ).toBe(400);
});
import { boardInput } from "../src/lib/local/board";
test("El registro de marca valida consentimiento, catálogo y contacto", () => {
  const content = {
    name: "Marca",
    zone: "Sur",
    category: "Alimentos",
    description: "Descripción para la comunidad",
    phone: "593999999999",
    url: "",
    items: ["Pan de yuca"],
    until: "",
  };
  const send = { action: "send", kind: "marca", consent: true, content };
  expect(boardInput.safeParse(send).success).toBeTrue();
  for (const change of [
    { consent: false },
    { status: "approved" },
    { content: { ...content, url: "javascript:alert(1)" } },
    { content: { ...content, items: [] } },
    { content: { ...content, phone: "" } },
  ])
    expect(boardInput.safeParse({ ...send, ...change }).success).toBeFalse();
});
import { selectPlans } from "../src/lib/local/budget";
test("Presupuesto por persona, fechas locales y exclusiones", () => {
  const now = "2026-12-14T12:00:00";
  const base = {
    name: "Parque cerca",
    zone: "Centro",
    price: 0,
    address: "Guayaquil",
    tags: [],
  };
  const data = [
    {},
    { price: null },
    { price: 4, estimate: true },
    { price: 21 },
    { zone: "Samborondón" },
    { price: 5, start: "2026-12-18T12:00:00" },
    { price: 0, start: "2026-12-14T13:00:00" },
    { price: 0, start: "2026-12-14T10:00:00" },
  ].map((o) => ({ ...base, ...o }));
  expect(selectPlans(data, now, 0, "all", "")).toHaveLength(2);
  expect(selectPlans(data, now, 0, "today", "")).toHaveLength(1);
  expect(selectPlans(data, now, 5, "weekend", "")[0].price).toBe(5);
  expect(selectPlans(data, now, 5, "all", "musica")).toHaveLength(0);
});
test("Una causa requiere aviso público, vigencia y texto sin contactos privados", () => {
  const content = {
    name: "Minga",
    zone: "Urdesa",
    description: "Recuperación del parque",
    category: "Voluntariado",
    items: [],
    phone: "",
    until: "2026-12-30",
    url: "https://guayaquil.gob.ec/",
  };
  const valid = (extra) =>
    boardInput.safeParse({
      kind: "causa",
      action: "send",
      consent: true,
      content: { ...content, ...extra },
    }).success;
  expect(valid({})).toBeTrue();
  for (const change of [
    { url: "" },
    { until: "" },
    { phone: "593999999999" },
    { description: "Llama al 099 999 9999" },
    { items: ["mi@ejemplo.com"] },
    { url: "https://test@ejemplo.com/" },
  ])
    expect(valid(change)).toBeFalse();
});
import { jobDetails } from "../src/lib/local/board";
test("La vacante requiere empleador, horario, remuneración y evita pedidos de pago al aspirante", () => {
  const content = {
    name: "Pastelero",
    zone: "Centro",
    description: "Preparar los pedidos y hornear panes.",
    category: "Primer empleo",
    items: jobDetails("Panadería", "Mañana", "Por hora"),
    url: "https://ejemplo.com/vacante",
    phone: "",
    until: "2026-12-30",
  };
  const valid = (extra) =>
    boardInput.safeParse({
      kind: "empleo",
      action: "send",
      consent: true,
      content: { ...content, ...extra },
    }).success;
  expect(valid({})).toBeTrue();
  for (const change of [
    { url: "" },
    { until: "" },
    { items: [] },
    { items: jobDetails("", "Mañana", "Mensual") },
    { description: "Deposita $10 para postular." },
    { description: "Paga por la entrevista" },
  ])
    expect(valid(change)).toBeFalse();
});
import {
  routes,
  readMarks,
  toggleMark,
  stopIds,
} from "../src/lib/local/passport";
test("Pasaporte con seis rutas e identificadores únicos y estables", () => {
  expect(routes).toHaveLength(6);
  expect(new Set(stopIds).size).toBe(32);
  expect(stopIds).toHaveLength(32);
  expect(
    routes.every((r) =>
      r.stops.every((s) => s.address && /^(https:\/\/|\/)/.test(s.source)),
    ),
  ).toBeTrue();
  const id = stopIds[0];
  expect(readMarks("{")).toEqual([]);
  expect(readMarks('{"x":"test"}')).toEqual([]);
  expect(readMarks(JSON.stringify([id, id, "inventado"]))).toEqual([id]);
  expect(toggleMark([id], id)).toEqual([]);
  expect(toggleMark([], "noExiste")).toEqual([]);
  expect(toggleMark([], id)).toEqual([id]);
});
import {
  placements,
  sponsors,
  sponsorLink,
  destination,
} from "../src/lib/local/sponsors";
import { actions } from "../src/lib/city/input";
test("Los patrocinios tienen destino propio y no mezclan rutas con votos ni barrios", () => {
  expect(new Set(placements.map((i) => i.id)).size).toBe(23);
  expect(new Set(placements.map((i) => i.path)).size).toBe(23);
  for (const p of placements) {
    expect(
      actions.safeParse({
        action: "campaign",
        target: p.id,
        details: { product: "sponsor", title: "Negocio", rate: 5 },
      }).success,
    ).toBeTrue();
    expect(destination(p.id)).toEqual(p);
    expect(sponsorLink(p.id)).toBe("/publicidad?patrocinar=" + p.id);
  }
  expect(destination("https://ejemplo.com")).toBeUndefined();
  const ads = [
    { target: "gye-huecas", title: "Uno", product: "sponsor" },
    { target: "gye-ruta-huecas", title: "Dos", product: "sponsor" },
    { target: "gye-ruta-huecas", title: "Tres", product: "premium" },
  ];
  expect(sponsors(ads, "gye-ruta-huecas")).toEqual(["Dos"]);
  expect(sponsors(ads, "gye-barrio-urdesa")).toEqual([]);
});
