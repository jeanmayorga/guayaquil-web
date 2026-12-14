import { expect, test } from "bun:test";
import { barrios, belongs } from "../src/lib/local/barrios";
test("Diez sectores con páginas propias y lugares correctos", () => {
  expect(new Set(barrios.map((b) => b.slug)).size).toBe(10);
  const match = (slug, zone, address) =>
    belongs(
      barrios.find((b) => b.slug === slug),
      { zone, address, name: "" },
    );
  expect(match("las-penas", "Norte", "Numa Pompilio Llona 196")).toBeTrue();
  expect(match("centro", "Centro Sur", "Mall del Sur")).toBeFalse();
  expect(match("urdesa", "Urdesa Central", "")).toBeTrue();
  expect(match("alborada", "La Alborada", "")).toBeTrue();
});
import { food, withHuecas } from "../src/lib/local/food";
test("Las huecas muestran fuentes, precios conocidos y negocios aprobados", () => {
  expect(food.length).toBeGreaterThanOrEqual(10);
  expect(food.every((i) => i.source.startsWith("https://"))).toBeTrue();
  expect(new Set(food.map((r) => r.id)).size).toBe(food.length);
  expect(food.filter((r) => r.cents < 500)).toHaveLength(1);
  expect(
    withHuecas([
      { id: "negocio-7", kind: "Hueca", name: "Prueba", price: 4 },
    ]).at(-1).cents,
  ).toBe(400);
});
