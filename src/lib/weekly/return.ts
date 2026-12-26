import { sponsorLink } from "../local/sponsors";
import { resolvePayment } from "../local/payment-link";
import { adSpace } from "../local/advertising";
import { slugs } from "../shop/services";
import { studioPath } from "./model";
import { boards } from "../local/board";
const community = Object.values(boards).map((x) => x.path);
const services: string[] = Object.values(slugs);
const currentReturn = () =>
  new URLSearchParams(window.location.search).get("volver");

export function returnQuery(page = currentReturn()) {
  return page && returnPath(page) ? "?volver=" + encodeURIComponent(page) : "";
}
export function returnPath(page: string | null) {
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
  if (page === "administracion") return "/administracion";
  if (page === "publicar") return "/publicar";
  if (page === "mis-planes") return "/mis-planes";
  if (page === "huecas") return "/huecas";
  if (page === "invitaciones" || page === "espacios") return "/" + page;
  if (page === "negocios") return "/negocios#editor";
  if (page === "mis-anuncios") return "/negocios#solicitudes";
  return page === "cartelera" ? studioPath + "?volver=cartelera" : null;
}

export function weeklyReturn() {
  const page = currentReturn();
  if (page !== "cartelera") return returnPath(page);
  try {
    const path = sessionStorage.getItem("weekly-return");
    sessionStorage.removeItem("weekly-return");
    if (path?.startsWith(studioPath + "?")) return path;
  } catch {}
  return studioPath;
}
