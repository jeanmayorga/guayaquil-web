import { clubs, photo } from "../futbol/clubs";
import { imageName } from "@/lib/organizer/event";
import { normalizeTicket } from "./sessions";
import { summaries } from "./editorial";
import sanitize from "sanitize-html";
import type { EventType } from "./types";

const domains = new Set([
  "guayaquil.gob.ec",
  "ligapro.ec",
  "www.barcelonasc.com.ec",
  ...clubs.map((c) => new URL(c.ticketUrl).host),
  "runningecuador.com",
  "www.meet2go.com",
  "www.ticketshow.com.ec",
  "sale.ticketshow.com.ec",
  "www.smarticket.ec",
  "ticketexito.com",
  "www.buenplan.com.ec",
  "onemoreticket.com",
]);

const imageDomains = new Set([
  "d20zx9sjn15rrf.cloudfront.net",
  "i.imgur.com",
  "dvjdrtibaoelj.cloudfront.net",
  "ticketing-uploads-1.ticketplus.global",
  "cdn.buenplan.com.ec",
]);
export function safeCover(value: string) {
  // Las fichas ya publicadas guardan la ruta de la ilustración anterior.
  if (value === "/encendido.svg") return "/encendido-navidad.webp";
  if (
    value?.startsWith("/api/afiches/") &&
    imageName.test(value.slice("/api/afiches/".length))
  )
    return value;
  const cover = URL.canParse(value) ? new URL(value) : null;
  return cover?.protocol === "https:" &&
    imageDomains.has(cover.host) &&
    !cover.username &&
    !cover.password
    ? cover.href
    : [
          "/guia/calle-panama.jpg",
          "/desfile.svg",
          "/encendido-navidad.webp",
          "/carrera.svg",
          ...clubs.map(photo),
        ].includes(value)
      ? value
      : "";
}

export function safeLink(value: string) {
  const link = URL.canParse(value) ? new URL(value) : null;
  return link?.protocol === "https:" &&
    domains.has(link.host) &&
    !link.username &&
    !link.password
    ? link.href
    : "";
}

export function safeEvent(row: EventType): EventType {
  return {
    ...row,
    tickets: row.tickets?.map(normalizeTicket) ?? null,
    cover_image: safeCover(row.cover_image),
    gallery: row.gallery?.map(safeCover).filter(Boolean),
    url: safeLink(row.url),
    description: row.description?.trim()
      ? sanitize(row.description, {
          allowedTags: ["p", "br", "ul", "li", "strong", "em", "b", "i", "ol"],
          allowedAttributes: {},
        })
      : Object.hasOwn(summaries, row.slug)
        ? summaries[row.slug]
        : null,
    information: row.information
      ? sanitize(row.information, { allowedTags: [], allowedAttributes: {} })
      : null,
  };
}
