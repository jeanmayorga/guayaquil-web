import { includeEventPaths } from "@/app/events/services";
import { organizer, problem, reply } from "@/lib/organizer/session";
import { readInput } from "@/lib/tickets/http";
import { moderation } from "@/lib/tickets/validation";

const denied = () =>
  problem(403, "Esta cuenta no tiene acceso a la bandeja del equipo.");

export async function GET() {
  const session = await organizer();
  if (!session) return reply({ email: null });
  const { data, error } = await session.db.rpc("ticket_inbox");
  if (error?.code === "42501") return denied();
  if (error) return problem(503, "No pudimos abrir la bandeja de tickets.");
  return reply({
    email: session.email,
    items: await includeEventPaths(session.db, data),
  });
}

export async function POST(request: Request) {
  const input = await readInput(request, moderation);
  if (input instanceof Response) return input;
  const session = await organizer();
  if (!session) return problem(401, "La sesión terminó. Vuelve a entrar.");
  const { error } = await session.db.rpc("review_ticket", { input });
  if (error?.code === "42501") return denied();
  if (error?.code === "PT409")
    return problem(
      409,
      "La solicitud cambió o la función ya no está vigente. Actualiza la bandeja.",
    );
  if (error)
    return problem(503, "No pudimos guardar el cambio. Vuelve a intentarlo.");
  return reply({ ok: true });
}
