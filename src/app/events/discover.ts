import { slugify } from "@/lib/utils";
import type { EventCard } from "./types";
import { saleLabel } from "./sales";

export const categories = {
  musica: "Música",
  teatro: "Teatro",
  cultura: "Cultura",
  noche: "Vida nocturna",
  deportes: "Deportes",
  familias: "En familia",
  talleres: "Talleres",
  conferencias: "Conferencias",
};
type Category = keyof typeof categories;
const rules: Record<Category, RegExp> = {
  musica:
    /concierto|musical|musica|banda|festival|tribute|tributo|homenaje|en vivo|da pawn|acustic|keane|salsa|jazz|rock|vallenato|luz pinos|servando|ha ash|tour|shouts|rivera|rels b|don omar|dj |romantico|sinfoni|huevos revueltos/,
  teatro:
    /teatro|stand up|comedia|obra de|cuento de|cascanue|ballet|danza|giselle|ultimos de la clase|metrica de alcubierre|monologo|reina del cosmo/,
  cultura:
    /arte |museo|cine|exposicion|feria|budokan|cultura|literatura|danza|cascanue|giselle|gastronom/,
  noche:
    /discoteca|fiesta|party|noche de|dj |rave|salsa|fin de ano|neverland|techno/,
  deportes:
    /futbol|deport|maraton|carrera|ciclismo|running|boxeo|torneo|padel|triathlon|(?:^| )\d+k\b/,
  familias: /navidad|belen|familia|ninos|infantil|cascanue|kids|budokan/,
  talleres: /taller|curso |masterclass|workshop|seminario|clase de/,
  conferencias:
    /conferencia|neurodesarrollo|congreso|humanatech|charla|transforma tu mente|convencion|summit/,
};

export function classify(name: string) {
  const normalized = slugify(name).replaceAll("-", " ");
  return (Object.keys(rules) as Category[]).filter((key) =>
    rules[key].test(normalized),
  );
}
export function locationOf(e: EventCard) {
  const name = slugify(e.location_name || "");
  if (/samboro|sanchez-aguilar/.test(name)) return "Samborondón";
  if (/\bduran\b/.test(name)) return "Durán";
  if (/\bdaule\b/.test(name)) return "Daule";
  return "Guayaquil";
}

export function venue(e: EventCard) {
  const parts = (e.location_name || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  const place =
    e.slug.startsWith("m2g-") && parts.length > 1 ? parts.at(-2)! : parts[0];
  return (
    place?.replace(/ - Edificio Las Cámaras.*/i, "").replace(/\s+/g, " ") ||
    "Lugar por confirmar"
  );
}

export function prices(e: EventCard) {
  return (e.tickets ?? [])
    .filter(
      (t) =>
        !t.soldOut &&
        t.price != null &&
        String(t.price).trim() !== "" &&
        Number.isFinite(+t.price) &&
        +t.price >= 0,
    )
    .map((t) => +t.price);
}
export function priceLabel(e: EventCard) {
  const status = saleLabel(e.sale_status);
  if (status) return status;
  const values = prices(e);
  if (!values.length) return "Precio por confirmar";
  const min = Math.min(...values);
  if (!min) return values.every((v) => !v) ? "Gratis" : "Hay entradas gratis";
  return (
    (Math.max(...values) > min || e.slug.startsWith("bp-") ? "Desde " : "") +
    "$" +
    Number(min.toFixed(2)) +
    (e.tickets?.some((t) => t.charges) ? " + cargos" : "")
  );
}

export type Filters = {
  tab: string;
  q: string;
  categoria: string;
  zona: string;
  precio: string;
};
export const defaults: Filters = {
  tab: "all",
  q: "",
  categoria: "",
  zona: "",
  precio: "",
};
export const priceOptions: Record<string, string> = {
  gratis: "Gratis",
  "20": "Hasta $20",
  "50": "Hasta $50",
  mayor: "Más de $50",
  pendiente: "Por confirmar",
};
export function matches(e: EventCard, f: Filters) {
  const q = slugify(f.q);
  if (q && !slugify(e.name + " " + e.location_name).includes(q)) return false;
  if (f.categoria && !classify(e.name).some((k) => k === f.categoria))
    return false;
  if (f.zona && locationOf(e) !== f.zona) return false;
  if (!f.precio) return true;
  if (saleLabel(e.sale_status)) return false;
  const values = prices(e);
  if (f.precio === "pendiente") return !values.length;
  return values.some((p) =>
    f.precio === "gratis"
      ? p === 0
      : f.precio === "mayor"
        ? p > 50
        : p > 0 && p <= +f.precio,
  );
}

export const providers: Record<string, string> = {
  ts: "TicketShow",
  m2g: "Meet2Go",
  exito: "Ticket Éxito",
  smart: "Smarticket",
  bp: "BuenPlan",
  omt: "One More Ticket",
};
export function heading(name: string) {
  return name
    .replace(/\s*\(\d+ de .+? \d{4}\)$/i, "")
    .replace(/\s*(\|\s*Guayaquil|\(Guayaquil\))\s*$/i, "")
    .trim();
}
