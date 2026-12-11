import { describe, expect, test } from "bun:test";
import {
  readTickets,
  readPriceTable,
  confirmedInactive,
  saleStatus,
} from "../src/lib/ticketshow";
import {
  eventMonths,
  monthLabel,
  period,
  eventDate,
} from "../src/app/events/calendar";
import { ticketAvailability } from "../src/app/events/sales";

describe("Sincronización de TicketShow", () => {
  test("recupera precio base y separa cargos e IVA del texto informativo", () => {
    const text =
      "Concierto\nLOCALIDAD \nENTRADA + SERVICIO\nCARACTERISTICA\nVIP\n$ 40.00 + $ 3.50 + $2.37  + IVA\nNUMERADO\nFAN\n$70,00 + IVA\nDE PIE";
    const tickets = readTickets([], text);
    expect(tickets).toHaveLength(2);
    expect(tickets[0]).toMatchObject({
      name: "VIP",
      price: 40,
      charges: "+ $ 3.50 + $2.37 + IVA",
      description: "NUMERADO",
    });
    expect(tickets[1]).toMatchObject({
      name: "FAN",
      price: 70,
      charges: "+ IVA",
    });
  });
  test("separa valores alternativos y descarta precios fuera de la tabla", () => {
    expect(readPriceTable("Gana un bono\n$100\nhoy")).toEqual([]);
    expect(
      readPriceTable("LOCALIDAD\nBOX\n$ 200 - $ 181.50 + IVA\nMESA")[0],
    ).toMatchObject({ price: 200, note: expect.stringContaining("181.50") });
    expect(readTickets([{ nombre: "VIP", precio: "0" }], "")).toEqual([]);
  });
  test("conserva localidades estructuradas y detecta agotados individuales", () => {
    const prices = readTickets(
      [{ nombre: "PALCO", precio: "80" }],
      "LOCALIDAD\nPALCO - AGOTADO\n$ 80 + IVA\nDE PIE",
    );
    expect(prices).toHaveLength(1);
    expect(prices[0]).toMatchObject({
      name: "PALCO",
      soldOut: true,
      price: 80,
    });
    expect(ticketAvailability("available", prices[0].soldOut)).toBe(
      "https://schema.org/SoldOut",
    );
  });
  test("un evento agotado no figura disponible aun si tiene precios", () => {
    const status = saleStatus({ estadoevento: "Agotado" }, true);
    expect(status).toBe("sold_out");
    expect(ticketAvailability(status)).toBe("https://schema.org/SoldOut");
    expect(ticketAvailability("unknown")).toBeUndefined();
    expect(saleStatus({ estadoevento: "Canje" }, false)).toBe("exchange");
    expect(saleStatus({ estadoevento: "A" }, false)).toBe("unknown");
  });
  test("exige confirmación explícita e identidad coincidente antes de ocultar una ficha", () => {
    const old = { url: "https://www.ticketshow.com.ec/evento/Show" };
    const info = { title: "Show", id: "B", estado: "I" };
    expect(confirmedInactive(old, undefined)).toBe(false);
    expect(confirmedInactive(old, { ...info, estado: "A" })).toBe(false);
    expect(confirmedInactive(old, { ...info, title: "Otro" })).toBe(false);
    expect(confirmedInactive({ ...old, source_id: "ts-A" }, info)).toBe(false);
    expect(confirmedInactive(old, info)).toBe(true);
    expect(confirmedInactive({ ...old, source_id: "ts-B" }, info)).toBe(true);
  });
});

describe("Agenda local", () => {
  const now = "2026-12-11T17:00:00";
  test("todos los próximos sin tope de mes y filtro a diez meses", () => {
    expect(period("all", now)).toEqual({ start: now, until: null });
    expect(period("2027-10", now)).toEqual({
      start: "2027-10-01T00:00:00",
      until: "2027-10-31T23:59:59.999",
    });
    expect(monthLabel("2027-10")).toBe("Octubre 2027");
  });
  test("zona de Ecuador y cambio de año", () => {
    expect(eventDate("2027-01-01T00:15:00").getTime()).toBe(
      Date.parse("2027-01-01T05:15:00Z"),
    );
    expect(period("today", now).until).toBe("2026-12-11T23:59:59.999");
    expect(period("this-week", now).until).toBe("2026-12-13T23:59:59.999");
    expect(period("next-month", now).start).toBe("2027-01-01T00:00:00");
    expect(period("this-month", now).start).toBe(now);
  });
  test("incluye los eventos en curso y cruces de mes", () => {
    const events = [
      { start_at: "2026-11-01T21:00:00", end_at: "2027-01-01T01:00:00" },
    ];
    expect(eventMonths(events, now)).toEqual(["2026-12", "2027-01"]);
    expect(eventMonths([], now)).toEqual([]);
  });
});
