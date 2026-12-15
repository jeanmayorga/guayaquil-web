import { publicRoutes } from "@/lib/public-routes";
import { revalidateTag } from "next/cache";
import { organizer, problem, reply, sameSite } from "@/lib/organizer/session";
import { toolAction, type Owned } from "@/lib/shop/services";
import { writer } from "@/scripts/writer";
export async function GET() {
  const user = await organizer();
  if (!user)
    return problem(401, "Inicia sesión para administrar tus servicios.");
  const { data, error } = await user.db.rpc("service_member", {
    input: { action: "desk" },
  });
  if (error) return problem(503, "No se pudieron cargar tus servicios.");
  const routes = await publicRoutes();
  return reply({
    ...data,
    pages: data.pages.map((page: Owned) => {
      const route = routes.find(
        (r) => r.kind === "service" && r.key === page.id,
      );
      return { ...page, publicPath: route?.path, handle: route?.handle };
    }),
  });
}
const limits = new Map<string, { expires: number; count: number }>();
export async function POST(req: Request) {
  if (!sameSite(req)) return problem(403, "Origen no permitido.");
  const length = Number(req.headers.get("content-length"));
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    !length ||
    length > 65000
  )
    return problem(413, "Revisa el tamaño o el formato.");
  const result = toolAction.safeParse(await req.json().catch(() => null));
  if (!result.success)
    return problem(422, "Revisa los campos y el número de WhatsApp.");
  const input = result.data;
  const guest = ["visit", "click", "book", "cancel"].includes(input.action);
  if (guest) {
    const key =
      input.action +
      ":" +
      (req.headers.get("x-vercel-forwarded-for") ||
        req.headers.get("x-real-ip") ||
        "local");
    const now = Date.now();
    if (limits.size > 2000)
      for (const [k, v] of limits) if (v.expires < now) limits.delete(k);
    let l = limits.get(key);
    if (!l || l.expires < now) {
      l = { expires: now + 60000, count: 0 };
      limits.set(key, l);
    }
    if (++l.count > (input.action === "book" ? 6 : 45))
      return problem(429, "Intenta de nuevo en un minuto.");
  }
  const db = guest ? writer : (await organizer())?.db;
  if (!db) return problem(401, "Vuelve a iniciar sesión.");
  const { data, error } = await db.rpc(
    guest ? "service_public" : "service_member",
    { input },
  );
  if (error) {
    switch (error.code) {
      case "PT404":
        return problem(404, "Página no disponible.");
      case "PT403":
      case "42501":
        return problem(403, "Revisa los permisos de tu cuenta.");
      case "PT409":
        return problem(
          409,
          input.action === "book"
            ? "Horario lleno o reserva duplicada. Actualiza para ver los cupos."
            : "Este cambio ya no está disponible. Revisa el estado actual.",
        );
      case "PT422":
        return problem(422, "El horario no está disponible. Selecciona otro.");
      case "PT429":
        return problem(429, "Alcanzaste el límite de reservas activas.");
      default:
        return problem(503, "No se pudo completar. Revisa tu conexión.");
    }
  }
  if (["save", "pause"].includes(input.action))
    revalidateTag("ciudad", { expire: 0 });
  return reply(data);
}
