import { load, type CheerioAPI } from "cheerio";
import { format } from "date-fns";
import { TZDate } from "@date-fns/tz";
import { z } from "zod";
import type { EventType, SaleStatus } from "../app/events/types";
import { localNow, zone } from "../app/events/calendar";
import { slugify } from "../lib/utils";
import { writer } from "./writer";

type Row = Omit<EventType, "id" | "created_at">;
type Offer = NonNullable<Row["tickets"]>[number];
const hosts = {
  exito: "ticketexito.com",
  smart: "www.smarticket.ec",
  bp: "www.buenplan.com.ec",
  omt: "onemoreticket.com",
};
export type Partner = keyof typeof hosts;
const local = /guayaquil|samborond[oó]n|daule|dur[aá]n\b|\bgye\b|alhambra/i;
const postponed =
  /será reprogramad[oa]|fecha por confirmar|evento (?:ha sido )?(?:postergado|suspendido)/i;
const clean = (s: string) => s.replace(/\s+/g, " ").trim();

async function page(url: string) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
    redirect: "error",
  });
  if (!res.ok) throw Error("Cartelera HTTP " + res.status);
  return load(await res.text());
}

function row(
  provider: Partner,
  url: string,
  name: string,
  location: string,
  cover: string,
  start: TZDate,
  end: TZDate,
  tickets: Offer[],
  status: SaleStatus,
  description = "",
): Row {
  if (!name || !location || !cover || !(end >= start))
    throw Error("Ficha incompleta de " + provider);
  const code =
    provider + "-" + slugify(new URL(url).pathname.split("/").pop() ?? "");
  const start_at = format(start, "yyyy-MM-dd'T'HH:mm:ss");
  const end_at = format(end, "yyyy-MM-dd'T'HH:mm:ss");
  return {
    slug: code,
    source_id: code,
    name: clean(name),
    url,
    location_name: clean(location),
    cover_image: cover,
    sale_status: status,
    tickets: tickets.length ? tickets : null,
    start_at,
    end_at,
    start_date: start_at.slice(0, 10),
    end_date: end_at.slice(0, 10),
    start_time: start_at.slice(11),
    end_time: end_at.slice(11),
    last_updated: new Date().toISOString(),
    description: description ? clean(description) : null,
    information: null,
  };
}

const ldSchema = z.object({
  name: z.string(),
  startDate: z.string(),
  endDate: z.string().optional(),
  image: z.string(),
  eventStatus: z.string().optional(),
  location: z.object({ address: z.object({ addressLocality: z.string() }) }),
  offers: z
    .object({
      lowPrice: z.coerce.number().optional(),
      highPrice: z.coerce.number().optional(),
      availability: z.string().optional(),
    })
    .optional(),
});

export function ticketplusDetail(
  provider: "smart" | "exito",
  url: string,
  $: CheerioAPI,
) {
  const scripts = $("script[type='application/ld+json']")
    .toArray()
    .map((e) => JSON.parse($(e).text()));
  const event = ldSchema.parse(scripts.find((x) => x.startDate));
  const city = event.location.address.addressLocality;
  if (!local.test(city)) return null;
  const text = clean(
    $("body").clone().find("script,style").remove().end().text(),
  );
  const venue = clean($("h2").first().text()).split(",")[0];
  const prices = [
    ...new Set(
      [event.offers?.lowPrice, event.offers?.highPrice].filter(
        (p): p is number => p != null && p > 0,
      ),
    ),
  ];
  const title = provider === "smart" ? "Smarticket" : "Ticket Éxito";
  const availability =
    event.offers?.availability ??
    scripts.find((x) => x.productID)?.offers?.[0]?.availability;
  const state = /Cancelled/.test(event.eventStatus ?? "")
    ? "inactive"
    : postponed.test(text) || /Postponed/.test(event.eventStatus ?? "")
      ? "postponed"
      : /SoldOut|OutOfStock/i.test(availability)
        ? "sold_out"
        : /InStock/i.test(availability)
          ? "available"
          : "unknown";
  return row(
    provider,
    url,
    event.name.replace(/^"|"$/g, ""),
    [venue, city].filter(Boolean).join(", "),
    event.image,
    new TZDate(event.startDate, zone),
    new TZDate(event.endDate ?? event.startDate, zone),
    state === "postponed"
      ? []
      : prices.map((price, i) => ({
          title,
          price,
          description: "",
          name: i ? "Precio máximo" : "Desde",
        })),
    state,
  );
}

const months =
  "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(
    " ",
  );
export function spanishDate(value: string, time: string) {
  const date = value
    .toLowerCase()
    .match(/\b(\d{1,2}) (?:de )?([a-z]+) (?:de )?(20\d\d)/);
  const clock = time.match(/(\d{1,2})[:h](\d\d)/i);
  if (!date || !clock || !months.includes(date[2])) return null;
  const d = new TZDate(
    +date[3],
    months.indexOf(date[2]),
    +date[1],
    +clock[1],
    +clock[2],
    zone,
  );
  if (d.getDate() !== +date[1] || +clock[1] > 23 || +clock[2] > 59) return null;
  return d;
}

function buenPlan(url: string, $: CheerioAPI) {
  const name = clean($("h1").first().text());
  const info = clean(
    $("body").clone().find("script,style").remove().end().text(),
  );
  const when = info.split("Fecha y hora")[1]?.split("Lugar")[0] ?? "";
  const place = info
    .split("Lugar")[1]
    ?.split("Categoría del evento")[0]
    ?.trim();
  const start = spanishDate(when, when);
  if (!start || !place || !local.test(name + " " + place)) return null;
  const region = /samborond/i.test(name + place) ? "Samborondón" : "Guayaquil";
  const price = info.match(
    /Entradas desde\s*\$\s*([\d.,]+)(\s*\+\s*\$\s*[\d.,]+\s*IVA)?/i,
  );
  const amount = Number(price?.[1].replace(",", "."));
  return row(
    "bp",
    url,
    name,
    place + ", " + region,
    $('meta[property="og:image"]').attr("content") ?? "",
    start,
    start,
    amount > 0
      ? [
          {
            title: "BuenPlan",
            name: "Desde",
            price: amount,
            charges: price?.[2]?.trim(),
            description: "",
          },
        ]
      : [],
    postponed.test(info) ? "postponed" : "unknown",
  );
}

async function collect(provider: Partner) {
  const origin = "https://" + hosts[provider];
  if (provider === "omt") {
    const $ = await page(origin + "/boletos/es/eventList");
    const rows: Row[] = [];
    const cards = $(".event-card").toArray();
    if (!cards.length) throw Error("Cartelera de One More Ticket vacía");
    for (const card of cards) {
      const name = $(card).find("h2").text(),
        venue = $(card).find("h3").text();
      const url = new URL(
        $(card).find("a").first().attr("href") ?? "/",
        origin,
      );
      if (
        !local.test(venue) ||
        url.origin !== origin ||
        !url.pathname.startsWith("/boletos/")
      )
        continue;
      const detail = await page(url.href);
      const text = clean(
        detail("body").clone().find("script,style").remove().end().text(),
      );
      const date =
        text.match(
          /(?:Fecha\s+\w+\s+)?\d{1,2} de \w+ (?:de )?20\d\d.{0,36}/i,
        )?.[0] ?? "";
      const time =
        text.match(/inicio del evento:?\s*\d\d?[:h]\d\d/i)?.[0] ?? date;
      const start = spanishDate(date, time);
      if (!start) continue;
      const end = time.match(/\ba (\d{1,2}[:h]\d{2})/)?.[1];
      rows.push(
        row(
          provider,
          url.href,
          name,
          venue.trim() + (/alhambra/i.test(venue) ? ", Samborondón" : ""),
          $(card).find("img").first().attr("src") ?? "",
          start,
          (end && spanishDate(date, end)) || start,
          [],
          postponed.test(text) ? "postponed" : "unknown",
        ),
      );
    }
    return rows;
  }
  const $ = await page(
    provider === "bp" ? origin + "/" : "https://ticketplus.com/ec/events",
  );
  const links = new Set<string>();
  for (const a of $("a[href]").toArray()) {
    const href = $(a).attr("href")!;
    if (!local.test(href + " " + $(a).text())) continue;
    const link = new URL(href, origin);
    if (link.origin !== origin || !/^\/events?\/[^/]+\/?$/.test(link.pathname))
      continue;
    links.add(link.origin + link.pathname.replace(/\/$/, ""));
  }
  const rows: Row[] = [];
  for (const link of links) {
    const doc = await page(link);
    const event =
      provider === "bp"
        ? buenPlan(link, doc)
        : ticketplusDetail(provider, link, doc);
    if (event) rows.push(event);
  }
  return rows;
}

export function sameShow(
  a: Pick<Row, "name" | "start_at" | "location_name">,
  b: Pick<Row, "name" | "start_at" | "location_name">,
) {
  const normalize = (s: string) =>
    slugify(s).replace(/-?(guayaquil|gye|20\d\d)\b/g, "");
  return (
    a.start_at.slice(0, 16) === b.start_at.slice(0, 16) &&
    normalize(a.name) === normalize(b.name) &&
    (slugify(a.location_name).includes(
      slugify(b.location_name).split("-guayaquil")[0],
    ) ||
      slugify(b.location_name).includes(
        slugify(a.location_name).split("-guayaquil")[0],
      ))
  );
}

export async function syncPartner(provider: Partner, dry = false) {
  const rows = (await collect(provider)).filter((r) => r.end_at >= localNow());
  if (!rows.length)
    throw Error("Sin eventos locales confirmados en " + provider);
  const { data, error } = await writer
    .from("events")
    .select("name,slug,start_at,location_name")
    .gte("end_at", localNow())
    .neq("sale_status", "inactive");
  if (error) throw error;
  const incoming = rows.filter(
    (r) => !data.some((d) => r.slug !== d.slug && sameShow(d, r)),
  );
  if (dry)
    console.table(
      incoming.map((r) => [
        r.name,
        r.location_name,
        r.start_at,
        r.tickets?.length,
        r.sale_status,
      ]),
    );
  if (!dry && incoming.length) {
    const { error } = await writer
      .from("events")
      .upsert(incoming, { onConflict: "slug" });
    if (error) throw error;
  }
  return {
    imported: incoming.length,
    duplicates: rows.length - incoming.length,
  };
}
