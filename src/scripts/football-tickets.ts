import { load, type CheerioAPI } from "cheerio";
import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import { z } from "zod";
import { clubs } from "../app/futbol/clubs";
import { eventDate } from "../app/events/calendar";
import type { EventType } from "../app/events/types";
import { slugify } from "../lib/utils";
import type { Match } from "../lib/ligapro";

const posts = z.array(
  z.object({
    link: z.url({
      protocol: /^https$/,
      hostname: /^www\.barcelonasc\.com\.ec$/,
    }),
    date: z.string(),
    title: z.object({ rendered: z.string() }),
    content: z.object({ rendered: z.string() }),
  }),
);
const newsUrl =
  "https://www.barcelonasc.com.ec/wp-json/wp/v2/posts?per_page=10&_fields=title,link,date,content&search=boletos";
const emelecUrl = clubs.find((club) => club.team === "Emelec")!.ticketUrl;
type Sale = Pick<EventType, "url" | "tickets" | "information">;

function fanPrices($: CheerioAPI) {
  const prices: NonNullable<Sale["tickets"]> = [];
  for (const table of $("table").toArray()) {
    const headers = $(table)
      .find("thead th")
      .toArray()
      .map((h) => slugify($(h).text()));
    const section = headers.indexOf("localidad"),
      fan = headers.indexOf("hinchas");
    if (section < 0 || fan < 0) continue;
    for (const row of $(table).find("tbody tr").toArray()) {
      const cells = $(row).find("td");
      const name = cells.eq(section).text().trim();
      const amount = cells
        .eq(fan)
        .text()
        .trim()
        .match(/^\$\s*(\d{1,3}(?:[.,]\d{2})?)$/);
      if (!name || !amount) continue;
      const price = Number(amount[1].replace(",", "."));
      if (price > 0)
        prices.push({ name, title: "Hinchas", price, description: "" });
    }
  }
  return prices.length ? prices : null;
}

function hasOpponent(text: string, away: string) {
  const name = slugify(away);
  const aliases = [name];
  if (name === "liga-de-quito") aliases.push("ldu");
  if (name === "independiente-del-valle") aliases.push("idv");
  return aliases.some((a) =>
    ("-" + slugify(text) + "-").includes("-" + a + "-"),
  );
}

export function barcelonaSale(match: Match, news: unknown): Sale | undefined {
  if (
    !match.start ||
    match.home !== "Barcelona SC" ||
    match.stadium?.slug !== "monumental"
  )
    return;
  const date = eventDate(match.start);
  const day = format(date, "d 'de' MMMM", { locale: es });
  for (const post of posts.parse(news)) {
    const age = +date - +eventDate(post.date);
    if (
      !Number.isFinite(age) ||
      age < 0 ||
      age > 21 * 86400000 ||
      !hasOpponent(post.title.rendered, match.away)
    )
      continue;
    const $ = load(post.content.rendered);
    const text = $.text().replace(/\s+/g, " ");
    if (
      !new RegExp("\\b" + day + "\\b", "i").test(text) ||
      !text.includes(match.start.slice(11, 16)) ||
      !/monumental|estadio banco pichincha/i.test(text) ||
      !/venta (?:digital |en línea |de (?:boletos|entradas))/i.test(text) ||
      /sin público|a puerta cerrada|suspendid|postergad|agotad/i.test(text) ||
      !$(
        'a[href="https://barce.link/boletos"],a[href="https://tickets.eventum.ec/"],a[href="https://eventum.ec/"]',
      ).length
    )
      continue;
    const doors = text.match(
      /(?:puertas se abrirán|apertura de puertas)[^.]{0,32}?(\d{1,2}:\d{2})/i,
    )?.[1];
    return {
      url: post.link,
      tickets: fanPrices($),
      information: doors ? "Apertura de puertas " + doors : null,
    };
  }
}

export function emelecSale(match: Match, html: string): Sale | undefined {
  if (
    !match.start ||
    match.home !== "Emelec" ||
    match.stadium?.slug !== "capwell"
  )
    return;
  const $ = load(html);
  const date = eventDate(match.start);
  for (const link of $('a[href*="/comprar-boletos/"]').toArray()) {
    const url = new URL($(link).attr("href")!, emelecUrl);
    if (
      url.origin !== new URL(emelecUrl).origin ||
      !/^\/comprar-boletos\/\d+$/.test(url.pathname)
    )
      continue;
    const card = $(link).closest("article, .card, .evento-card, .event-card");
    const text = card.text().replace(/\s+/g, " ");
    if (
      card.find('a[href*="/comprar-boletos/"]').length !== 1 ||
      !/emelec/i.test(text) ||
      !hasOpponent(text, match.away) ||
      ![
        format(date, "dd/MM/yyyy"),
        match.start.slice(0, 10),
        format(date, "d 'de' MMMM 'de' yyyy", { locale: es }),
      ].some((s) => new RegExp("\\b" + s + "\\b", "i").test(text)) ||
      /agotad|suspendid|no disponible/i.test(text)
    )
      continue;
    return { url: url.origin + url.pathname, tickets: null, information: null };
  }
}

// Cada club es opcional. Si no se puede contrastar la venta, queda su canal general.
export async function salesFor(fixtures: Match[]) {
  const sales = new Map<string, Sale>();
  await Promise.all(
    ["Barcelona SC", "Emelec"].map(async (home) => {
      const games = fixtures.filter((m) => m.home === home);
      if (!games.length) return;
      const bsc = home === "Barcelona SC";
      try {
        const res = await fetch(bsc ? newsUrl : emelecUrl, {
          signal: AbortSignal.timeout(8000),
          cache: "no-store",
          redirect: "error",
        });
        if (!res.ok) throw Error("HTTP " + res.status);
        const data = bsc ? await res.json() : await res.text();
        for (const game of games) {
          const sale = bsc ? barcelonaSale(game, data) : emelecSale(game, data);
          if (sale) sales.set(game.slug, sale);
        }
      } catch {
        console.warn("Venta sin verificar", home);
      }
    }),
  );
  return sales;
}
