import { sponsorLink } from "../local/sponsors";
import { resolvePayment } from "../local/payment-link";
import { adSpaces, adSpace } from "../local/advertising";
import { slugs } from "../shop/services";
import { studioPath } from "./model";
import { boards } from "../local/board";
const community = Object.values(boards).map((x) => x.path);
const services: string[] = Object.values(slugs);
export function returnQuery() {
  const k = new URLSearchParams(window.location.search).get("volver");
  if (k && resolvePayment(k)) return "?volver=" + k;
  return k &&
    [
      ...services,
      ...adSpaces.map((p) => "anuncio-" + p.id),
      ...adSpaces.filter((p) => p.id.startsWith("gye-")).map((p) => p.id),
      ...community,
      "mis-planes",
      "huecas",
      "cartelera",
      "invitaciones",
      "negocios",
      "mis-anuncios",
      "espacios",
    ].includes(k)
    ? "?volver=" + k
    : "";
}
export function weeklyReturn() {
  const page = new URLSearchParams(window.location.search).get("volver");
  const payment = resolvePayment(page);
  if (payment) return payment;
  const campaign = adSpace(
    page?.startsWith("anuncio-")
      ? page.slice(8)
      : page?.startsWith("gye-")
        ? page
        : null,
  );
  if (campaign) return sponsorLink(campaign.id);
  if (page && services.includes(page)) return "/servicios/" + page;
  if (page && community.includes(page)) return "/" + page + "#registrar";
  if (page === "mis-planes") return "/mis-planes";
  if (page === "huecas") return "/huecas";
  if (page === "invitaciones" || page === "espacios") return "/" + page;
  if (page === "negocios") return "/negocios#editor";
  if (page === "mis-anuncios") return "/negocios#solicitudes";
  if (page !== "cartelera") return null;
  try {
    const path = sessionStorage.getItem("weekly-return");
    sessionStorage.removeItem("weekly-return");
    if (path?.startsWith(studioPath + "?")) return path;
  } catch {}
  return studioPath;
}
