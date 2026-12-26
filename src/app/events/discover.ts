import { slugify } from "@/lib/utils";
import type { EventCard } from "./types";
import { isMatch, stadiumFor } from "../futbol/clubs";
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
    /concierto|musical|musica|banda|festival|tribute|tributo|homenaje|en vivo|da pawn|acustic|keane|katseye|nsqk|salsa|jazz|rock|vallenato|luz pinos|servando|ha ash|tour|shouts|rivera|rels b|don omar|dj |romantico|sinfoni|huevos revueltos/,
  teatro:
    /teatro|stand up|comedia|obra de|cuento de|cascanue|ballet|danza|giselle|ultimos de la clase|metrica de alcubierre|monologo|reina del cosmo/,
  cultura:
    /desfile|arbol de navidad|arte |museo|cine|exposicion|feria|budokan|cultura|literatura|danza|cascanue|giselle|gastronom/,
  noche:
    /discoteca|fiesta|party|noche de|dj |rave|salsa|fin de ano|neverland|techno/,
  deportes:
    /futbol|deport|maraton|carrera|ciclismo|running|boxeo|torneo|padel|triathlon|(?:^| )\d+k\b/,
  familias:
    /(?:concierto|cuento) de navidad|magia navidena|arbol de navidad|belen|familia|ninos|infantil|cascanue|kids|budokan/,
  talleres: /taller|curso |masterclass|workshop|seminario|clase de/,
  conferencias:
    /conferencia|neurodesarrollo|congreso|humanatech|charla|transforma tu mente|convencion|summit/,
};

// La producción de diciembre de 2026 especifica público mayor de 16 años.
const editorialCategories: Record<string, Category[]> = {
  "m2g-uncuentodenavidad11dic": ["teatro"],
  "m2g-uncuentodenavidad12dic": ["teatro"],
  "m2g-uncuentodenavidad13dic": ["teatro"],
};
export function classify(name: string, slug = "", category?: string | null) {
  if (isMatch(slug)) return ["deportes"] as Category[];
  if (category && Object.hasOwn(categories, category))
    return [category as Category];
  if (Object.hasOwn(editorialCategories, slug))
    return editorialCategories[slug];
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

export function venue(e: Pick<EventCard, "slug" | "location_name">) {
  const parts = (e.location_name || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  const place =
    e.slug.startsWith("m2g-") && parts.length > 1 ? parts.at(-2)! : parts[0];
  const key = slugify(place || "");
  const stadium = stadiumFor(place || "");
  if (stadium) return stadium.stadium;
  if (/^teatro-centro-de-arte(-guayaquil)?$/.test(key))
    return "Teatro Centro de Arte";
  if (/^(auditorio-)?(cc-)?alhambra$/.test(key)) return "C. C. Alhambra";
  if (key.startsWith("arena-park")) return "Arena Park";
  if (key.includes("sanchez-aguilar")) return "Teatro Sánchez Aguilar";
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
        !t.restricted &&
        t.price != null &&
        String(t.price).trim() !== "" &&
        Number.isFinite(+t.price) &&
        +t.price >= 0,
    )
    .map((t) => +t.price);
}
function inRange(p: number, filter: string) {
  return (
    !filter ||
    (filter === "gratis" && p === 0) ||
    (filter === "mayor" && p > 50) ||
    (p > 0 && p <= Number(filter))
  );
}
export function priceLabel(e: EventCard, filter = "") {
  const status = saleLabel(e.sale_status);
  if (status) return status;
  const values = prices(e).filter((p) => inRange(p, filter));
  if (!values.length)
    return isMatch(e.slug) && e.sale_status === "available"
      ? "Venta anunciada"
      : "Precio por confirmar";
  const min = Math.min(...values);
  if (!min) return values.every((v) => !v) ? "Gratis" : "Hay entradas gratis";
  const ticket = e.tickets?.find(
    (t) => !t.soldOut && !t.restricted && Number(t.price) === min,
  );
  const label =
    filter && ticket?.name && ticket.name.length < 26
      ? ticket.name + " · "
      : Math.max(...values) > min
        ? "Desde "
        : "";
  return (
    label +
    "$" +
    (Number.isInteger(min) ? min : min.toFixed(2)) +
    (ticket?.charges ? " + cargos" : ticket?.note ? " · Ver condiciones" : "")
  );
}

export type Filters = {
  tab: string;
  q: string;
  categoria: string;
  zona: string;
  precio: string;
  dia: string;
  franja: string;
  vista: string;
  pagina: string;
};
export const defaults: Filters = {
  tab: "all",
  q: "",
  categoria: "",
  zona: "",
  precio: "",
  dia: "",
  franja: "",
  vista: "lista",
  pagina: "1",
};
export const priceOptions: Record<string, string> = {
  gratis: "Gratis",
  "20": "Hasta $20",
  "50": "Hasta $50",
  mayor: "Más de $50",
  pendiente: "Por confirmar",
};
export function matches(e: EventCard, f: Filters) {
  const compact = (s: string) => slugify(s).replaceAll("-", "");
  const q = compact(f.q);
  if (q) {
    const text = slugify(
      [
        e.name,
        e.location_name,
        locationOf(e),
        venue(e),
        isMatch(e.slug) ? "Fútbol LigaPro" : "",
        isMatch(e.slug) &&
        e.name.includes("Barcelona SC") &&
        e.name.includes("Emelec")
          ? "Clásico del Astillero"
          : "",
      ].join(" "),
    );
    const terms = slugify(f.q)
      .split("-")
      .filter(
        (t) => !["de", "en", "el", "la", "los", "las", "del", "y"].includes(t),
      );
    if (
      !text.replaceAll("-", "").includes(q) &&
      !(
        terms.length >= 2 &&
        terms.every((t) => text.split("-").some((word) => word.startsWith(t)))
      )
    )
      return false;
  }
  if (
    f.categoria &&
    !classify(e.name, e.slug, e.category).some((k) => k === f.categoria)
  )
    return false;
  if (f.zona && compact(locationOf(e)) !== compact(f.zona)) return false;
  if (!f.precio) return true;
  if (saleLabel(e.sale_status)) return false;
  const values = prices(e);
  if (f.precio === "pendiente") return !values.length;
  return values.some((p) => inRange(p, f.precio));
}

export const providers: Record<string, string> = {
  ligapro: "LigaPro",
  municipio: "Municipio de Guayaquil",
  running: "Running Ecuador",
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
