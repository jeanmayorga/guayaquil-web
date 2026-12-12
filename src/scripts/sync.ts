import { localNow } from "../app/events/calendar";
import meet2go from "./scrap-meet2go-events";
import ticketshow from "./scrap-ticketshow-events";
import { preparePartner, type Partner, syncPartner } from "./partners";
import { syncFootball } from "./football";
import { writer } from "./writer";

const tasks = {
  m2g: meet2go,
  ts: ticketshow,
  ligapro: syncFootball,
  exito: () => syncPartner("exito"),
  smart: () => syncPartner("smart"),
  bp: () => syncPartner("bp"),
  omt: () => syncPartner("omt"),
};
export type Provider = keyof typeof tasks;
export const providers = Object.keys(tasks) as Provider[];

async function items(provider: Provider) {
  const query = writer
    .from("events")
    .select("slug,tickets,sale_status")
    .like("slug", provider + "-%")
    .neq("sale_status", "inactive");
  const { data, error } = await (provider === "ligapro"
    ? query.gt("start_at", localNow())
    : query.gte("visible_until", localNow()));
  if (error) throw error;
  return data;
}

export async function sync(
  provider: Provider,
  batch?: PromiseSettledResult<Awaited<ReturnType<typeof preparePartner>>>,
  start = Date.now(),
) {
  const stats = {
    provider,
    ok: false,
    duration_ms: 0,
    imported: 0,
    added: 0,
    duplicates: 0,
    missing_prices: 0,
    failed: 0,
    pending: [] as string[],
    quality_warnings: 0,
  };
  try {
    const previous = await items(provider);
    if (batch?.status === "rejected") throw batch.reason;
    const result = batch
      ? await syncPartner(provider as Partner, false, batch.value)
      : await tasks[provider]();
    stats.imported = typeof result === "number" ? result : result.imported;
    stats.duplicates = typeof result === "number" ? 0 : result.duplicates;
    stats.pending = typeof result === "number" ? [] : result.pending;
    stats.failed = stats.pending.length;
    const after = await items(provider);
    const floor = (tickets: { price: number }[] | null) =>
      Math.min(
        ...(tickets ?? []).map((t) => Number(t.price)).filter((p) => p > 0),
      );
    for (const row of after) {
      const old = floor(previous.find((x) => x.slug === row.slug)?.tickets),
        updated = floor(row.tickets);
      if (
        (Number.isFinite(old) && (updated < old / 2 || updated > old * 2)) ||
        row.tickets?.some((t: { note?: string }) => t.note)
      ) {
        stats.quality_warnings++;
        console.warn("Revisar precio", row.slug);
      }
    }
    const known = new Set(previous.map((x) => x.slug));
    stats.added = after.filter((x) => !known.has(x.slug)).length;
    stats.missing_prices = after.filter(
      (x) =>
        !x.tickets?.length &&
        !["exchange", "postponed"].includes(x.sale_status),
    ).length;
    stats.ok =
      !stats.failed && stats.imported + stats.duplicates >= after.length;
    if (!stats.ok)
      console.error(
        "Agenda incompleta",
        provider,
        previous.length,
        stats.imported,
      );
  } catch (error) {
    stats.failed++;
    console.error(
      "Error de importación",
      provider,
      error instanceof Error
        ? error.message
        : String((error as { message?: string })?.message),
    );
  }
  stats.duration_ms = Date.now() - start;
  try {
    const { error } = await writer.from("agenda_runs").insert(stats);
    if (error) throw error;
  } catch {
    console.error("No se pudo registrar la importación", provider);
    stats.ok = false;
  }
  console.log("agenda_sync", JSON.stringify(stats));
  return stats;
}

export async function synchronize() {
  // La segunda ronda contrasta duplicados con la cartelera ya importada.
  const results = await Promise.all([sync("m2g"), sync("ts"), sync("ligapro")]);
  // Descargas concurrentes, escrituras en orden para detectar duplicados entre fuentes.
  const keys: Partner[] = ["exito", "smart", "bp", "omt"];
  const start = Date.now();
  const batches = await Promise.allSettled(keys.map(preparePartner));
  for (const [i, key] of keys.entries())
    results.push(await sync(key, batches[i], start));
  return {
    ok: results.every((r) => r.ok),
    total: results.reduce((n, r) => n + r.imported, 0),
    results,
  };
}
