import { z } from "zod";
import { organizer, problem } from "@/lib/organizer/session";
import { weeklyCatalog } from "@/lib/weekly/catalog";
import { styleSchema } from "@/lib/weekly/model";
import { singlePoster } from "@/lib/weekly/render";
import { quote } from "@/lib/weekly/quote";
import { eventLink, type PosterFile } from "@/lib/shop/services";
const hits = new Map<string, number>();
let minute = 0;
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams,
    id = q.get("id"),
    fmt = q.get("format");
  if (fmt !== "post" && fmt !== "story" && fmt !== "link")
    return problem(422, "Formato no disponible.");
  let file: PosterFile;
  if (id) {
    if (!z.uuid().safeParse(id).success)
      return problem(422, "Revisa el pedido.");
    const session = await organizer();
    if (!session) return problem(401, "Inicia sesión para descargar.");
    const { data, error } = await session.db.rpc("service_member", {
      input: { action: "poster", id },
    });
    if (error || !data) return problem(404, "Afiche no disponible.");
    file = data;
  } else {
    const now = Math.floor(Date.now() / 60000);
    if (minute !== now) {
      minute = now;
      hits.clear();
    }
    const ip =
      req.headers.get("x-vercel-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      "local";
    const n = hits.get(ip) || 0;
    if (n >= 40 || hits.size > 5000)
      return problem(429, "Espera antes de pedir otra muestra.");
    hits.set(ip, n + 1);
    const style = styleSchema.safeParse(q.get("style"));
    const entry = (await weeklyCatalog()).find((e) => e.key === q.get("key"));
    if (!style.success || !entry)
      return problem(422, "El evento no está disponible.");
    file = { entry, style: style.data };
  }
  if (fmt === "link") return Response.redirect(eventLink(file.entry.slug), 303);
  return new Response(await singlePoster(file, fmt, !id), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "private, no-store",
      "X-Afiche": quote({ style: file.style, entries: [file.entry] }),
      ...(id
        ? {
            "Content-Disposition":
              'attachment; filename="afiche-' + fmt + '.png"',
          }
        : {}),
    },
  });
}
