import type { SaleStatus } from "./types";

export function saleLabel(status?: SaleStatus) {
  switch (status) {
    case "sold_out": return "Agotado";
    case "postponed": return "Reprogramado";
    case "exchange": return "Canje";
    case "inactive": return "No disponible";
  }
}

export function ticketAvailability(status?: SaleStatus, soldOut = false) {
  if (status === "sold_out" || soldOut) return "https://schema.org/SoldOut";
  if (status === "available") return "https://schema.org/InStock";
  return undefined;
}
