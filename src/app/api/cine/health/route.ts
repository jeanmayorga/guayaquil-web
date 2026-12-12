import { cinema } from "@/lib/city/data";
import { localNow } from "@/app/events/calendar";
import { coverage } from "@/lib/city/coverage";
export const dynamic = "force-dynamic";
export async function GET() {
  const now = localNow();
  const status = coverage(await cinema(now.slice(0, 10)), now);
  return Response.json(status, {
    status: status.ok ? 200 : 503,
    headers: { "Cache-Control": "public,s-maxage=120" },
  });
}
