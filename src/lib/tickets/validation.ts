import { z } from "zod";

const name = z
  .string()
  .trim()
  .min(2)
  .max(70)
  .regex(/^[\p{L}\p{M} .'’-]+$/u);
const phone = z
  .string()
  .trim()
  .max(25)
  .transform((s) => s.replace(/[ ()-]/g, ""))
  .pipe(z.string().regex(/^(?:0|\+?593)?9\d{8}$/))
  .transform((s) => "593" + s.slice(-9));

const contact = {
  name,
  phone,
  quantity: z.number().int().min(1).max(20),
  consent: z.literal(true),
};

export const submission = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("offer"),
    ...contact,
    slug: z.string().min(1).max(240),
    starts_at: z.iso.datetime({ local: true, precision: 0 }),
    sector: z
      .string()
      .trim()
      .min(2)
      .max(60)
      .regex(/^[\p{L}\p{M}\d .,'’#()\/-]+$/u)
      .refine(
        (s) =>
          s.replace(/\D/g, "").length < 8 && !/www\.|\.\p{L}{2,}/iu.test(s),
      ),
    price: z
      .string()
      .trim()
      .regex(/^(0|[1-9]\d{0,4})([.,]\d{1,2})?$/)
      .transform((v) => Math.round(Number(v.replace(",", ".")) * 100))
      .pipe(z.number().int().positive()),
  }),
  z.strictObject({ action: z.literal("inquire"), ...contact, id: z.uuid() }),
]);

export const moderation = z.discriminatedUnion("action", [
  z.strictObject({
    id: z.uuid(),
    action: z.enum(["approve", "reject", "close", "handled"]),
  }),
  z.strictObject({
    id: z.uuid(),
    action: z.literal("sell"),
    remaining: z.number().int().min(0).max(19),
    expected: z.number().int().min(1).max(20),
  }),
]);
