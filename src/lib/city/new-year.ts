import { slugify } from "@/lib/utils";

export const newYearPath = "/planes/fin-de-ano-2026";
export const newYearDay = "2026-12-31";
export const morning = "2027-01-01";
export const newYearEnd = morning + "T08:00:00";

export function newYearSeason(now: string) {
  return now >= "2026-12-01" && now < newYearEnd;
}

const seasonalTerm =
  /\b(fin de (ano|anio|2026)|(ano|anio) nuevo|nochevieja|31 (de )?(dic(iembre)?|12)|recibir (el )?2027|silver party|midnight glam|cena de gala)\b/;
export function newYearQuery(text: string) {
  const term = slugify(text).replaceAll("-", " ");
  const year = term.match(/\b20\d\d\b/)?.[0];
  if (year && year !== "2026" && year !== "2027") return false;
  if (year === "2027" && /\b(fin de|31)\b/.test(term)) return false;
  return seasonalTerm.test(term);
}

// Mantener las consultas de eventos concretos en el buscador general.
const generalWords = new Set(
  "cena cenas fiesta fiestas evento eventos planes para de el del que hacer en guayaquil 2026 2027".split(
    " ",
  ),
);
export function openNewYearGuide(text: string) {
  const term = slugify(text).replaceAll("-", " ");
  return (
    newYearQuery(text) &&
    term
      .replace(seasonalTerm, "")
      .split(" ")
      .every((word) => !word || generalWords.has(word))
  );
}

const program = "https://fliphtml5.com/doubletreebyhilton/miwq/";
export const celebrations = [
  {
    id: "cena-guayacan",
    title: "Cena de gala",
    venue: "Guayacán Bistró · DoubleTree by Hilton Guayaquil",
    info: "Buffet, bebidas sin alcohol y música en vivo. La cena termina antes de las doce.",
    start: newYearDay + "T20:00:00",
    end: newYearDay + "T23:00:00",
    price: 55,
    source: program,
    sourceName: "Programa del hotel · pág. 5",
  },
  {
    id: "silver-party",
    title: "Silver Party",
    venue: "DoubleTree by Hilton Guayaquil",
    info: "Cena, música en vivo y brindis a medianoche. El hotel anuncia una sala de cine para niños.",
    start: newYearDay + "T20:00:00",
    end: morning + "T03:00:00",
    price: 85,
    source: program,
    sourceName: "Programa del hotel · pág. 6",
  },
  {
    id: "midnight-glam",
    title: "Midnight Glam",
    venue: "Olmedo y Jaleo · TRYP by Wyndham Guayaquil",
    info: "Los dos restaurantes celebran el cambio de año hasta la madrugada. Consulta en cuál se hará tu reserva.",
    start: newYearDay + "T20:00:00",
    end: morning + "T04:30:00",
    price: null,
    source:
      "https://www.eluniverso.com/entretenimiento/gastronomia/con-mas-de-20-experiencias-gastronomicas-y-entretenimiento-arranca-la-temporada-navidena-en-los-restaurantes-olmedo-y-jaleo-nota/",
    sourceName: "Anuncio en El Universo",
  },
];
