import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import { isMatch } from "../futbol/clubs";
import { saleStart } from "@/lib/event-source";
import { eventDate, visibleUntil } from "./calendar";
import { locationOf, venue } from "./discover";
import { ticketAvailability } from "./sales";
import { sessionLabel, sessions } from "./sessions";
import type { EventType } from "./types";

const person = (name: string) => ({ "@type": "Person", name });
const group = (name: string) => ({ "@type": "PerformingGroup", name });
const cast = ["Tomás Delgado", "Christian Maquilón", "Martín Calle"].map(
  person,
);

// Repartos confirmados en las fichas. No atribuir un homenaje al artista original.
export const performers = new Map([
  ["m2g-uncuentodenavidad11dic", cast],
  ["m2g-uncuentodenavidad12dic", cast],
  ["m2g-uncuentodenavidad13dic", cast],
  ["m2g-dapawnenvivogye", [group("Da Pawn")]],
  [
    "m2g-jazzenlaspenas",
    ["Miguel Gallardo", "Cayo Iturralde", "Andrés Figueroa"].map(person),
  ],
  [
    "m2g-nochederockatmosfericogye",
    [
      "@Guayakanesgaze",
      "@cabezadeninxx",
      "Wachinero",
      "Estela no te vayas",
    ].map(group),
  ],
  [
    "m2g-cenanavidenaconmichelleespinosayromantico",
    [person("Michelle Espinosa"), group("Romántico")],
  ],
  ["m2g-homenajeagunsnrosesgye", [group("Caprice")]],
  ["m2g-estoessalsaysongye", [group("Guillo Mosquera y su Combo")]],
  ["m2g-luzpinoscasanueva", [person("Luz Pinos")]],
  ["m2g-thashoutsgye", [group("The Shouts")]],
  ["omt-pura-salsa", [person("Rey Ruiz"), person("Luis Enrique")]],
  [
    "ts-los-ultimos-de-la-clase-guayaquil-2026",
    [person("Manu"), person("Tito")],
  ],
  ["ts-katseye-el-gran-concierto-en-guayaquil-2027", [group("KATSEYE")]],
  ["ts-servando-y-florentino-guayaquil-2027", [group("Servando & Florentino")]],
  ["ts-ha-ash-2027-guayaquil-2027", [group("Ha*Ash")]],
  [
    "ts-tour-mundial-la-ultima-y-nos-vamos-galy-galiano-guayaquil-2026",
    [person("Galy Galiano")],
  ],
  [
    "ts-carlos-rivera-y-reik-guayaquil-2026",
    [person("Carlos Rivera"), group("Reik")],
  ],
  ["bp-nsqk-2027-guayaquil", [person("NSQK")]],
  ["ts-rels-b-guayaquil-2027", [person("Rels B")]],
  ["ts-don-omar-guayaquil-2027", [person("Don Omar")]],
]);

// Fuentes que acreditan a una persona natural en estas fichas.
const individualOrganizers = new Set([
  "ts-los-ultimos-de-la-clase-guayaquil-2026",
  "ts-katseye-el-gran-concierto-en-guayaquil-2027",
  "ts-giselle-guayaquil-2027",
  "ts-tour-mundial-la-ultima-y-nos-vamos-galy-galiano-guayaquil-2026",
  "ts-la-metrica-de-alcubierre-samborondon-2027",
  "ts-reina-del-cosmo-guayaquil",
  "m2g-mercevillegasecuador",
  "exito-el-cascanueses-y-el-rey-de-los-ratones-guayaquil",
]);

function plainText(value: string | null) {
  return (value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function organizerFor(event: EventType) {
  if (event.organizer)
    return individualOrganizers.has(event.slug)
      ? person(event.organizer)
      : { "@type": "Organization", name: event.organizer };
  if (
    event.slug.startsWith("municipio-") &&
    event.url.startsWith("https://guayaquil.gob.ec/")
  )
    return {
      "@type": "Organization",
      name: "Municipio de Guayaquil",
      url: "https://guayaquil.gob.ec/",
    };
  if (event.slug === "running-last-of-the-year-2026")
    return {
      "@type": "Organization",
      name: "Running Coast",
      url: "https://runningcoastec.com/",
    };
  const name = plainText(
    event.information?.match(/^Organiza ([^\r\n]+)/)?.[1] ?? null,
  );
  if (!name) return undefined;
  return individualOrganizers.has(event.slug)
    ? person(name)
    : { "@type": "Organization", name };
}

export function eventDescription(event: EventType) {
  const text = plainText(event.description);
  if (text.length >= 70) return text;
  const place = event.location_name ? " en " + event.location_name : "";
  const date =
    event.sale_status === "postponed"
      ? "Nueva fecha por confirmar"
      : format(
          eventDate(event.start_at),
          "d 'de' MMMM 'de' yyyy 'a las' HH:mm",
          { locale: es },
        );
  return [text || event.name, date + place].join(" · ");
}

export function eventSchema(event: EventType, now: string) {
  const url = "https://www.guayaquil.app/events/" + event.slug;
  const postponed = event.sale_status === "postponed";
  const times = sessions(event);
  const start = postponed
    ? event.start_at
    : (times.find((time) => time >= now) ?? event.start_at);
  const football = isMatch(event.slug);
  const [home, away] = event.name.split(" vs. ");
  const offers =
    !event.url ||
    visibleUntil(event) < now ||
    (football && start <= now) ||
    postponed ||
    event.sale_status === "exchange" ||
    event.sale_status === "inactive"
      ? []
      : (event.tickets ?? []).flatMap((t) => {
          if (
            t.restricted ||
            (t.session && t.session < now) ||
            t.price == null ||
            !String(t.price).trim() ||
            !Number.isFinite(+t.price) ||
            +t.price < 0
          )
            return [];
          const date = saleStart(t.validFrom);
          const validFrom =
            date &&
            Date.parse(date) <= +eventDate(t.session ?? visibleUntil(event))
              ? date
              : undefined;
          return [
            {
              "@type": "Offer",
              name:
                (t.name || t.title || "Entrada") +
                (t.session ? " · " + sessionLabel(t.session) : ""),
              price: Number(t.price),
              priceCurrency: "USD",
              url: event.url,
              validFrom,
              availability:
                football ||
                (validFrom && Date.parse(validFrom) > +eventDate(now))
                  ? undefined
                  : ticketAvailability(event.sale_status, t.soldOut),
            },
          ];
        });
  return {
    "@context": "https://schema.org",
    "@type": football ? "SportsEvent" : "Event",
    ...(football && {
      sport: "Fútbol",
      homeTeam: { "@type": "SportsTeam", name: home },
      awayTeam: { "@type": "SportsTeam", name: away },
    }),
    name: event.name,
    startDate: start + "-05:00",
    endDate:
      times.length || event.end_at <= start
        ? undefined
        : event.end_at + "-05:00",
    eventStatus: postponed
      ? "https://schema.org/EventPostponed"
      : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url,
    image: event.cover_image
      ? [event.cover_image, ...(event.gallery ?? [])].map(
          (src) => new URL(src, url).href,
        )
      : undefined,
    description: eventDescription(event),
    organizer: organizerFor(event),
    performer: performers.get(event.slug),
    location: event.location_name
      ? {
          "@type": "Place",
          name: venue(event),
          address: {
            "@type": "PostalAddress",
            streetAddress: event.location_name,
            addressLocality: locationOf(event),
            addressCountry: "EC",
          },
        }
      : undefined,
    offers: offers.length ? offers : undefined,
  };
}
