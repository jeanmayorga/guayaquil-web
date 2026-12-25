import { expect, test } from "bun:test";
import { PDFDocument, PDFName } from "pdf-lib";
import {
  choose,
  correct,
  optionsByVenue,
  input,
  selection,
  shareLink,
  venueUrl,
} from "../src/lib/weekly/model";
import { quote } from "../src/lib/weekly/quote";
import { catalogRows } from "../src/lib/weekly/rows";
import { artwork } from "../src/lib/weekly/render";
import {
  prepare,
  verify,
  validCheckout,
  outcome,
} from "../src/lib/weekly/payphone";

const now = "2026-12-12T16:00:00";
const events = [13, 14, 15, 19, 20].map((day) => ({
  name: "Función & música " + day,
  location_name: "Sala A, Guayaquil",
  slug: "show-" + day,
  start_at: "2026-12-" + day + "T20:00:00",
  tickets: [{ price: 12, title: "General" }],
  url: "https://www.meet2go.com/show-" + day,
}));
const rows = catalogRows(events, now);
const keys = optionsByVenue(rows)[0].keys;
const draft = { style: "rio", keys };
const poster = choose(rows, draft);

test("prioriza variedad por local y evita duplicar una sesión al corregir", () => {
  const copies = rows.map((r) => ({
    ...r,
    venue: "Otra",
    slug: "same",
    key: "same@" + r.at,
  }));
  expect(optionsByVenue([...copies, ...rows]).map((o) => o.distinct)).toEqual([
    4, 1,
  ]);
  const second = { ...copies[0], key: "same@later", at: "2026-12-13T21:00:00" };
  expect(
    correct(
      { style: "sol", entries: [copies[0], second] },
      ["20:00", "20:00"],
      now,
    ),
  ).toBeNull();
});
test("el enlace conserva la selección ordenada. Evita duplicados, salas distintas o más de siete días", () => {
  expect(keys).toHaveLength(4);
  expect(choose(rows, { ...draft, keys: [...keys].reverse() })).toEqual(poster);
  expect(
    new URL(shareLink(draft), "https://example.invalid").searchParams.getAll(
      "fecha",
    ),
  ).toEqual(keys);
  for (const selection of [
    [],
    [keys[0], keys[0]],
    ["borrada"],
    [keys[0], rows[4].key],
    rows.map((e) => e.key),
  ]) {
    expect(choose(rows, { ...draft, keys: selection })).toBeNull();
  }
  expect(
    choose([{ ...rows[0], venue: "B" }, ...rows.slice(1)], draft),
  ).toBeNull();
  expect(selection.safeParse({ ...draft, style: "otra" }).success).toBe(false);
});
test("la muestra admite solo funciones futuras disponibles y enlaces validados", () => {
  const ticket = (session, soldOut = false) => ({
    session,
    price: 20,
    title: "Única",
    soldOut,
  });
  const slots = [
    ticket("2026-12-10T20:00:00"),
    ticket(rows[0].at, true),
    ticket(rows[1].at),
  ];
  const data = catalogRows(
    [
      { ...events[0], url: "javascript:alert(1)", tickets: slots },
      ...["inactive", "postponed", "sold_out"].map((sale_status) => ({
        ...events[1],
        sale_status,
      })),
    ],
    now,
  );
  expect(data).toHaveLength(1);
  expect(data[0]).toMatchObject({
    at: rows[1].at,
    price: "$20",
    url: "https://www.guayaquil.app/events/show-13",
  });
});
test("la compra no acepta importes, aprobaciones ni contenido enviado por el cliente", () => {
  const buy = { action: "buy", ...draft, quote: quote(poster), consent: true };
  expect(input.safeParse(buy).success).toBe(true);
  for (const extra of [
    { consent: false },
    { amount: 1 },
    { status: "paid" },
    { poster },
    { quote: "" },
    { keys: [] },
  ]) {
    expect(input.safeParse({ ...buy, ...extra }).success).toBe(false);
  }
  expect(
    quote({
      ...poster,
      entries: poster.entries.map((e) => ({ ...e, price: "$45" })),
    }),
  ).not.toBe(buy.quote);
});
test("solo se corrigen horas futuras sin cambiar la fecha o los enlaces", () => {
  const same = keys.map(() => "20:00");
  expect(correct(poster, same, now)).toBeNull();
  expect(correct(poster, ["20:00"], now)).toBeNull();
  for (const hour of ["24:01", "9:00", "19:60", "18:00"]) {
    expect(
      correct(poster, [hour, ...same.slice(1)], "2026-12-13T18:30:00"),
    ).toBeNull();
  }
  expect(
    correct(poster, ["21:00", ...same.slice(1)], "2026-12-13T20:01:00"),
  ).toBeNull();
  const updated = correct(poster, ["21:00", ...same.slice(1)], now);
  expect(updated.entries[0]).toEqual({ ...rows[0], at: "2026-12-13T21:00:00" });
});
test("la muestra es de menor resolución y el PDF tiene un enlace por función y otro a la agenda", async () => {
  for (const [kind, w, h] of [
    ["story", 1080, 1920],
    ["sample", 540, 960],
  ]) {
    const png = Buffer.from(await artwork(poster, kind));
    expect(png.toString("ascii", 1, 4)).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([w, h]);
  }
  const pdf = await PDFDocument.load(await artwork(poster, "pdf"));
  expect(pdf.getPageCount()).toBe(1);
  const links = pdf
    .getPage(0)
    .node.Annots()
    .asArray()
    .map((ref) =>
      pdf.context
        .lookup(ref)
        .lookup(PDFName.of("A"))
        .lookup(PDFName.of("URI"))
        .decodeText(),
    );
  expect(links).toEqual([
    ...poster.entries.map((e) => e.url),
    venueUrl("Sala A"),
  ]);
});

const ref = "gye-" + "b".repeat(32);
const tx = {
  transactionId: 55,
  clientTransactionId: ref,
  amount: 1500,
  currency: "USD",
  storeId: "demo",
  statusCode: 3,
  transactionStatus: "Approved",
};
const c = {
  token: "prueba",
  storeId: tx.storeId,
  tax: 196,
  origin: "https://guayaquil.example",
};
test("PayPhone requiere aprobación, comercio, referencia, moneda e importe coincidentes", () => {
  expect(outcome(tx, ref, 55, "demo").action).toBe("paid");
  for (const change of [
    { transactionId: 14 },
    { storeId: "otro" },
    { clientTransactionId: "distinto" },
    { amount: 1 },
    { currency: "EUR" },
    { statusCode: 2 },
    { transactionStatus: "Pending" },
  ]) {
    expect(outcome({ ...tx, ...change }, ref, 55, "demo")).toBeNull();
  }
  for (const url of [
    "http://pay.payphone.app",
    "https://payphone.app.example.org",
    "https://payphone.app@otro.com",
    "javascript:alert(1)",
  ])
    expect(validCheckout(url)).toBe(false);
});
test("el servidor prepara $15 y reconcilia intentos mediante Confirm sin confiar en el retorno", async () => {
  const original = globalThis.fetch;
  const card = "https://pay.payphonetodoesposible.com/prueba";
  const canceled = {
    ...tx,
    transactionId: 99,
    statusCode: 2,
    transactionStatus: "Canceled",
  };
  const responses = [
    { payWithCard: card },
    { payWithCard: card },
    [tx, canceled],
    tx,
    { ...tx, amount: 1300 },
    canceled,
    [],
  ];
  const calls = [];
  try {
    globalThis.fetch = async (url, init) => {
      calls.push({ url, body: init.body ? JSON.parse(init.body) : null });
      return Response.json(responses.shift());
    };
    expect(await prepare(c, ref)).toBe(card);
    expect(calls[0].body).toMatchObject({
      amount: 1500,
      amountWithTax: 1304,
      tax: 196,
      amountWithoutTax: 0,
      currency: "USD",
      storeId: "demo",
      clientTransactionId: ref,
      responseUrl: c.origin + "/api/carteleras/retorno",
    });
    await prepare({ ...c, tax: 0 }, ref);
    expect(calls[1].body).toMatchObject({
      amount: 1500,
      amountWithTax: 0,
      amountWithoutTax: 1500,
      tax: 0,
    });
    expect((await verify(c, ref)).action).toBe("paid");
    expect(calls[2].url).toEndWith("/Sale/client/" + ref);
    expect(calls[3].body).toEqual({ id: 55, clientTxId: ref });
    expect(await verify(c, ref, 55)).toBeNull();
    expect((await verify(c, ref, 99)).action).toBe("failed");
    expect((await verify(c, ref)).action).toBe("empty");
    expect(await verify(c, "invalido", 55)).toBeNull();
    expect(calls).toHaveLength(7);
  } finally {
    globalThis.fetch = original;
  }
});
