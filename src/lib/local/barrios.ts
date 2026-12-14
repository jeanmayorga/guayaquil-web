import type { Idea } from "@/lib/city/catalog";
export const barrios = [
  {
    slug: "las-penas",
    name: "Las Peñas",
    zone: "Centro",
    tag: "Faro y galerías",
    anchor: "Calle Numa Pompilio Llona",
    story:
      "La calle empedrada conserva casas de madera junto al río. La subida al cerro Santa Ana ofrece otra perspectiva de este barrio patrimonial.",
    walk: "Empieza en Numa Pompilio Llona y busca las galerías abiertas. Para ver el Guayas desde arriba, reserva tiempo para los 444 escalones del cerro. Si prefieres evitar la subida, mantén el recorrido en la calle baja.",
    plan: "Una tarde de arte y música",
    tip: "Consulta las funciones en las casas culturales antes de salir. Los espectáculos tienen horarios y tarifas propios.",
    source: "/sobre-guayaquil/las-penas-cerro-santa-ana",
    terms: [
      "las penas",
      "numa pompilio llona",
      "casa cino fabiani",
      "cerro santa ana",
    ],
    photo: "/block2.jpg",
  },
  {
    slug: "urdesa",
    name: "Urdesa",
    zone: "Norte",
    tag: "Cafés y vida de barrio",
    anchor: "Av. Víctor Emilio Estrada y Bálsamos",
    story:
      "El nombre recuerda a la Urbanizadora del Salado. Las antiguas calles residenciales de Urdesa Central fueron dando espacio a cafeterías, restaurantes y comercios de cercanía.",
    walk: "Elige un tramo de la Víctor Emilio Estrada a la altura de Bálsamos. Combina una cafetería de la avenida con una parada en una calle lateral. Mira los menús de dos locales antes de escoger.",
    plan: "Una salida para compartir",
    tip: "Acuerda un punto de encuentro con la intersección completa. Si vas en grupo consulta los precios de las porciones y los horarios de cocina.",
    source:
      "https://www.eluniverso.com/2005/04/16/0001/18/B879A15E5DAC4F04AFD2F04FFFEA0D69.html/?outputType=amp",
    terms: ["urdesa", "victor emilio estrada"],
    photo: "/guia/cangrejada.jpg",
  },
  {
    slug: "alborada",
    name: "La Alborada",
    zone: "Norte",
    tag: "Parques por etapas",
    anchor: "Parque de la etapa 14, La Alborada",
    story:
      "La Alborada se reconoce por sus etapas. En la catorce, vecinos recuperaron un lugar de encuentro cuando un terreno que llevaba décadas en desuso se transformó en parque.",
    walk: "Busca el parque de la etapa 14 y su rayuela. Lleva una ficha para jugar con los niños y elige una merienda en esa misma etapa. Para comer en Albodegas, ubica el centro comercial por separado.",
    plan: "Una tarde en familia",
    tip: "Al compartir la dirección, incluye la etapa y un punto de referencia. Dos negocios de La Alborada pueden quedar en extremos distintos.",
    source:
      "https://guayaquil.gob.ec/municipio-convierte-espacio-abandonado-parque-etapa-alborada/",
    terms: ["alborada", "albodegas"],
    photo: "",
  },
  {
    slug: "garzota",
    name: "La Garzota",
    zone: "Norte",
    tag: "Desayunos y comercio",
    anchor: "Av. Guillermo Pareja Rolando, La Garzota",
    story:
      "A medida que creció esta ciudadela del norte, la avenida Guillermo Pareja se convirtió en un eje de restaurantes, tiendas y servicios para los vecinos.",
    walk: "Organiza un desayuno de bolón o tigrillo y aprovecha para hacer compras de barrio. Busca primero la sucursal y luego comprueba la intersección de tu siguiente parada.",
    plan: "Una mañana en el norte",
    tip: "A lo largo de Guillermo Pareja hay varios tramos comerciales. Guarda el punto del local que elegiste, especialmente si te reúnes con otras personas.",
    source:
      "https://www.eluniverso.com/noticias/2013/06/20/nota/1046291/garzota-30-anos-cambios/?outputType=amp",
    terms: ["garzota", "guillermo pareja"],
    photo: "",
  },
  {
    slug: "sauces",
    name: "Sauces",
    zone: "Norte",
    tag: "Mercado y mariscos",
    anchor: "Mercado Municipal de Sauces 9",
    story:
      "Las nueve etapas de Sauces ocupan terrenos ligados a la antigua hacienda Mapasingue. El mercado de Sauces 9 es un punto de encuentro para quienes buscan pescado y mariscos.",
    walk: "Recorre los puestos de comida preparada y pregunta qué pescado llegó hoy. Antes de ordenar, compara el precio de un plato individual con el de una porción para compartir.",
    plan: "Una vuelta por el mercado",
    tip: "Lleva una bolsa reutilizable si también harás compras. Para encontrar a tu grupo, comparte el nombre del mercado y la etapa.",
    source:
      "https://guayaquil.gob.ec/historia-sauces-hacienda-ciudadela-guayaquil/",
    terms: ["sauces"],
    photo: "",
  },
  {
    slug: "astillero",
    name: "Barrio del Astillero",
    zone: "Sur",
    tag: "Oficios del río y fútbol",
    anchor: "Calle El Oro y el río Guayas",
    story:
      "A orillas del Guayas, el trabajo de los astilleros y la historia de Barcelona y Emelec forman parte de la memoria del mismo barrio. La calle El Oro marca una referencia hacia el sur.",
    walk: "Toma como referencia el extremo sur del Malecón 2000. Ubica en el mapa la calle El Oro y el acceso al puente de Santay. Escoge un tramo corto y busca los nombres de calles que recuerdan la vida del puerto.",
    plan: "Un paseo con memoria futbolera",
    tip: "Combina la visita con una mirada a la agenda de los dos clubes. Comprueba el acceso al puente antes de incluir el cruce hacia la isla.",
    source:
      "https://www.primicias.ec/guayaquil/barrio-astillero-guarda-herencia-naval-y-acuna-pasion-futbolera-guayaquil-74884/",
    terms: ["barrio del astillero", "del astillero", "barrio astillero"],
    photo: "",
  },
  {
    slug: "guasmo",
    name: "El Guasmo",
    zone: "Sur",
    tag: "La orilla del estero",
    anchor: "Playita del Guasmo",
    story:
      "La Playita nació de una iniciativa de los vecinos que aprovecharon la orilla del Estero Salado para reunirse. En 2004 el Municipio la convirtió en un balneario artificial.",
    walk: "Ubica la Playita como punto de referencia para conocer el sector. Consulta antes las actividades vecinales y el estado del acceso. Si hay una feria, pregunta a los puestos qué preparan en el barrio.",
    plan: "Una visita junto al estero",
    tip: "Para sugerir una actividad incluye la cooperativa, una referencia y el contacto del organizador. Este recorrido contempla el paseo por la orilla.",
    source:
      "https://guayaquil.gob.ec/municipio-inicia-recuperacion-playita-guasmo-icono-recreativo-sur/",
    terms: ["guasmo"],
    photo: "",
  },
  {
    slug: "mapasingue",
    name: "Mapasingue",
    zone: "Noroeste",
    tag: "Plazas y deporte",
    anchor: "Parque Triangular, Mapasingue Oeste",
    story:
      "En Mapasingue Este antiguos reservorios se transformaron en espacios de encuentro. En el oeste, el parque Triangular reúne juegos infantiles, senderos y una cancha de vóley.",
    walk: "Para una tarde deportiva, toma como punto de encuentro el parque Triangular. Combina una vuelta por los senderos con una partida en la cancha si está libre.",
    plan: "Una tarde de vóley",
    tip: "Distingue siempre Mapasingue Este de Mapasingue Oeste al buscar cómo llegar. Para un encuentro en equipo consulta la disponibilidad de la cancha.",
    source:
      "https://guayaquil.gob.ec/alcalde-aquiles-alvarez-recupera-parque-mapasingue-gracias-alianza-publico-privado/",
    terms: ["mapasingue"],
    photo: "",
  },
  {
    slug: "ceibos",
    name: "Los Ceibos",
    zone: "Noroeste",
    tag: "Parque y árboles nativos",
    anchor: "Parque Central de Los Ceibos",
    story:
      "El parque central es una referencia de esta ciudadela. En su renovación se plantaron setenta árboles de especies nativas junto a las áreas que comparten los vecinos.",
    walk: "Empieza en el parque central con un paseo de observación. Elige tres árboles, compara sus hojas sin arrancarlas y fotografía las diferencias. Completa la salida con un refrigerio en el sector.",
    plan: "Un paseo para observar",
    tip: "Si después vas a Riocentro Los Ceibos, calcula ese traslado aparte. El parque central y el centro comercial son puntos distintos.",
    source:
      "https://guayaquil.gob.ec/municipio-guayaquil-entrego-renovado-parque-moradores-ceibos-sembro-arboles/",
    terms: ["ceibos"],
    photo: "",
  },
  {
    slug: "centro",
    name: "Centro de Guayaquil",
    zone: "Centro",
    tag: "Museos y plazas",
    anchor: "Parque Seminario, Guayaquil",
    story:
      "Entre la Catedral y el río se cruzan plazas, museos y calles de comercio. El Parque Seminario, conocido por las iguanas, permite iniciar el paseo cerca del casco histórico.",
    walk: "Visita el Parque Seminario, continúa hacia el Malecón Simón Bolívar y busca la Torre Morisca. Si te queda tiempo, sigue al norte hasta la calle Panamá y el Museo Nacional del Cacao.",
    plan: "Del parque al río",
    tip: "Elige un solo museo si tienes poco tiempo. Revisa el horario de la última visita y separa el costo de la entrada del presupuesto para comer.",
    source: "/sobre-guayaquil/guayaquil-en-un-dia",
    terms: [
      "centro de guayaquil",
      "centro historico",
      "parque seminario",
      "calle panama",
      "museo nacional del cacao",
      "malecon 2000",
      "malecon simon bolivar",
      "museo municipal de guayaquil",
    ],
    photo: "/guia/calle-panama.jpg",
  },
];
export type Barrio = (typeof barrios)[number];
export function normalize(t: string) {
  return t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
export function belongs(b: Barrio, i: Pick<Idea, "zone" | "address" | "name">) {
  const place = " " + normalize(i.zone + " " + i.address) + " ";
  return (
    (b.slug === "centro" && i.zone === "Centro") ||
    b.terms.some((s) => place.includes(" " + s + " "))
  );
}
export const mapUrl = (name: string) =>
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent(name + ", Guayaquil, Ecuador");
