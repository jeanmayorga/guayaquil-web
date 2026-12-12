import { expect, test } from "bun:test";
import sharp from "sharp";
import { defaults, matches } from "../src/app/events/discover";
import { safeCover, safeEvent, safeLink } from "../src/app/events/sanitize";
import {
  imagePath,
  mutation,
  empty,
  validationMessage,
  maxBytes,
} from "../src/lib/organizer/event";
import { preparePhoto } from "../src/lib/organizer/photo";
import { sameSite } from "../src/lib/organizer/session";
import { objectRequest } from "../src/lib/organizer/storage";

const event = {
  action: "publish",
  version: 0,
  id: crypto.randomUUID(),
  images: [],
  fields: {
    ...empty,
    name: "Acústico",
    description: "Recital para todo público",
    organizer: "Centro cultural",
    category: "musica",
    location: "Guayaquil",
    start: "2028-02-29T17:00",
    price: "12.50",
  },
};

test("solo se admite la estructura del editor, sin identidad ni estado enviados por el navegador", () => {
  expect(mutation.safeParse(event).success).toBe(true);
  for (const diff of [
    { owner_id: crypto.randomUUID() },
    { published: true },
    { slug: "ts-importado" },
    { action: "delete" },
    { images: ["otro/afiche.webp"] },
    { images: Array.from({ length: 6 }, () => crypto.randomUUID() + ".webp") },
  ])
    expect(mutation.safeParse({ ...event, ...diff }).success).toBe(false);
  const withdraw = { id: event.id, action: "unpublish", version: 2 };
  expect(mutation.safeParse(withdraw).success).toBe(true);
  expect(mutation.safeParse({ ...withdraw, version: 0 }).success).toBe(false);
});

test("se distinguen borradores, eventos vigentes y horarios imposibles en Ecuador", () => {
  const now = "2028-02-29T18:00:00";
  const draft = { ...empty, name: "Gala" };
  expect(validationMessage(draft, false, now)).toBeUndefined();
  expect(validationMessage(draft, true, now)).toContain("Completa");
  expect(validationMessage(event.fields, true, now)).toBeUndefined();
  expect(
    validationMessage(event.fields, true, "2028-03-01T00:00:00"),
  ).toContain("vigente");
  expect(
    validationMessage({ ...event.fields, end: "2028-02-29T17:30" }, true, now),
  ).toContain("vigente");
  expect(
    validationMessage({ ...event.fields, end: "2028-02-29T17:00" }, false, now),
  ).toContain("posterior");
  for (const diff of [
    { start: "2027-02-29T13:00" },
    { start: "2028-02-29T13:00Z" },
    { description: "<script>alert(1)</script>" },
    { price: "-1" },
    { price: "0.001" },
    { category: "falso" },
  ])
    expect(
      mutation.safeParse({ ...event, fields: { ...event.fields, ...diff } })
        .success,
    ).toBe(false);
});

test("se respeta la categoría elegida y se filtran las fotos y los enlaces externos", () => {
  const cover = imagePath(crypto.randomUUID() + ".webp");
  const row = safeEvent({
    name: "Recital",
    slug: "org-recital",
    location_name: "Sala",
    category: "teatro",
    gallery: [cover, "/api/afiches/../../privado"],
    cover_image: cover,
    url: "https://www.meet2go.com/ev/recital",
  });
  expect(matches(row, { ...defaults, categoria: "teatro" })).toBe(true);
  expect(row.gallery).toEqual([cover]);
  expect(row.cover_image).toBe(cover);
  expect(row.url).toBe("https://www.meet2go.com/ev/recital");
  expect(safeCover(cover + "?descarga=1")).toBe("");
  expect(safeLink("https://user@www.meet2go.com/ev/recital")).toBe("");
  expect(safeLink("http://www.meet2go.com/ev/recital")).toBe("");
  expect(safeLink("https://www.meet2go.com.otro.test/")).toBe("");
});

test("las imágenes se decodifican y convierten a WebP sin metadatos", async () => {
  const source = await sharp({
    create: { width: 2000, height: 1200, channels: 3, background: "green" },
  })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  const processed = await preparePhoto(source);
  const metadata = await sharp(processed).metadata();
  expect(metadata.format).toBe("webp");
  expect(metadata.height).toBe(1800);
  expect(metadata.exif).toBeUndefined();
  expect(metadata.orientation).toBeUndefined();
  for (const data of [
    Buffer.from("<svg><script>alert(1)</script></svg>"),
    Buffer.from("esto no es un JPG"),
    Buffer.alloc(maxBytes + 1),
    await sharp(source).resize(100).png().toBuffer(),
  ])
    expect(await preparePhoto(data)).toBeNull();
});

test("el servidor rechaza accesos cruzados y rutas S3 arbitrarias", async () => {
  const req = (origin) =>
    new Request("https://www.guayaquil.app/api/organizador", {
      headers: { origin, host: "www.guayaquil.app" },
    });
  expect(sameSite(req("https://www.guayaquil.app"))).toBe(true);
  expect(sameSite(req("https://guayaquil.app.otro.test"))).toBe(false);
  expect(sameSite(req("http://www.guayaquil.app"))).toBe(false);
  await expect(objectRequest("../otro.webp", "test", "DELETE")).rejects.toThrow(
    "inválido",
  );
});

test("el acceso requiere contraseña y rechaza formularios de otro sitio", async () => {
  const { POST } = await import("../src/app/api/organizador/acceso/route");
  const send = (values, origin = "https://www.guayaquil.app") => {
    const body = JSON.stringify({
      email: "organizador@example.invalid",
      ...values,
    });
    return POST(
      new Request("https://www.guayaquil.app/api/organizador/acceso", {
        method: "POST",
        headers: {
          origin,
          host: "www.guayaquil.app",
          "content-type": "application/json",
          "content-length": String(Buffer.byteLength(body)),
        },
        body,
      }),
    );
  };
  expect((await send({})).status).toBe(400);
  expect((await send({ action: "login" })).status).toBe(400);
  expect((await send({ action: "register", password: "corta" })).status).toBe(
    400,
  );
  expect(
    (await send({ action: "register", password: "á".repeat(38) })).status,
  ).toBe(400);
  expect(
    (
      await send(
        { action: "register", password: "contraseña segura" },
        "https://otro.example",
      )
    ).status,
  ).toBe(403);
});
