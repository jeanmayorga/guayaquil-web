import { eventPath, domain } from "@/lib/urls";
import { sessions } from "@/app/events/sessions";
import { priceLabel, venue } from "@/app/events/discover";
import { safeLink } from "@/app/events/sanitize";
import type { EventType } from "@/app/events/types";
import type { Entry } from "./model";

function clean(value: string) {
  return value
    .normalize("NFC")
    .replace(/[^\u0020-\u007e\u00a0-\u00ff’“”–—…]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
// Las notas editoriales solo completan el texto. Horario, tarifa y destino proceden de la fuente.
const notes = new Map([
  [
    "m2g-jazzenlaspenas",
    [
      "Jazz en Las Peñas",
      "Piano, contrabajo y batería · +18 con identificación física",
    ],
  ],
  [
    "m2g-nochederockatmosfericogye",
    ["Rock atmosférico", "Shoegaze e indie rock de Guayaquil"],
  ],
  [
    "m2g-cenanavidenaconmichelleespinosayromantico",
    ["Cena Navideña", "Michelle Espinosa y Romántico · Solo música, sin cena"],
  ],
  [
    "m2g-homenajeagunsnrosesgye",
    ["Homenaje a Guns N’ Roses", "Caprice en vivo"],
  ],
]);
export function catalogRows(events: EventType[], now: string): Entry[] {
  const entries: Entry[] = [];
  for (const e of events) {
    if (["sold_out", "postponed", "inactive"].includes(e.sale_status || ""))
      continue;
    const times = sessions(e);
    const place = venue(e);
    if (place === "Lugar por confirmar") continue;
    const title = notes.get(e.slug);
    const fullName = clean(e.name);
    const shortName = fullName.endsWith(" en el " + place)
      ? fullName.slice(0, -(" en el " + place).length)
      : fullName;
    const text = e.description?.replace(/<[^>]*>/g, " ") || "";
    const parts = e.location_name
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    const address =
      e.slug.startsWith("m2g-") && parts.length > 2
        ? parts.slice(0, -2).join(", ")
        : e.location_name;
    for (const at of times.length ? times : [e.start_at]) {
      if (at <= now) continue;
      const tickets =
        e.tickets?.filter((t) => !t.session || t.session === at) ?? [];
      if (tickets.length && tickets.every((t) => t.soldOut)) continue;
      let price = priceLabel({ ...e, tickets });
      if (
        tickets.some((t) => !t.soldOut && /preventa/i.test(t.title)) &&
        price.startsWith("$")
      ) {
        const door = text.match(/día del evento:?\s*\$(\d+(?:[.,]\d+)?)/i);
        price =
          "Preventa " + price + (door ? " · Día del evento $" + door[1] : "");
      }
      if (
        tickets.some(
          (t) =>
            t.restricted &&
            !t.soldOut &&
            /2\s*x\s*\$?20\b/i.test(t.title) &&
            +t.price === 10,
        )
      )
        price += " · 2 por $20";
      const direct = safeLink(e.url);
      const url = direct || domain + eventPath(e);
      entries.push({
        key: e.slug + "@" + at,
        slug: e.slug,
        public_path: e.public_path,
        name: title?.[0] || shortName || "Evento",
        venue: place,
        address: clean(address),
        at,
        price,
        detail:
          title?.[1] ||
          (price === "Precio por confirmar" &&
          (!e.organizer || e.organizer === place)
            ? "Consulta cupos y condiciones con el lugar"
            : clean(
                e.organizer && e.organizer !== place ? e.organizer : place,
              )),
        url,
      });
    }
  }
  return entries.sort(
    (a, b) => a.at.localeCompare(b.at) || a.key.localeCompare(b.key),
  );
}
