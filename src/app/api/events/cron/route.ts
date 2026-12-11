import { revalidatePath } from "next/cache";
import scrapMeet2Go from "@/scripts/scrap-meet2go-events";
import scrapTicketShow from "@/scripts/scrap-ticketshow-events";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret) {
    return Response.json({ ok: false }, { status: 401 });
  }

  const results = await Promise.allSettled([scrapMeet2Go(), scrapTicketShow()]);
  const sources = ["meet2go", "ticketshow"];
  const counts: Record<string, number | null> = {};
  let total = 0;
  let ok = true;
  results.forEach((result, i) => {
    const source = sources[i];
    if (result.status === "rejected") {
      ok = false;
      counts[source] = null;
      console.error("Falló la sincronización", source, result.reason);
    } else {
      counts[source] = result.value;
      total += result.value;
    }
  });

  if (total) {
    revalidatePath("/");
    revalidatePath("/events", "layout");
    revalidatePath("/sitemap.xml");
  }
  return Response.json({ ok, total, counts }, { status: ok ? 200 : 502 });
}
