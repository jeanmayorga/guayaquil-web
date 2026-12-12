import { NextResponse } from "next/server";
import { getEvent } from "@/app/events/services";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug");
  if (!slug || slug.length > 300)
    return NextResponse.json({ event: null }, { status: 400 });
  try {
    const data = await getEvent(slug);
    return NextResponse.json(data, { status: data.event ? 200 : 404 });
  } catch (error) {
    console.error("Error al consultar el evento", error);
    return NextResponse.json(
      { error: "No se pudo consultar el evento" },
      { status: 503 },
    );
  }
}
