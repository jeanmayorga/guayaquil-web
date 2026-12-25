import { expect, test } from "bun:test";
import { load } from "cheerio";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MetricsView } from "../src/app/administracion/Panel";
import {
  actions,
  byDay,
  dayOffset,
  sections,
  sectionFor,
  summarize,
} from "../src/lib/city/metrics";

test("las vistas se agrupan por sección sin registrar búsquedas ni páginas privadas", () => {
  for (const uri of [
    "/login",
    "/publicar",
    "/cuenta",
    "/administracion?seccion=metricas",
    "/tickets/revision",
    "/api/ciudad",
    "/constructor",
    "/__proto__",
  ])
    expect(sectionFor(uri)).toBeUndefined();
  expect(sectionFor("/?ubicacion=sur")).toBe("inicio");
  expect(sectionFor("/events?q=cine")).toBe("events");
  expect(sectionFor("/events/concierto#entradas")).toBe("ficha");
  expect(sectionFor("/tickets?evento=1")).toBe("tickets");
  expect(sectionFor("/cine/titulo?horario=18")).toBe("cine");
});
test("los intervalos incluyen el día de Guayaquil y separan vistas de clics", () => {
  const today = "2027-01-01";
  const rows = [
    { day: "2026-12-04", section: "events", action: "view", n: 85 },
    { day: "2026-12-05", section: "ficha", action: "view", n: 6 },
    { day: "2026-12-26", section: "cine", action: "view", n: 3 },
    { day: "2026-12-26", section: "cine", action: "cine_buy", n: 2 },
    { day: today, section: "cine", action: "view", n: 5 },
    { day: today, section: "cine", action: "cine_compare", n: 7 },
    { day: today, section: "ficha", action: "ticket_click", n: 8 },
    { day: "2027-01-02", section: "cine", action: "view", n: 23 },
  ];
  expect(dayOffset(today, -1)).toEqual("2026-12-31");
  expect(summarize(rows, today, 1).total).toBe(5);
  expect(summarize(rows, today, 7)).toEqual({
    total: 8,
    views: { cine: 8 },
    clicks: { cine_buy: 2, cine_compare: 7, ticket_click: 8 },
    outbound: 10,
  });
  expect(summarize(rows, today, 28).total).toBe(14);
  expect(summarize([], today, 1).outbound).toBe(0);
});
test("las categorías permitidas coinciden con los límites de Postgres", async () => {
  const sql = await Bun.file(
    "supabase/migrations/20261212194500_editor_metrics.sql",
  ).text();
  for (const [column, values] of [
    ["action", ["view", ...Object.keys(actions)]],
    ["section", Object.keys(sections)],
  ]) {
    const keys = sql
      .split(column + " in (")[1]
      .split(")")[0]
      .replaceAll("'", "")
      .split(",");
    expect(keys.sort()).toEqual(values.sort());
  }
});

test("el detalle diario distingue los días sin actividad de los días sin cobertura", () => {
  const stats = {
    since: "2026-12-30",
    today: "2027-01-01",
    daily: [
      { day: "2026-12-30", section: "cine", action: "view", n: 5 },
      { day: "2026-12-30", section: "cine", action: "cine_buy", n: 2 },
      { day: "2027-01-01", section: "events", action: "view", n: 4 },
    ],
  };
  expect(byDay(stats, 7)).toEqual([
    { day: "2027-01-01", total: 4, outbound: 0 },
    { day: "2026-12-31", total: 0, outbound: 0 },
    { day: "2026-12-30", total: 5, outbound: 2 },
  ]);
});

test("los tres enlaces de Google se abren aparte aunque fallen los contadores propios", () => {
  const $ = load(renderToStaticMarkup(createElement(MetricsView, {})));
  const links = $("nav a").toArray();
  expect(links.map((link) => new URL($(link).attr("href")).hostname)).toEqual([
    "analytics.google.com",
    "search.google.com",
    "adsense.google.com",
  ]);
  for (const link of links) {
    expect($(link).attr("target")).toBe("_blank");
    expect($(link).attr("rel")).toContain("noopener");
  }
  expect($("body").text()).not.toContain("Usuarios activos");
});
