import { test, expect } from "bun:test";
import { movieKey } from "../src/lib/city/movie-identity";
import { filmMeta, listingMeta } from "../src/app/cine/metadata";
test("una sola reserva por variantes ortográficas sin confundir secuelas o sedes", () => {
  expect(movieKey(" La psicópata ")).toBe("LA PSICOPATA");
  expect(movieKey("La psicopata 2")).not.toBe(movieKey("La Psicópata"));
  expect(movieKey("estrenos")).not.toBe("ESTRENOS");
  expect(movieKey("Supercines Ceibos")).not.toBe("SUPERCINES CEIBOS");
});
test("el resultado de búsqueda describe la cartelera real", () => {
  const rows = [
    { title: "DUNA 3", cinema: "Supercines Ceibos", format: "2D Subtitulada" },
  ];
  const m = filmMeta("/cine/duna-3", "DUNA 3", rows);
  expect(m.title.absolute).toBe("Duna 3 en Guayaquil | Horarios y entradas");
  expect(m.description).toContain("subtituladas");
  expect(m.description).not.toContain("Multicines");
  expect(m.alternates.canonical).toBe("/cine/duna-3");
  expect(listingMeta.description).toContain("Multicines");
  expect(filmMeta("/cine/x", "X", []).robots.index).toBe(false);
});
