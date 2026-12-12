import { saleStart, withOrganizer } from "../lib/event-source";
import { load, type CheerioAPI } from "cheerio";
import { format } from "date-fns";
import { TZDate } from "@date-fns/tz";
import { z } from "zod";
import type { EventType, SaleStatus } from "../app/events/types";
import { localNow, zone, visibleUntil } from "../app/events/calendar";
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

async function page(url: string, signal: AbortSignal) {
  const res = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(10000)]),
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
  organizer?: string,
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
    information: withOrganizer(null, organizer),
  };
}

const ldSchema = z.object({
  name: z.string(),
  startDate: z.string(),
  endDate: z.string().optional(),
  image: z.string(),
  eventStatus: z.string().optional(),
  organizer: z.object({ name: z.string() }).optional().catch(undefined),
  location: z.object({ address: z.object({ addressLocality: z.string() }) }),
  offers: z
    .object({
      lowPrice: z.coerce.number().optional(),
      highPrice: z.coerce.number().optional(),
      validFrom: z.unknown().optional(),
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
          validFrom: saleStart(event.offers?.validFrom),
        })),
    state,
    "",
    event.organizer?.name,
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

export function omtPrices(text: string): Offer[] {
  const tickets: Offer[] = [];
  const pattern =
    /(General|VIP|Golden|Box|Congress Pass\s*·\s*Precio por persona)\s*\$\s*(\d+(?:[.,]\d{1,2})?)\s*(\+ impuestos y gastos de gestión|\(incluidos gastos de gestión e IVA\))?/gi;
  for (const [, name, amount, detail] of text.matchAll(pattern)) {
    const price = Number(amount.replace(",", "."));
    if (!price || tickets.some((t) => t.name === name && t.price === price))
      continue;
    tickets.push({
      title: "One More Ticket",
      name,
      price,
      description: "",
      ...(detail?.startsWith("+")
        ? { charges: detail }
        : {
            note: "Confirma en la ticketera si incluye IVA y gastos de gestión.",
          }),
    });
  }
  return tickets;
}
export function buenPlanPrices($: CheerioAPI): Offer[] {
  const tickets: Offer[] = [];
  $("div,li").each((_, el) => {
    const match = clean($(el).text()).match(
      /^(Agotado)?\s*([^$]{1,55}?)\s*-\s*Localidad por aforo\.\s*\$\s*(\d+(?:[.,]\d{1,2})?)\s*(\+\s*\$\s*[\d.,]+\s*IVA)?$/i,
    );
    if (!match) return;
    const name = match[2].trim(),
      price = Number(match[3].replace(",", "."));
    if (!price || tickets.some((t) => t.name === name)) return;
    tickets.push({
      title: "BuenPlan",
      name,
      price,
      description: "Por aforo",
      soldOut: !!match[1],
      charges: match[4],
    });
  });
  return tickets;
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
  const prices = buenPlanPrices($);
  return row(
    "bp",
    url,
    name,
    place + ", " + region,
    $('meta[property="og:image"]').attr("content") ?? "",
    start,
    start,
    prices.length
      ? prices
      : amount > 0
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
    "",
    info.match(/Organizado por\s*(.{1,120}?)\s*Detalles del evento/i)?.[1],
  );
}

async function collect(provider: Partner, pending: string[]) {
  const signal = AbortSignal.timeout(21000);
  const origin = "https://" + hosts[provider];
  if (provider === "omt") {
    const $ = await page(origin + "/boletos/es/eventList", signal);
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
      try {
        const detail = await page(url.href, signal);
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
        if (!start) throw Error("Fecha sin verificar");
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
            omtPrices(text),
            postponed.test(text) ? "postponed" : "unknown",
          ),
        );
      } catch {
        pending.push(url.pathname);
      }
    }
    return rows;
  }
  const $ = await page(
    provider === "bp" ? origin + "/" : "https://ticketplus.com/ec/events",
    signal,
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
    try {
      const doc = await page(link, signal);
      const event =
        provider === "bp"
          ? buenPlan(link, doc)
          : ticketplusDetail(provider, link, doc);
      if (event) rows.push(event);
    } catch {
      pending.push(new URL(link).pathname);
    }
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

export async function preparePartner(provider: Partner) {
  const pending: string[] = [];
  const rows = (await collect(provider, pending)).filter(
    (r) => visibleUntil(r) >= localNow(),
  );
  if (!rows.length)
    throw Error("Sin eventos locales confirmados en " + provider);
  return { rows, pending };
}

export async function syncPartner(
  provider: Partner,
  dry = false,
  prepared?: Awaited<ReturnType<typeof preparePartner>>,
) {
  const { rows, pending } = prepared ?? (await preparePartner(provider));
  const { data, error } = await writer
    .from("events")
    .select("name,slug,start_at,location_name")
    .gte("visible_until", localNow())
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
    pending,
    duplicates: rows.length - incoming.length,
  };
}
