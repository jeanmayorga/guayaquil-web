import { NextResponse } from "next/server";
import { getEvents } from "@/app/events/actions";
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
  query: z.string().trim().max(120).optional(),
});

export async function GET(request: Request) {
  const parsed = params.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success)
    return NextResponse.json({ error: "Filtros no válidos" }, { status: 400 });
  try {
    const events = await getEvents(parsed.data);
    return NextResponse.json({
      events,
      lastCacheUpdate: localNow() + "-05:00",
    });
  } catch (error) {
    console.error("Error al consultar la agenda", error);
    return NextResponse.json(
      { error: "No se pudo consultar la agenda" },
      { status: 503 },
    );
  }
}
