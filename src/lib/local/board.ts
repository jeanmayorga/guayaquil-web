import { z } from "zod";
export const boards = {
  empleo: {
    path: "empleo",
    label: "Vacantes",
    cta: "Publicar una vacante en Guayaquil",
    name: "Cargo",
    description: "Funciones y requisitos. La postulación debe ser gratuita.",
    catalog: "Condiciones del puesto",
    categories: [
      "Primer empleo",
      "Pasantías",
      "Medio tiempo",
      "Fin de semana",
      "Restaurantes",
      "Eventos",
      "Comercio",
      "Servicios",
      "Operaciones",
      "Otros",
    ],
  },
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
export function jobDetails(company: string, shift: string, pay: string) {
  return [
    "Empresa · " + company,
    "Horario · " + shift,
    "Remuneración · " + pay,
  ];
}
function isJob(c: z.infer<typeof content>) {
  const [company, shift, pay] = c.items;
  return (
    c.items.length === 3 &&
    /^Empresa · .{2,}/.test(company) &&
    /^Horario · .{2,}/.test(shift) &&
    /^Remuneración · .{2,}/.test(pay) &&
    !/(?:pagar?|depositar?|transfiere|pago obligatorio|se cobra|se exige un pago|dep[oó]sito requerido)\b.{0,32}(?:postula|inscri|entrevista|cupo|antes de|para aplicar|para el puesto|por adelantado)/i.test(
      [c.name, c.description, ...c.items].join(" "),
    )
  );
}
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
        (kind !== "empleo" || isJob(c)) &&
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
  path?: string;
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
