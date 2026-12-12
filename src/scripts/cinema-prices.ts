import type { Browser } from "playwright-core";
import { bookingUrl, ticketStores } from "../lib/city/cinema-links";
import type { Candidate, Tariff } from "../lib/city/cinema";
import { z } from "zod";
// Solo se lee el tarifario público que se muestra antes de seleccionar cantidades o asientos.
export async function readTariff(browser: Browser, show: Candidate) {
  const t = show.tariff;
  if (!t || !show.filmId) return;
  const page = await browser.newPage({
    locale: "es-EC",
    timezoneId: "America/Guayaquil",
  });
  try {
    page.setDefaultTimeout(9700);
    await page.route("**/*", (route) =>
      ["image", "media", "font"].includes(route.request().resourceType())
        ? route.abort()
        : route.continue(),
    );
    await page.goto(bookingUrl(show), {
      waitUntil: "domcontentloaded",
      timeout: 12000,
    });
    const time = show.time.slice(11, 16);
    const slot = page.getByRole("button", { name: time, exact: true });
    await slot.first().waitFor({ state: "visible" });
    if ((await slot.count()) !== 1) return;
    const [response] = await Promise.all([
      page.waitForResponse((r) => {
        const url = new URL(r.url());
        return (
          url.hostname === "multicines.api.x-mart.io" &&
          url.pathname.endsWith("/movieTickets") &&
          r.request().method() === "GET" &&
          r.ok() &&
          url.searchParams.get("cinemaId") === t.cinemaId &&
          url.searchParams.get("sessionId") === t.sessionId &&
          url.searchParams.get("storeId") === ticketStores[show.cinema]
        );
      }),
      slot.click(),
    ]);
    return (await response.json()) as unknown;
  } finally {
    await page.close();
  }
}

const area = z.object({
  areaCategoryCode: z.string(),
  seatsAvailable: z.number().positive(),
  products: z.array(z.unknown()),
});
const product = z.object({
  name: z
    .string()
    .regex(/^(?:2D|3D|4D)(?: MCX| ICE| D-BOX)?(?: VIP)? (?:GENERAL|VERMOUTH)$/),
  areaCategoryCode: z.string(),
  attributes: z.object({ externalId: z.string(), showInMenu: z.literal(true) }),
  additionalInfo: z.object({ alliance_code: z.never().optional() }),
  available: z.literal(true),
  outOfService: z.literal(false),
  outOfStock: z.literal(false),
  ticketsQuantity: z.literal(1),
  prices: z.object({
    NORMAL: z.object({
      symbol: z.literal("$"),
      netPrice: z.number().positive().max(100),
    }),
  }),
});

// No se mezclan promociones, convenios de tarjetas, combos o tarifas reducidas.
export function generalPrice(data: unknown, tariff: Tariff) {
  const parsed = z.object({ areas: z.array(z.unknown()) }).safeParse(data);
  if (!parsed.success) return;
  const prices: number[] = [];
  for (const item of parsed.data.areas) {
    const a = area.safeParse(item).data;
    if (!a || !tariff.areas.includes(a.areaCategoryCode)) continue;
    for (const raw of a.products) {
      const p = product.safeParse(raw).data;
      if (
        !p ||
        p.areaCategoryCode !== a.areaCategoryCode ||
        !p.attributes.externalId.startsWith(
          tariff.group + "-" + a.areaCategoryCode + "-",
        )
      )
        continue;
      const cents = Math.round(p.prices.NORMAL.netPrice * 100);
      if (cents > 0) prices.push(cents);
    }
  }
  if (prices.length) return Math.min(...prices);
}

// Un solo tarifario por complejo, grupo de precio y combinación de zonas.
export async function fillPrices(
  shows: Candidate[],
  now: string,
  load: (s: Candidate) => Promise<unknown>,
  deadline = Date.now() + 240000,
) {
  const groups = new Map<string, Candidate[]>();
  for (const s of shows) {
    const t = s.tariff;
    if (!t || !s.filmId || s.time < now) continue;
    const key = [t.cinemaId, t.group, ...t.areas].join(":");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(s);
  }
  const queue = [...groups.values()];
  // Conservar tiempo para publicar las funciones si el proveedor está lento.

  async function worker() {
    while (Date.now() < deadline) {
      const batch = queue.shift();
      if (!batch) break;
      const sample = batch[0];
      try {
        const price = generalPrice(await load(sample), sample.tariff!);
        if (price) for (const s of batch) s.priceCents = price;
      } catch {
        console.warn("Tarifa no disponible", sample.cinema, sample.time);
      }
    }
  }
  await Promise.all([worker(), worker()]);
}
