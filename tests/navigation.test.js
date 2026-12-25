import { expect, test } from "bun:test";
import { navigation, shortcuts } from "../src/components/navigation";
import { pages } from "../src/app/planes/pages";

test("los accesos de portada llevan a destinos distintos que también están en el menú", () => {
  const destinations = navigation.flatMap((item) => item.links ?? [item]);
  expect(new Set(shortcuts.map(({ href }) => href)).size).toBe(5);
  for (const { href } of shortcuts) {
    expect(destinations.some((item) => item.href === href)).toBe(true);
  }
  expect(shortcuts.find((item) => item.label === "Eventos de hoy")?.href).toBe(
    "/planes/hoy",
  );
  expect(shortcuts.find((item) => item.label === "Cena y cine")?.href).toBe(
    "/hoy",
  );
});

test("cada opción del menú apunta a una página y las agendas usan filtros publicados", async () => {
  expect(new Set(navigation.map(({ id }) => id)).size).toBe(navigation.length);
  for (const item of navigation) {
    const links = item.links ?? [item];
    expect(new Set(links.map(({ href }) => href)).size).toBe(links.length);
    for (const { href } of links) {
      const { pathname } = new URL(href, "https://www.guayaquil.app");
      if (pathname.startsWith("/planes/")) {
        expect(Object.hasOwn(pages, pathname.slice("/planes/".length))).toBe(
          true,
        );
      } else {
        expect(
          await Bun.file("src/app" + pathname + "/page.tsx").exists(),
        ).toBe(true);
      }
    }
  }
});
