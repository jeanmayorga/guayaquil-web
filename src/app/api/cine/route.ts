import { writer } from "@/scripts/writer";
import { show } from "@/lib/city/cinema";
import { localNow } from "@/app/events/calendar";
import { revalidateTag } from "next/cache";
export async function POST(request: Request) {
  const token = process.env.CINEMA_SYNC_TOKEN;
  if (!token || request.headers.get("authorization") !== "Bearer " + token)
    return new Response(null, { status: 401 });
  if (Number(request.headers.get("content-length")) > 500000)
    return new Response(null, { status: 413 });
  const parsed = show
    .array()
    .min(1)
    .max(1500)
    .safeParse(await request.json().catch(() => null));
  const day = localNow().slice(0, 10);
  if (!parsed.success || parsed.data.some((s) => s.time.slice(0, 10) !== day))
    return new Response(null, { status: 422 });
  const { error } = await writer.rpc("city_public", {
    input: { action: "cinema", shows: parsed.data },
  });
  if (error) return new Response(null, { status: 503 });
  revalidateTag("cine", { expire: 0 });
  return Response.json({ count: parsed.data.length });
}
