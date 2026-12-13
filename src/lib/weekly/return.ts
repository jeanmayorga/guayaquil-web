import { studioPath } from "./model";
export function weeklyReturn() {
  if (new URLSearchParams(window.location.search).get("volver") !== "cartelera")
    return null;
  try {
    const path = sessionStorage.getItem("weekly-return");
    sessionStorage.removeItem("weekly-return");
    if (path?.startsWith(studioPath + "?")) return path;
  } catch {}
  return studioPath;
}
