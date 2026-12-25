import { writeFile } from "node:fs/promises";
import { localNow } from "../app/events/calendar";
import { theatres } from "../lib/city/cinema";
import { cinemaFeed } from "./cinema-feed";

const day = localNow().slice(0, 10);
const result = await cinemaFeed();
console.log(
  result.filter((s) => s.priceCents).length,
  "funciones con precio de referencia",
);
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
