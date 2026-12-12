import { withOrganizer } from "../lib/event-source";
import { format } from "date-fns";
import { pathToFileURL } from "node:url";
import { TZDate } from "@date-fns/tz";
import * as cheerio from "cheerio";
import { z } from "zod";
import { writer } from "./writer";
import { confirmedInactive, readTickets, saleStatus } from "../lib/ticketshow";
import { slugify } from "../lib/utils";
import type { EventType } from "../app/events/types";

const base = "https://www.ticketshow.com.ec";
const api = "https://microservicios.ticketshow.com.ec";
const cities = ["GUAYAQUIL", "SAMBORONDON", "DAULE", "DURAN"];
const zone = "America/Guayaquil";
const pageSize = 9;
const text = z
  .string()
  .nullish()
  .transform((x) => x?.trim() ?? "");
const identity = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  estado: text,
  estadoevento: text,
});
const listing = identity.extend({
  nombre: z.string().trim().min(1),
  fechaevento: z.string(),
  fechaeventofin: z.string(),
  lugar: text,
  ciudad: text,
  imagenmediana: text,
  imagengrande: text,
  imagenPequena: text,
  redirect: z.boolean().optional(),
  redirectlink: text,
  description: text,
  keywords: text,
});
const detail = identity.extend({
  infotextoplano: text,
  organizador: z.unknown().optional(),
  localidad: z
    .array(
      z.object({
        nombre: text,
        precio: z.union([z.string(), z.number()]),
        descripcion: text,
      }),
    )
    .nullish(),
});
type Show = z.infer<typeof listing>;
type Row = Omit<EventType, "id" | "created_at">;

async function post(
  path: string,
  body: object,
  signal: AbortSignal,
): Promise<unknown> {
  const request = await fetch(api + path, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/plain, */*",
      origin: base,
      referer: base + "/",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(35000)]),
    cache: "no-store",
  });
  if (!request.ok)
    throw new Error("TicketShow " + path + " HTTP " + request.status);
  return request.json();
}

async function getCity(
  city: string,
  found: Map<string, Show>,
  signal: AbortSignal,
) {
  for (let offset = 0; offset < 900; offset += pageSize) {
    const rows = listing.array().parse(
      await post(
        "/product/coba/getEventosByFiltros",
        {
          ciudad: city,
          cantmaxticket: offset,
        },
        signal,
      ),
    );
    const before = found.size;
    for (const show of rows) found.set(show.id, show);
    if (rows.length < pageSize) return [...found.values()];
    if (found.size === before) break;
  }
  throw new Error("Paginación incompleta de " + city);
}

async function getDetail(title: string, signal: AbortSignal) {
  const data = await post("/coba/product/getEventosByTitle", { title }, signal);
  return detail
    .array()
    .parse(data)
    .find((x) => x.title === title);
}

function ticketUrl(show: Show) {
  const fallback = base + "/evento/" + show.title;
  if (!show.redirectlink) return fallback;
  const url = new URL(show.redirectlink, base);
  return url.protocol === "https:" &&
    /(^|\.)ticketshow\.com\.ec$/.test(url.hostname)
    ? url.href
    : fallback;
}

async function legacyTickets(url: string, signal: AbortSignal) {
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
    redirect: "error",
    cache: "no-store",
  });
  if (!response.ok)
    throw new Error("TicketShow synopsis HTTP " + response.status);
  const $ = cheerio.load(await response.text());
  for (const selector of ["#divTableLocalidades", "#divSynopsisConten"]) {
    const result: NonNullable<Row["tickets"]> = [];
    $(selector + " table tbody tr").each((_, row) => {
      const cells = $(row).find("th,td");
      const name = cells.eq(0).text().trim();
      const amount = cells
        .eq(1)
        .text()
        .match(/\$\s*(\d+(?:[.,]\d{1,2})?)/);
      const price = Number(amount?.[1]?.replace(",", "."));
      if (name && price > 0) {
        result.push({
          name,
          price,
          description: cells.eq(2).text().trim(),
          title: "Ticketshow",
        });
      }
    });
    if (result.length) return result;
  }
  throw new Error("TicketShow sin tabla de localidades en synopsis");
}

async function mapShow(
  show: Show,
  slug: string,
  signal: AbortSignal,
): Promise<Row> {
  const info = await getDetail(show.title, signal);
  if (!info || info.id !== show.id)
    throw new Error("Detalle no confirmado de " + show.title);
  const start = new TZDate(show.fechaevento, zone);
  const end = new TZDate(show.fechaeventofin, zone);
  if (!(end >= start)) throw new Error("Fechas inválidas en " + show.title);
  const url = ticketUrl(show);
  let tickets = readTickets(info.localidad ?? [], info.infotextoplano);
  if (!tickets.length && show.redirect && url.includes("synopsis.aspx")) {
    tickets = await legacyTickets(url, signal);
  }
  const status = saleStatus(info, tickets.length > 0);
  return {
    slug,
    source_id: "ts-" + show.id,
    sale_status: status,
    name: show.nombre,
    cover_image: show.imagenmediana || show.imagengrande || show.imagenPequena,
    start_date: format(start, "yyyy-MM-dd"),
    start_time: format(start, "HH:mm:ss"),
    end_date: format(end, "yyyy-MM-dd"),
    end_time: format(end, "HH:mm:ss"),
    start_at: format(start, "yyyy-MM-dd HH:mm:ss"),
    end_at: format(end, "yyyy-MM-dd HH:mm:ss"),
    url,
    tickets: tickets.length ? tickets : null,
    location_name: [show.lugar, show.ciudad].filter(Boolean).join(", "),
    last_updated: new Date().toISOString(),
    description: show.description,
    information: withOrganizer(
      info.infotextoplano
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(
          (s) =>
            s.length < 200 &&
            /años|menores|puertas|parqueo|accesibilidad/i.test(s),
        )
        .join("\n") || null,
      info.organizador,
    ),
  };
}

// Cada trabajador reserva una ficha a la vez. Los fallos no invalidan otros resultados.
export async function batches<T, R>(
  list: T[],
  label: (x: T) => string,
  fn: (x: T) => Promise<R>,
  pending: string[],
  signal: AbortSignal,
) {
  let next = 0;
  const results: R[] = [];
  async function worker() {
    while (next < list.length) {
      const item = list[next++],
        start = Date.now();
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          signal.throwIfAborted();
          const result = await fn(item);
          results.push(result);
          if (Date.now() - start > 12000)
            console.info("TicketShow lento", label(item), Date.now() - start);
          break;
        } catch (error) {
          console.error(
            "TicketShow",
            label(item),
            Date.now() - start,
            attempt,
            error instanceof Error ? error.message : "error",
          );
          if (attempt === 2 || signal.aborted) {
            pending.push(label(item));
            break;
          }
        }
      }
    }
  }
  await Promise.all(Array.from({ length: 3 }, worker));
  return results;
}
export async function collectTicketShow() {
  const signal = AbortSignal.timeout(105000);
  const pending: string[] = [];
  const pages = new Map(cities.map((city) => [city, new Map<string, Show>()]));
  await batches(
    cities,
    (c) => c,
    async (c) => {
      const found = pages.get(c)!;
      found.clear();
      await getCity(c, found, signal);
    },
    pending,
    signal,
  );
  const shows = [
    ...new Map([...pages.values()].flatMap((m) => [...m])).values(),
  ];
  if (!shows.length)
    throw new Error("TicketShow no devolvió eventos. Se conserva la agenda.");

  const { data: previous, error } = await writer
    .from("events")
    .select("id,slug,source_id,url,sale_status,tickets")
    .like("slug", "ts-%")
    .gte(
      "visible_until",
      format(new TZDate(new Date(), zone), "yyyy-MM-dd'T'HH:mm:ss"),
    );
  if (error) throw error;

  const used = new Map(previous.map((r) => [r.slug, r.source_id]));
  const byId = new Map(
    previous.filter((x) => x.source_id).map((x) => [x.source_id, x.slug]),
  );
  const rows = await batches(
    shows,
    (show) => show.title,
    async (show) => {
      const source = "ts-" + show.id;
      let slug = byId.get(source) ?? "ts-" + (slugify(show.title) || show.id);
      if (used.get(slug) && used.get(slug) !== source) slug += "-" + show.id;
      used.set(slug, source);
      const row = await mapShow(show, slug, signal);
      const old = previous.find((p) => p.slug === slug);
      if (
        old?.tickets?.length &&
        !row.tickets?.length &&
        row.sale_status === "unknown"
      )
        throw Error("Se perdió la tabla de localidades de " + slug);
      return row;
    },
    pending,
    signal,
  );

  // Una ausencia en el listado nunca basta para dar de baja la ficha.
  const missing = previous
    .filter(
      (x) =>
        !shows.some((r) => "ts-" + r.id === x.source_id) &&
        !rows.some((r) => r.slug === x.slug),
    )
    .filter(
      (x) =>
        x.sale_status !== "inactive" && x.url?.startsWith(base + "/evento/"),
    );
  const inactive = await batches(
    missing,
    (row) => row.slug,
    async (row) => {
      const title = decodeURIComponent(
        row.url.slice((base + "/evento/").length),
      );
      const info = await getDetail(title, signal);
      return confirmedInactive(row, info) ? (row.id as number) : null;
    },
    pending,
    signal,
  );
  return { rows, pending, inactive: inactive.filter((x) => x !== null) };
}

export default async function main(dryRun = false) {
  const { rows, inactive, pending } = await collectTicketShow();
  if (!rows.length) throw Error("Ningún detalle confirmado de TicketShow");
  if (dryRun) {
    console.table(
      rows.map((r) => ({
        name: r.name,
        state: r.sale_status,
        prices: r.tickets?.length ?? 0,
        charges: r.tickets?.filter((x) => x.charges).length ?? 0,
      })),
    );
    console.log("Bajas confirmadas", inactive);
    console.log("Pendientes", pending);
    return { imported: rows.length, duplicates: 0, pending };
  }
  const { error } = await writer
    .from("events")
    .upsert(rows, { onConflict: "slug" });
  if (error) throw error;
  if (inactive.length) {
    const { error: updateError } = await writer
      .from("events")
      .update({
        sale_status: "inactive",
        last_updated: new Date().toISOString(),
      })
      .in("id", inactive)
      .like("slug", "ts-%");
    if (updateError) throw updateError;
  }
  console.log("ticketShow total:", rows.length, "inactivos:", inactive.length);
  return { imported: rows.length, duplicates: 0, pending };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main(process.argv.includes("--dry-run")).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
