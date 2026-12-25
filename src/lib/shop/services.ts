import { eventPath, domain, type EventRef } from "@/lib/urls";
import { z } from "zod";
import { hour, styleSchema, type Entry } from "../weekly/model";

export const slugs = {
  poster: "afiche",
  menu: "menu",
  profile: "organizadores",
  booking: "reservas",
} as const;
export type Service = keyof typeof slugs;
export type Plan = Exclude<Service, "poster">;
export const isService = (v: string): v is Service => Object.hasOwn(slugs, v);
export function servicePath(s: Service) {
  return "/servicios/" + slugs[s];
}
export function eventLink(entry: string | EventRef) {
  return (
    domain + eventPath(typeof entry === "string" ? { slug: entry } : entry)
  );
}
export const plan = z.enum(["menu", "profile", "booking"]);
const target = z.string().regex(/^[a-zA-Z0-9_-]{1,180}$/);
const text = (max: number, min = 0) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .regex(/^[^<>\x00-\x1f]*$/);
const phone = z.string().regex(/^5939\d{8}$/);
export function cellphone(raw: string) {
  return raw.replace(/[^0-9]/g, "").replace(/^09/, "5939");
}
const configs = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("menu"),
    phone,
    intro: text(150),
    items: z
      .array(
        z.strictObject({
          category: text(35, 1),
          name: text(65, 2),
          info: text(125),
          cents: z.int().min(1).max(999999),
          available: z.boolean(),
        }),
      )
      .min(1)
      .max(80),
  }),
  z.strictObject({
    kind: z.literal("profile"),
    linkProfiles: z.boolean().optional(),
    handle: text(40)
      .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/)
      .optional(),
    name: text(70, 2),
    bio: text(350, 5),
    phone: z.union([phone, z.literal("")]),
    theme: styleSchema,
  }),
  z.strictObject({
    kind: z.literal("booking"),
    intro: text(150),
    days: z.array(z.int().min(1).max(7)).min(1).max(7),
    times: z.array(hour).min(1).max(24),
    capacity: z.int().min(1).max(200),
    closed: z.array(z.iso.date()).max(60),
  }),
]);
export type Config = z.infer<typeof configs>;
export type PosterFile = { entry: Entry; style: z.infer<typeof styleSchema> };
export type PageEvent = {
  public_path?: string | null;
  slug: string;
  name: string;
  venue: string;
  at: string;
};
export type Booking = {
  id: string;
  seat_time: string;
  guests: number;
  name: string;
  phone: string;
  status: "attended" | "confirmed" | "cancelled";
};
export type PageData = {
  publicPath?: string;
  handle?: string | null;
  id: string;
  title: string;
  config: Config;
  product: Plan;
  expires_at: string;
};
export type Live = PageData & {
  events: PageEvent[];
  related?: string | null;
  relatedPath?: string;
  used: Record<string, number>;
};
export type Owned = PageData & {
  target: string;
  active: boolean;
  stats: { views: number; clicks: number };
  bookings: Booking[];
};
export type Desk = {
  drafts: Record<string, Config>;
  events: PageEvent[];
  pages: Owned[];
};
const match = (v: { product: Plan; config: Config }) =>
  v.product === v.config.kind &&
  (v.config.kind !== "booking" ||
    new Set(v.config.times).size === v.config.times.length);
export const serviceBuy = z
  .strictObject({
    action: z.literal("service"),
    product: plan,
    config: configs,
    target,
    consent: z.literal(true),
  })
  .refine(match);
export const posterBuy = z.strictObject({
  action: z.literal("poster"),
  product: z.literal("poster"),
  key: z.string().max(300),
  style: styleSchema,
  quote: z.string().regex(/^[a-f0-9]{64}$/),
  consent: z.literal(true),
});
const id = z.uuid();
export const toolAction = z.discriminatedUnion("action", [
  z
    .strictObject({
      action: z.literal("save"),
      id,
      config: configs,
      product: plan,
    })
    .refine(match),
  z.strictObject({ action: z.literal("pause"), id, active: z.boolean() }),
  z.strictObject({
    action: z.literal("status"),
    id,
    booking: id,
    status: z.enum(["attended", "cancelled"]),
  }),
  z.strictObject({ action: z.literal("remove"), id, booking: id }),
  z.strictObject({ action: z.enum(["visit", "click"]), id }),
  z.strictObject({
    action: z.literal("book"),
    id,
    name: text(80, 2),
    phone,
    guests: z.int().min(1).max(20),
    at: z.iso
      .datetime({ local: true, precision: -1 })
      .refine((v) => v.length === 16),
    consent: z.literal(true),
  }),
  z.strictObject({ action: z.literal("cancel"), id, booking: id }),
]);
export function available(
  config: Extract<Config, { kind: "booking" }>,
  used: Live["used"],
  expiry: string,
  now: number,
) {
  const result: { at: string; free: number }[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(now - 5 * 3600000 + i * 86400000),
      day = d.toISOString().slice(0, 10);
    if (
      !config.days.includes(d.getUTCDay() || 7) ||
      config.closed.includes(day)
    )
      continue;
    for (const time of [...new Set(config.times)].sort()) {
      const at = day + "T" + time,
        ms = Date.parse(at + ":00-05:00"),
        free = config.capacity - (used[at] || 0);
      if (free > 0 && ms > now + 900000 && ms < Date.parse(expiry))
        result.push({ at, free });
    }
  }
  return result;
}
export function cart(
  items: Extract<Config, { kind: "menu" }>["items"],
  counts: number[],
) {
  const selected = items
    .map((it, i) => ({ ...it, count: it.available ? counts[i] || 0 : 0 }))
    .filter((it) => it.count > 0);
  const total = selected.reduce((sum, it) => sum + it.count * it.cents, 0);
  const lines = selected.map(
    (it) =>
      it.count +
      " × " +
      it.name +
      " · $" +
      ((it.count * it.cents) / 100).toFixed(2),
  );
  return { total, lines };
}
