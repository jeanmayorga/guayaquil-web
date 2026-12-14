import { studioPath } from "./model";
export function returnQuery() {
  const k = new URLSearchParams(window.location.search).get("volver");
  return k && ["cartelera", "invitaciones", "negocios", "espacios"].includes(k)
    ? "?volver=" + k
    : "";
}
export function weeklyReturn() {
  const page = new URLSearchParams(window.location.search).get("volver");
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
