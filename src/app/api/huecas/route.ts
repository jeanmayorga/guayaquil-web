import { z } from "zod";
import { organizer, problem, reply, sameSite } from "@/lib/organizer/session";
import { writer } from "@/scripts/writer";
import { cityData, approvedDining } from "@/lib/city/data";
import { withHuecas } from "@/lib/local/food";
export async function GET() {
  const session = await organizer();
  const { data, error } = await (session?.db ?? writer).rpc("taste", {
    input: { action: session ? "mine" : "totals" },
  });
  return error
    ? problem(503, "No se pudo cargar la votación.")
    : reply({ ...data, signed: !!session });
}
export async function POST(req: Request) {
  if (!sameSite(req)) return problem(403, "Origen inválido.");
  if (
    !Number(req.headers.get("content-length")) ||
    Number(req.headers.get("content-length")) > 512
  )
    return problem(413, "Revisa la selección.");
  const choice = z
    .strictObject({ choice: z.string().max(140).nullable() })
    .safeParse(await req.json().catch(() => null));
  if (!choice.success) return problem(422, "Revisa tu voto.");
  const user = await organizer();
  if (!user) return problem(401, "Inicia sesión para votar.");
  if (
    choice.data.choice !== null &&
    !withHuecas(approvedDining(await cityData())).some(
      (i) => i.id === choice.data.choice,
    )
  )
    return problem(422, "Este lugar no está disponible.");
  const { data, error } = await user.db.rpc("taste", {
    input: { action: "vote", ...choice.data },
  });
  if (error)
    return problem(403, "Confirma tu correo en Mi cuenta antes de votar.");
  return reply({ ...data, signed: true });
}
