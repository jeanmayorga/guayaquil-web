import { createHash } from "node:crypto";
import { organizer, problem, reply } from "@/lib/organizer/session";
import { quote } from "@/lib/weekly/quote";
import { readInput } from "@/lib/tickets/http";
import { localNow } from "@/app/events/calendar";
import {
  choose,
  correct,
  input,
  optionsByVenue,
  shareLink,
} from "@/lib/weekly/model";
import { loadCatalog, weeklyCatalog } from "@/lib/weekly/catalog";
import { config, prepare, validCheckout } from "@/lib/weekly/payphone";
import { member, reconcile } from "@/lib/weekly/orders";

export async function GET(request: Request) {
  const session = await organizer();
  const desk = new URL(request.url).searchParams.has("equipo");
  const enabled = config()?.origin === "https://" + request.headers.get("host");
  if (!session)
    return desk
      ? problem(401, "Inicia sesión.")
      : reply({ signed: false, enabled, orders: [] });
  const data = await member(session.db, { action: desk ? "desk" : "mine" });
  if (data instanceof Response) return data;
  if (desk) {
    const catalog = await weeklyCatalog();
    const leads = optionsByVenue(catalog).map(({ venue, keys }) => ({
      venue,
      count: keys.length,
      path: shareLink({ style: "vinilo", keys }),
    }));
    return reply({ ...data, leads });
  }
  return reply({ ...data, signed: true, enabled });
}
export async function POST(request: Request) {
  const payload = await readInput(request, input);
  if (payload instanceof Response) return payload;
  const session = await organizer();
  if (!session) return problem(401, "Inicia sesión para continuar.");
  const { db } = session;
  if (payload.action === "proposal") {
    const result = await member(db, payload);
    return result instanceof Response ? result : reply(result);
  }
  if (payload.action === "check" || payload.action === "correct") {
    const item = await member(db, { action: "get", id: payload.id });
    if (item instanceof Response) return item;
    if (payload.action === "correct") {
      const poster = correct(item.poster, payload.hours, localNow());
      if (!poster)
        return problem(
          422,
          "Cambia una hora futura sin duplicar una función ni cambiar el día.",
        );
      const result = await member(db, {
        action: "correct",
        id: item.id,
        poster,
      });
      return result instanceof Response ? result : reply({ ok: true });
    }
    if (item.status !== "pending") return reply({ status: item.status });
    try {
      return reply({ status: await reconcile(item.reference) });
    } catch {
      return problem(
        503,
        "No pudimos verificar el pago. Inténtalo de nuevo sin volver a pagar.",
      );
    }
  }
  const c = config();
  if (!c || request.headers.get("origin") !== c.origin)
    return problem(
      503,
      "El pago con tarjeta no está disponible en este sitio por ahora.",
    );
  const poster = choose(await loadCatalog(), payload);
  if (!poster || quote(poster) !== payload.quote)
    return problem(
      409,
      "La agenda cambió. Actualiza las fechas y revisa la muestra.",
    );
  const fingerprint = createHash("sha256")
    .update(
      JSON.stringify({
        keys: poster.entries.map((e) => e.key),
        style: poster.style,
      }),
    )
    .digest("hex");
  const order = await member(db, { action: "create", fingerprint, poster });
  if (order instanceof Response) return order;
  if (order.status === "paid") return reply({ status: "paid" });
  if (order.status === "pending") {
    if (Date.now() - Date.parse(order.created_at) >= 10 * 60_000)
      return problem(
        409,
        "Ese enlace de pago venció. Pulsa Verificar pago en Mis carteleras antes de volver a comprar.",
      );
    if (!validCheckout(order.checkout_url))
      return problem(503, "No se pudo recuperar este pago.");
    return reply({ url: order.checkout_url });
  }
  let url;
  try {
    url = await prepare(c, order.reference);
  } catch {
    await member(db, { action: "abort", id: order.id });
    return problem(
      502,
      "PayPhone no pudo iniciar el pago. No se realizó ningún cobro.",
    );
  }
  const ready = await member(db, { action: "ready", id: order.id, url });
  return ready instanceof Response ? ready : reply({ url });
}
