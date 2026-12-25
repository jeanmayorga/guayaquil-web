import { deliver } from "@/scripts/alerts";
import { coverage } from "@/lib/city/coverage";
import { cinema } from "@/lib/city/data";
import { writer } from "@/scripts/writer";
import { show, theatres, keepDailyPrices } from "@/lib/city/cinema";
import { localNow } from "@/app/events/calendar";
import { revalidateTag } from "next/cache";
import { cinemaFeed } from "@/scripts/cinema-feed";

export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const allowed = [process.env.CRON_SECRET, process.env.CINEMA_SYNC_TOKEN].some(
    (token) => token && auth === "Bearer " + token,
  );
  if (!allowed) return new Response(null, { status: 401 });
  try {
    const result = await update(await cinemaFeed());
    if (result.ok) {
      await deliver({ channel: "cine" }).catch(() =>
        console.error("No se completó la entrega de avisos de cine"),
      );
    }
    return result;
  } catch (e) {
    console.error(
      "No se actualizó la cartelera",
      e instanceof Error
        ? e.message.slice(0, 300)
        : "Error al consultar Multicines",
    );
    return Response.json({ ok: false }, { status: 502 });
  }
}
export async function POST(request: Request) {
  const token = process.env.CINEMA_SYNC_TOKEN;
  if (!token || request.headers.get("authorization") !== "Bearer " + token)
    return new Response(null, { status: 401 });
  if (Number(request.headers.get("content-length")) > 500000)
    return new Response(null, { status: 413 });
  return update(await request.json().catch(() => null));
}
async function update(input: unknown) {
  const parsed = show.array().min(1).max(1500).safeParse(input);
  const day = localNow().slice(0, 10);
  if (!parsed.success || parsed.data.some((s) => s.time.slice(0, 10) !== day))
    return new Response(null, { status: 422 });
  const previous = await writer.rpc("city_public", {
    input: { action: "movies" },
  });
  const shows = keepDailyPrices(
    parsed.data,
    previous.error ? [] : previous.data.flat(),
  );
  const { error } = await writer.rpc("city_public", {
    input: { action: "cinema", shows },
  });
  if (error) return new Response(null, { status: 503 });
  revalidateTag("cine", { expire: 0 });
  const health = coverage(await cinema(day), localNow());
  if (!health.ok)
    console.warn(
      "Cobertura incompleta de cines",
      health.sources.filter((s) => ["missing", "partial"].includes(s.state)),
    );
  const cinemas = new Set(parsed.data.map((s) => s.cinema)).size;
  const prices = parsed.data.filter((s) => s.priceCents).length;
  return Response.json({
    health,
    count: parsed.data.length,
    cinemas,
    prices,
    references: shows.filter((s) => s.priceCents).length,
    complete: cinemas === Object.keys(theatres).length,
  });
}
