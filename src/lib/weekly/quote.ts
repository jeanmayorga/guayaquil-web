import { createHash } from "node:crypto";
import type { Poster } from "./model";

// La muestra y el pedido deben contener las mismas fechas, textos, tarifas y destinos.
export function quote(poster: Poster) {
  return createHash("sha256").update(JSON.stringify(poster)).digest("hex");
}
