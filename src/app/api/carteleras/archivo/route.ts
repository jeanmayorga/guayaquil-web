import { z } from "zod";
import { organizer, problem } from "@/lib/organizer/session";
import { member } from "@/lib/weekly/orders";
import { artwork } from "@/lib/weekly/render";
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const id = q.get("id"),
    format = q.get("format");
  if (
    !z.uuid().safeParse(id).success ||
    (format !== "pdf" && format !== "story")
  )
    return problem(400, "Archivo inválido.");
  const session = await organizer();
  if (!session) return problem(401, "Inicia sesión para descargar.");
  const order = await member(session.db, { action: "get", id });
  if (order instanceof Response) return order;
  if (order.status !== "paid")
    return problem(403, "Se necesita un pago confirmado.");
  const pdf = format === "pdf";
  return new Response(await artwork(order.poster, format), {
    headers: {
      "Content-Type": pdf ? "application/pdf" : "image/png",
      "Content-Disposition":
        'attachment; filename="cartelera-' +
        order.id.slice(0, 8) +
        (pdf ? '.pdf"' : '.png"'),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
