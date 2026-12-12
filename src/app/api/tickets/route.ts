import { submission } from "@/lib/tickets/validation";
import { readInput } from "@/lib/tickets/http";
import { problem, reply } from "@/lib/organizer/session";

export async function POST(request: Request) {
  const input = await readInput(request, submission);
  if (input instanceof Response) return input;
  const { writer } = await import("@/scripts/writer");
  const { data, error } = await writer.rpc("submit_ticket", { input });
  if (!error && data)
    return reply({ reference: data.slice(0, 8).toUpperCase() }, 201);
  if (error?.code === "PT429")
    return problem(429, "Demasiados envíos. Intenta de nuevo en una hora.");
  if (error?.code === "PT409")
    return problem(409, "Ya recibimos un envío similar hace unos minutos.");
  if (error?.code === "PT422")
    return problem(
      422,
      input.action === "offer"
        ? "Esta función ya no está disponible. Actualiza la página y elige otra."
        : "Cambió la disponibilidad. Actualiza la página para consultar los tickets que quedan.",
    );
  return problem(
    503,
    "No pudimos registrar tu solicitud. Intenta de nuevo en unos minutos.",
  );
}
