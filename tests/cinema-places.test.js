import { expect, test } from "bun:test";
import { cinemaPoints } from "../src/lib/city/locations";
import { fullCinema } from "../src/lib/city/cinema-links";
import { cinemaPlace, matchesCinema } from "../src/lib/city/cinema-places";
import { filmHref, findFilms, getFilters } from "../src/lib/city/cinema-search";
import { slugify } from "../src/lib/utils";

const venues = Object.keys(cinemaPoints);
const matching = (q) =>
  venues.filter((v) => matchesCinema(v, slugify(q).split("-")));

test("cada sede tiene una referencia y su propio destino de Google Maps", () => {
  const destinations = new Set();
  for (const venue of venues) {
    const { name, area, street, directions } = cinemaPlace(venue);
    expect(name).toBeTruthy();
    expect(area).toBeTruthy();
    expect(street).toBeTruthy();
    const url = new URL(directions);
    expect(url.origin + url.pathname).toBe("https://www.google.com/maps/dir/");
    expect(url.searchParams.get("destination")).toStartWith(
      fullCinema(venue) + ", ",
    );
    destinations.add(directions);
  }
  expect(destinations.size).toBe(14);
  expect(cinemaPlace("Supercines El Dorado").directions).toContain("Daule");
});

test("encuentra los sectores, las dos cadenas y las sedes con o sin tildes y espacios", () => {
  expect(matching("Samborondon")).toEqual([
    "Village Plaza",
    "Supercines Entre Ríos",
  ]);
  expect(matching("LA PUNTILLA multicines")).toEqual(["Village Plaza"]);
  expect(matching("Rio Centro Ceibos")).toEqual(["Supercines Ceibos"]);
  expect(matching("citymall")).toEqual(["City Mall"]);
  expect(matching("mall del río")).toEqual(["Mall Del Rio Gye"]);
  expect(matching("Tanca Marengo")).toEqual(["Mall Del Sol"]);
  expect(matching("sector inexistente")).toEqual([]);
});

test("al pasar de cartelera a horarios conserva el sector o la única sede encontrada", () => {
  const movie = {
    title: "Duna",
    label: "Duna",
    href: "/cine/duna",
    times: venues.map((cinema) => ({
      cinema,
      time: "2026-12-25T18:00:00",
      format: "2D · Español",
    })),
  };
  const search = (q) => {
    const filters = getFilters({ q });
    const [match] = findFilms([movie], filters, "2026-12-25T10:00:00");
    return filmHref(match, filters);
  };
  expect(search("Duna Samborondón")).toBe("/cine/duna?q=samborondon");
  expect(search("Duna Village Plaza")).toBe("/cine/duna?sala=Village+Plaza");
});
