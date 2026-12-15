import { eventPath, uniqueEvents } from "@/lib/urls";
import { diningIdeas, pins } from "./dining";
import { places } from "@/app/sobre-guayaquil/places";
import { slugify } from "@/lib/utils";
import { eventDate } from "@/app/events/calendar";
import { prices, heading, classify, venue } from "@/app/events/discover";
import { sessions } from "@/app/events/sessions";
import { position } from "@/app/events/venues";
import type { EventCard } from "@/app/events/types";

export const topics = {
  pareja: "En pareja",
  familias: "Con niños",
  economico: "Menos de $10",
  amigos: "Con amigos",
  lluvia: "Si llueve",
  noche: "Esta noche",
  fotos: "Para fotos",
  gratis: "Gratis",
  ferias: "Ferias y mercados",
  municipio: "Agenda municipal",
  fiesta: "Bares y fiestas",
  museos: "Museos y exposiciones",
  deportes: "Deporte y carreras",
  escapadas: "Escapadas",
  playas: "Playas",
  mascotas: "Con mascotas",
  cine: "Cine",
  comer: "Dónde comer",
  musica: "Música",
  teatro: "Teatro",
  cultura: "Cultura",
  talleres: "Talleres",
  conferencias: "Conferencias",
};
export type Idea = {
  id: string;
  name: string;
  zone: string;
  address: string;
  info: string;
  href: string;
  eventSlug?: string;
  handle?: string | null;
  tags: string[];
  price: number | null;
  photo?: string;
  start?: string;
  hours?: string[];
  menu?: string;
  booking?: string;
  phone?: string;
  kind?: string;
  cuisine?: string;
  promo?: string;
  until?: string;
  since?: string;
  days?: number[];
  promoSource?: string;
  source?: string;
  organizer?: string;
  artist?: string;
  point?: [number, number];
  estimate?: boolean;
  end?: string;
  highlight?: string;
};
export type Business = {
  linkProfiles?: boolean;
  name: string;
  zone: string;
  address: string;
  info: string;
  kind: string;
  cuisine?: string;
  price: number;
  menu: string;
  phone: string;
  hours: string[];
  promo: string;
  until: string;
  photo: string;
};
export function business(id: string, b: Business): Idea {
  return {
    ...b,
    id,
    href: id.startsWith("local-")
      ? "/restaurantes/" + id.slice(6)
      : "/comer#" + id,
    tags: [
      "comer",
      "amigos",
      "pareja",
      ...(b.kind === "Bar" || b.kind === "Discoteca" ? ["fiesta"] : []),
    ],
    estimate: true,
  };
}
export function isOpen(hours: string[] | undefined, time: string) {
  if (!hours) return false;
  const day = eventDate(time).getDay(),
    hh = time.slice(11, 16);
  return [0, 1].some((back) =>
    (hours[(day + 7 - back) % 7] || "").split(",").some((range) => {
      const [a, b] = range.trim().split("-");
      if (!a || !b || a === b) return false;
      return back ? a > b && hh < b : hh >= a && (b < a || hh < b);
    }),
  );
}
const week = (range: string) => Array<string>(7).fill(range);
const museums =
  "https://guayaquil.gob.ec/descubre-cultura-historia-guayaquil-caminando-museos/";
const coast = "https://ecuador.travel/playas-del-ecuador/";
const nature = "https://turismo.guayaquil.gob.ec/es/experiencias/naturaleza";
const samanes = "https://parquesep.gob.ec/parque-samanes/";
const extra: [
  string,
  string,
  string,
  string,
  string,
  number | null,
  string,
  string[]?,
][] = [
  [
    "Museo Nacional del Cacao",
    "Centro",
    "Panamá e Imbabura",
    "Sigue la historia del cacao en dos plantas. Reserva media hora para el recorrido.",
    "municipio museos lluvia familias pareja fotos",
    0,
    museums,
    ["10:00-17:00", "", ...Array(5).fill("10:00-17:00")],
  ],
  [
    "Museo Municipal de Guayaquil",
    "Centro",
    "Sucre y Pedro Carbo",
    "Recorre las salas desde la época prehispánica hasta el siglo XX.",
    "municipio museos lluvia familias pareja",
    0,
    museums,
    ["", "", ...Array(5).fill("09:00-17:30")],
  ],
  [
    "Museo de la Música Popular Julio Jaramillo",
    "Puerto Santa Ana",
    "Edificio Astillero 1, Puerto Santa Ana",
    "Escucha la historia del pasillo y de sus intérpretes.",
    "municipio museos lluvia musica pareja",
    0,
    museums,
    ["", "", ...Array(5).fill("10:00-17:00")],
  ],
  [
    "Mercado Artesanal Machala",
    "Centro",
    "Mercado Artesanal Machala, Guayaquil",
    "Busca piezas de artesanía y productos locales. Consulta en el mercado cuándo se realiza la siguiente feria.",
    "ferias municipio amigos",
    null,
    "https://guayaquil.gob.ec/mercado-machala-ferias-emprendimientos-oferta-comercial/",
  ],
  [
    "Parque Central Los Ceibos",
    "Ceibos",
    "Parque Central Los Ceibos, Guayaquil",
    "Un paseo con tu perro por los senderos del barrio. Revisa las normas del parque al llegar.",
    "mascotas amigos",
    0,
    "https://www.dogpackapp.com/es/parks/ecuador/guayas/guayaquil/parque-central-los-ceibos",
  ],
  [
    "Parque Samanes",
    "Samanes",
    "Parque Samanes, Guayaquil",
    "Elige un paseo o una jornada deportiva. Si llevas a tu perro, confirma las áreas habilitadas al llegar.",
    "familias mascotas amigos deportes fotos",
    0,
    samanes,
  ],
  [
    "Puerto El Morro",
    "El Morro",
    "Muelle de Puerto El Morro, Guayas",
    "Pregunta en el muelle por los recorridos en bote entre manglares y sus tarifas.",
    "escapadas familias fotos",
    null,
    nature,
  ],
  [
    "General Villamil Playas",
    "Playas",
    "Malecón de General Villamil Playas, Guayas",
    "Lleva un día para disfrutar del mar y almorzar frente a la playa.",
    "escapadas playas amigos familias pareja fotos",
    null,
    coast,
  ],
  [
    "Olón",
    "Santa Elena",
    "Playa de Olón, Santa Elena",
    "Combina un paseo por la orilla con una noche en el pueblo.",
    "escapadas playas fotos pareja",
    null,
    coast,
  ],
  [
    "Montañita",
    "Santa Elena",
    "Montañita, Santa Elena",
    "Reserva el fin de semana para surf y música al atardecer.",
    "escapadas playas fiesta amigos",
    null,
    coast,
  ],
];
const dining: [
  string,
  string,
  string,
  string,
  string,
  string,
  number,
  string,
  string[],
  string?,
  string?,
][] = [
  [
    "Pez Azul · Alborada",
    "Hueca",
    "Costeña",
    "Alborada",
    "C. C. Albodegas, locales 5 a 7",
    "Encebollado, bollo y guatita para empezar la mañana.",
    6,
    "https://pezazul.com.ec/menu.html",
    week("08:00-15:00"),
    "",
    "https://pezazul.com.ec/locales.html",
  ],
  [
    "Pez Azul · Kennedy",
    "Hueca",
    "Costeña",
    "Kennedy",
    "Víctor H. Sicouret y Alberto Nuques",
    "Cocina costeña y cazuela en Kennedy Norte.",
    6,
    "https://pezazul.com.ec/menu.html",
    week("08:00-14:30"),
    "",
    "https://pezazul.com.ec/locales.html",
  ],
  [
    "El Café de Tere",
    "Cafetería",
    "Desayunos",
    "Garzota",
    "Av. Hermano Miguel 102 y Rodolfo Baquerizo Nazur",
    "Bolón de verde o tigrillo con café para desayunar.",
    7,
    "https://www.goraymi.com/es-ec/guayas/guayaquil/gestores-gastronomicos/cafe-tere-advms7cjk",
    week("06:00-14:00"),
  ],
  [
    "Frida’s · Panamá",
    "Restaurante",
    "Mexicana",
    "Centro",
    "Frida’s, calle Panamá",
    "Cocina mexicana y cantina en la calle Panamá.",
    16,
    "https://linktr.ee/fridasgye",
    [],
    "593992359131",
  ],
  [
    "Frida’s · Puerto Santa Ana",
    "Restaurante",
    "Mexicana",
    "Puerto Santa Ana",
    "Riverfront II, local 8, Puerto Santa Ana",
    "Comida mexicana para compartir frente al río.",
    16,
    "https://linktr.ee/fridasgye",
    [],
    "593992359131",
  ],
  [
    "Golden Prague",
    "Bar",
    "De pub",
    "Urdesa",
    "Víctor Emilio Estrada 112 y Bálsamos",
    "Cervezas y cocina de pub. Consulta la carta actual al reservar.",
    18,
    "https://goldenprague.pub/wp-content/uploads/2025/06/Menu-Gye-2025-06.pdf",
    [],
    "",
    "https://goldenprague.pub/",
  ],
  [
    "Mikka",
    "Restaurante",
    "Nikkei",
    "Samborondón",
    "Plaza Lagos, edificio Mirador, local 5",
    "Cocina nikkei, sushi y platos calientes.",
    28,
    "https://www.mikkarestaurante.com/menu",
    [
      "12:00-21:00",
      ...Array(3).fill("12:00-22:00"),
      ...Array(3).fill("12:00-23:00"),
    ],
    "593990482506",
    "https://www.mikkarestaurante.com/",
  ],
];
export function directory(): Idea[] {
  return [
    ...places.map((p) => ({
      id: "lugar-" + p.slug,
      href: "/lugares/" + p.slug,
      name: p.name,
      address: p.mapsQuery,
      zone: p.zone,
      info: p.summary,
      photo: p.photo,
      point: p.point,
      price:
        /^(malecon-2000|parque-seminario-iguanas|las-penas-cerro-santa-ana|puerto-santa-ana|calle-panama|malecon-del-salado-aerovia)$/.test(
          p.slug,
        )
          ? 0
          : null,
      tags: [
        "fotos",
        "pareja",
        "amigos",
        ...(/parque|malecon|jardin|santay/.test(p.slug) ? ["familias"] : []),
        ...(/cerro-blanco|santay/.test(p.slug) ? ["escapadas"] : []),
      ],
    })),
    ...extra.map(([name, zone, address, info, tags, price, href, hours]) => ({
      point: pins[name],
      id: "visita-" + slugify(name),
      name,
      zone,
      address,
      info,
      tags: tags.split(" "),
      price,
      href,
      hours,
    })),
    ...diningIdeas(),
    ...dining.map(
      ([
        name,
        kind,
        cuisine,
        zone,
        address,
        info,
        price,
        menu,
        hours,
        phone = "",
        source,
      ]) => ({
        ...business("local-" + slugify(name), {
          name,
          kind,
          cuisine,
          zone,
          address,
          info,
          price,
          menu,
          hours,
          phone,
          photo: "",
          promo: "",
          until: "",
        }),
        point: pins[name],
        source: source || menu,
      }),
    ),
  ];
}
export function eventIdeas(rows: EventCard[], now: string): Idea[] {
  return uniqueEvents(rows).flatMap((e) => {
    if (["sold_out", "postponed", "inactive"].includes(e.sale_status || ""))
      return [];
    const times = sessions(e);
    return (times.length ? times : [e.start_at])
      .filter((t) => t >= now)
      .map((start) => {
        const p = prices({
          ...e,
          tickets:
            e.tickets?.filter((t) => !t.session || t.session === start) ?? null,
        });
        const tags: string[] = classify(e.name, e.slug, e.category).map((k) =>
          k === "noche" ? "fiesta" : k,
        );
        if (e.slug.startsWith("municipio-")) tags.push("municipio");
        if (/museo|exposici/i.test(e.name + e.location_name))
          tags.push("museos");
        if (/feria|mercado/i.test(e.name)) tags.push("ferias");
        if (/mascota|canina|pet friendly/i.test(e.name)) tags.push("mascotas");
        if (/teatro|museo|auditorio|coliseo/i.test(venue(e)))
          tags.push("lluvia");
        if (tags.some((k) => ["musica", "teatro", "cultura"].includes(k)))
          tags.push("pareja");
        tags.push("amigos");
        const geo = position(e);
        return {
          id:
            "evento-" +
            e.slug +
            (times.length ? "-" + start.replace(/\D/g, "") : ""),
          name: heading(e.name),
          start,
          zone: geo?.sector || venue(e),
          point: geo?.point,
          info: venue(e),
          address: e.location_name,
          photo: e.cover_image,
          eventSlug: e.slug,
          href: eventPath(e, times.length ? start : undefined),
          tags,
          price:
            p.length && e.sale_status !== "exchange" ? Math.min(...p) : null,
          organizer: e.organizer || undefined,
          artist: tags.includes("musica") ? heading(e.name) : undefined,
          end: !times.length && e.end_at > start ? e.end_at : undefined,
        };
      });
  });
}
export function matchesIdea(i: Idea, topic: string, q: string, now: string) {
  if (i.start && i.start < now) return false;
  const words = slugify(
    [
      i.name,
      i.artist,
      i.info,
      i.zone,
      i.address,
      i.kind,
      i.cuisine,
      i.organizer,
      ...i.tags.map((k) => topics[k as keyof typeof topics] || k),
    ].join(" "),
  );
  if (
    !slugify(q)
      .split("-")
      .every((w) => words.includes(w))
  )
    return false;
  if (topic === "economico") return i.price != null && i.price < 10;
  if (topic === "gratis") return i.price === 0;
  if (topic === "noche")
    return i.start
      ? i.start.slice(0, 10) === now.slice(0, 10) &&
          i.start.slice(11, 16) >= "18:00"
      : !!i.kind &&
          isOpen(
            i.hours,
            now.slice(0, 11) +
              (now.slice(11, 16) > "19:00" ? now.slice(11, 16) : "19:00") +
              ":00",
          );
  return !topic || i.tags.includes(topic);
}
export const money = (n: number) => "$" + Number(n.toFixed(2));
export const label = (i: Idea) =>
  i.price == null
    ? "Precio por confirmar"
    : i.price === 0
      ? "Gratis"
      : (i.estimate ? "Aprox. " : "Desde ") + money(i.price);
export function addressForMaps(i: Idea) {
  const address = i.address.trim();
  if (/ecuador$/i.test(address)) return address;
  if (
    /guayaquil|samborondón|daule/i.test(address) ||
    i.tags.includes("escapadas")
  )
    return address + ", Ecuador";
  return (
    address +
    ", " +
    (i.zone === "Samborondón" ? i.zone : "Guayaquil") +
    ", Ecuador"
  );
}
export const maps = (i: Idea) =>
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent(addressForMaps(i));
