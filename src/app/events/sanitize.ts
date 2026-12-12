import { clubs, photo } from "../futbol/clubs";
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
  const cover = URL.canParse(value) ? new URL(value) : null;
  return cover?.protocol === "https:" &&
    imageDomains.has(cover.host) &&
    !cover.username &&
    !cover.password
    ? cover.href
    : [
          "/desfile.svg",
          "/encendido.svg",
          "/carrera.svg",
          ...clubs.map(photo),
        ].includes(value)
      ? value
      : "";
}

export function safeEvent(row: EventType): EventType {
  const link = URL.canParse(row.url) ? new URL(row.url) : null;
  return {
    ...row,
    tickets: row.tickets?.map(normalizeTicket) ?? null,
    cover_image: safeCover(row.cover_image),
    url:
      link?.protocol === "https:" &&
      domains.has(link.host) &&
      !link.username &&
      !link.password
        ? link.href
        : "",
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
