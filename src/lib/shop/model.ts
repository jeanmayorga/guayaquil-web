import { z } from "zod";
import { serviceBuy, posterBuy } from "./services";
export const products = {
  sponsor: { name: "Anuncio por 30 días", cents: 10000 },
  poster: { name: "Afiche individual", cents: 700 },
  menu: { name: "Menú digital QR", cents: 1900 },
  profile: { name: "Página para organizadores", cents: 2900 },
  booking: { name: "Reservas para restaurantes", cents: 3900 },
  standard: { name: "Invitación Estándar", cents: 999 },
  premium: { name: "Invitación Premium", cents: 1999 },
  event: { name: "Evento destacado", cents: 1000 },
  business: { name: "Negocio destacado", cents: 1500 },
} as const;
export type Product = keyof typeof products;
export const isInvitation = (sku: Product) =>
  sku === "standard" || sku === "premium";
export const money = (n: number) =>
  "$" + (n / 100).toFixed(n % 100 ? 2 : 0).replace(".", ",");
export const adPaymentLabel =
  "Pagar " + money(products.sponsor.cents) + " y publicar mi anuncio";
export const includedTax = (cents: number) => Math.round((cents * 15) / 115);
export const templates = {
  garden: ["Jardín", "Boda", "Ana & Daniel"],
  disco: ["Disco", "Cumpleaños", "Los 30 de Dani"],
  star: ["Estrellas", "Baby shower", "¡Te esperamos, Leo!"],
  night: ["Gala", "Graduación", "Valeria"],
  citrus: ["Naranjos", "Celebración", "Brunch de Sofía"],
} as const;
export const sounds = {
  piano: "Claro de luna",
  brisa: "Brisa del río",
  fiesta: "Confeti",
};
export type Theme = keyof typeof templates;
const line = (n: number) =>
  z
    .string()
    .trim()
    .min(2)
    .max(n)
    .regex(/^[^<>\x00-\x1f]+$/);
export const design = z.strictObject({
  theme: z.enum(["garden", "disco", "star", "night", "citrus"]),
  title: line(62),
  occasion: line(35),
  date: z
    .string()
    .regex(/^20\d\d-\d\d-\d\dT\d\d:\d\d$/)
    .refine((v) => {
      const t = new Date(v + "Z");
      return Number.isFinite(+t) && t.toISOString().slice(0, 16) === v;
    }),
  place: line(130),
  note: z
    .string()
    .trim()
    .max(240)
    .regex(/^[^<>]*$/),
  photo: z.union([
    z.literal(""),
    z.string().max(520000).startsWith("data:image/jpeg;base64,"),
  ]),
  music: z.union([
    z.literal(""),
    z.enum(["piano", "brisa", "fiesta"]),
    z.string().max(2050000).startsWith("data:audio/mpeg;base64,"),
  ]),
});
export type Design = z.infer<typeof design>;
const id = z.uuid();
const guest = { share: id, guest: id };
export const shopInput = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("sponsor"),
    product: z.literal("sponsor"),
    campaign: id,
    target: z.string().regex(/^[a-z0-9_-]{1,120}$/),
    consent: z.literal(true),
  }),
  serviceBuy,
  posterBuy,
  z
    .strictObject({
      action: z.literal("invite"),
      product: z.enum(["standard", "premium"]),
      design,
      consent: z.literal(true),
    })
    .refine((o) => o.product === "premium" || !o.design.music),
  z.strictObject({
    action: z.literal("space"),
    product: z.enum(["business", "event"]),
    target: z.string().regex(/^[a-zA-Z0-9_-]{1,180}$/),
    consent: z.literal(true),
  }),
  z.strictObject({ action: z.enum(["check", "resume", "guests"]), id }),
  z.strictObject({ action: z.literal("visibility"), id, active: z.boolean() }),
  z.strictObject({
    action: z.literal("admit"),
    id,
    code: z.string().regex(/^[0-9A-F]{12}$/),
  }),
  z.strictObject({ action: z.literal("view"), ...guest }),
  z.strictObject({
    action: z.literal("rsvp"),
    ...guest,
    name: line(60),
    attending: z.boolean(),
  }),
]);
export type Order = {
  id: string;
  reference: string;
  status: "pending" | "paid" | "failed";
  title: string;
  cents: number;
  share: string | null;
  campaign?: string | null;
  product: Product;
  target: string;
  created_at: string;
  expires_at: string | null;
  active: boolean;
};
export type Space = {
  product: "business" | "event";
  target: string;
  title: string;
  cutoff: string | null;
  until: string | null;
};
export type Shop = {
  signed: boolean;
  verified: boolean;
  enabled: boolean;
  orders: Order[];
  spaces: Space[];
};
export type Answer = {
  name: string;
  attending: boolean;
  entered: boolean;
  code?: string | null;
};
export const formatDate = (date: string) =>
  new Date(date.length === 16 ? date + ":00-05:00" : date).toLocaleString(
    "es-EC",
    {
      timeZone: "America/Guayaquil",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    },
  );
export const shopPattern = /^gya-[a-f0-9]{32}$/;
