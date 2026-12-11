import { pathToFileURL } from "node:url";
import { localNow } from "../app/events/calendar";

const fields = [
  "PAGE_VIEWS",
  "IMPRESSIONS",
  "CLICKS",
  "PAGE_VIEWS_RPM",
  "ESTIMATED_EARNINGS",
];
const dayMs = 86_400_000;

// Comparar semanas completas. Se omite el día del despliegue.
export function windows(release: string) {
  const pivot = Date.parse(release + "T00:00:00Z");
  if (
    !Number.isFinite(pivot) ||
    new Date(pivot).toISOString().slice(0, 10) !== release
  )
    throw Error("Fecha inválida, usa AAAA-MM-DD");
  const shift = (days: number) =>
    new Date(pivot + days * dayMs).toISOString().slice(0, 10);
  return [
    { period: "Antes", start: shift(-7), end: shift(-1) },
    { period: "Después", start: shift(1), end: shift(7) },
  ];
}

export function requestFor(start: string, end: string) {
  const url = new URL(
    "https://adsense.googleapis.com/v2/accounts/pub-9957192797804577/reports:generate",
  );
  const params = url.searchParams;
  params.set("currencyCode", "USD");
  params.set("dimensions", "OWNED_SITE_DOMAIN_NAME");
  params.set("filters", "OWNED_SITE_DOMAIN_NAME==guayaquil.app");
  for (const metric of fields) params.append("metrics", metric);
  for (const [k, value] of Object.entries({ startDate: start, endDate: end })) {
    value
      .split("-")
      .forEach((n, i) =>
        params.set(k + "." + ["year", "month", "day"][i], String(Number(n))),
      );
  }
  return url;
}

async function main() {
  const token = process.env.ADSENSE_REPORT_TOKEN;
  if (!token)
    throw Error("Falta ADSENSE_REPORT_TOKEN con acceso de lectura de AdSense.");
  const rows = [];
  for (const range of windows(process.argv[2] ?? "2026-12-11")) {
    if (range.end >= localNow().slice(0, 10)) {
      rows.push({ ...range, status: "Período incompleto" });
      continue;
    }
    const result = await fetch(requestFor(range.start, range.end), {
      headers: { Authorization: "Bearer " + token },
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (!result.ok) throw Error("AdSense devolvió HTTP " + result.status);
    const data = (await result.json()) as {
      headers: { name: string }[];
      totals?: { cells: { value: string }[] };
    };
    if (!data.totals) {
      rows.push({ ...range, status: "Sin datos" });
      continue;
    }
    const values = data.headers.flatMap(({ name }, i) =>
      fields.includes(name) ? [[name, data.totals?.cells[i]?.value]] : [],
    );
    rows.push({ ...range, ...Object.fromEntries(values) });
  }
  console.table(rows);
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
