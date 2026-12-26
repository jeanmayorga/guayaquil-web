import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { organizer, problem, reply, sameSite } from "@/lib/organizer/session";
import { planInput, privateSignals } from "@/lib/organizer/plan-input";

export const dynamic = "force-dynamic";
const scope = (id: string) =>
  createHash("sha256")
    .update("planes:" + id)
    .digest("hex");
const unavailable = () =>
  problem(503, "No se pudieron sincronizar tus planes. Inténtalo de nuevo.");

export async function GET() {
  if (
    !(await cookies())
      .getAll()
      .some((c) => /^gye-organizador(\.\d+)?$/.test(c.name))
  )
    return reply({ account: null });
  const session = await organizer();
  if (!session)
    return problem(401, "La sesión no está disponible. Vuelve a entrar.");
  const { data, error } = await session.db.rpc("my_plans", {
    input: { action: "read" },
  });
  if (error) return unavailable();
  return reply({
    account: { scope: scope(session.id), email: session.email, ...data },
  });
}

export async function POST(request: Request) {
  if (!sameSite(request)) return problem(403, "Origen no permitido.");
  const size = Number(request.headers.get("content-length"));
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    !Number.isInteger(size) ||
    size < 1 ||
    size > 124000
  )
    return problem(400, "Solicitud inválida.");
  const parsed = planInput.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return problem(422, "Revisa los planes seleccionados.");
  const session = await organizer();
  if (!session || scope(session.id) !== parsed.data.scope)
    return problem(
      401,
      "Cambió tu sesión. Actualiza tus planes antes de continuar.",
    );
  const { scope: expectedScope, ...input } = parsed.data;
  const record =
    !privateSignals(request) && request.headers.get("x-plan-privacy") !== "1";
  if (!record && input.action === "consent" && input.enabled)
    return problem(403, "Tu navegador ha desactivado la medición.");
  if (!record && input.action === "view") return reply({ ok: true });
  const { data, error } = await session.db.rpc("my_plans", {
    input: { ...input, record },
  });
  if (error?.code === "PT409")
    return problem(
      409,
      "Puedes guardar hasta 500 favoritos. Quita alguno para añadir más.",
    );
  if (error) return unavailable();
  if (input.action === "view") return reply({ ok: true });
  return reply({
    account: { scope: expectedScope, email: session.email, ...data },
  });
}
