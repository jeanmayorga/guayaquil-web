import { selection, choose } from "@/lib/weekly/model";
import { quote } from "@/lib/weekly/quote";
import { readInput } from "@/lib/tickets/http";
import { problem } from "@/lib/organizer/session";
import { weeklyCatalog } from "@/lib/weekly/catalog";
import { artwork } from "@/lib/weekly/render";
const hits = new Map<string, number>();
let minute = 0;
export async function POST(request: Request) {
  const draft = await readInput(request, selection);
  if (draft instanceof Response) return draft;
  const now = Math.floor(Date.now() / 60000);
  if (minute !== now) {
    minute = now;
    hits.clear();
  }
  const key =
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    "local";
  const n = hits.get(key) || 0;
  if (n >= 60 || hits.size > 5000)
    return problem(429, "Espera un minuto antes de crear otra muestra.");
  hits.set(key, n + 1);
  const poster = choose(await weeklyCatalog(), draft);
  if (!poster)
    return problem(
      422,
      "Selecciona de una a cuatro funciones del mismo lugar en siete días.",
    );
  return new Response(await artwork(poster, "sample"), {
    headers: {
      "Content-Type": "image/png",
      "X-Cartelera": quote(poster),
      "Cache-Control": "private, no-store",
    },
  });
}
