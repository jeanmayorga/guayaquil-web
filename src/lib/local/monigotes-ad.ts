export const routeSpace = {
  id: "gye-monigotes-2026",
  name: "Ruta de los Monigotes Gigantes 2026",
  path: "/planes/ruta-monigotes-gigantes-2026",
};
export const routeUntil =
  "hasta el 31 de diciembre de 2026 a las 23:59 (Guayaquil)";
export const end = Date.parse("2027-01-01T00:00:00-05:00");
export const salesEnd = end - 15 * 60000;
export const routeOrder = "sponsor:" + routeSpace.id;
export type RouteAd = {
  state: "available" | "reserved" | "closed" | "paid";
  title?: string;
  image?: string;
  link?: string;
};
export function adLink(value: string) {
  const text = value.trim();
  if (/^09\d{8}$/.test(text)) return "https://wa.me/593" + text.slice(1);
  try {
    const url = new URL(text);
    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      url.hostname.includes(".") &&
      url.href.length <= 400
    )
      return url.href;
  } catch {}
  return "";
}
