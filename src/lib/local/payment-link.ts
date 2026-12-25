import { z } from "zod";

export const campaignId = z.uuid().lowercase();
export const paymentPath = (id: string) =>
  "/publicidad/pagar?solicitud=" + campaignId.parse(id);
export const payBack = (id: string) => "pago-" + campaignId.parse(id);
export function resolvePayment(value: string | null) {
  if (!value?.startsWith("pago-")) return null;
  const result = campaignId.safeParse(value.slice(5));
  return result.success ? paymentPath(result.data) : null;
}
