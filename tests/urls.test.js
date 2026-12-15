import { expect, test } from "bun:test";
import {
  eventPath,
  uniqueEvents,
  withQuery,
  publicName,
  domain,
} from "../src/lib/urls";
import { eventUrl, invitation } from "../src/app/events/invite";
import { eventSchema } from "../src/app/events/event-seo";
import { eventIdeas, directory } from "../src/lib/city/catalog";
import { itemKey } from "../src/lib/city/social";
import { food, foodPath } from "../src/lib/local/food";
import { eventLink } from "../src/lib/shop/services";
import { movieIdeas, movieUrl } from "../src/lib/city/cinema";
import { sectionFor } from "../src/lib/city/metrics";
import { fields, empty } from "../src/lib/organizer/event";
import config from "../next.config.mjs";

const now = "2030-02-04T09:00:00";
const session = "2030-02-04T20:30:00";
const event = {
  slug: "m2g-jazzenlaspenas",
  public_path: "/eventos/jazz-en-las-penas",
  name: "Jazz en Las Peñas",
  location_name: "Teatro, Guayaquil",
  start_at: session,
  end_at: "2030-02-04T22:30:00",
  tickets: [{ title: "General", session, price: 10 }],
  url: "https://www.meet2go.com/ev/jazzenlaspenas",
  sale_status: "available",
};

test("la ficha, calendario, QR y favoritos usan la misma ruta y conservan la identidad anterior", () => {
  const canonical = domain + event.public_path;
  const url = canonical + "?funcion=" + encodeURIComponent(session);
  expect(eventSchema(event, now).url).toBe(canonical);
  expect(eventLink(event)).toBe(canonical);
  expect(eventUrl(event, session)).toBe(url);
  expect(eventPath({ ...event, name: "Reprogramado" })).toBe(event.public_path);
  const cal = invitation(event, session);
  expect(cal.ics.replaceAll("\r\n ", "")).toContain("URL:" + url);
  expect(cal.ics).toContain("UID:" + event.slug);
  expect(new URL(cal.google).searchParams.get("details")).toContain(url);
  const [idea] = eventIdeas([event], now);
  expect(idea.href).toBe(url.slice(domain.length));
  expect(itemKey(idea)).toBe(event.slug);
  expect(idea.id).toStartWith("evento-" + event.slug);
  expect(sectionFor(idea.href)).toBe("ficha");
  expect(sectionFor("/eventos?tab=hoy")).toBe("events");
});

test("clientes anteriores, boletos de otras fuentes y rutas externas", () => {
  const old = { slug: event.slug };
  expect(eventPath(old)).toBe("/events/" + event.slug);
  expect(eventLink(old.slug)).toBe(domain + eventPath(old));
  for (const public_path of [
    "//example.net/otra",
    "/eventos/../login",
    "/events/a",
    "https://example.net",
    "/eventos/a?b=c",
  ]) {
    expect(eventPath({ ...event, public_path })).toBe(eventPath(old));
  }
  const match = {
    slug: "ligapro-123",
    public_path: "/futbol/barcelona-vs-emelec-2030",
  };
  expect(eventPath(match)).toBe(match.public_path);
  expect(uniqueEvents([event, { ...event, slug: "ts-jazz" }, match])).toEqual([
    event,
    match,
  ]);
});

test("los redireccionamientos solo sustituyen la parte de la URL que identifica el contenido", async () => {
  expect(await config.redirects()).toContainEqual({
    source: "/events",
    destination: "/eventos",
    permanent: true,
  });
  const query = {
    funcion: session,
    ref: ["primera", "segunda"],
    zona: "Las Peñas",
    pelicula: "Otra película",
  };
  const url = new URL(
    withQuery("/cine/otra-pelicula", query, "pelicula"),
    domain,
  );
  expect(url.searchParams.get("funcion")).toBe(session);
  expect(url.searchParams.getAll("ref")).toEqual(query.ref);
  expect(url.searchParams.get("zona")).toBe(query.zona);
  expect(url.searchParams.has("pelicula")).toBeFalse();
  const film = {
    cinema: "San Marino",
    title: query.pelicula,
    publicPath: url.pathname,
    time: session,
    format: "2D ESP",
  };
  expect(movieIdeas([film], now)[0].href).toBe(url.pathname);
  expect(movieUrl({ title: film.title })).toBe(
    "/cine?pelicula=" + encodeURIComponent(film.title),
  );
});

test("nombres personalizados válidos y destinos editoriales distintos", () => {
  expect(publicName(" ¡Música en el Río! ")).toBe("musica-en-el-rio");
  const draft = { ...empty, name: "Mi evento" };
  expect(fields.safeParse(draft).success).toBeTrue();
  expect(
    fields.safeParse({ ...draft, publicSlug: "musica-en-el-rio" }).success,
  ).toBeTrue();
  for (const publicSlug of [
    "-uno",
    "uno--dos",
    "días",
    "../otro",
    "https://example.org",
    "a".repeat(73),
  ])
    expect(fields.safeParse({ ...draft, publicSlug }).success).toBeFalse();
  const places = directory().filter((i) => i.kind || i.id.startsWith("lugar-"));
  const paths = [...places.map((i) => i.href), ...food.map(foodPath)];
  expect(new Set(paths).size).toBe(paths.length);
  for (const path of paths)
    expect(path).toMatch(
      /^\/(lugares|restaurantes|huecas)\/[a-z0-9]+(-[a-z0-9]+)*$/,
    );
});
