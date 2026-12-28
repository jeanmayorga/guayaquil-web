import { routeOrder, routeSpace, salesEnd } from "@/lib/local/monigotes-ad";
import { adSpace } from "@/lib/local/advertising";
import { weeklyCatalog } from "@/lib/weekly/catalog";
import { quote } from "@/lib/weekly/quote";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { organizer, sameSite, problem, reply } from "@/lib/organizer/session";
import { writer } from "@/scripts/writer";
import { config, prepare, validCheckout } from "@/lib/weekly/payphone";
import { shopInput, products, type Order, type Design } from "@/lib/shop/model";
import { settle } from "@/lib/shop/gateway";
import type { SupabaseClient } from "@supabase/supabase-js";

function failure(code: string) {
  switch (code) {
    case "42501":
    case "PT403":
      return problem(403, "Confirma tu cuenta y tus permisos para continuar.");
    case "PT404":
      return problem(404, "Enlace, pase o pedido no disponible.");
    case "PT422":
      return problem(
        422,
        "Elige una fecha futura o una ficha propia aprobada con al menos 15 minutos de vigencia.",
      );
    case "23505":
    case "PT409":
      return problem(
        409,
        "Ya se procesó esta solicitud o dejó de estar disponible. Actualiza la página.",
      );
    case "PT429":
      return problem(
        429,
        "Se alcanzó el límite de solicitudes. Inténtalo más tarde.",
      );
    default:
      return problem(
        503,
        "No pudimos consultar el servicio. Vuelve a intentarlo.",
      );
  }
}
async function member(db: SupabaseClient, input: object, rpc = "shop_member") {
  const { data, error } = await db.rpc(rpc, { input });
  return error ? failure(error.code) : data;
}
export async function GET(request: Request) {
  const user = await organizer();
  const enabled = config()?.origin === "https://" + request.headers.get("host");
  if (!user)
    return reply({
      signed: false,
      verified: false,
      enabled,
      orders: [],
      spaces: [],
    });
  const result = await member(user.db, { action: "mine" });
  return result instanceof Response
    ? result
    : reply({ ...result, signed: true, enabled });
}
const attempts = new Map<string, { end: number; n: number }>();
function limited(req: Request) {
  const key =
    req.headers.get("x-vercel-forwarded-for") ||
    req.headers.get("x-real-ip") ||
    "anon";
  const now = Date.now();
  if (attempts.size > 2000)
    for (const [k, v] of attempts) if (v.end < now) attempts.delete(k);
  let v = attempts.get(key);
  if (!v || v.end < now) {
    v = { end: now + 60000, n: 0 };
    attempts.set(key, v);
  }
  return ++v.n > 45;
}
async function cleanDesign(d: Design) {
  if (d.photo) {
    const image = sharp(Buffer.from(d.photo.split(",")[1], "base64"), {
      limitInputPixels: 6000000,
    });
    if ((await image.metadata()).format !== "jpeg") throw Error();
    d.photo =
      "data:image/jpeg;base64," +
      (
        await image
          .resize({
            width: 1000,
            height: 1000,
            fit: "inside",
            withoutEnlargement: true,
          })
          .jpeg({ quality: 82 })
          .toBuffer()
      ).toString("base64");
  }
  if (d.music.startsWith("data:")) {
    const bytes = Buffer.from(d.music.split(",")[1], "base64");
    if (
      bytes.length < 100 ||
      !(
        bytes.toString("ascii", 0, 3) === "ID3" ||
        (bytes[0] === 255 && (bytes[1] & 224) === 224)
      )
    )
      throw Error();
    d.music = "data:audio/mpeg;base64," + bytes.toString("base64");
  }
  return d;
}
function resume(order: Order & { checkout_url?: string }) {
  if (order.target === routeOrder && Date.now() >= salesEnd)
    return failure("PT409");
  if (order.status === "paid") return reply({ status: "paid" });
  if (
    order.status !== "pending" ||
    !validCheckout(order.checkout_url) ||
    Date.now() - Date.parse(order.created_at) >= 600000
  )
    return problem(
      409,
      "El enlace venció. Verifica el pago en Mis compras antes de volver a intentarlo.",
    );
  return reply({ url: order.checkout_url });
}
export async function POST(req: Request) {
  if (!sameSite(req)) return problem(403, "Origen no permitido.");
  const length = Number(req.headers.get("content-length"));
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    !length ||
    length > 2700000
  )
    return problem(413, "Revisa el formato o el tamaño de los archivos.");
  if (limited(req)) return failure("PT429");
  const result = shopInput.safeParse(await req.json().catch(() => null));
  if (!result.success)
    return problem(
      422,
      "Revisa los campos, la fecha y las condiciones de compra.",
    );
  const input = result.data;
  if (input.action === "view" || input.action === "rsvp") {
    const { data, error } = await writer.rpc("shop_guest", { input });
    return error ? failure(error.code) : reply(data);
  }
  const session = await organizer();
  if (!session) return problem(401, "Vuelve a iniciar sesión para continuar.");
  const { db } = session;
  if (
    input.action === "guests" ||
    input.action === "admit" ||
    input.action === "visibility"
  ) {
    const data = await member(db, input);
    return data instanceof Response ? data : reply(data);
  }
  if (input.action === "check" || input.action === "resume") {
    const order = await member(db, { action: "get", id: input.id });
    if (order instanceof Response) return order;
    if (input.action === "resume") return resume(order);
    try {
      return reply({
        status:
          order.status === "pending"
            ? await settle(order.reference)
            : order.status,
      });
    } catch {
      return problem(
        503,
        "No se pudo verificar. Vuelve a consultar sin pagar otra vez.",
      );
    }
  }
  if (
    input.action !== "invite" &&
    input.action !== "space" &&
    input.action !== "sponsor" &&
    input.action !== "poster" &&
    input.action !== "service"
  )
    return failure("PT422");
  const c = config();
  if (!c || req.headers.get("origin") !== c.origin)
    return problem(503, "El pago solo está disponible en el sitio oficial.");
  let design: Design | undefined, target: string;
  if (input.action === "invite") {
    if (Date.parse(input.design.date + ":00-05:00") < Date.now() + 900000)
      return failure("PT422");
    try {
      design = await cleanDesign(input.design);
    } catch {
      return problem(422, "La foto o el archivo de música no son válidos.");
    }
    target =
      "invite-" +
      createHash("sha256").update(JSON.stringify(design)).digest("hex");
  } else if (input.action === "poster") target = input.quote;
  else target = input.target;
  const product = input.product;
  let payload: object | undefined;
  if (input.action === "poster") {
    const entry = (await weeklyCatalog()).find((e) => e.key === input.key);
    if (
      !entry ||
      Date.parse(entry.at.slice(0, 16) + ":00-05:00") <= Date.now() + 900000 ||
      quote({ style: input.style, entries: [entry] }) !== input.quote
    )
      return problem(
        409,
        "El evento cambió o está por comenzar. Actualiza la muestra antes de pagar.",
      );
    payload = { style: input.style, entry };
  } else if (input.action === "service") payload = input.config;
  if (
    input.action === "sponsor" &&
    input.target === routeSpace.id &&
    Date.now() >= salesEnd
  )
    return failure("PT409");
  if (input.action === "sponsor" && !adSpace(input.target))
    return problem(422, "Elige un espacio publicitario disponible.");
  const order =
    input.action === "sponsor"
      ? await member(db, { campaign: input.campaign, target }, "sponsor_order")
      : await member(
          db,
          { action: "create", target, product, design, config: payload },
          payload ? "service_member" : "shop_member",
        );
  if (order instanceof Response) return order;
  if (
    order.cents !== products[product].cents ||
    order.product !== product ||
    (input.action === "sponsor" &&
      (order.campaign !== input.campaign ||
        order.target !== "sponsor:" + input.target))
  )
    return failure("PT409");
  if (order.status !== "creating") return resume(order);
  let url;
  try {
    url = await prepare(
      c,
      order.reference,
      product,
      order.target === routeOrder,
    );
  } catch {
    await member(db, { action: "abort", id: order.id });
    return problem(
      502,
      "PayPhone no pudo preparar el pago. Inténtalo de nuevo.",
    );
  }
  const ready = await member(db, { action: "ready", id: order.id, url });
  return ready instanceof Response ? ready : reply({ url });
}
