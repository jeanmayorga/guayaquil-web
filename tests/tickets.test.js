import { expect, test } from "bun:test";
import { load } from "cheerio";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EventTicketBanner } from "../src/app/events/components/PlanActions";
import { TicketBanner } from "../src/app/tickets/TicketBanner";
import { ticketEvents, ticketTimes, usd } from "../src/lib/tickets/catalog";
import { submission, moderation } from "../src/lib/tickets/validation";

const offer = {
  action: "offer",
  slug: "ts-evento",
  starts_at: "2027-02-03T18:00:00",
  name: "María José",
  phone: "099 000 0000",
  quantity: 2,
  price: "12,50",
  sector: "Palco 1",
  consent: true,
};

test("el envío solo admite los campos de revisión y normaliza centavos y celular de Ecuador", () => {
  expect(submission.parse(offer)).toEqual({
    ...offer,
    price: 1250,
    phone: "593990000000",
  });
  expect(
    submission.parse({ ...offer, phone: "+593 99 000 0000", price: "0.01" })
      .price,
  ).toBe(1);
  for (const diff of [
    { consent: false },
    { status: "approved" },
    { reviewed_by: crypto.randomUUID() },
    { phone: "09990" },
    { name: "" },
    { starts_at: "ayer" },
    { sector: "<img>" },
    { sector: "llamar 099 000 0000" },
    { sector: "bit.ly/vip" },
    { price: "1.001" },
    { price: "-5" },
    { price: "0" },
    { quantity: 0 },
    { quantity: 21 },
    { quantity: 1.5 },
    { qr: "privado" },
  ])
    expect(submission.safeParse({ ...offer, ...diff }).success).toBe(false);
});

test("las consultas y la moderación tienen contratos separados", () => {
  const inquiry = {
    action: "inquire",
    id: crypto.randomUUID(),
    name: offer.name,
    phone: offer.phone,
    quantity: 1,
    consent: true,
  };
  expect(submission.safeParse(inquiry).success).toBe(true);
  expect(submission.safeParse({ ...inquiry, price: "5" }).success).toBe(false);
  expect(moderation.safeParse(inquiry).success).toBe(false);
  const approve = { action: "approve", id: inquiry.id };
  expect(submission.safeParse(approve).success).toBe(false);
  expect(moderation.safeParse(approve).success).toBe(true);
  expect(moderation.safeParse({ ...approve, phone: offer.phone }).success).toBe(
    false,
  );
  expect(usd(1250 * 3)).toBe("$37.50");
});

test("se incluyen solo funciones futuras, incluso con la venta oficial agotada", () => {
  const now = "2027-02-03T17:00:00";
  const event = {
    slug: "test",
    name: "Concierto",
    location_name: "Teatro",
    start_at: offer.starts_at,
    sale_status: "sold_out",
    tickets: [{ price: 1, soldOut: true }],
  };
  expect(ticketTimes(event, now)).toEqual([offer.starts_at]);
  expect(ticketTimes(event, offer.starts_at)).toEqual([]);
  for (const sale_status of ["inactive", "postponed", "exchange"])
    expect(ticketTimes({ ...event, sale_status }, now)).toEqual([]);
  expect(ticketTimes({ ...event, tickets: [{ price: 0 }] }, now)).toEqual([]);
  const tickets = [now, offer.starts_at, offer.starts_at].map((session) => ({
    session,
    price: 12,
  }));
  expect(ticketEvents([{ ...event, tickets }], now)[0].times).toEqual([
    offer.starts_at,
  ]);
});

test("el banner de la ficha enlaza la primera función futura y desaparece al empezar la última", () => {
  const times = ["2027-02-03T14:00:00", offer.starts_at];
  const render = (now) =>
    renderToStaticMarkup(
      createElement(EventTicketBanner, { slug: offer.slug, times, now }),
    );
  const $ = load(render(times[0]));
  expect($("h2").text()).toBe("Tengo tickets y quiero venderlos");
  expect($('a[href^="/tickets/vender"]').attr("href")).toBe(
    "/tickets/vender?evento=ts-evento&funcion=" +
      encodeURIComponent(offer.starts_at),
  );
  expect($('a[href^="/tickets?"]').attr("href")).toBe(
    "/tickets?evento=ts-evento",
  );
  expect(render(offer.starts_at)).toBe("");
});

test("el banner de portada permite elegir evento y ver todos los anuncios", () => {
  const $ = load(renderToStaticMarkup(createElement(TicketBanner)));
  expect(
    $("a")
      .map((_, link) => $(link).attr("href"))
      .get(),
  ).toEqual(["/tickets/vender", "/tickets"]);
});

test("las rutas de tickets rechazan formularios cruzados y decisiones del público", async () => {
  const { POST } = await import("../src/app/api/tickets/route");
  const { POST: review } = await import(
    "../src/app/api/organizador/tickets/route"
  );
  const req = (input, origin = "https://www.guayaquil.app") => {
    const body = JSON.stringify(input);
    return new Request("https://www.guayaquil.app/api/tickets", {
      method: "POST",
      body,
      headers: {
        host: "www.guayaquil.app",
        origin,
        "content-type": "application/json",
        "content-length": String(Buffer.byteLength(body)),
      },
    });
  };
  for (const send of [POST, review])
    expect((await send(req(offer, "https://otro.test"))).status).toBe(403);
  expect(
    (await POST(req({ action: "approve", id: crypto.randomUUID() }))).status,
  ).toBe(422);
  expect((await review(req(offer))).status).toBe(422);
});
