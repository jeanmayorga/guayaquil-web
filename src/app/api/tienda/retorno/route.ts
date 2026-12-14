import { settle } from "@/lib/shop/gateway";
import { config } from "@/lib/weekly/payphone";
import { shopPattern } from "@/lib/shop/model";

export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const ref = p.get("clientTransactionId") || "",
    id = p.get("id") || "";
  let state = "pending";
  if (shopPattern.test(ref) && /^[1-9]\d{0,14}$/.test(id)) {
    try {
      state = await settle(ref, Number(id));
    } catch {
      /* El titular puede volver a consultar. */
    }
  }
  const dest = new URL(
    "/espacios",
    config()?.origin || "https://www.guayaquil.app",
  );
  dest.searchParams.set("pago", state);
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
