import { expect, test } from "bun:test";
import { load } from "cheerio";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HomeHero } from "../src/app/HomeHero";
import { coverPhoto, monigotesPath } from "../src/lib/city/monigotes";

function hero(now) {
  const $ = load(renderToStaticMarkup(createElement(HomeHero, { now })));
  expect($("h1")).toHaveLength(1);
  expect($('form[role="search"]')).toHaveLength(1);
  expect($('form[action="/descubrir"] input[name="q"]')).toHaveLength(1);
  return $;
}

test("la ruta abre la portada con mapa y fotos antes del buscador hasta el 10 de enero incluido", () => {
  for (const now of ["2026-12-26T12:00:00", "2027-01-10T23:59:59"]) {
    const $ = hero(now);
    const first = $("body").children().first();
    expect(first.find("h1").text()).toBe("Ruta de los Monigotes Gigantes 2026");
    expect(first.text()).toContain("11 paradas");
    expect(first.find("img").attr("src")).toBe(coverPhoto.src);
    expect(first.find('a:contains("Ver mapa")').attr("href")).toBe(
      monigotesPath,
    );
    expect(first.find('a:contains("Ver fotos")').attr("href")).toBe(
      monigotesPath + "?vista=fotos",
    );
    expect(first.find('a[target="_blank"]').attr("href")).toBe(
      coverPhoto.source,
    );
    expect(first.find("form")).toHaveLength(0);
    expect($(".river")).toHaveLength(0);
  }
});

test("a la medianoche del 11 de enero vuelve el cerro Santa Ana con el buscador original", () => {
  const $ = hero("2027-01-11T00:00:00");
  expect($(".river h1").text()).toMatch(/¿Qué hacer en\s*Guayaquil\?/);
  expect($(".river .eyebrow").text()).toContain("lunes 11 de enero");
  expect($(".river img").attr("src")).toContain("guayaquil-rio.png");
  expect($(".river .hero-copy form")).toHaveLength(1);
  expect($(`a[href^="${monigotesPath}"]`)).toHaveLength(0);
  expect($(`img[src="${coverPhoto.src}"]`)).toHaveLength(0);
});
