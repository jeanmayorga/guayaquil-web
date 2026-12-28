import { walk, closest } from "../src/lib/city/monigotes-walk";
import { expect, test } from "bun:test";
import {
  monigotesStops,
  monigotesStatus,
  showMonigotes,
  monigotesMapUrl,
  directions,
  stopUrl,
  findStops,
  routeResult,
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
    const link = new URL(directions(stop));
    expect(link.searchParams.get("destination")).toBe(stop.point.join(","));
    expect(link.searchParams.get("travelmode")).toBe("walking");
    expect(stopUrl(stop.id)).toEndWith("?parada=" + stop.id);
    expect(stop.point[0]).toBeWithin(-2.2, -2.19);
    expect(stop.point[1]).toBeWithin(-79.917, -79.907);
    expect(closest(monigotesStops, stop.point)).toBe(stop);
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

test("búsqueda desde portada por apodo, personaje, dirección y tildes", () => {
  for (const query of [
    "monigotes",
    "ruta de monigotes",
    "años viejos",
    "los de la calle 16",
  ])
    expect(routeResult(query).id).toBe("");
  for (const query of [
    "¿Dónde está el de Avengers?",
    "doctor doom",
    "la 15 y capitan najera",
    "vengadores",
  ])
    expect(routeResult(query).id).toBe("doom");
  expect(routeResult("Roblox").id).toBe("roblox");
  expect(routeResult("el monigote del encebollado").id).toBe("encebollado");
  expect(routeResult("bender").id).toBe("futurama");
  expect(routeResult("concierto")).toBeUndefined();
  expect(routeResult("")).toBeUndefined();
  expect(findStops("alcedo").stops.map((s) => s.id)).toEqual(["avatar"]);
  expect(findStops("calle 16").stops).toHaveLength(7);
  expect(findStops("zoológico").stops).toHaveLength(0);
  expect(findStops("monigotes cerca de mí").stops).toHaveLength(11);
});

test("recorridos cortos y completos mantienen el orden del trazado al cambiar de origen", () => {
  for (const short of [false, true]) {
    const route = walk(short);
    expect(route.stops).toHaveLength(short ? 6 : 11);
    expect(route.km).toBeWithin(...(short ? [0.45, 0.55] : [1.95, 2.05]));
    for (const stop of route.stops) {
      const trip = walk(short, stop.id);
      expect(trip.path[0]).toEqual(stop.point);
      expect(trip.stops[0]).toBe(stop);
      expect(new Set(trip.stops)).toEqual(new Set(route.stops));
      expect(trip.path.at(-1)).toEqual(trip.stops.at(-1).point);
      expect(trip.minutes).toBeGreaterThanOrEqual(route.minutes);
      let last = -1;
      for (const s of trip.stops) {
        const next = trip.path.indexOf(s.point, last + 1);
        expect(next).toBeGreaterThan(last);
        last = next;
      }
    }
  }
});
test("cada foto de la ruta enlaza con su fuente y conserva el crédito", () => {
  const photos = monigotesStops.flatMap((s) => s.photos ?? []);
  expect(
    monigotesStops.filter((s) => s.photos?.length).length,
  ).toBeGreaterThanOrEqual(6);
  expect(photos.length).toBeGreaterThanOrEqual(7);
  expect(new Set(photos.map((p) => p.src)).size).toBe(photos.length);
  const sources = {
    "guayaquil.gob.ec": ["guayaquil.gob.ec", "Alcaldía de Guayaquil"],
    "www.eluniverso.com": ["www.eluniverso.com", "Carlos Barros / El Universo"],
    "imagenes.primicias.ec": ["www.primicias.ec", "PRIMICIAS"],
  };
  for (const photo of photos) {
    expect(sources[new URL(photo.src).hostname]).toEqual([
      new URL(photo.source).hostname,
      photo.credit,
    ]);
    expect(photo.src).toStartWith("https://");
    expect(photo.source).toStartWith("https://");
    expect(photo.label).toBeTruthy();
  }
});

test("se distinguen las fotos de taller de las figuras ya instaladas", () => {
  for (const [id, name] of [
    ["toy-story", "Toy Story"],
    ["rugrats", "Carlitos"],
    ["gollum", "American Gothic"],
  ]) {
    const stop = monigotesStops.find((s) => s.id === id);
    const photo = stop.photos.find((p) => p.label.includes(name) && p.workshop);
    expect(photo.label).toContain("en el taller");
  }
});

test("el acceso general mantiene el trazado y el resultado por calle filtra las paradas", () => {
  expect(routeResult("monigotes").href).toBe(
    "/planes/ruta-monigotes-gigantes-2026",
  );
  expect(routeResult("monigotes calle 16").href).toEndWith(
    "?q=monigotes%20calle%2016",
  );
  expect(routeResult("monigote de doctor doom").href).toEndWith("?parada=doom");
});

import { legs, segments, visits } from "../src/lib/city/monigotes-trip";
import { figures } from "../src/lib/city/monigotes-vote";
import { walk as tripFor } from "../src/lib/city/monigotes-walk";
test("la distancia incluye el regreso desde un extremo y los tramos enlazan", () => {
  for (const short of [true, false])
    for (const start of tripFor(short).stops) {
      const trip = tripFor(short, start.id);
      expect(legs(trip).reduce((a, b) => a + b, 0)).toBeCloseTo(trip.km, 7);
      const path = [trip.stops[0].point.join(",")];
      for (const l of segments(trip.stops)) {
        const p = new URL(l.href).searchParams;
        expect(p.get("origin")).toBe(path.at(-1));
        const via = p.get("waypoints")?.split("|") ?? [];
        expect(via.length).toBeLessThanOrEqual(3);
        path.push(...via, p.get("destination"));
      }
      expect(path).toEqual(trip.stops.map((s) => s.point.join(",")));
    }
});
test("cada parada admite votos y las visitas son únicas", () => {
  expect(Object.keys(figures).sort()).toEqual(
    monigotesStops.map((s) => s.id).sort(),
  );
  expect(visits('["doom","doom","fake"]')).toEqual(["doom"]);
});
