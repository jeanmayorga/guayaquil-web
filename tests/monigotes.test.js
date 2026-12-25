import { expect, test } from "bun:test";
import {
  monigotesStops,
  monigotesStatus,
  showMonigotes,
  monigotesMapUrl,
} from "../src/lib/city/monigotes";

test("11 locations are unique and each has a map query anchored in Guayaquil", () => {
  expect(monigotesStops).toHaveLength(11);
  expect(new Set(monigotesStops.map((s) => s.id)).size).toBe(11);
  expect(new Set(monigotesStops.map((s) => s.address)).size).toBe(11);
  expect(monigotesStops.find((s) => s.id === "doom").address).toBe(
    "Capitán Nájera y calle 15",
  );
  for (const stop of monigotesStops) {
    const search = new URL(monigotesMapUrl(stop.address));
    expect(search.hostname).toBe("www.google.com");
    expect(search.searchParams.get("query")).toBe(
      stop.address + ", Guayaquil, Ecuador",
    );
    const embed = new URL(monigotesMapUrl(stop.address, true));
    expect(embed.searchParams.get("q")).toBe(
      stop.address + ", Guayaquil, Ecuador",
    );
    expect(embed.searchParams.get("output")).toBe("embed");
  }
});

test("seasonal promotion expires at the earliest reported closing date", () => {
  expect(showMonigotes("2026-12-20T23:59:59")).toBe(false);
  expect(showMonigotes("2026-12-21T00:00:00")).toBe(true);
  expect(showMonigotes("2027-01-10T23:59:59")).toBe(true);
  expect(showMonigotes("2027-01-11T00:00:00")).toBe(false);
  expect(monigotesStatus("2027-01-11")).toBe("verify");
  expect(monigotesStatus("2027-01-16")).toBe("verify");
  expect(monigotesStatus("2027-01-17")).toBe("archive");
});
