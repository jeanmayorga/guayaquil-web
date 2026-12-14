import { z } from "zod";
export const boards = {
  causa: {
    path: "ayuda",
    label: "Guayaquil ayuda",
    cta: "Publicar un aviso solidario",
    name: "Iniciativa o nombre de la mascota",
    description:
      "Cómo participar o identificar a la mascota. Incluye solo el sector, sin domicilios ni datos personales.",
    catalog: "Fechas, necesidades o características",
    categories: [
      "Voluntariado",
      "Adopción",
      "Mascota perdida",
      "Mascota encontrada",
      "Mingas y reforestación",
      "Donaciones en especie",
      "Fundaciones",
    ],
  },
  marca: {
    path: "hecho-en-guayaquil",
    label: "Emprendimientos",
    cta: "Registrar mi emprendimiento",
    name: "Nombre del emprendimiento",
    description: "Qué haces en Guayaquil y qué ofreces",
    catalog: "Productos y precios",
    categories: [
      "Alimentos",
      "Artesanías",
      "Ropa y accesorios",
      "Arte y música",
      "Hogar",
      "Servicios",
      "Mascotas",
      "Otros",
    ],
  },
};
export type Topic = keyof typeof boards;
const kind = z.enum(Object.keys(boards) as [Topic, ...Topic[]]);
const text = (max: number, min = 0) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .regex(/^[^<>\x00-\x1f]*$/);
const secure = z
  .url({ protocol: /^https$/ })
  .max(450)
  .refine((s) => {
    if (!URL.canParse(s)) return false;
    const u = new URL(s);
    return (
      !u.username &&
      !u.password &&
      !u.port &&
      u.hostname.includes(".") &&
      !/^[.0-9]+$/.test(u.hostname)
    );
  });
const content = z.strictObject({
  name: text(85, 2),
  description: text(380, 15),
  zone: text(65, 2),
  category: text(70, 2),
  items: z.array(text(110, 2)).max(8),
  url: secure.or(z.literal("")),
  phone: z.string().regex(/^(5939[0-9]{8})?$/),
  until: z.iso.date().or(z.literal("")),
});
export const boardInput = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("mine"), kind }),
  z.strictObject({ action: z.literal("desk") }),
  z
    .strictObject({
      action: z.literal("send"),
      kind,
      content,
      consent: z.literal(true),
    })
    .refine(
      ({ kind, content: c }) =>
        boards[kind].categories.includes(c.category) &&
        !!(c.url || c.phone) &&
        (kind === "marca"
          ? c.items.length > 0 && !c.until
          : !!c.until &&
            !!c.url &&
            !c.phone &&
            !/(?:\d[ .-]*){9}|\S+@\S+|https?:\/\/|www\./i.test(
              [c.name, c.zone, c.description, ...c.items].join(" "),
            )),
    ),
  z.strictObject({
    action: z.enum(["withdraw", "close", "reject", "approve"]),
    id: z.uuid(),
  }),
]);
export type Listing = {
  id: string;
  content: z.infer<typeof content>;
  expires?: string | null;
};
export type Submission = Listing & {
  kind: Topic;
  status: "pending" | "approved" | "rejected" | "closed";
  contact?: string;
};
export const postLink = (p: Listing) =>
  p.content.phone ? "https://wa.me/" + p.content.phone : p.content.url;
