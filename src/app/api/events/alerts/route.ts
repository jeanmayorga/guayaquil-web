import { z } from "zod";
import { createHash } from "node:crypto";
import { writer } from "@/scripts/writer";
import { validEndpoint } from "@/scripts/alerts";
import { snapshot } from "@/lib/alert-changes";
import { alertEvents } from "@/app/events/actions";

const owner = z.object({ token: z.uuid() });
const plans = owner.extend({
  saved: z
    .array(
      z
        .string()
        .min(1)
        .max(240)
        .regex(/^[a-z0-9_-]+$/i),
    )
    .max(500),
});
const subscription = plans.extend({
  news: z.boolean(),
  weekly: z.boolean().default(false),
  weeklyCinema: z.boolean().default(false),
  subscription: z.object({
    endpoint: z.string().max(2048).refine(validEndpoint),
    keys: z.object({
      p256dh: z.string().regex(/^B[\w-]{86}$/),
      auth: z.string().regex(/^[\w-]{22}$/),
    }),
  }),
});
function error(status = 400) {
  return Response.json({ ok: false }, { status });
}
async function update(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (
    !host ||
    !(
      origin === "https://" + host ||
      (/^((localhost)|(127\.0\.0\.1))(:\d+)?$/.test(host) &&
        origin === "http://" + host)
    )
  )
    return error(403);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return error(415);
  if (Number(request.headers.get("content-length")) > 64000) return error(413);
  const raw = await request.text();
  if (raw.length > 64000) return error(413);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return error();
  }
  const parsed = owner.safeParse(body);
  if (!parsed.success) return error();
  const owner_hash = createHash("sha256")
    .update(parsed.data.token)
    .digest("hex");
  const table = writer.from("agenda_push");
  if (request.method === "DELETE") {
    const result = await table.delete().eq("owner_hash", owner_hash);
    return result.error ? error(503) : Response.json({ ok: true });
  }
  const updated_at = new Date().toISOString();
  if (request.method === "PATCH") {
    const input = plans.safeParse(body);
    if (!input.success) return error();
    const result = await table
      .update({ saved: input.data.saved, updated_at })
      .eq("owner_hash", owner_hash)
      .select("owner_hash")
      .maybeSingle();
    return result.error
      ? error(503)
      : result.data
        ? Response.json({ ok: true })
        : error(404);
  }
  const input = subscription.safeParse(body);
  if (!input.success) return error();
  const { subscription: sub, news, saved } = input.data;
  // Al actualizar otros avisos, conservar también las preventas ya notificadas.
  const previous = await table
    .select("snapshot")
    .eq("owner_hash", owner_hash)
    .maybeSingle();
  if (previous.error) return error(503);
  const seen = previous.data?.snapshot?.$cine;
  const last = previous.data?.snapshot?.$cinemaWeek?.last;
  const { error: err } = await table.upsert(
    {
      owner_hash,
      ...sub,
      news,
      weekly: input.data.weekly,
      saved,
      updated_at,
      snapshot: {
        ...snapshot(await alertEvents()),
        ...(seen ? { $cine: seen } : {}),
        $cinemaWeek: { enabled: input.data.weeklyCinema, last },
      },
    },
    { onConflict: "owner_hash" },
  );
  return err ? error(503) : Response.json({ ok: true });
}
export const POST = update,
  DELETE = update,
  PATCH = update;
