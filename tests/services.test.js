import { expect, test } from "bun:test";
import {
  available,
  cart,
  cellphone,
  toolAction,
  serviceBuy,
} from "../src/lib/shop/services";
import { shopInput } from "../src/lib/shop/model";
import { singlePoster } from "../src/lib/weekly/render";
import sharp from "sharp";
import jsQR from "jsqr";

const menu = {
  kind: "menu",
  phone: "593999999999",
  intro: "",
  items: [
    {
      name: "Café",
      category: "Bebidas",
      info: "",
      cents: 195,
      available: true,
    },
    {
      name: "Mocca",
      category: "Bebidas",
      info: "",
      cents: 330,
      available: false,
    },
  ],
};
const booking = {
  kind: "booking",
  days: [1, 7],
  times: ["19:30", "14:00"],
  capacity: 8,
  intro: "",
  closed: ["2026-12-20"],
};
const profile = {
  kind: "profile",
  name: "Teatro",
  bio: "Bienvenidos",
  theme: "sol",
  phone: "",
};
test("Los planes no aceptan precio, destino externo ni otro tipo de servicio", () => {
  for (const config of [menu, booking, profile]) {
    const body = {
      action: "service",
      product: config.kind,
      config,
      consent: true,
      target: "negocio-1",
    };
    expect(shopInput.safeParse(body).success).toBeTrue();
    for (const patch of [
      { product: "poster" },
      { config: { ...config, other: "fake" } },
      { cents: 99 },
      { consent: false },
      { target: "https://example.org" },
      { config: { ...config, kind: "unknown" } },
    ])
      expect(shopInput.safeParse({ ...body, ...patch }).success).toBeFalse();
  }
  for (const config of [
    { ...booking, capacity: 0 },
    { ...booking, times: ["25:00"] },
    { ...booking, times: ["07:00", "07:00"] },
    { ...menu, phone: "" },
    { ...profile, name: "<img>" },
  ]) {
    expect(
      serviceBuy.safeParse({
        action: "service",
        config,
        product: config.kind,
        target: "local",
        consent: true,
      }).success,
    ).toBeFalse();
  }
});
test("Los pedidos de WhatsApp suman en centavos y excluyen agotados", () => {
  expect(cart(menu.items, [3, 4])).toEqual({
    lines: ["3 × Café · $5.85"],
    total: 585,
  });
  expect(cellphone("099 999 9999")).toBe("593999999999");
});
test("Horario local respeta disponibilidad, vigencia, cierres y anticipación", () => {
  const now = Date.parse("2026-12-14T13:45:00-05:00");
  const open = available(
    booking,
    { "2026-12-14T19:30": 5, "2026-12-21T14:00": 8 },
    "2026-12-21T19:30:00-05:00",
    now,
  );
  expect(open).toEqual([{ at: "2026-12-14T19:30", free: 3 }]);
});
test("Reservas privadas y datos de visitante limitados", () => {
  const book = {
    action: "book",
    id: crypto.randomUUID(),
    at: "2026-12-15T18:00",
    name: "Juan",
    guests: 3,
    phone: "593999999999",
    consent: true,
  };
  expect(toolAction.safeParse(book).success).toBeTrue();
  for (const patch of [
    { action: "desk" },
    { consent: false },
    { guests: 21 },
    { status: "confirmed" },
    { at: "2026-12-15T18:00Z" },
    { at: "2026-02-30T18:00" },
  ])
    expect(toolAction.safeParse({ ...book, ...patch }).success).toBeFalse();
});
test("Los dos afiches incluyen un QR legible que abre la ficha del evento", async () => {
  const entry = {
    at: "2026-12-20T20:30",
    name: "Noche de música & teatro",
    venue: "Puerto",
    price: "$15",
    slug: "org-musica",
  };
  for (const format of ["post", "story"]) {
    const { data, info } = await sharp(
      await singlePoster({ entry, style: "rio" }, format),
    )
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect(info.width).toBe(1080);
    expect(info.height).toBe(format === "post" ? 1350 : 1920);
    expect(
      jsQR(new Uint8ClampedArray(data), info.width, info.height).data,
    ).toBe("https://www.guayaquil.app/events/org-musica");
  }
});
