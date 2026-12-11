import { revalidatePath } from "next/cache";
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
    revalidatePath("/");
    revalidatePath("/events", "layout");
    revalidatePath("/planes/[slug]", "page");
    revalidatePath("/sitemap.xml");
  }
  return Response.json(result, { status: result.ok ? 200 : 502 });
}
