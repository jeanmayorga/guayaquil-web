import { readCampaign, labelPattern } from "./campaign";
import { sectionFor } from "./metrics";

export type Arrival = {
  source: string;
  medium?: string;
  campaign?: string;
  page?: string;
};

// Never collect query strings, fragments, private URLs or free-text searches.
export function publicPage(path: string) {
  if (path === "/" || path === "/publicar" || path === "/login") return path;
  if (
    !/^\/[a-z0-9-]+(?:\/[a-z0-9_-]+){0,2}$/.test(path) ||
    path.length > 180 ||
    /\d{9}/.test(path)
  )
    return;
  const root = path.split("/")[1];
  if (
    [
      "tickets",
      "mis-planes",
      "armar-plan",
      "hoy",
      "descubrir",
      "negocios",
      "invitaciones",
    ].includes(root)
  )
    return "/" + root;
  if (sectionFor(path) || ["barrios", "servicios"].includes(root)) return path;
  if (
    [
      "empleo",
      "ayuda",
      "pasaporte",
      "hecho-en-guayaquil",
      "publicidad",
      "quienes-somos",
      "contacto",
    ].includes(root)
  )
    return "/" + root;
}

export function arrival(
  path: string,
  query: Pick<URLSearchParams, "getAll">,
  referrer: string,
): Arrival {
  const page = publicPage(path);
  const tags = readCampaign(query);
  if (tags)
    return {
      source: tags.utm_source,
      medium: tags.utm_medium,
      campaign: tags.utm_campaign,
      page,
    };
  try {
    const ref = new URL(referrer);
    const host = ref.hostname.replace(/^www\./, "");
    if (/^https?:$/.test(ref.protocol) && !/(^|\.)guayaquil\.app$/.test(host)) {
      const search =
        /(^|\.)(google\.(com|com\.ec|es)|bing\.com|duckduckgo\.com|search\.yahoo\.com)$/;
      const social =
        /(^|\.)(facebook\.com|instagram\.com|tiktok\.com|x\.com|t\.co|wa\.me|whatsapp\.com|youtube\.com)$/;
      // Keep only known publishers. An arbitrary hostname can include personal identifiers.
      const medium = search.test(host)
        ? "buscador"
        : social.test(host)
          ? "social"
          : "referencia";
      const source =
        medium !== "referencia" || host === "ecuadorapi.com"
          ? host
          : "Otro sitio";
      return {
        source: labelPattern.test(source) ? source : "Otro sitio",
        medium,
        page,
      };
    }
  } catch {}
  return { source: "Sin referencia", page };
}

export function metricsAllowed() {
  return (
    navigator.doNotTrack !== "1" &&
    !(navigator as Navigator & { globalPrivacyControl?: boolean })
      .globalPrivacyControl
  );
}

const key = "guayaquil:llegada";
const duration = 30 * 60 * 1000;
type Visit = { at: number; origin: Arrival };
let memory: Visit | undefined;

function current(now: number): Visit | undefined {
  if (!metricsAllowed()) {
    clearVisit();
    return;
  }
  let visit = memory;
  try {
    visit = JSON.parse(sessionStorage.getItem(key) || "null") ?? memory;
  } catch {}
  if (
    visit?.origin &&
    Number.isFinite(visit.at) &&
    now >= visit.at &&
    now - visit.at < duration
  )
    return visit;
  if (visit) clearVisit();
}

// First page per active tab, independent of the last UTM used by the campaign report.
export function rememberVisit(
  path: string,
  query: Pick<URLSearchParams, "getAll">,
  referrer: string,
  now = Date.now(),
) {
  const previous = current(now);
  if (!metricsAllowed() || !publicPage(path)) return false;
  memory = {
    at: now,
    origin: previous?.origin ?? arrival(path, query, referrer),
  };
  try {
    sessionStorage.setItem(key, JSON.stringify(memory));
  } catch {}
  return !previous;
}
export function signupArrival(now = Date.now()) {
  return current(now)?.origin;
}
export function clearVisit() {
  memory = undefined;
  try {
    sessionStorage.removeItem(key);
  } catch {}
}
