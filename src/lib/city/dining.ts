import type { Idea } from "./catalog";
import { slugify } from "@/lib/utils";
import { cinemaPoints } from "./locations";
import { eventDate } from "@/app/events/calendar";
import { distance, type Point } from "@/app/events/venues";

const diners = "https://www.dinersclub.com.ec/blubenefits/";
const bg = "https://www.bancoguayaquil.com/promociones/";
const origins = {
  promo: "10% en el menú Orígenes con Diners Club",
  since: "2026-11-29",
  until: "2026-12-30",
};
type Restaurant = Pick<
  Idea,
  | "name"
  | "zone"
  | "address"
  | "info"
  | "price"
  | "hours"
  | "point"
  | "phone"
  | "source"
  | "promo"
  | "until"
  | "since"
  | "promoSource"
  | "days"
  | "kind"
  | "cuisine"
> & { menu: string };
const menestras = "https://www.rappi.com.ec/restaurantes/";
const locations: [string, string, Point, string][] = [
  [
    "Entre Ríos",
    "Calle Primera, Mz. X1, solar 33, Samborondón",
    [-2.1471099, -79.8648977],
    "08:00-14:30",
  ],
  [
    "Centro Sur",
    "C. C. Centro Sur, local 18",
    [-2.2155585, -79.8887694],
    "08:00-15:00",
  ],
  [
    "La Aurora",
    "Plaza Tía Central, local 37, Daule",
    [-2.0427134, -79.8671119],
    "08:00-15:00",
  ],
  [
    "Ciudad Celeste",
    "Piazza Ciudad Celeste, locales 37 y 38, Samborondón",
    [-2.0737583, -79.8467928],
    "08:00-14:30",
  ],
  [
    "Pascuales",
    "Plaza Tía, Autopista Terminal Pascuales, local 9",
    [-2.065658, -79.9100527],
    "08:00-15:00",
  ],
  [
    "Centro",
    "Luque y Pichincha, edificio Bancopark, local 4",
    [-2.1934162, -79.8808091],
    "08:00-15:00",
  ],
];
export const pins: Record<string, Point> = {
  "Pez Azul · Alborada": [-2.1365547, -79.9038488],
  "Pez Azul · Kennedy": [-2.1582006, -79.895142],
  "Frida’s · Panamá": [-2.1880425, -79.8790236],
  "Frida’s · Puerto Santa Ana": [-2.1795357, -79.875337],
  "Museo Nacional del Cacao": [-2.18818, -79.87896],
  "Museo Municipal de Guayaquil": [-2.1964, -79.882],
  "Museo de la Música Popular Julio Jaramillo": [-2.1795, -79.8753],
};

const restaurants: Restaurant[] = [
  {
    name: "Menestras del Negro · San Marino",
    zone: "San Marino",
    address: "San Marino Shopping, patio de comidas",
    point: cinemaPoints["San Marino"],
    cuisine: "Parrilla",
    info: "Combo de filete de pollo con menestra. Referencia de la carta de entrega, puede variar en el local.",
    price: 6.99,
    menu: "https://www.ubereats.com/ec/store/menestras-del-negro-san-marino/kXDF43RSS6ijhq8VM3PaqQ",
    source: "https://www.sanmarino.com.ec/locales/menestras-del-negro/",
    hours: ["10:00-20:00", ...Array(6).fill("10:00-21:00")],
  },
  {
    name: "TGI Fridays · San Marino",
    zone: "San Marino",
    address: "TGI Fridays, San Marino Shopping",
    point: cinemaPoints["San Marino"],
    cuisine: "Americana",
    info: "Hamburguesas, costillas y ensaladas. Consulta el precio con el restaurante.",
    price: null,
    menu: "https://www.sanmarino.com.ec/locales/fridays/",
    hours: ["12:00-21:30", "12:00-22:00", ...Array(5).fill("12:00-23:00")],
  },
  {
    name: "Jaleo",
    zone: "Mall del Sol",
    address: "Jaleo, junto a Mall del Sol",
    point: cinemaPoints["Mall Del Sol"],
    cuisine: "Internacional",
    info: "Platos internacionales con ingredientes ecuatorianos. Punto de referencia del centro comercial.",
    price: null,
    phone: "593939219762",
    menu: diners + "jaleo?field_location=2848409",
    hours: [
      "13:00-23:00",
      "16:00-23:00",
      "16:00-23:00",
      "13:00-23:00",
      "13:00-23:00",
      "13:00-02:00",
      "13:00-02:00",
    ],
    ...origins,
  },
  {
    name: "Central 593 · Estación Central",
    zone: "Plaza Orellana",
    address: "Plaza Orellana, local 18",
    info: "Cocina ecuatoriana en la avenida Francisco de Orellana.",
    price: null,
    menu: diners + "central-593-estacion-central?field_location=2848419",
    hours: [
      "12:00-18:00",
      ...Array(3).fill("12:00-21:30"),
      ...Array(3).fill("12:00-22:30"),
    ],
    ...origins,
    promo: origins.promo + " en pago corriente",
  },
  {
    name: "Maki Mo",
    zone: "Samborondón",
    address: "Arcos Plaza, Samborondón",
    info: "Cocina asiática de autor.",
    cuisine: "Asiática",
    price: null,
    menu: diners + "maki-mo?field_location=2865520",
    hours: [...Array(4).fill("12:00-22:00"), ...Array(3).fill("12:00-02:00")],
    ...origins,
  },
  ...(
    [
      ["Mall Del Sol", "Mall del Sol", "mall-del-sol-mso", "20:00"],
      ["City Mall", "City Mall", "citymall-ctm", "22:00"],
      [
        "Supercines Ceibos",
        "Riocentro Ceibos",
        "riocentro-ceibos-rcc",
        "22:00",
      ],
    ] as const
  ).map(([point, zone, site, close]) => ({
    name: "McDonald’s · " + zone,
    zone,
    point: cinemaPoints[point],
    address: "McDonald’s, " + zone,
    cuisine: "Hamburguesas",
    price: 7.95,
    hours: Array(7).fill("10:00-" + close),
    info: "Presupuesto orientativo de un combo mediano según la carta de entrega de Guayaquil. El precio puede variar en cada local.",
    menu: "https://www.mcdonalds.com.ec/restaurantes/guayaquil/" + site,
    source: "https://www.rappi.com.ec/restaurantes/5134-mcdonalds",
  })),
  ...locations.map(([zone, address, point, hours]) => ({
    name: "Pez Azul · " + zone,
    zone,
    address,
    point,
    hours: Array(7).fill(hours),
    cuisine: "Costeña",
    kind: "Hueca",
    info: "Desayunos y almuerzos costeños. Confirma el horario en feriados.",
    price: 6,
    menu: "https://www.pezazul.com.ec/menu.html",
    source: "https://www.pezazul.com.ec/locales.html",
  })),
  ...(
    [
      ["Mall Del Sur", "Mall del Sur", "9315"],
      ["Mall Del Norte", "Mall del Norte", "25226"],
      ["Supercines Sur", "Riocentro Sur", "9314"],
      ["Supercines El Dorado", "Riocentro El Dorado", "9311"],
      ["Village Plaza", "Village Plaza", "9313"],
      ["City Mall", "City Mall", "19055"],
    ] as const
  ).map(([place, zone, id]) => ({
    name: "Menestras del Negro · " + zone,
    zone,
    address:
      "Menestras del Negro, " +
      zone +
      (zone === "Village Plaza"
        ? ", Samborondón"
        : zone.endsWith("Dorado")
          ? ", Daule"
          : ""),
    point: cinemaPoints[place],
    price: null,
    menu: menestras + id + "-menestras-del-negro",
    info: "Parrilla y menestras en el centro comercial. Consulta el horario de atención en el local.",
    cuisine: "Parrilla",
  })),
];
export function diningIdeas(): Idea[] {
  return restaurants.map((r) => {
    const id = "local-" + slugify(r.name);
    return {
      id,
      href: "/restaurantes/" + id.slice(6),
      tags: ["comer", "pareja", "amigos"],
      kind: "Restaurante",
      estimate: true,
      source: r.menu,
      promoSource: r.promo ? r.menu : undefined,
      ...r,
    };
  });
}
const specials = [
  {
    name: "Sailor Coffee",
    zone: "Guayaquil y Samborondón",
    promo:
      "50% en el segundo café del mes con American Express de Banco Guayaquil.",
    since: "2026-12-01",
    until: "2026-12-31",
    promoSource: bg + "sailor-coffee/7G9ZJPQXb2HWnhglh6BKxB/",
  },
  {
    name: "Olive Garden",
    zone: "Guayaquil",
    promo:
      "Martes con tarjetas BG. 30% en la cena navideña y una bebida sin alcohol gratis.",
    since: "2026-12-08",
    until: "2026-12-29",
    days: [2],
    promoSource: bg + "olive-garden/6SsTnEO7dLsjKzAQoTrqr1/",
  },
  {
    name: "La Tablita del Tártaro",
    zone: "Guayaquil",
    promo:
      "$3 menos en parrillada Tablita con limonada o costillas BBQ. Banco Guayaquil, pago corriente de lunes a viernes, hasta agotar existencias.",
    since: "2026-12-01",
    until: "2026-12-31",
    days: [1, 2, 3, 4, 5],
    promoSource: bg + "tablita/6JNsbqMhzUikqrRVEhnNYv/",
  },
];
type Offer = Pick<
  Idea,
  | "name"
  | "zone"
  | "promo"
  | "since"
  | "until"
  | "days"
  | "promoSource"
  | "href"
  | "menu"
  | "point"
>;
export function activeDeal(
  i: Pick<Offer, "promo" | "since" | "until" | "days">,
  now: string,
) {
  const day = now.slice(0, 10);
  return (
    !!i.promo &&
    !!i.until &&
    day <= i.until &&
    (!i.since || day >= i.since) &&
    (!i.days || i.days.includes(eventDate(now).getDay()))
  );
}
export function deals(ideas: Idea[], now: string): Offer[] {
  return [
    ...ideas.filter((i) => i.kind),
    ...specials.map((i) => ({ ...i, href: i.promoSource })),
  ].filter((i) => activeDeal(i, now));
}
export function closeFood(ideas: Idea[], origin: Point, radius = 3) {
  return ideas
    .flatMap((i) =>
      i.kind && i.point ? [{ place: i, km: distance(origin, i.point) }] : [],
    )
    .filter((i) => i.km <= radius)
    .sort((a, b) => a.km - b.km);
}
