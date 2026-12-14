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
