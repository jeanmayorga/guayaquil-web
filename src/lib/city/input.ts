import { z } from "zod";
const text = (limit: number) =>
  z
    .string()
    .trim()
    .max(limit)
    .regex(/^[^<>\x00-\x1f]*$/);
const id = text(250).regex(/^[\w-]+$/);
export const kindList = [
  "Restaurante",
  "Cafetería",
  "Bar",
  "Hueca",
  "Discoteca",
] as const;
const hour = "(?:[01]\\d|2[0-3]):[0-5]\\d";
export const hoursPattern =
  "^(?:" + hour + "-" + hour + "(?:," + hour + "-" + hour + ")?)?$";
const web = z
  .url({ protocol: /^https$/ })
  .max(550)
  .refine((v) => {
    if (!URL.canParse(v)) return false;
    const u = new URL(v);
    return !u.username && !u.password && !u.port;
  });
export const businessInput = z
  .strictObject({
    name: text(80).min(2),
    linkProfiles: z.boolean().optional(),
    handle: text(40)
      .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/)
      .optional(),
    zone: text(60).min(2),
    address: text(150).min(4),
    kind: z.enum(kindList),
    cuisine: text(40).optional(),
    info: text(300).min(8),
    price: z.number().positive().max(1000),
    menu: web,
    phone: z.string().regex(/^$|^5939\d{8}$/),
    hours: z.array(z.string().regex(new RegExp(hoursPattern))).length(7),
    photo: z.union([web, z.literal("")]),
    promo: text(120),
    until: z.union([z.literal(""), z.iso.date()]),
  })
  .refine((b) => !b.promo || b.until);
export const products = {
  featured: ["Evento destacado", "$10 · 7 días"],
  home: ["En portada", "$25 · 7 días"],
  premium: ["Perfil premium", "$15 · 30 días"],
  promo: ["Promoción", "$5 · 7 días"],
  sponsor: ["Anuncio por 30 días", "$100 · 30 días"],
  commission: ["Intermediación de tickets", "5 a 10 % · 30 días"],
} as const;
export type Product = keyof typeof products;
export const planSchema = z.strictObject({
  alternatives: z.boolean().optional(),
  date: z.iso.date(),
  people: z.number().int().min(1).max(20),
  budget: z.number().min(0).max(50000),
  stops: z
    .array(
      z.strictObject({ id, at: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/) }),
    )
    .min(1)
    .max(10),
});
export type Plan = z.infer<typeof planSchema>;
const ref = { id: z.uuid() };
const reason = text(220).min(3);
export const actions = z.union([
  z.strictObject({ action: z.enum(["mine", "desk", "football"]) }),
  z.strictObject({
    action: z.literal("business"),
    target: z.union([z.literal(""), id]),
    details: businessInput,
  }),
  z.strictObject({
    action: z.literal("campaign"),
    target: id,
    details: z.strictObject({
      product: z.enum(Object.keys(products)),
      title: text(120).min(3),
      rate: z.number().int().min(5).max(10),
    }),
  }),
  z.strictObject({ action: z.literal("withdraw"), ...ref }),
  z.strictObject({
    action: z.enum(["approve", "reject", "close"]),
    ...ref,
    reason,
  }),
  z.strictObject({
    action: z.literal("pin"),
    target: id,
    details: z.strictObject({
      sector: text(60).min(2),
      point: z.tuple([z.number().min(-5).max(2), z.number().min(-82).max(-75)]),
    }),
    reason,
  }),
  z.strictObject({
    action: z.enum(["hide", "restore", "unpin"]),
    target: id,
    reason,
  }),
  z.strictObject({
    action: z.literal("report"),
    target: id,
    details: z.strictObject({
      field: z.enum([
        "Horario",
        "Cancelación",
        "Precio",
        "Duplicado",
        "Enlace",
        "Ubicación",
        "Otro",
      ]),
      message: text(480).min(8),
    }),
  }),
  z.strictObject({ action: z.literal("create"), plan: planSchema }),
  z.strictObject({
    action: z.literal("vote"),
    ...ref,
    choice: z.number().int().min(0).max(9),
  }),
  z.strictObject({ action: z.literal("view"), ...ref }),
  z.strictObject({ action: z.literal("save"), item: id, saved: z.boolean() }),
]);
export type Ad = { target: string; product: Product; title: string };
