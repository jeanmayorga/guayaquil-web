import { notifySponsors } from "@/lib/local/notice-queue";
import { writer } from "@/scripts/writer";
import { settle } from "@/lib/shop/gateway";
import { config } from "@/lib/weekly/payphone";
import { reply, problem } from "@/lib/organizer/session";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

// Solo concilia pedidos existentes. Nunca prepara un cobro nuevo.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret)
    return problem(401, "Acceso restringido.");
  const [notices, billing] = await Promise.all([
    notifySponsors(),
    verifyPending(),
  ]);
  if (billing instanceof Response) return billing;
  return reply(
    { ...billing, notices },
    billing.errors || notices.waiting ? 503 : 200,
  );
}
async function verifyPending() {
  if (!config()) return problem(503, "Pago sin configurar.");
  const { data, error } = await writer.rpc("sponsor_waiting");
  if (error || !Array.isArray(data))
    return problem(503, "No se pudo consultar la cola.");
  let paid = 0,
    errors = 0;
  for (let i = 0; i < data.length; i += 8) {
    const outcomes = await Promise.allSettled(
      data.slice(i, i + 8).map((ref: string) => settle(ref)),
    );
    for (const result of outcomes) {
      if (result.status === "rejected") errors++;
      else if (result.value === "paid") paid++;
    }
  }
  return { checked: data.length, paid, errors };
}
