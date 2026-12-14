import { revalidateTag } from "next/cache";
import { organizer, reply, problem, sameSite } from "@/lib/organizer/session";
import { boardInput } from "@/lib/local/board";
export async function POST(req: Request) {
  if (!sameSite(req)) return problem(403, "Origen no permitido.");
  const length = Number(req.headers.get("content-length"));
  if (
    !length ||
    length > 8500 ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return problem(413, "Revisa el formato y tamaño de los datos.");
  const r = boardInput.safeParse(await req.json().catch(() => null));
  if (!r.success)
    return problem(
      422,
      "Revisa la categoría y los textos. Usa un enlace https en el campo correspondiente. Evita datos personales en la descripción.",
    );
  const session = await organizer();
  if (!session) return problem(401, "Inicia sesión para continuar.");
  const { data, error } = await session.db.rpc("local_board", {
    input: r.data,
  });
  if (error) {
    if (["PT403", "42501"].includes(error.code))
      return problem(403, "Confirma el correo y los permisos de tu cuenta.");
    if (error.code === "PT409")
      return problem(
        409,
        "Esta solicitud ya existe o cambió. Actualiza la página.",
      );
    if (error.code === "PT429")
      return problem(429, "Alcanzaste el límite de ocho solicitudes al día.");
    if (error.code === "PT422")
      return problem(
        422,
        "La publicación debe vencer en los próximos 90 días.",
      );
    if (error.code === "PT404")
      return problem(404, "No encontramos esa ficha en tu cuenta.");
    return problem(503, "No se pudo completar. Inténtalo de nuevo.");
  }
  if (["approve", "withdraw", "close"].includes(r.data.action))
    revalidateTag("comunidad", { expire: 0 });
  return reply(data);
}
