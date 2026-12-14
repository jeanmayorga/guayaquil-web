import { slugs } from "../shop/services";
import { studioPath } from "./model";
import { boards } from "../local/board";
const community = Object.values(boards).map((x) => x.path);
const services: string[] = Object.values(slugs);
export function returnQuery() {
  const k = new URLSearchParams(window.location.search).get("volver");
  return k &&
    [
      ...services,
      ...community,
      "huecas",
      "cartelera",
      "invitaciones",
      "negocios",
      "espacios",
    ].includes(k)
    ? "?volver=" + k
    : "";
}
export function weeklyReturn() {
  const page = new URLSearchParams(window.location.search).get("volver");
  if (page && services.includes(page)) return "/servicios/" + page;
  if (page && community.includes(page)) return "/" + page + "#registrar";
  if (page === "huecas") return "/huecas";
  if (page === "invitaciones" || page === "espacios") return "/" + page;
  if (page === "negocios") return "/negocios#editor";
  if (page !== "cartelera") return null;
  try {
    const path = sessionStorage.getItem("weekly-return");
    sessionStorage.removeItem("weekly-return");
    if (path?.startsWith(studioPath + "?")) return path;
  } catch {}
  return studioPath;
}
