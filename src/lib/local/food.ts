import { slugify } from "@/lib/utils";
import type { Idea } from "@/lib/city/catalog";
export type Stop = {
  href?: string;
  id: string;
  name: string;
  zone: string;
  address: string;
  dish: string;
  note: string;
  point?: [number, number] | null;
  source: string;
  geo?: string | null;
  cents?: number;
};
export const food: Stop[] = [
  {
    id: "sauces-9",
    name: "Mercado de Sauces 9",
    zone: "Sauces",
    address: "Av. Antonio Parra Velasco, Sauces 9",
    dish: "Ceviches y mariscos",
    note: "Compara el ceviche mixto con el de cangrejo en los puestos de comida preparada.",
    point: [-2.12945, -79.8924],
    source:
      "https://guayaquil.gob.ec/mercados-huecas-perla-pacifico-fortalece-identidad-destino-gastronomico/",
    geo: "https://mapcarta.com/es/W47675658",
  },
  {
    id: "caraguay",
    name: "Mercado Caraguay",
    zone: "Sur",
    address: "Mercado Caraguay, sur de Guayaquil",
    dish: "Encebollado",
    note: "En el patio de comidas puedes buscar también sudado de pescado y camarones apanados.",
    point: [-2.22734, -79.88721],
    source:
      "https://guayaquil.gob.ec/mercados-huecas-perla-pacifico-fortalece-identidad-destino-gastronomico/",
    geo: "https://mapcarta.com/es/W35577011",
  },
  {
    id: "tere",
    name: "El Café de Tere",
    zone: "La Garzota",
    address: "Av. Hermano Miguel 102 y Rodolfo Baquerizo Nazur",
    dish: "Bolón y tigrillo",
    note: "Para desayunar con verde, compara el bolón con la textura del tigrillo.",
    point: [-2.151, -79.89187],
    source:
      "https://www.goraymi.com/es-ec/guayas/guayaquil/gestores-gastronomicos/cafe-tere-advms7cjk",
    geo: "https://mapcarta.com/es/W432159315",
  },
  {
    id: "jockey",
    name: "Mercado Jockey",
    zone: "Sur",
    address: "José de Antepara y Bolivia",
    dish: "Papas con cuero",
    note: "Pide indicaciones hacia los puestos que preparan este plato de papa y cuero.",
    point: [-2.2111, -79.89713],
    source:
      "https://guayaquil.gob.ec/guayaquil-saborea-mercados-tradicion-sazon-cultura-cada-plato/",
    geo: "https://mapcarta.com/W47077160",
  },
  {
    id: "mascote",
    name: "Mercado José Mascote",
    zone: "Centro",
    address: "Mercado Municipal José Mascote",
    dish: "Caldo de gallina",
    note: "Pregunta por el caldo de gallina criolla y los acompañamientos del día.",
    point: [-2.19554, -79.89453],
    source:
      "https://guayaquil.gob.ec/mercados-huecas-perla-pacifico-fortalece-identidad-destino-gastronomico/",
    geo: "https://mapcarta.com/es/W52826591",
  },
  {
    id: "pez-azul",
    name: "Pez Azul · Alborada",
    zone: "La Alborada",
    address: "Centro Comercial Albodegas, locales 5 a 7",
    dish: "Encebollado",
    note: "Otra opción del norte para empezar el día con encebollado, bollo o guatita.",
    point: [-2.1365547, -79.9038488],
    source: "https://pezazul.com.ec/locales.html",
  },
  {
    id: "red-crab",
    name: "Red Crab · Urdesa",
    zone: "Urdesa",
    address: "Av. Víctor Emilio Estrada y Laureles",
    dish: "Cangrejo",
    note: "Consulta qué preparaciones de cangrejo están disponibles según la temporada.",
    point: [-2.16179, -79.91584],
    source: "https://redcrab.com.ec/",
    geo: "https://mapcarta.com/es/N12269292682",
  },
  {
    id: "alex",
    name: "La Esquina de Alex · 25 de Julio",
    zone: "Sur",
    address: "La Esquina de Alex, avenida 25 de Julio",
    dish: "Seco de pollo",
    note: "El menú de entrega publica un seco de pollo a $4,60. Confirma precio en el local y recargos de envío.",
    point: null,
    source:
      "https://www.ubereats.com/ec/store/la-esquina-de-alex-av25de-julio/1TGNXtoLVz2xZNUXrBQuDQ?pl=JTdCJTIyYWRkcmVzcyUyMiUzQSUyMjExNCUyMFNlbGxlcnMlMjBBdmUlMjIlMkMlMjJyZWZlcmVuY2UlMjIlM0ElMjJDaElKVzVaUm9Zb3pLNGdSOHJqN1JTYUhYYlElMjIlMkMlMjJyZWZlcmVuY2VUeXBlJTIyJTNBJTIyZ29vZ2xlX3BsYWNlcyUyMiUyQyUyMmxhdGl0dWRlJTIyJTNBNDMuNjgzOTQ4NSUyQyUyMmxvbmdpdHVkZSUyMiUzQS03OS40NDY4MTMzJTdE",
    geo: null,
    cents: 460,
  },
  {
    id: "central",
    name: "Mercado Central",
    zone: "Centro",
    address: "Clemente Ballén y 6 de Marzo",
    dish: "Hornado",
    note: "Busca el hornado en el mercado o pregunta por el caldo de bagre.",
    point: null,
    source:
      "https://guayaquil.gob.ec/mercados-huecas-perla-pacifico-fortalece-identidad-destino-gastronomico/",
  },
  {
    id: "este",
    name: "Mercado Este",
    zone: "Guayaquil",
    address: "Mercado Este, Gómez Rendón y Maldonado",
    dish: "Bolón y tigrillo",
    note: "Busca los puestos de verde y compara las opciones de desayuno.",
    point: null,
    source:
      "https://guayaquil.gob.ec/guayaquil-saborea-mercados-tradicion-sazon-cultura-cada-plato/",
  },
];
export const foodPath = (r: Stop) => r.href || "/huecas/" + slugify(r.name);
export function withHuecas(list: Idea[]): Stop[] {
  return [
    ...food,
    ...list
      .filter((i) => i.kind === "Hueca" && i.id.startsWith("negocio-"))
      .map((i) => ({
        id: i.id,
        name: i.name,
        zone: i.zone,
        address: i.address,
        dish: i.cuisine || "Cocina local",
        note: i.info,
        point: i.point,
        source: i.href,
        href: i.href,
        cents: i.price ? Math.round(i.price * 100) : undefined,
      })),
  ];
}
