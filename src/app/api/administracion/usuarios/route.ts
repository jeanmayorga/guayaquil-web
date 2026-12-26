import { organizer, problem, reply } from "@/lib/organizer/session";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const page = Number(new URL(request.url).searchParams.get("pagina") ?? 0);
  if (!Number.isInteger(page) || page < 0 || page > 100000)
    return problem(400, "Página inválida.");
  const session = await organizer();
  if (!session) return problem(401, "Inicia sesión.");
  const { data, error } = await session.db.rpc("plan_accounts", {
    page_number: page,
  });
  if (error)
    return error.code === "42501"
      ? problem(403, "Se requiere acceso editorial.")
      : problem(503, "No pudimos cargar las cuentas.");
  return reply(data);
}
