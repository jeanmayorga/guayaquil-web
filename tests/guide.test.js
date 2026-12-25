import { expect, test } from "bun:test";
import {
  categories,
  filterPlaces,
  placeCard,
} from "../src/app/sobre-guayaquil/explore";
import { getPlace, places } from "../src/app/sobre-guayaquil/places";

const cards = places.map(placeCard);

test("la guía permite buscar sin tildes y en cualquier orden, sin coincidencias dentro de otras palabras", () => {
  const search = (query) => filterPlaces(cards, "", query).map((p) => p.slug);
  expect(search(" PANAMÁ ")).toEqual(["calle-panama"]);
  expect(search("panama")).toEqual(["calle-panama"]);
  expect(search("botanico jardin")).toContain("jardin-botanico");
  expect(search("las penas")).toContain("las-penas-cerro-santa-ana");
  expect(search("rio")).toContain("isla-santay");
  expect(search("rio")).not.toContain("cementerio-patrimonial");
  expect(search("centro")).not.toContain("urdesa");
});

test("combina categorías y términos sin perder lugares de varias categorías", () => {
  for (const category of Object.keys(categories)) {
    expect(filterPlaces(cards, category, "").length).toBeGreaterThan(0);
  }
  for (const category of ["gastronomia", "historia"]) {
    expect(filterPlaces(cards, category, "panama").map((p) => p.slug)).toEqual([
      "calle-panama",
    ]);
  }
  expect(filterPlaces(cards, "naturaleza", "panama")).toEqual([]);
  expect(filterPlaces(cards, "", "")).toEqual(cards);
  expect(getPlace("mercado-del-rio")).toBeUndefined();
});

test("cada tarjeta tiene una foto local, una ficha propia y un punto en Guayaquil o sus alrededores", async () => {
  expect(new Set(cards.map((p) => p.slug)).size).toBe(cards.length);
  for (const card of cards) {
    expect(getPlace(card.slug)?.name).toBe(card.name);
    expect(await Bun.file("public" + card.photo).exists()).toBe(true);
    const [lat, lng] = card.point;
    expect(lat).toBeGreaterThan(-2.4);
    expect(lat).toBeLessThan(-2);
    expect(lng).toBeGreaterThan(-80.2);
    expect(lng).toBeLessThan(-79.7);
    expect(card).not.toHaveProperty("paragraphs");
  }
});
