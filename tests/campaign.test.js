import { expect, test } from "bun:test";
import { load } from "cheerio";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MetricsView } from "../src/app/administracion/Panel";
import { campaignSession, readCampaign } from "../src/lib/city/campaign";
import { summarizeCampaigns } from "../src/lib/city/metrics";

const link =
  "utm_source=ecuadorapi.com&utm_medium=display&utm_campaign=cedulas_202612&utm_content=";
const read = (query) => readCampaign(new URLSearchParams(query));
const banner = read(link + "banner");
const modal = read(link + "modal");

test("se envían solo etiquetas UTM de la campaña, sin filtros ni códigos", () => {
  expect(read(link + "banner&q=privado&code=123&email=privado")).toEqual(
    banner,
  );
  expect(modal).toEqual({
    utm_source: "ecuadorapi.com",
    utm_medium: "display",
    utm_campaign: "cedulas_202612",
    utm_content: "modal",
  });
  expect(read("utm_source=correo&utm_term=teatro+en+línea")).toEqual({
    utm_source: "correo",
    utm_term: "teatro en línea",
  });
  expect(read("utm_source=correo&utm_content=+")).toEqual({
    utm_source: "correo",
  });
  for (const label of [
    "",
    "=formula",
    "a;b",
    "https://example.org",
    "0987654321",
    "a@b.com",
    "a".repeat(65),
  ]) {
    expect(read("utm_source=" + label)).toBeUndefined();
    expect(read("utm_source=tienda&utm_term=" + label)).toEqual({
      utm_source: "tienda",
    });
  }
  expect(read("q=abc&utm_campaign=otra")).toBeUndefined();
  expect(read(link + "banner&utm_content=modal")).toBeUndefined();
  expect(read(link + "banner&utm_source=other")).toBeUndefined();
});

test("sesión por pestaña, recarga, cambio de anuncio y vencimiento desde la última acción", () => {
  const previous = Object.getOwnPropertyDescriptor(
    globalThis,
    "sessionStorage",
  );
  const store = new Map();
  try {
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      value: {
        getItem: (k) => store.get(k),
        setItem: (k, v) => store.set(k, v),
        removeItem: (k) => store.delete(k),
      },
    });
    let active = campaignSession();
    expect(active(undefined, 0)).toBeUndefined();
    expect(active(banner, 1)).toEqual({ tags: banner, entry: true });
    active = campaignSession();
    expect(active(banner, 2)).toEqual({ tags: banner, entry: false });
    expect(active(undefined, 10)).toEqual({ tags: banner, entry: false });
    expect(active(modal, 20)).toEqual({ tags: modal, entry: true });
    expect(active(undefined, 1800000)).toEqual({ tags: modal, entry: false });
    expect(active(undefined, 3600000)).toBeUndefined();
    expect(store.size).toBe(0);
    expect(active(modal, 3600001).entry).toBe(true);
    Object.defineProperty(globalThis, "sessionStorage", {
      configurable: true,
      get() {
        throw Error("disabled");
      },
    });
    active = campaignSession();
    expect(active(banner, 3).entry).toBe(true);
    expect(active(undefined, 4).tags).toEqual(banner);
  } finally {
    if (previous) Object.defineProperty(globalThis, "sessionStorage", previous);
    else delete globalThis.sessionStorage;
  }
});

test("el panel suma días sin mezclar contenidos ni duplicar las visitas del sitio", () => {
  const today = "2026-12-16";
  const row = {
    day: today,
    ...banner,
    utm_term: "",
    visits: 2,
    views: 7,
    event_views: 3,
    saves: 1,
    ticket_clicks: 2,
  };
  const campaigns = [
    row,
    { ...row, ...modal, visits: 1 },
    { ...row, day: "2026-12-15" },
  ];
  const stats = {
    today,
    since: "2026-12-12",
    campaignSince: "2026-12-15",
    daily: [],
    campaigns,
    saved: 0,
    lists: 0,
    subscriptions: 0,
  };
  const { totals, ranked } = summarizeCampaigns(campaigns);
  expect(totals).toEqual({
    visits: 5,
    views: 21,
    event_views: 9,
    saves: 3,
    ticket_clicks: 6,
  });
  expect(ranked.map(([, r]) => [r.utm_content, r.visits])).toEqual([
    ["banner", 4],
    ["modal", 1],
  ]);
  const $ = load(renderToStaticMarkup(createElement(MetricsView, { stats })));
  expect($("h3#campaigns-title").text()).toBe("Campañas UTM");
  expect($("tbody tr").length).toBe(2);
  expect($("tbody tr").first().text()).toContain("banner");
  expect($("tbody tr").last().text()).toContain("modal");
  expect($("dd").first().text()).toBe("3");
});

test("la API acepta solo los campos de campaña y reserva las visitas para páginas vistas", async () => {
  const { POST } = await import("../src/app/api/metricas/route");
  async function submit(tags, action = "view", entry = true) {
    const body = JSON.stringify({
      section: "inicio",
      action,
      campaign: { tags, entry },
    });
    const response = await POST(
      new Request("https://www.guayaquil.app/api/metricas", {
        method: "POST",
        body,
        headers: {
          host: "www.guayaquil.app",
          origin: "https://www.guayaquil.app",
          "content-length": String(body.length),
          "content-type": "application/json",
          dnt: "1",
        },
      }),
    );
    return response.status;
  }
  expect(await submit(banner)).toBe(204);
  expect(await submit(modal, "ticket_click", false)).toBe(204);
  expect(await submit(modal, "ticket_click", true)).toBe(422);
  expect(await submit({ ...banner, q: "texto" })).toBe(422);
  expect(await submit({ ...banner, utm_campaign: "=1+2" })).toBe(422);
  expect(await submit({ utm_term: "local" })).toBe(422);
});
