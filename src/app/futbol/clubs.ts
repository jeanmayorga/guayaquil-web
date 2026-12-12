import { slugify } from "@/lib/utils";

export const calendarUrl = "https://ligapro.ec/calendario/";

export const clubs = [
  {
    key: "equipo-barcelona-sc",
    team: "Barcelona SC",
    aliases: /^(?:barcelona(?:-s-?c|-sporting-club)?|bsc)$/,
    slug: "monumental",
    stadium: "Estadio Monumental",
    venue:
      /^(?:estadio-)?(?:monumental(?:-banco-pichincha|-isidro-romero-carbo)?|banco-pichincha|isidro-romero-carbo)$/,
    sector: "San Eduardo",
    address: "Av. Barcelona Sporting Club, San Eduardo",
    point: [-2.185869, -79.924931],
    ticketUrl: "https://tickets.eventum.ec/",
    ticketLabel: "Boletos en Eventum",
    access:
      "Ubica la localidad en tu boleto antes de salir hacia la avenida Barcelona. Para general norte y general sur, el punto de encuentro queda en extremos opuestos del estadio.",
    transport:
      "En días de partido puede haber desvíos en la avenida Barcelona. Si vas en taxi, acuerda un punto de regreso fuera del tramo cerrado.",
    author: "GabrielEche",
    file: "Estadio_BSC.jpg",
    license: "CC BY-SA 4.0",
    rights: "https://creativecommons.org/licenses/by-sa/4.0/",
  },
  {
    key: "equipo-emelec",
    team: "Emelec",
    aliases: /^(?:c-?s-|club-sport-)?emelec$/,
    slug: "capwell",
    stadium: "Estadio George Capwell",
    venue:
      /^(?:estadio-)?(?:george-)?capwell(?:-banco-del-(?:austro|pacifico))?$/,
    sector: "Sur",
    address: "Av. Quito y San Martín, sur de Guayaquil",
    point: [-2.206603, -79.893758],
    ticketUrl: "https://app.emelec.com.ec/listar-eventos",
    ticketLabel: "Boletos de Emelec",
    access:
      "El estadio ocupa la manzana entre la avenida Quito, San Martín, Pío Montúfar y General Gómez. Revisa la calle de tu localidad para llegar al lado correcto.",
    transport:
      "Si vas en Metrovía, consulta las paradas Estadio Capwell en el mapa de rutas. Para el regreso, comprueba el horario de la última unidad.",
    author: "César Muñoz / Agencia de Noticias ANDES",
    file: "ESTADIO_CAPWELL.jpg",
    license: "CC BY-SA 2.0",
    rights: "https://creativecommons.org/licenses/by-sa/2.0/",
  },
  {
    key: "equipo-guayaquil-city",
    team: "Guayaquil City",
    aliases: /^guayaquil-city(?:-f-?c|-futbol-club)?$/,
    slug: "christian-benitez",
    stadium: "Estadio Christian Benítez",
    venue: /^(?:estadio-)?(?:ch?risth?ian-|chucho-)benitez(?:-betancourt)?$/,
    sector: "Samanes",
    address: "Parque Samanes, norte de Guayaquil",
    point: [-2.10282, -79.90376],
    ticketUrl: "https://www.guayaquilcityfc.com/",
    ticketLabel: "Entradas y app de Guayaquil City",
    access:
      "Busca el estadio Christian Benítez dentro del Parque Samanes. El acceso al parque y el ingreso a tu localidad son distintos.",
    transport:
      "El parque tiene accesos por las avenidas Francisco de Orellana, Paseo del Parque y Teodoro Alvarado Oleas. Si vas en taxi, indica el estadio como destino.",
    author: "Rosaelisil4",
    file: "Estadio_Chucho_Benítez.jpg",
    license: "CC0",
    rights: "https://creativecommons.org/publicdomain/zero/1.0/",
  },
] as const;

export type Club = (typeof clubs)[number];
export const photo = (club: Club) => "/estadios/" + club.slug + ".jpg";
export const clubFor = (name: string) =>
  clubs.find((club) => club.aliases.test(slugify(name)));
export const stadiumFor = (name: string) =>
  clubs.find((club) => club.venue.test(slugify(name.split(",")[0])));

export const isMatch = (slug = "") => slug.startsWith("ligapro-");
export function followsMatch(
  event: { slug: string; name: string },
  saved: string[],
) {
  return (
    isMatch(event.slug) &&
    event.name.split(" vs. ").some((team) => {
      const club = clubFor(team);
      return !!club && saved.includes(club.key);
    })
  );
}
