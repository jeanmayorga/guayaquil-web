import { test, expect } from "bun:test";
import {
  commonRuntime,
  movieGenre,
  movieKey,
} from "../src/lib/city/movie-identity";
import { filmMeta, listingMeta, scopeMeta } from "../src/app/cine/metadata";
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
  expect(m.title.absolute).toBe(
    "Duna 3 en Guayaquil | Horarios de hoy y entradas",
  );
  expect(m.description).toContain("subtituladas");
  expect(m.description).not.toContain("Multicines");
  expect(m.alternates.canonical).toBe("/cine/duna-3");
  expect(listingMeta.description).toContain("Multicines");
  expect(filmMeta("/cine/x", "X", []).robots.index).toBe(false);
});
import {
  filmHref,
  findFilms,
  getFilters,
  slotToken,
  priceFor,
} from "../src/lib/city/cinema-search";
const now = "2026-12-21T11:00:00";
const times = [
  {
    time: "2026-12-21T17:30:00",
    cinema: "Supercines Ceibos",
    format: "2D · Doblada",
  },
  {
    time: "2026-12-21T19:30:00",
    cinema: "San Marino",
    format: "2D · Subtitulada",
    cents: 520,
  },
  {
    time: "2026-12-21T21:30:00",
    cinema: "Mall Del Sol",
    format: "2D · Español",
    cents: 390,
  },
];
const movie = { title: "DUNA 3", label: "Duna 3", href: "/cine/duna-3", times };
test("la cartelera busca por sede y película, aplica la noche y conserva la función al compartir", () => {
  const filter = getFilters({
    q: "san marino duna",
    desde: "19:00",
    idioma: "sub",
  });
  const [result] = findFilms([movie], filter, now);
  expect(result.times).toEqual([times[1]]);
  expect(filmHref(result, filter)).toContain("sala=San+Marino");
  expect(getFilters({ sala: "San Marino", cadena: "supercines" }).venue).toBe(
    "",
  );
  expect(filmHref(movie, filter, times[1])).toBe(
    "/cine/duna-3?idioma=sub&desde=19%3A00&funcion=" + slotToken(times[1]),
  );
  expect(findFilms([movie], filter, "2026-12-21T20:00:00")).toEqual([]);
});
test("tarifas vigentes y cercanía funcionan sin ocultar las funciones sin cotización", () => {
  expect(priceFor({ previousPrice: true, priceCents: 300 })).toBeUndefined();
  expect(
    findFilms([movie], getFilters({ orden: "precio" }), now)[0].times,
  ).toEqual([times[2], times[1], times[0]]);
  expect(
    findFilms([movie], getFilters({}), now, [-2.16876876, -79.8986255])[0]
      .times[0],
  ).toBe(times[1]);
});
import {
  cinemaPages,
  cinemaPage,
  inScope,
} from "../src/lib/city/cinema-venues";
test("las dos cadenas y 14 complejos tienen rutas diferenciadas", () => {
  expect(new Set(cinemaPages.map((p) => p.path)).size).toBe(16);
  expect(inScope(cinemaPage("multicines-mall-del-sol"), "Mall Del Sol")).toBe(
    true,
  );
  expect(inScope(cinemaPage("supercines"), "Mall Del Sol")).toBe(false);
  expect(inScope(cinemaPage("supercines-ceibos"), "Supercines Ceibos")).toBe(
    true,
  );
});
import { cinemaGraph } from "../src/app/cine/Schema";
test("el listado enlaza fichas reales y conserva las migas de la cadena", () => {
  const m = { path: "/cine/duna-3", name: "Duna 3", minutes: 140 };
  const venue = cinemaPage("supercines-ceibos");
  const graph = cinemaGraph(venue.path, venue.name, [m], undefined, venue)[
    "@graph"
  ];
  const future = cinemaGraph(m.path, m.name, [], {
    ...m,
    opening: "2027-01-28",
  })["@graph"][1];
  expect(future.releasedEvent.startDate).toBe("2027-01-28");
  expect(future.releasedEvent.location.name).toBe("Ecuador");
  expect(graph[0]["@type"]).toBe("MovieTheater");
  expect(graph[1].itemListElement[2].item).toEndWith("/cine/supercines");
  expect(graph[2].itemListElement[0].url).toEndWith(m.path);
  expect(cinemaGraph(m.path, m.name, [], m)["@graph"][1].duration).toBe(
    "PT140M",
  );
});
import {
  readPremieres,
  premiereList,
  toPremiere,
} from "../src/lib/city/premieres";
test("preventa requiere fecha futura y sesión del mismo título y día, no basta una etiqueta", () => {
  const item = {
    Title: "Estreno",
    OpeningDate: "2026-12-29",
    HasSession: false,
    OpeningDateText: "Preventa",
    Image: "https://otro.example/image.png",
  };
  const items = readPremieres(
    {
      ResponseType: "Data",
      Content: [
        {
          Releases: [
            item,
            { ...item, OpeningDate: "2026-12-21" },
            { ...item, OpeningDate: "2026-12-32" },
          ],
        },
      ],
    },
    "2026-12-21",
  );
  expect(items).toHaveLength(1);
  expect(items[0].Image).toBeUndefined();
  const list = premiereList([
    { id: 211, items },
    { id: 212, items: [{ ...item, HasSession: true }] },
  ]);
  expect(list).toHaveLength(1);
  expect([...list[0].venues]).toEqual([212]);
  const show = { title: "ESTRENO", time: "2026-12-29T12:15:00" };
  expect(
    toPremiere(item, "/cine/estreno", [
      { ...show, title: "Otro" },
      { ...show, time: "2026-12-30T12:15:00" },
      show,
    ]).shows,
  ).toEqual([show]);
});
import {
  movieSave,
  cinemaSave,
  cinemaDigest,
  suggestions,
  movieUpdates,
} from "../src/lib/city/movie-favorites";
test("los favoritos priorizan sedes salvo que se elija otro orden y recomiendan películas similares", () => {
  const saved = [cinemaSave("San Marino"), movieSave("/cine/duna-3")];
  expect(
    findFilms([movie], getFilters({}), now, undefined, saved)[0].times[0],
  ).toEqual(times[1]);
  expect(
    findFilms(
      [movie],
      getFilters({ orden: "precio" }),
      now,
      undefined,
      saved,
    )[0].times[0],
  ).toEqual(times[2]);
  const items = [
    { path: "/cine/duna-3", genre: "Ciencia ficción", venues: [] },
    { path: "/cine/x", genre: "Ciencia ficcion", venues: [] },
    { path: "/cine/y", venues: ["San Marino"] },
    { path: "/cine/z", venues: [] },
  ];
  expect(suggestions(items, saved).map((r) => r.path)).toEqual([
    "/cine/x",
    "/cine/y",
  ]);
});
test("una preventa, un estreno y ningún aviso repetido ante caídas de la fuente", () => {
  const release = { path: "/cine/prueba", name: "Prueba", phase: "preventa" };
  const saved = [movieSave(release.path)];
  const one = movieUpdates(saved, {}, [release]);
  expect(one.messages).toHaveLength(1);
  const outage = movieUpdates(saved, one.seen, []);
  expect(movieUpdates(saved, outage.seen, [release]).messages).toHaveLength(0);
  const two = movieUpdates(saved, outage.seen, [
    { ...release, phase: "cartelera" },
  ]);
  expect(two.messages[0].path).toBe(release.path);
  expect(movieUpdates(saved, two.seen, [release]).messages).toHaveLength(0);
  expect(movieUpdates([], two.seen, [release]).seen).toEqual({});
});

test("la duración no se anuncia cuando las fuentes difieren y se distingue cada sala", () => {
  expect(commonRuntime([{ minutes: 140 }, { minutes: 160 }])).toBeUndefined();
  expect(commonRuntime([{ minutes: 140 }, {}, { minutes: 140 }])).toBe(140);
  expect(movieGenre("Sci Fi")).toBe("Ciencia ficción");
  expect(slotToken({ ...times[0], session: 14 })).not.toBe(
    slotToken({ ...times[0], session: 15 }),
  );
});

test("los formatos y las películas corresponden a la sede, sin duplicar funciones ni inventar horarios", () => {
  const site = cinemaPage("supercines-ceibos");
  const shows = [
    {
      title: "AVENGERS",
      cinema: site.venue,
      format: "2D Doblada Infinity Vision",
    },
    { title: "AVENGERS", cinema: site.venue, format: "2D Subtitulada" },
  ];
  const meta = scopeMeta(site, shows);
  expect(meta.description).toContain("1 película");
  expect(meta.description).toContain("Infinity Vision");
  expect(meta.description).not.toContain("IMAX");
  expect(meta.title.absolute).toStartWith(site.name);
  expect(scopeMeta(site, []).description).toContain("Aún no hay funciones");
  expect(scopeMeta(cinemaPage("multicines"), []).title.absolute).toContain(
    "Multicines Guayaquil",
  );
  const film = filmMeta("/cine/avengers", "AVENGERS", [
    ...shows,
    {
      title: "AVENGERS",
      cinema: "San Marino",
      format: "2D ESP",
      room: "SALA INFINITY VISION",
    },
  ]);
  expect(film.description).toContain("Multicines y Supercines");
  expect(film.description.match(/Infinity Vision/g)).toHaveLength(1);
  expect(film.description).toContain("en español y subtituladas");
  expect(film.openGraph.description).toBe(film.description);
});

test("el resumen del jueves solo incluye cartelera de sedes guardadas y no repite títulos", () => {
  const now = "2026-12-24T13:20:00";
  const saved = [cinemaSave("San Marino"), cinemaSave("Supercines Ceibos")];
  const films = [
    {
      name: "Duna",
      phase: "cartelera",
      venues: ["San Marino", "Supercines Ceibos"],
    },
    { name: "Otro complejo", phase: "cartelera", venues: ["Mall Del Sol"] },
    { name: "Estreno", phase: "preventa", venues: ["San Marino"] },
  ];
  expect(cinemaDigest(saved, films, now)).toMatchObject({
    path: "/cine",
    body: "Duna",
  });
  for (const time of ["2026-12-24T06:20:00", "2026-12-23T13:20:00"])
    expect(cinemaDigest(saved, films, time)).toBeUndefined();
  expect(cinemaDigest(saved, films, now, "2026-12-24")).toBeUndefined();
  expect(cinemaDigest([], films, now)).toBeUndefined();
  expect(cinemaDigest(saved, [], now)).toBeUndefined();
});
