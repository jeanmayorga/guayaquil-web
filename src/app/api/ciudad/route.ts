import { publicRoutes } from "@/lib/public-routes";
import { notifySponsors, noticeStates } from "@/lib/local/notice-queue";
import { revalidateTag } from "next/cache";
import { createHash, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { adSpace } from "@/lib/local/advertising";
import { actions } from "@/lib/city/input";
import { writer } from "@/scripts/writer";
import { problem, reply, sameSite, organizer } from "@/lib/organizer/session";
import { refreshAgenda } from "@/app/events/revalidate";
import { catalog } from "@/lib/city/data";

export const maxDuration = 180;
const buckets = new Map<string, { until: number; count: number }>();
function limited(key: string) {
  const now = Date.now();
  if (buckets.size > 5000)
    for (const [k, v] of buckets) if (v.until < now) buckets.delete(k);
  let b = buckets.get(key);
  if (!b || b.until < now) {
    b = { until: now + 60000, count: 0 };
    buckets.set(key, b);
  }
  return ++b.count > 40;
}
export async function POST(request: Request) {
  if (!sameSite(request)) return problem(403, "Origen no permitido.");
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    Number(request.headers.get("content-length")) > 10000
  )
    return problem(400, "Solicitud inválida.");
  const raw = await request.text();
  if (raw.length > 10000) return problem(413, "Solicitud demasiado grande.");
  const parsed = actions.safeParse(
    await Promise.resolve()
      .then(() => JSON.parse(raw))
      .catch(() => null),
  );
  if (!parsed.success)
    return problem(422, "Revisa los campos, enlaces y horarios.");
  const input = parsed.data;
  if (
    input.action === "campaign" &&
    input.details.product === "sponsor" &&
    !adSpace(input.target)
  )
    return problem(422, "Elige un espacio publicitario válido.");
  const guest = ["vote", "view", "report", "create", "save"].includes(
    input.action,
  );
  const user = guest ? null : await organizer();
  if (!guest && !user)
    return problem(401, "Inicia sesión en el portal para continuar.");
  const jar = await cookies();
  const address =
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0] ||
    jar.get("gye-listas")?.value ||
    "guest";
  if (guest && limited(createHash("sha256").update(address).digest("hex")))
    return problem(429, "Espera un minuto antes de volver a intentar.");
  if (input.action === "create") {
    const { ideas } = await catalog();
    if (input.plan.stops.some((s) => !ideas.some((i) => i.id === s.id)))
      return problem(
        422,
        "Alguna parada ya no está disponible. Actualiza el plan.",
      );
  }
  if (input.action === "football") {
    if (!user) return problem(401, "Inicia sesión para continuar.");
    const check = await user.db.rpc("city_member", {
      input: { action: "football" },
    });
    if (check.error)
      return problem(
        403,
        "Solo el equipo editorial puede sincronizar la agenda.",
      );
    const { sync } = await import("@/scripts/sync");
    const result = await sync("ligapro");
    refreshAgenda();
    if (!result.ok)
      return problem(
        502,
        "Falló la sincronización. Revisa el historial de fuentes.",
      );
    return reply({ total: result.imported });
  }
  let visitor = jar.get("gye-listas")?.value;
  if (guest && !visitor) {
    visitor = randomUUID();
    jar.set("gye-listas", visitor, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 30 * 86400,
      secure: request.url.startsWith("https:"),
    });
  }
  const { data, error } = user
    ? await user.db.rpc("city_member", { input })
    : await writer.rpc("city_public", {
        input: {
          ...input,
          visitor: createHash("sha256").update(visitor!).digest("hex"),
        },
      });
  if (error) {
    if (error.code === "42501")
      return problem(403, "Tu cuenta no tiene permiso para esta acción.");
    if (error.code === "PT403")
      return problem(403, "Confirma tu correo en Mi cuenta antes de enviar.");
    if (error.code === "PT409")
      return problem(409, "El contenido cambió. Actualiza la página.");
    if (error.code === "PT404")
      return problem(404, "La lista ya no está disponible.");
    if (error.code === "PT429")
      return problem(429, "Espera antes de volver a enviar.");
    return problem(
      503,
      "El servicio de la comunidad no está disponible en este momento.",
    );
  }
  if (
    [
      "approve",
      "close",
      "hide",
      "restore",
      "withdraw",
      "pin",
      "unpin",
    ].includes(input.action)
  ) {
    revalidateTag("ciudad", { expire: 0 });
    refreshAgenda();
  }
  if (input.action === "approve") {
    const notices = await notifySponsors(input.id);
    if (notices.sent) return reply({ ...data, notification: "sent" });
  }
  if (input.action === "mine" && Array.isArray(data?.rows)) {
    const routes = await publicRoutes();
    return reply({
      ...data,
      rows: data.rows.map((row: { kind: string; target: string }) => {
        const route =
          row.kind === "business"
            ? routes.find((r) => r.kind === "business" && r.key === row.target)
            : undefined;
        return { ...row, publicPath: route?.path, handle: route?.handle };
      }),
    });
  }
  if (input.action === "desk" && Array.isArray(data?.rows)) {
    const states = await noticeStates();
    return reply({
      ...data,
      rows: data.rows.map((row: { id: string }) => ({
        ...row,
        notification: states[row.id],
      })),
    });
  }
  return reply(data);
}
