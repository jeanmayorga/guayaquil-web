import { listingTag } from "@/app/events/listing";
import { revalidateTag, revalidatePath } from "next/cache";
import { deliver } from "@/scripts/alerts";
import { synchronize } from "@/scripts/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const result = await synchronize();
  if (result.total) {
    revalidateTag(listingTag, { expire: 0 });
    revalidatePath("/");
    revalidatePath("/mis-planes");
    revalidatePath("/futbol");
    revalidatePath("/futbol/[estadio]", "page");
    revalidatePath("/events", "layout");
    revalidatePath("/planes/[slug]", "page");
    revalidatePath("/sitemap.xml");
  }
  if (result.ok)
    await deliver().catch(() =>
      console.error("No se completó la entrega de avisos"),
    );
  return Response.json(result, { status: result.ok ? 200 : 502 });
}
