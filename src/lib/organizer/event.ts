import { z } from "zod";
import { categories } from "@/app/events/discover";
import { localNow } from "@/app/events/calendar";

export const maxImages = 5;
export const maxBytes = 4 * 1024 * 1024;
export const imageName = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.webp$/;
export const imagePath = (key: string) => "/api/afiches/" + key;

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .regex(/^[^<>\u0000]*$/);
const time = z.union([
  z.literal(""),
  z.iso
    .datetime({ local: true, precision: -1 })
    .refine((v) => /^20\d\d-.{5}T\d\d:\d\d$/.test(v)),
]);

export const fields = z.strictObject({
  publicSlug: text(72)
    .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/)
    .optional(),
  name: text(120).min(3, "Escribe un nombre de al menos tres caracteres."),
  organizer: text(90),
  description: text(4000),
  category: z.enum(["", ...Object.keys(categories)]),
  start: time,
  end: time,
  location: text(180),
  price: z
    .string()
    .regex(/^$|^(0|[1-9]\d{0,4})(\.\d{1,2})?$/, "Revisa el precio en dólares."),
  url: z.string().trim().max(1024),
});

export type Fields = z.infer<typeof fields>;
export const empty: Fields = {
  name: "",
  organizer: "",
  description: "",
  category: "",
  start: "",
  end: "",
  location: "",
  price: "",
  url: "",
};

export type OwnedEvent = {
  id: string;
  slug: string;
  public_path?: string | null;
  version: number;
  published: boolean;
  review?: "pending" | "rejected";
  reason?: string;
  fields: Fields;
  images: string[];
};

const identity = { id: z.uuid(), version: z.number().int().min(1) };
export const mutation = z.union([
  z.strictObject({ action: z.literal("unpublish"), ...identity }),
  z.strictObject({
    action: z.enum(["draft", "publish"]),
    id: z.uuid(),
    version: z.number().int().min(0),
    fields,
    images: z.array(z.string().regex(imageName)).max(maxImages),
  }),
]);

export function validationMessage(
  data: Fields,
  publish: boolean,
  now = localNow(),
) {
  if (data.end && (!data.start || data.end <= data.start))
    return "El cierre debe ser posterior al inicio.";
  if (!publish) return;
  if (
    !data.organizer ||
    !data.description ||
    !data.location ||
    !data.start ||
    !data.category
  )
    return "Completa el organizador, la descripción, la categoría, el inicio y el lugar para publicar.";
  if (
    (data.end ? data.end + ":00" : data.start.slice(0, 10) + "T23:59:59") < now
  )
    return "Elige una fecha vigente para publicar.";
}
