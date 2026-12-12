import { problem, sameSite } from "@/lib/organizer/session";
import type { z } from "zod";

export async function readInput<T>(request: Request, schema: z.ZodType<T>) {
  if (!sameSite(request)) return problem(403, "Origen no permitido.");
  const size = Number(request.headers.get("content-length"));
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    !size ||
    size > 4096
  )
    return problem(400, "Solicitud inválida.");
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (parsed.success) return parsed.data;
  const field = parsed.error.issues[0].path[0];
  const messages: Record<string, string> = {
    phone: "Escribe un número celular de Ecuador, por ejemplo 099 123 4567.",
    name: "Escribe tu nombre, sin números ni símbolos.",
    sector: "Indica solo la localidad, sin enlaces, contactos ni códigos.",
    price: "Escribe un precio mayor que cero con hasta dos decimales.",
    consent: "Confirma que el equipo puede contactarte.",
  };
  return problem(
    422,
    messages[String(field)] || "Revisa los datos del formulario.",
  );
}
