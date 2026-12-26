import { createHash } from "node:crypto";
import { z } from "zod";
import { sections, actions, type Metrics } from "@/lib/city/metrics";
import { labelPattern } from "@/lib/city/campaign";
import { readInput } from "@/lib/tickets/http";
import { organizer, problem, reply } from "@/lib/organizer/session";
import { writer } from "@/scripts/writer";
export const dynamic = "force-dynamic";
const label = z.string().regex(labelPattern);
const input = z
  .strictObject({
    visit: z.boolean().optional(),
    section: z.enum(Object.keys(sections)),
    action: z.enum(["view", ...Object.keys(actions)]),
    campaign: z
      .strictObject({
        entry: z.boolean(),
        tags: z.strictObject({
          utm_source: label,
          utm_medium: label.optional(),
          utm_campaign: label.optional(),
          utm_content: label.optional(),
          utm_term: label.optional(),
        }),
      })
      .optional(),
  })
  .refine(
    (row) => (!row.campaign?.entry && !row.visit) || row.action === "view",
  )
  .or(z.strictObject({ visit: z.literal(true) }));
const limits = new Map<string, number>();
let windowMinute = -1;
// Límite por instancia. Se descarta la clave al cambiar el minuto.
function limited(request: Request) {
  const minute = Math.floor(Date.now() / 60000);
  if (minute !== windowMinute) {
    limits.clear();
    windowMinute = minute;
  }
  const address =
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for") ||
    "local";
  const key = createHash("sha256")
    .update(minute + ":" + address)
    .digest("hex");
  const n = limits.get(key) ?? 0;
  if (n >= 90 || (!n && limits.size >= 10000)) return true;
  limits.set(key, n + 1);
  return false;
}
export async function POST(request: Request) {
  const record = await readInput(request, input);
  if (record instanceof Response) return record;
  if (limited(request)) return new Response(null, { status: 429 });
  if (
    process.env.VERCEL_ENV !== "production" ||
    request.headers.get("sec-gpc") === "1" ||
    request.headers.get("dnt") === "1" ||
    /bot\b|crawler|spider|headlesschrome|lighthouse|facebookexternalhit/i.test(
      request.headers.get("user-agent") ?? "",
    )
  )
    return new Response(null, { status: 204 });
  if (record.visit) {
    const { error } = await writer.rpc("count_plan_visit");
    if (!("section" in record))
      return new Response(null, { status: error ? 503 : 204 });
  }
  const keys = {
    section_key: record.section,
    action_key: record.action,
  };
  const { error } = record.campaign
    ? await writer.rpc("record_campaign_metric", {
        ...keys,
        ...record.campaign,
      })
    : await writer.rpc("record_city_metric", keys);
  return new Response(null, { status: error ? 503 : 204 });
}
export async function GET() {
  const user = await organizer();
  if (!user) return problem(401, "Inicia sesión para consultar las métricas.");
  const { data, error } = await user.db.rpc("city_metrics");
  if (error)
    return error.code === "42501"
      ? problem(403, "Se requiere acceso editorial.")
      : problem(503, "No se pudieron actualizar las métricas.");
  // El informe histórico de Google se conserva en privado, fuera del panel.
  const {
    today,
    since,
    daily,
    campaignSince,
    campaigns,
    subscriptions,
    lists,
    saved,
    tickets,
  } = data as Metrics;
  return reply({
    today,
    since,
    daily,
    campaignSince,
    campaigns,
    subscriptions,
    lists,
    saved,
    tickets,
  });
}
