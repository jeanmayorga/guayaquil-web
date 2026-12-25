import { reconcile } from "@/lib/weekly/orders";
import { config, referencePattern } from "@/lib/weekly/payphone";
import { studioPath } from "@/lib/weekly/model";
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const reference = params.get("clientTransactionId") || "";
  const id = params.get("id") || "";
  let result = "pending";
  if (referencePattern.test(reference) && /^[1-9]\d{0,14}$/.test(id)) {
    try {
      result = await reconcile(reference, Number(id));
    } catch {
      /* El titular puede volver a consultar desde su cuenta. */
    }
  }
  const dest = new URL(
    studioPath,
    config()?.origin || "https://www.guayaquil.app",
  );
  dest.searchParams.set("pago", result);
  dest.hash = "pedidos";
  return new Response(null, {
    status: 303,
    headers: {
      Location: dest.href,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
