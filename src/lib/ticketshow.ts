import type { EventType, SaleStatus } from "../app/events/types";
import { slugify } from "./utils";

type Ticket = NonNullable<EventType["tickets"]>[number];
interface Location {
  nombre: string;
  precio: string | number;
  descripcion?: string;
}

export interface ShowStatus {
  estado?: string;
  estadoevento?: string;
  infotextoplano?: string;
}

export function saleStatus(show: ShowStatus, hasPrices: boolean): SaleStatus {
  const status = slugify(show.estadoevento ?? "");
  if (show.estado === "I" || ["i", "inactivo", "cancelado"].includes(status))
    return "inactive";
  if (/^(agotad[oa]s?|sold-out)$/.test(status)) return "sold_out";
  if (/^(reprogramado|postergado|aplazado|suspendido)$/.test(status))
    return "postponed";
  if (
    status === "canje" ||
    /canjea tus cupones/i.test(show.infotextoplano ?? "")
  )
    return "exchange";
  return hasPrices ? "available" : "unknown";
}

// Algunas funciones publican la tabla solo como texto. El primer importe
// es el valor base. Nunca convertir cargos o descuentos en un precio final.
export function readPriceTable(text: string): Ticket[] {
  const lines = text
    .split(/\r?\n/)
    .map((s) => s.trim().replace(/\s+/g, " "))
    .filter(Boolean);
  const header = lines.findIndex((s) => /^localidad(?:es)?\s*:?$/i.test(s));
  if (header < 0) return [];
  const tickets: Ticket[] = [];
  for (let i = header + 1; i < lines.length - 1; i++) {
    const variation =
      /^(\$\s*\d+(?:[.,]\d{1,2})?)\s*[-–]\s*(\$\s*\d+(?:[.,]\d{1,2})?\s*\+\s*IVA)$/i.exec(
        lines[i],
      );
    const price =
      /^\$\s*(\d+(?:[.,]\d{1,2})?)\s*((?:\+\s*(?:\$\s*\d+(?:[.,]\d{1,2})?|IVA)\s*)*)$/i.exec(
        variation?.[1] ?? lines[i],
      );
    if (!price || !Number(price[1].replace(",", "."))) continue;
    const name = lines[i - 1];
    if (/[$:]/.test(name) || name.length > 80) continue;
    const soldOut = /\bagotad[oa]s?\b/i.test(name);
    tickets.push({
      title: "Ticketshow",
      name: name.replace(/\s*[-–]?\s*agotad[oa]s?$/i, "").trim(),
      price: Number(price[1].replace(",", ".")),
      description: lines[i + 1].slice(0, 120),
      ...(price[2] && { charges: price[2].trim() }),
      ...(soldOut && { soldOut }),
      ...(variation && {
        note:
          "La tabla también indica " +
          variation[2] +
          ". Confirma el valor final.",
      }),
    });
  }
  return tickets;
}

export function readTickets(locations: Location[], text: string): Ticket[] {
  const table = readPriceTable(text);
  const tickets: Ticket[] = [];
  for (const loc of locations) {
    const price = Number(String(loc.precio).replace(",", "."));
    if (!Number.isFinite(price) || price <= 0 || !loc.nombre) continue;
    const key = (s: string) => slugify(s).replace(/^la-/, "");
    const extra = table.find(
      (t) => key(t.name ?? "") === key(loc.nombre) && t.price === price,
    );
    if (
      !extra &&
      table.length &&
      price < Math.min(...table.map((t) => t.price))
    ) {
      console.warn("Importe sin corroborar en tabla", loc.nombre, price);
      continue;
    }
    tickets.push({
      ...extra,
      title: "Ticketshow",
      name: loc.nombre.trim(),
      description: loc.descripcion?.trim() ?? extra?.description ?? "",
      price,
    });
  }
  return tickets.length ? tickets : table;
}

export function confirmedInactive(
  previous: { source_id?: string | null; url: string },
  detail: (ShowStatus & { id: string; title: string }) | undefined,
) {
  if (!detail || saleStatus(detail, false) !== "inactive") return false;
  if (previous.source_id) return previous.source_id === "ts-" + detail.id;
  return (
    previous.url === "https://www.ticketshow.com.ec/evento/" + detail.title
  );
}
