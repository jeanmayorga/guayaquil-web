import { test, expect } from "bun:test";
import {
  shopInput,
  templates,
  includedTax,
  products,
} from "../src/lib/shop/model";
import { prepare, verify } from "../src/lib/weekly/payphone";

const design = {
  theme: "garden",
  title: "Una fiesta",
  occasion: "Boda",
  place: "Guayaquil",
  date: "2099-10-10T18:30",
  note: "Prueba",
  music: "",
  photo: "",
};
const c = {
  token: "demo",
  origin: "https://guayaquil.example",
  storeId: "demo",
  tax: 196,
};
test("Cinco plantillas y restricciones por plan", () => {
  const input = {
    action: "invite",
    product: "standard",
    design,
    consent: true,
  };
  expect(Object.keys(templates)).toHaveLength(5);
  for (const theme of Object.keys(templates))
    expect(
      shopInput.safeParse({ ...input, design: { ...design, theme } }).success,
    ).toBe(true);
  for (const extra of [
    { consent: false },
    { product: "free" },
    { cents: 1 },
    { status: "paid" },
    { url: "https://other.example" },
    { design: { ...design, music: "brisa" } },
    { design: { ...design, date: "2099-02-31T18:30" } },
    { design: { ...design, theme: "other" } },
  ])
    expect(shopInput.safeParse({ ...input, ...extra }).success).toBe(false);
  expect(
    shopInput.safeParse({
      ...input,
      product: "premium",
      design: { ...design, music: "brisa" },
    }).success,
  ).toBe(true);
  expect(
    shopInput.safeParse({
      action: "space",
      product: "event",
      target: "org-cena",
      consent: true,
    }).success,
  ).toBe(true);
  expect(
    shopInput.safeParse({
      action: "space",
      product: "business",
      target: "negocio-cena",
      consent: true,
      cents: 5,
    }).success,
  ).toBe(false);
  expect(
    shopInput.safeParse({ action: "paid", transactionId: 12 }).success,
  ).toBe(false);
});

test("Patrocinio de 30 días con campaña propia, precio fijo y consentimiento", () => {
  const data = {
    action: "sponsor",
    product: "sponsor",
    target: "gye-barrio-urdesa",
    campaign: "10000000-0000-4000-8000-000000000007",
    consent: true,
  };
  expect(shopInput.safeParse(data).success).toBeTrue();
  for (const update of [
    { campaign: "" },
    { product: "business" },
    { target: "/espacios" },
    { status: "paid" },
    { action: "space" },
    { consent: false },
    { amount: 1 },
    { expires_at: "2099-12-31" },
  ])
    expect(shopInput.safeParse({ ...data, ...update }).success).toBeFalse();
});

test("Cada checkout fija importe, IVA, moneda, comercio y retorno de Guayaquil", async () => {
  const original = globalThis.fetch;
  const ref = "gya-" + "1".repeat(32);
  const calls = [];
  let tx;
  try {
    globalThis.fetch = async (url, init) => {
      const data = init.body ? JSON.parse(init.body) : null;
      calls.push({ url, data });
      if (url.endsWith("/Prepare"))
        return Response.json({
          payWithCard: "https://pay.payphonetodoesposible.com/demo",
        });
      if (url.includes("Sale/client/")) return Response.json([tx]);
      return Response.json(tx);
    };
    for (const [product, total, iva] of [
      ["sponsor", 10000, 1304],
      ["standard", 999, 130],
      ["premium", 1999, 261],
      ["event", 1000, 130],
      ["business", 1500, 196],
      ["poster", 700, 91],
      ["menu", 1900, 248],
      ["profile", 2900, 378],
      ["booking", 3900, 509],
    ]) {
      expect(products[product].cents).toBe(total);
      expect(includedTax(total)).toBe(iva);
      await prepare(c, ref, product);
      expect(calls.at(-1).data).toMatchObject({
        amount: total,
        tax: iva,
        amountWithTax: total - iva,
        amountWithoutTax: 0,
        storeId: "demo",
        clientTransactionId: ref,
        currency: "USD",
        responseUrl: c.origin + "/api/tienda/retorno",
        cancellationUrl: c.origin + "/espacios?pago=cancelado#pedidos",
      });
      tx = {
        transactionId: 44,
        amount: total,
        storeId: "demo",
        currency: "USD",
        statusCode: 3,
        transactionStatus: "Approved",
        clientTransactionId: ref,
      };
      expect((await verify(c, ref, undefined, product)).action).toBe("paid");
      expect(calls.at(-1).data).toEqual({ id: 44, clientTxId: ref });
      if (product === "sponsor") {
        const approved = tx;
        for (const diff of [
          { storeId: "other" },
          { currency: "EUR" },
          { clientTransactionId: "otra" },
          { statusCode: 2 },
          { transactionId: 45 },
        ]) {
          tx = { ...approved, ...diff };
          expect(await verify(c, ref, 44, product)).toBeNull();
        }
        tx = { ...approved, statusCode: 2, transactionStatus: "Canceled" };
        expect((await verify(c, ref, 44, product)).action).toBe("failed");
        tx = approved;
      }
      tx.amount -= 1;
      expect(await verify(c, ref, 44, product)).toBeNull();
      expect(await verify(c, ref, 44)).toBeNull();
    }
  } finally {
    globalThis.fetch = original;
  }
});
