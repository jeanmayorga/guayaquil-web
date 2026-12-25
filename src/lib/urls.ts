import { slugify } from "./utils";

export const domain = "https://www.guayaquil.app";
export type EventRef = { slug: string; public_path?: string | null };

// Documentos antiguos, QR y clientes anteriores a la migración conservan
// el identificador de la fuente. Nunca reconstruir la ruta desde el título.
export function eventPath(event: EventRef, time?: string) {
  const path = event.public_path;
  const base =
    path && /^\/(eventos|futbol)\/[a-z0-9]+(-[a-z0-9]+)*$/.test(path)
      ? path
      : "/events/" + encodeURIComponent(event.slug);
  return base + (time ? "?funcion=" + encodeURIComponent(time) : "");
}

// Mantener las claves de cada fuente para favoritos y ventas, y una sola
// tarjeta por ficha cuando el registro identifica dos boleterías.
export function uniqueEvents<T extends EventRef>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = eventPath(row);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export type Query = Record<string, string | string[] | undefined>;
export function withQuery(path: string, query: Query, omit?: string) {
  const params = new URLSearchParams();
  for (const [key, values] of Object.entries(query)) {
    if (key === omit || values === undefined) continue;
    for (const value of Array.isArray(values) ? values : [values])
      params.append(key, value);
  }
  return path + (params.size ? "?" + params : "");
}
export const publicName = (value: string) =>
  slugify(value).slice(0, 72).replace(/-+$/, "");
