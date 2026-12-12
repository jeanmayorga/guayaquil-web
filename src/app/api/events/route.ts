import { NextResponse } from "next/server";
import { getCards, getEvents } from "@/app/events/actions";
import { localNow } from "@/app/events/calendar";
import { z } from "zod";

export const dynamic = "force-dynamic";

const params = z.object({
  tab: z
    .union([
      z.enum([
        "all",
        "past",
        "today",
        "weekend",
        "this-week",
        "this-month",
        "next-month",
      ]),
      z.string().regex(/^20\d{2}-(0[1-9]|1[012])$/),
    ])
    .default("all"),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(100),
  view: z.enum(["full", "cards"]).default("full"),
  query: z.string().trim().max(120).optional(),
});

export async function GET(request: Request) {
  const parsed = params.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "Filtros no válidos" }, { status: 400 });
  try {
    const { view, ...options } = parsed.data;
    const events =
      view === "cards" ? await getCards(options) : await getEvents(options);
    // El contenido del archivo sin búsqueda es igual para todos los visitantes.
    // No guardar texto de búsqueda, respuestas de error o la cartelera en vivo.
    const headers = new Headers({
      "Cache-Control": "private, no-store",
      ...(view === "cards" ? { "Access-Control-Allow-Origin": "*" } : {}),
    });
    // Una ficha de organizador puede retirarse en cualquier momento.
    if (
      options.tab === "past" &&
      !options.query &&
      !events.some((event) => event.slug.startsWith("org-"))
    ) {
      headers.set("Cache-Control", "public, max-age=0, must-revalidate");
      headers.set(
        "Vercel-CDN-Cache-Control",
        "public, s-maxage=300, stale-while-revalidate=60",
      );
    }
    return NextResponse.json(
      {
        events,
        lastCacheUpdate: localNow() + "-05:00",
      },
      { headers },
    );
  } catch (error) {
    console.error("Error al consultar la agenda", error);
    return NextResponse.json(
      { error: "No se pudo consultar la agenda" },
      { status: 503 },
    );
  }
}
