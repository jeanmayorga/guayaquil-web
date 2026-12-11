import { eventDate } from "./calendar";
import type { EventCard } from "./types";
import { sessions } from "./sessions";

function utc(date: Date) {
  return new Date(+date)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z$/, "Z");
}
function escapeText(text: string) {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\r\n?|\n/g, "\\n")
    .replace(/[,;]/g, "\\$&");
}
function fold(line: string) {
  const encode = new TextEncoder();
  let bytes = 0,
    output = "";
  for (const ch of line) {
    const n = encode.encode(ch).length;
    if (bytes + n > 75) {
      output += "\r\n ";
      bytes = 1;
    }
    output += ch;
    bytes += n;
  }
  return output;
}
export function eventUrl(e: EventCard, time: string) {
  return (
    "https://www.guayaquil.app/events/" +
    encodeURIComponent(e.slug) +
    (sessions(e).length ? "?funcion=" + encodeURIComponent(time) : "")
  );
}
export function invitation(e: EventCard, time: string, now = new Date()) {
  const url = eventUrl(e, time);
  const start = utc(eventDate(time));
  const end =
    !sessions(e).length && e.end_at > time ? utc(eventDate(e.end_at)) : null;
  const details = url + (end ? "" : "\nHora de cierre sin confirmar.");
  const google = new URL("https://calendar.google.com/calendar/render");
  google.search = new URLSearchParams({
    action: "TEMPLATE",
    text: e.name,
    dates: start + "/" + (end || start),
    location: e.location_name,
    details,
    ctz: "America/Guayaquil",
  }).toString();
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Guayaquil.app//Agenda//ES",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:" + encodeURIComponent(e.slug) + "-" + start + "@guayaquil.app",
    "DTSTAMP:" + utc(now),
    "DTSTART:" + start,
    ...(end ? ["DTEND:" + end] : []),
    "SUMMARY:" + escapeText(e.name),
    "LOCATION:" + escapeText(e.location_name),
    "URL:" + url,
    "DESCRIPTION:" + escapeText(details),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
  return { ics, google: google.href };
}
