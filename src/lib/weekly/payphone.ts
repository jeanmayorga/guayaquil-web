import { validCheckout } from "../shop/url";
export { validCheckout };
import {
  products,
  includedTax,
  shopPattern,
  type Product,
} from "../shop/model";
import { priceCents, studioPath } from "./model";
import { z } from "zod";
const api = "https://pay.payphonetodoesposible.com/api/";
export const referencePattern = /^gye-[a-f0-9]{32}$/;
export function config() {
  const token = process.env.PAYPHONE_TOKEN?.trim(),
    storeId = process.env.PAYPHONE_STORE_ID?.trim();
  const origin = process.env.PAYPHONE_ORIGIN,
    tax = process.env.PAYPHONE_TAX_CENTS;
  if (
    !token ||
    !storeId ||
    !origin ||
    !/^https:\/\/[a-z0-9.-]+$/.test(origin) ||
    !tax ||
    !/^\d{1,4}$/.test(tax) ||
    Number(tax) >= priceCents
  )
    return null;
  return { token, storeId, origin, tax: Number(tax) };
}
type Config = NonNullable<ReturnType<typeof config>>;
async function call(c: Config, path: string, body?: object) {
  const res = await fetch(api + path, {
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
    headers: {
      Authorization: "Bearer " + c.token,
      "Content-Type": "application/json",
      Origin: c.origin,
      Referer: c.origin + "/",
    },
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(14000),
  });
  if (!body && res.status === 404) return [];
  if (!res.ok) throw Error("PayPhone no disponible");
  return res.json();
}
export async function prepare(
  c: Config,
  reference: string,
  product?: Product,
  seasonal = false,
) {
  if (!(product ? shopPattern : referencePattern).test(reference))
    throw Error("Referencia inválida");
  const amount = product ? products[product].cents : priceCents;
  const tax = product ? includedTax(amount) : c.tax;
  const result = await call(c, "button/Prepare", {
    amount,
    amountWithTax: tax ? amount - tax : 0,
    amountWithoutTax: tax ? 0 : amount,
    tax,
    service: 0,
    tip: 0,
    currency: "USD",
    storeId: c.storeId,
    clientTransactionId: reference,
    reference: product
      ? (seasonal ? "Publicidad Monigotes" : products[product].name) +
        " Guayaquil.app"
      : "Cartelera semanal Guayaquil.app",
    responseUrl:
      c.origin + (product ? "/api/tienda/retorno" : "/api/carteleras/retorno"),
    cancellationUrl:
      c.origin +
      (product ? "/espacios" : studioPath) +
      "?pago=cancelado#pedidos",
    timeZone: -5,
  });
  if (!validCheckout(result?.payWithCard))
    throw Error("Enlace de cobro no disponible");
  return result.payWithCard;
}
const transaction = z.object({
  transactionId: z.number().int().positive(),
  clientTransactionId: z.string(),
  currency: z.literal("USD"),
  amount: z.number().int().positive(),
  statusCode: z.number(),
  transactionStatus: z.string(),
  storeId: z.string().optional(),
});
export function outcome(
  value: unknown,
  ref: string,
  id: number,
  storeId: string,
  expected: number = priceCents,
) {
  const parsed = transaction.safeParse(value);
  if (!parsed.success) return null;
  const tx = parsed.data;
  if (
    tx.amount !== expected ||
    tx.clientTransactionId !== ref ||
    tx.transactionId !== id ||
    (tx.storeId && tx.storeId !== storeId)
  )
    return null;
  const action =
    tx.statusCode === 3 && tx.transactionStatus === "Approved"
      ? "paid"
      : tx.statusCode === 2 && tx.transactionStatus === "Canceled"
        ? "failed"
        : null;
  return action
    ? {
        action,
        reference: ref,
        transactionId: id,
        amount: tx.amount,
        currency: tx.currency,
      }
    : null;
}
// Como en EcuadorAPI, una referencia puede tener varios intentos. La consulta no sustituye la confirmación.
export async function verify(
  c: Config,
  ref: string,
  id?: number,
  product?: Product,
) {
  const expected = product ? products[product].cents : priceCents;
  if (!(product ? shopPattern : referencePattern).test(ref)) return null;
  if (!id) {
    const data = await call(c, "Sale/client/" + ref);
    if (Array.isArray(data) && data.length === 0)
      return { action: "empty", reference: ref };
    const candidates = (Array.isArray(data) ? data : [data])
      .map((x) => outcome(x, ref, x?.transactionId, c.storeId, expected))
      .filter((x) => x !== null);
    id = (
      candidates.find((x) => x.action === "paid") ??
      candidates.sort((a, b) => b.transactionId - a.transactionId)[0]
    )?.transactionId;
  }
  if (!id || !Number.isSafeInteger(id) || id <= 0) return null;
  return outcome(
    await call(c, "button/V2/Confirm", { id, clientTxId: ref }),
    ref,
    id,
    c.storeId,
    expected,
  );
}
