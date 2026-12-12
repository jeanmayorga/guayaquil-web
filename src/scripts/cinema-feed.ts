import { chromium, type Browser } from "playwright-core";
import { localNow } from "../app/events/calendar";
import { readShows, theatres, type Candidate } from "../lib/city/cinema";
import { ticketStores } from "../lib/city/cinema-links";
import { readTariff, fillPrices } from "./cinema-prices";

async function sessions(browser: Browser, cinema: string, day: string) {
  const page = await browser.newPage({
    locale: "es-EC",
    timezoneId: "America/Guayaquil",
  });
  try {
    const url = new URL("https://www.multicines.com.ec/");
    url.searchParams.set("cityId", "12");
    url.searchParams.set("storeId", ticketStores[cinema]);
    url.searchParams.set("modality", "All");
    page.setDefaultTimeout(14000);
    await page.route("**/*", (route) =>
      ["image", "media", "font"].includes(route.request().resourceType())
        ? route.abort()
        : route.continue(),
    );
    const [response] = await Promise.all([
      page.waitForResponse((r) => {
        const u = new URL(r.url());
        return (
          r.ok() &&
          u.hostname === "multicines.api.x-mart.io" &&
          u.pathname.endsWith("/movies/sessions/now") &&
          u.searchParams.get("cinemaId") === theatres[cinema]
        );
      }),
      page.goto(url.toString(), { waitUntil: "domcontentloaded" }),
    ]);
    return readShows(await response.json(), cinema, day);
  } finally {
    await page.close();
  }
}

async function openBrowser() {
  if (!process.env.VERCEL)
    return chromium.launch({ channel: process.env.CINEMA_BROWSER || "chrome" });
  const { default: binary } = await import("@sparticuz/chromium");
  return chromium.launch({
    executablePath: await binary.executablePath(),
    headless: true,
    args: ["--no-zygote", "--disable-gpu"],
  });
}

export async function cinemaFeed() {
  const deadline = Date.now() + 235000;
  const browser = await openBrowser();
  const day = localNow().slice(0, 10);
  const candidates: Candidate[] = [];
  try {
    const pending = Object.keys(theatres);
    async function worker() {
      while (pending.length) {
        const cinema = pending.shift()!;
        try {
          const rows = await sessions(browser, cinema, day);
          candidates.push(...rows);
          console.log(cinema, rows.length);
        } catch (e) {
          console.warn(
            cinema,
            e instanceof Error
              ? e.message.split("\n")[0].slice(0, 150)
              : "Error al consultar funciones",
          );
        }
      }
    }
    await Promise.all([worker(), worker()]);
    if (!candidates.length)
      throw Error("No hay datos nuevos. Se conserva la cartelera anterior.");
    // Se reutilizan los recursos estáticos durante las consultas de tarifas.
    // Cada pestaña tiene su propio contexto de navegación anónimo.
    const pages = await Promise.all(
      [0, 1].map(() =>
        browser.newPage({ locale: "es-EC", timezoneId: "America/Guayaquil" }),
      ),
    );
    await fillPrices(
      candidates,
      localNow(),
      (s, index) => readTariff(pages[index], s),
      deadline,
    );
    return candidates.map(({ tariff: _, ...show }) => show);
  } finally {
    await browser.close();
  }
}
