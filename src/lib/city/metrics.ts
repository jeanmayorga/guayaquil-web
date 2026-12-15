import { utmKeys, type Campaign } from "./campaign";

// Las secciones y acciones solo admiten categorías fijas. Se descartan búsquedas,
// slugs, códigos, ubicaciones, presupuestos e identificadores de visitantes.
export const sections = {
  inicio: "Inicio",
  events: "Agenda",
  ficha: "Fichas de eventos",
  descubrir: "Descubrir",
  hoy: "Qué hacemos hoy",
  cine: "Cartelera de cine",
  comer: "Dónde comer",
  planes: "Planes",
  ruta: "Armar un plan",
  guia: "Guía de la ciudad",
  futbol: "Fútbol",
  tickets: "Tickets",
  guardados: "Mis planes",
};
export const actions = {
  ticket_click: "Ir a la boletería de un evento",
  cine_open: "Abrir una película",
  cine_choose: "Elegir función",
  cine_compare: "Comparar cines",
  cine_buy: "Ir a la boletería del cine",
  cine_add: "Añadir cine a la ruta",
  cine_meal: "Comer cerca del cine",
  today_request: "Buscar un plan",
  nearby_open: "Ver un plan cercano",
  promo_open: "Abrir una promoción",
  meal_menu: "Consultar un restaurante",
  event_meal: "Comer cerca del evento",
  plan_save: "Guardar un plan",
  plan_whatsapp: "Compartir ruta por WhatsApp",
  share_whatsapp: "Compartir evento por WhatsApp",
  search_no_results: "Búsquedas sin resultados",
};
export type Section = keyof typeof sections;
export type Action = keyof typeof actions;
const paths: Record<string, Section> = {
  "": "inicio",
  events: "events",
  eventos: "events",
  lugares: "guia",
  restaurantes: "comer",
  huecas: "comer",
  event: "ficha",
  descubrir: "descubrir",
  hoy: "hoy",
  cine: "cine",
  comer: "comer",
  planes: "planes",
  "armar-plan": "ruta",
  "sobre-guayaquil": "guia",
  futbol: "futbol",
  tickets: "tickets",
  "mis-planes": "guardados",
};
export function sectionFor(path: string): Section | undefined {
  const [, root, detail] = path.split(/[?#]/, 1)[0].split("/");
  if (!Object.hasOwn(paths, root) || (root === "tickets" && detail)) return;
  return paths[root] === "events" && detail ? "ficha" : paths[root];
}
export type Daily = {
  day: string;
  section: Section;
  action: Action | "view";
  n: number;
};
export type CampaignCounts = {
  visits: number;
  views: number;
  event_views: number;
  saves: number;
  ticket_clicks: number;
};
export type CampaignDay = Required<Campaign> & CampaignCounts & { day: string };
export type Metrics = {
  campaignSince: string;
  campaigns: CampaignDay[];
  today: string;
  since: string;
  daily: Daily[];
  subscriptions: number;
  lists: number;
  saved: number;
  tickets: { pending: number; inquiries: number } | null;
};
export const dayOffset = (day: string, n: number) =>
  new Date(Date.parse(day + "T00:00:00Z") + n * 86400000)
    .toISOString()
    .slice(0, 10);
export function summarize(rows: Daily[], today: string, days: number) {
  const from = dayOffset(today, 1 - days);
  const views: Partial<Record<Section, number>> = {};
  const clicks: Partial<Record<Action, number>> = {};
  let total = 0;
  for (const row of rows) {
    if (row.day < from || row.day > today) continue;
    if (row.action === "view") {
      total += row.n;
      views[row.section] = (views[row.section] ?? 0) + row.n;
    } else clicks[row.action] = (clicks[row.action] ?? 0) + row.n;
  }
  return {
    total,
    views,
    clicks,
    outbound: (clicks.cine_buy ?? 0) + (clicks.ticket_click ?? 0),
  };
}

// Los días anteriores al inicio de la medición quedan fuera, incluso si
// el intervalo elegido es más largo que el historial disponible.
export function byDay(
  { today, since, daily }: Pick<Metrics, "today" | "since" | "daily">,
  days: number,
) {
  const range = Array.from({ length: days }, (_, i) =>
    dayOffset(today, -i),
  ).filter((day) => day >= since);
  const groups = new Map<string, Daily[]>();
  for (const row of daily) {
    const group = groups.get(row.day) ?? [];
    group.push(row);
    groups.set(row.day, group);
  }
  return range.map((day) => {
    const { total, outbound } = summarize(groups.get(day) ?? [], day, 1);
    return { day, total, outbound };
  });
}

export function summarizeCampaigns(rows: CampaignDay[]) {
  const grouped = new Map<string, Required<Campaign> & CampaignCounts>();
  const totals = {
    visits: 0,
    views: 0,
    event_views: 0,
    saves: 0,
    ticket_clicks: 0,
  };
  const fields = Object.keys(totals) as (keyof CampaignCounts)[];
  for (const row of rows) {
    const key = JSON.stringify(utmKeys.map((k) => row[k]));
    let group = grouped.get(key);
    if (!group) {
      group = { ...row };
      grouped.set(key, group);
    } else {
      for (const k of fields) group[k] += row[k];
    }
    for (const k of fields) totals[k] += row[k];
  }
  const ranked = [...grouped].sort(
    ([, a], [, b]) => b.visits - a.visits || b.views - a.views,
  );
  return { totals, ranked };
}
