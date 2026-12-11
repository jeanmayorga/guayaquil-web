import { localNow } from "../app/events/calendar";
import meet2go from "./scrap-meet2go-events";
import ticketshow from "./scrap-ticketshow-events";
import { syncPartner } from "./partners";
import { writer } from "./writer";

const tasks = {
  m2g: meet2go,
  ts: ticketshow,
  exito: () => syncPartner("exito"),
  smart: () => syncPartner("smart"),
  bp: () => syncPartner("bp"),
  omt: () => syncPartner("omt"),
};
export type Provider = keyof typeof tasks;
export const providers = Object.keys(tasks) as Provider[];

async function items(provider: Provider) {
  const { data, error } = await writer
    .from("events")
    .select("slug,tickets,sale_status")
    .like("slug", provider + "-%")
    .neq("sale_status", "inactive")
    .gte("end_at", localNow());
  if (error) throw error;
  return data;
}

async function sync(provider: Provider) {
  const start = Date.now();
  const stats = {
    provider,
    ok: false,
    duration_ms: 0,
    imported: 0,
    added: 0,
    duplicates: 0,
    missing_prices: 0,
  };
  try {
    const previous = await items(provider);
    const result = await tasks[provider]();
    stats.imported = typeof result === "number" ? result : result.imported;
    stats.duplicates = typeof result === "number" ? 0 : result.duplicates;
    const after = await items(provider);
    const known = new Set(previous.map((x) => x.slug));
    stats.added = after.filter((x) => !known.has(x.slug)).length;
    stats.missing_prices = after.filter(
      (x) =>
        !x.tickets?.length &&
        !["exchange", "postponed"].includes(x.sale_status),
    ).length;
    stats.ok = stats.imported + stats.duplicates >= previous.length * 0.5;
    if (!stats.ok)
      console.error(
        "Agenda incompleta",
        provider,
        previous.length,
        stats.imported,
      );
  } catch (error) {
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
  // La segunda ronda comprueba duplicados frente a las dos fuentes principales.
  const results = await Promise.all([sync("m2g"), sync("ts")]);
  for (const key of providers.slice(2)) results.push(await sync(key));
  return {
    ok: results.every((r) => r.ok),
    total: results.reduce((n, r) => n + r.imported, 0),
    results,
  };
}
