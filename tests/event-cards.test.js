import { describe, expect, test } from "bun:test";
import { load } from "cheerio";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Cards } from "../src/app/events/components/EventItem";

const show = {
  id: 1,
  name: "Jazz de fin de año",
  slug: "jazz",
  start_at: "2026-12-31T21:00:00",
  end_at: "2027-01-01T01:00:00",
  cover_image: "",
  tickets: null,
};

function card(now, event = show, archived = false) {
  const html = renderToStaticMarkup(
    createElement(Cards, { rows: [event], now, archived }),
  );
  return load(html)(".event-tile");
}

describe("Fechas de las tarjetas en hora de Guayaquil", () => {
  test("conserva la fecha y distingue mañana de hoy al llegar la medianoche", () => {
    expect(card("2026-12-29T23:59:59").text()).not.toContain("Mañana");
    expect(card("2026-12-30T23:59:59").text()).toContain("Mañana · 21:00");
    const today = card("2026-12-31T00:00:00");
    expect(today.text()).toContain("Hoy · 21:00");
    expect(today.text()).toContain("Hasta el 1 ene");
    expect(today.find("time").attr("datetime")).toBe(show.start_at + "-05:00");
  });

  test("reconoce un evento en curso hasta su final, incluso al cambiar el año", () => {
    expect(card(show.start_at).text()).toContain("En curso");
    expect(card("2027-01-01T00:30:00").text()).toContain("En curso");
    expect(card(show.end_at).text()).not.toContain("En curso");
    expect(
      card("2026-12-31T23:10:00", { ...show, end_at: show.start_at }).text(),
    ).toContain("Hoy · 21:00");
  });

  test("no indica que hay una función en curso entre horarios independientes", () => {
    const second = "2027-01-01T18:30:00";
    const event = {
      ...show,
      end_at: second,
      tickets: [{ session: show.start_at }, { session: second }],
    };
    const next = card("2026-12-31T22:00:00", event);
    expect(next.text()).toContain("Mañana · 18:30");
    expect(next.text()).not.toContain("En curso");
    expect(next.find("time").attr("datetime")).toBe(second + "-05:00");
    expect(next.attr("href")).toBe(
      "/events/jazz?funcion=" + encodeURIComponent(second),
    );
  });

  test("los eventos aplazados y el archivo conservan su estado", () => {
    const now = "2026-12-31T20:00:00";
    const pending = card(now, { ...show, sale_status: "postponed" });
    const past = card(now, show, true);
    expect(pending.text()).toContain("Fecha por confirmar");
    expect(past.text()).toContain("Finalizado");
    for (const item of [pending, past])
      expect(item.text()).not.toMatch(/Hoy|Mañana|En curso/);
  });
});
