import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { localNow } from "../app/events/calendar";
import { theatres, type Candidate, readShows } from "../lib/city/cinema";
import { readTariff, fillPrices } from "./cinema-prices";

const browser = await chromium.launch({
  channel: process.env.CINEMA_BROWSER || "chrome",
});
const day = localNow().slice(0, 10);
const candidates: Candidate[] = [];
try {
  for (const [name, id] of Object.entries(theatres)) {
    const page = await browser.newPage({ timezoneId: "America/Guayaquil" });
    try {
      page.setDefaultTimeout(15000);
      await page.goto("https://www.multicines.com.ec/", {
        waitUntil: "domcontentloaded",
      });
      await page.getByText("Scala", { exact: true }).first().click();
      await page.getByText("Quito", { exact: true }).last().click();
      await page.getByText("Guayaquil", { exact: true }).last().click();
      await page
        .locator(".SelectCinema__name")
        .filter({ hasText: name })
        .first()
        .click();
      const [response] = await Promise.all([
        page.waitForResponse((r) => {
          const u = new URL(r.url());
          return (
            u.hostname === "multicines.api.x-mart.io" &&
            u.pathname.endsWith("/movies/sessions/now") &&
            u.searchParams.get("cinemaId") === id &&
            r.ok()
          );
        }),
        page.getByText("Confirmar", { exact: true }).last().click(),
      ]);
      const movies = readShows(await response.json(), name, day);
      if (!movies.length) throw Error("No hay funciones para hoy");
      candidates.push(...movies);
      console.log(name, movies.length);
    } catch (e) {
      console.warn(name, String(e).slice(0, 580));
    } finally {
      await page.close();
    }
  }
  await fillPrices(candidates, localNow(), (s) => readTariff(browser, s));
} finally {
  await browser.close();
}
const result = candidates.map(({ tariff: _, ...show }) => show);
console.log(
  result.filter((s) => s.priceCents).length,
  "funciones con precio de referencia",
);
if (!result.length)
  throw Error("No hay datos nuevos. Se conserva la cartelera anterior.");
const json = JSON.stringify(result);
if (process.argv.includes("--snapshot"))
  await writeFile("src/lib/city/showings.json", json + "\n");
if (process.argv.includes("--sync")) {
  if (!process.env.CINEMA_SYNC_TOKEN) throw Error("Falta CINEMA_SYNC_TOKEN");
  const response = await fetch(
    (process.env.CINEMA_URL || "https://www.guayaquil.app") + "/api/cine",
    {
      method: "POST",
      body: json,
      headers: {
        "content-type": "application/json",
        Authorization: "Bearer " + process.env.CINEMA_SYNC_TOKEN,
      },
    },
  );
  if (!response.ok)
    throw Error("No se pudo guardar la cartelera: " + response.status);
}
console.log(day, result.length, "funciones");
if (new Set(result.map((s) => s.cinema)).size !== Object.keys(theatres).length)
  process.exitCode = 1;
