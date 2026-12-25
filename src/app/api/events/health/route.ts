import { providers } from "@/scripts/sync";
import { writer } from "@/scripts/writer";

export const dynamic = "force-dynamic";
export async function GET() {
  const { data, error } = await writer
    .from("agenda_runs")
    .select(
      "provider,created_at,ok,imported,added,missing_prices,duplicates,duration_ms,failed,quality_warnings",
    )
    .order("created_at", { ascending: false })
    .limit(48);
  if (error) return Response.json({ ok: false }, { status: 503 });
  const sources = providers.map((provider) => {
    const result = data.find((row) => row.provider === provider);
    const stale =
      !result || Date.now() - Date.parse(result.created_at) > 14 * 3600_000;
    return {
      provider,
      ...result,
      stale,
      state: !result
        ? "waiting"
        : !result.ok
          ? "failed"
          : stale
            ? "stale"
            : "ok",
    };
  });
  const ok = sources.every((r) => r.ok && !r.stale);
  return Response.json(
    { ok, sources },
    {
      status: ok ? 200 : 503,
      headers: { "Cache-Control": "public, s-maxage=60" },
    },
  );
}
