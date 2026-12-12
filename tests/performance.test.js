import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import { GET } from "../src/app/api/events/route";
import { supabase } from "../src/lib/supabase";
import {
  readUpcomingCards,
  cardData,
  upcomingIndex,
  alertEvents,
} from "../src/app/events/actions";
import { safeEvent } from "../src/app/events/sanitize";
import { snapshot } from "../src/lib/alert-changes";

const row = {
  id: 1,
  name: "Teatro de prueba",
  slug: "m2g-obra",
  location_name: "Sala, Guayaquil",
  start_at: "2026-12-19T16:00:00",
  end_at: "2026-12-19T18:00:00",
  cover_image: "https://invalid.example/poster.jpg",
  description: "<p>Detalle que no hace falta al buscar</p>",
  information: "Sala",
  url: "https://www.meet2go.com/ev/obra",
  sale_status: "unknown",
  last_updated: "2026-12-01T00:00:00Z",
  created_at: "2026-11-20T00:00:00Z",
  tickets: [
    {
      name: "General_2026-12-19T16:00:00",
      title: "Preventa",
      description: "Selecciona 2 tickets",
      price: 10,
    },
  ],
};
let from;
let projections;
beforeEach(() => {
  projections = [];
  from = spyOn(supabase, "from").mockImplementation(() => {
    let fields;
    const builder = {
      select(columns) {
        fields = columns.split(",");
        projections.push(fields);
        return this;
      },
      neq() {
        return this;
      },
      gte() {
        return this;
      },
      lt() {
        return this;
      },
      ilike() {
        return this;
      },
      order() {
        return this;
      },
      range() {
        return this;
      },
      returns() {
        return Promise.resolve({
          error: null,
          data: [
            Object.fromEntries(
              Object.entries(row).filter(([k]) => fields.includes(k)),
            ),
          ],
        });
      },
    };
    return builder;
  });
});
afterEach(() => from.mockRestore());

test("las vistas reducidas mantienen sesiones, condiciones, preventas y enlaces seguros", async () => {
  const full = safeEvent(row);
  const cards = await readUpcomingCards();
  expect(cards).toEqual([cardData(full)]);
  expect(cards[0].tickets[0]).toMatchObject({
    session: row.start_at,
    restricted: true,
  });
  expect(cards[0].cover_image).toBe("");
  expect(await upcomingIndex()).toEqual([
    { slug: row.slug, last_updated: row.last_updated },
  ]);
  expect(snapshot(await alertEvents())).toEqual(snapshot([full]));
  for (const fields of projections) {
    expect(fields).not.toContain("description");
    expect(fields).not.toContain("information");
  }
});

const request = (query) =>
  GET(new Request("https://www.guayaquil.app/api/events?" + query));
test("solo el archivo sin búsqueda se almacena en la CDN y la API mantiene su formato completo por defecto", async () => {
  const full = await request("tab=past&limit=12");
  expect(full.headers.get("vercel-cdn-cache-control")).toContain(
    "s-maxage=300",
  );
  expect((await full.json()).events[0].description).toBe(row.description);
  const cards = await request("tab=past&view=cards&page=1&limit=12");
  expect(cards.headers.get("vercel-cdn-cache-control")).toContain(
    "s-maxage=300",
  );
  expect((await cards.json()).events[0]).not.toHaveProperty("description");
  for (const q of [
    "tab=past&query=obra",
    "tab=all",
    "tab=past&view=cards&query=obra",
  ]) {
    const response = await request(q);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.has("vercel-cdn-cache-control")).toBe(false);
  }
});
test("un formato inválido no consulta Supabase ni se almacena en la CDN", async () => {
  const response = await request("tab=past&view=incorrect");
  expect(response.status).toBe(400);
  expect(response.headers.has("vercel-cdn-cache-control")).toBe(false);
  expect(from).not.toHaveBeenCalled();
});
