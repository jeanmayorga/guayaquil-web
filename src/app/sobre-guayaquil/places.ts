export type Category = "Paseos" | "Historia" | "Naturaleza" | "Gastronomía";

export interface Place {
  zone: string;
  locality?: string;
  /** Tiempo sugerido en el lugar, sin traslados. */
  duration: string;
  categories: Category[];
  /** Referencia para el mapa general, no necesariamente la entrada. */
  point: [number, number];
  photo: string;
  source?: { label: string; url: string };
  slug: string;
  name: string;
  tagline: string;
  /** Resumen corto para las tarjetas y meta description. */
  summary: string;
  /** Párrafos del cuerpo del artículo. */
  paragraphs: string[];
  /** Dirección o ubicación de referencia. */
  address: string;
  /** Consulta para Google Maps (nombre del lugar + ciudad). */
  mapsQuery: string;
  /** Cómo llegar: opciones de transporte. */
  howToGet: string[];
}

export const places: Place[] = [
  {
    slug: "malecon-2000",
    name: "Malecón 2000",
    tagline: "El paseo a orillas del río Guayas",
    summary:
      "Camina junto al río Guayas desde la Torre Morisca hasta los jardines y la rueda panorámica La Perla.",
    paragraphs: [
      "El Malecón 2000 (Malecón Simón Bolívar) es el corazón turístico de Guayaquil. Se extiende por unos 2,5 km a orillas del río Guayas e integra jardines, fuentes, monumentos históricos, restaurantes, museos y miradores.",
      "Entre sus puntos destacados están La Rotonda —el monumento al encuentro de Bolívar y San Martín—, la Torre Morisca, el Museo Antropológico y de Arte Contemporáneo (MAAC) y una gran rueda panorámica. Es ideal para caminar al atardecer.",
    ],
    address: "Malecón Simón Bolívar, centro de Guayaquil",
    mapsQuery: "Malecón 2000, Guayaquil, Ecuador",
    howToGet: [
      "A pie: está en pleno centro; se recorre fácilmente caminando desde cualquier punto del casco histórico.",
      "Metrovía: las estaciones de la zona centro (Troncal 1) dejan a pocas cuadras.",
      "Taxi o app de transporte: pide como destino “Malecón 2000”.",
    ],
    zone: "Centro",
    duration: "1–2 h",
    categories: ["Paseos", "Historia"],
    point: [-2.19406, -79.87987],
    photo: "/guia/malecon.jpg",
  },
  {
    slug: "las-penas-cerro-santa-ana",
    name: "Las Peñas y el Cerro Santa Ana",
    tagline: "El barrio más antiguo y su mirador",
    summary:
      "Recorre la calle Numa Pompilio Llona entre casas de colores y sube los 444 escalones hasta el faro.",
    paragraphs: [
      "Las Peñas es el barrio más antiguo de Guayaquil, declarado Patrimonio Cultural. Sus casas de colores, galerías de arte y calles empedradas conservan el espíritu de la ciudad de inicios del siglo XX.",
      "Desde aquí parten los 444 escalones del Cerro Santa Ana, jalonados de cafés y tiendas, que llevan hasta un faro y una capilla con una vista panorámica del río Guayas y la ciudad. Es uno de los miradores más bonitos de Guayaquil.",
    ],
    address: "Barrio Las Peñas, extremo norte del Malecón 2000",
    mapsQuery: "Cerro Santa Ana, Las Peñas, Guayaquil, Ecuador",
    howToGet: [
      "A pie: se llega caminando desde el extremo norte del Malecón 2000.",
      "Taxi o app: indica “Las Peñas” o “Cerro Santa Ana”.",
      "Lleva calzado cómodo: el ascenso es por escalones.",
    ],
    zone: "Las Peñas",
    duration: "1–2 h",
    categories: ["Historia", "Paseos"],
    point: [-2.18367, -79.87576],
    photo: "/block2.jpg",
  },
  {
    slug: "parque-seminario-iguanas",
    name: "Parque de las Iguanas",
    tagline: "El Parque Seminario, frente a la Catedral",
    summary:
      "Busca iguanas entre las ramas del Parque Seminario y cruza la calle para ver la Catedral Metropolitana.",
    paragraphs: [
      "El Parque Seminario —conocido popularmente como el Parque de las Iguanas— es famoso por las decenas de iguanas que habitan libremente entre sus árboles y senderos, ante la mirada curiosa de los visitantes.",
      "En el centro del parque está la estatua ecuestre de Simón Bolívar y, justo enfrente, la imponente Catedral Metropolitana de estilo neogótico. Es una parada obligada y gratuita en el casco histórico.",
    ],
    address:
      "Entre las calles Chile, Clemente Ballén, Chimborazo y 10 de Agosto",
    mapsQuery: "Parque Seminario, Guayaquil, Ecuador",
    howToGet: [
      "A pie: en el centro, frente a la Catedral Metropolitana.",
      "Metrovía: estaciones de la Troncal 1 por el centro.",
      "Taxi o app: pide “Parque de las Iguanas” o “Parque Seminario”.",
    ],
    zone: "Centro",
    duration: "30 min",
    categories: ["Naturaleza", "Historia"],
    point: [-2.19469, -79.88319],
    photo: "/guia/iguanas.jpg",
  },
  {
    slug: "puerto-santa-ana",
    name: "Puerto Santa Ana",
    tagline: "El paseo moderno junto al río",
    summary:
      "Toma un café frente al río, visita el museo de Julio Jaramillo o pasea por las plazas al pie del cerro.",
    paragraphs: [
      "Puerto Santa Ana es la extensión moderna del malecón: un paseo peatonal junto al río Guayas, al pie del cerro Santa Ana, rodeado de edificios residenciales, plazas, cafés y restaurantes. Es una de las zonas más fotogénicas de la ciudad, especialmente al atardecer.",
      "En su recorrido encontrarás espacios culturales como el museo dedicado a la música popular guayaquileña y a Julio Jaramillo, además de vistas privilegiadas del río. Conecta directamente con Las Peñas, así que es fácil combinar ambos en una sola caminata.",
    ],
    address: "Junto al río Guayas, al norte de Las Peñas",
    mapsQuery: "Puerto Santa Ana, Guayaquil, Ecuador",
    howToGet: [
      "A pie: continúa desde el extremo norte del Malecón 2000, pasando Las Peñas.",
      "Taxi o app: pide “Puerto Santa Ana”.",
      "Ideal combinarlo con Las Peñas y el Cerro Santa Ana en un mismo paseo.",
    ],
    zone: "Puerto Santa Ana",
    duration: "1 h",
    categories: ["Paseos", "Gastronomía"],
    point: [-2.1805, -79.87433],
    photo: "/block3.webp",
  },
  {
    slug: "calle-panama",
    name: "Calle Panamá",
    tagline: "Cafés, restaurantes y la historia del cacao",
    summary:
      "Haz una pausa para almorzar, prueba un chocolate ecuatoriano y visita el Museo Nacional del Cacao.",
    paragraphs: [
      "La calle Panamá corre paralela al Malecón Simón Bolívar. Entre sus portales encontrarás cafeterías y restaurantes donde sentarte a almorzar antes de seguir hacia Las Peñas.",
      "En la esquina de Panamá e Imbabura, el Museo Nacional del Cacao cuenta la historia de las haciendas y el comercio que unió a Guayaquil con otros puertos. Si vas con tiempo, combina la visita con una parada para probar chocolate ecuatoriano.",
    ],
    address: "Panamá e Imbabura, centro de Guayaquil",
    mapsQuery: "Panamá e Imbabura, Guayaquil, Ecuador",
    howToGet: [
      "Desde el Malecón 2000, toma la calle Imbabura hacia el centro hasta llegar a Panamá.",
      "En taxi o aplicación de transporte, pide como destino el Museo Nacional del Cacao.",
    ],
    zone: "Centro",
    duration: "1–2 h",
    categories: ["Gastronomía", "Historia"],
    point: [-2.18818, -79.87896],
    photo: "/guia/calle-panama.jpg",
    source: {
      label: "Ruta gastronómica de Guayaquil Turismo",
      url: "https://turismo.guayaquil.gob.ec/es/experiencias/gastronomia",
    },
  },
  {
    slug: "parque-historico",
    name: "Parque Histórico de Samborondón",
    tagline: "El Guayaquil de antaño",
    summary:
      "Sigue el sendero de madera entre manglares y descubre cómo eran las casas del antiguo Guayaquil.",
    paragraphs: [
      "El Parque Histórico de Samborondón reúne tres recorridos. En la zona de vida silvestre, una pasarela de madera atraviesa el bosque. Detente a observar las aves entre las ramas antes de continuar hacia el río.",
      "En la zona urbana, los edificios de madera y los portales recrean las calles de Guayaquil de comienzos del siglo XX. La zona de tradiciones cuenta cómo se vivía en las haciendas de la Costa.",
    ],
    address: "Vía a Samborondón, sector Entre Ríos",
    mapsQuery: "Parque Histórico Guayaquil, Ecuador",
    howToGet: [
      "En taxi o auto, busca el Parque Histórico en Entre Ríos, vía a Samborondón.",
      "La entrada es pagada. Consulta la tarifa vigente antes de ir, sobre todo si viajas en grupo.",
    ],
    zone: "Samborondón",
    locality: "Samborondón",
    duration: "2–3 h",
    categories: ["Historia", "Naturaleza"],
    point: [-2.14415, -79.86898],
    photo: "/guia/parque-historico.jpg",
    source: {
      label: "Horarios y tarifas del parque",
      url: "https://epmpsamborondon.gob.ec/",
    },
  },
  {
    slug: "malecon-del-salado-aerovia",
    name: "Malecón del Salado",
    tagline: "Un paseo a orillas del estero",
    summary:
      "Recorre el estero entre puentes y plazas. Al caer la tarde, mira cómo se reflejan las luces en el agua.",
    paragraphs: [
      "El Malecón del Salado es un paseo a orillas del estero Salado, con puentes, restaurantes, fuentes y paseos en bote. Es un punto de encuentro más tranquilo y local que el Malecón 2000.",
      "Para ver la ciudad desde el aire, puedes combinar el paseo con un viaje en la Aerovía. El teleférico cruza el río Guayas hacia Durán y sale del sector del Parque Centenario, en el centro. Planifica el traslado entre el malecón y la estación.",
    ],
    address: "Estero Salado, oeste del centro de Guayaquil",
    mapsQuery: "Malecón del Salado, Guayaquil, Ecuador",
    howToGet: [
      "Pide como destino el Malecón del Salado, al final de la avenida 9 de Octubre.",
      "También puedes llegar caminando desde la zona de la Universidad de Guayaquil.",
    ],
    zone: "Estero Salado",
    duration: "1 h",
    categories: ["Paseos"],
    point: [-2.18711, -79.89817],
    photo: "/guia/salado.jpg",
  },
  {
    slug: "isla-santay",
    name: "Isla Santay",
    tagline: "Naturaleza frente a la ciudad",
    summary:
      "Observa aves y manglares junto a la ecoaldea. Confirma el acceso en lancha antes de salir.",
    paragraphs: [
      "Entre Guayaquil y Durán, el humedal de Santay reúne manglares, bosque seco y espacios donde anidan aves. Lleva binoculares si te interesa observarlas desde el muelle y los senderos habilitados.",
      "En octubre de 2026, el sitio Isla Santay informó que el acceso terrestre seguía cerrado a los turistas. Confirma los trayectos disponibles con la cooperativa Palmeras de Santay antes de organizar el paseo.",
    ],
    address: "Muelle de la isla Santay, río Guayas, frente a Guayaquil",
    mapsQuery: "Muelle Isla Santay, Durán, Ecuador",
    howToGet: [
      "Coordina el cruce en lancha con Palmeras de Santay. Pregunta por el punto de embarque en Guayaquil y acuerda también la hora de regreso.",
      "Verifica qué senderos están habilitados y lleva tu documento de identidad para el registro.",
    ],
    zone: "Río Guayas",
    locality: "Durán",
    duration: "Medio día",
    categories: ["Naturaleza"],
    point: [-2.22798, -79.87132],
    photo: "/guia/santay.jpg",
    source: {
      label: "Reporte sobre el acceso terrestre a Santay",
      url: "https://www.islasantay.info/2026/10/la-infraestructura-tambien-es-politica.html",
    },
  },
  {
    slug: "cementerio-patrimonial",
    name: "Cementerio Patrimonial",
    tagline: "La Ciudad Blanca",
    summary:
      "Descubre la historia de la Ciudad Blanca entre esculturas de mármol y la tumba de Julio Jaramillo.",
    paragraphs: [
      "El Cementerio General de Guayaquil, conocido como el Cementerio Patrimonial o la “Ciudad Blanca”, es considerado uno de los más hermosos de Sudamérica. Sus avenidas reúnen mausoleos y esculturas de mármol de estilo neoclásico que cuentan la historia de la ciudad y del país.",
      "Aquí descansan expresidentes y personajes ilustres, además de Julio Jaramillo, el “Ruiseñor de América”, cuya tumba sigue recibiendo visitantes. La mejor forma de conocerlo es en una visita guiada o ruta patrimonial, que suelen organizarse los fines de semana.",
    ],
    address:
      "Av. Pedro Menéndez Gilbert y Julián Coronel, junto al cerro del Carmen",
    mapsQuery: "Cementerio General de Guayaquil, Ecuador",
    howToGet: [
      "Taxi o app: pide “Cementerio Patrimonial” o “Cementerio General”.",
      "Se recomienda ir en horario diurno y, de preferencia, en visita guiada.",
      "Está cerca del centro, junto al cerro del Carmen.",
    ],
    zone: "Cerro del Carmen",
    duration: "1–2 h",
    categories: ["Historia"],
    point: [-2.18115, -79.88444],
    photo: "/guia/cementerio.jpg",
  },
  {
    slug: "jardin-botanico",
    name: "Jardín Botánico de Guayaquil",
    tagline: "Orquídeas y mariposas sobre la ciudad",
    summary:
      "Pasea entre orquídeas, árboles frutales y mariposas en las lomas del norte de la ciudad.",
    paragraphs: [
      "El Jardín Botánico de Guayaquil, ubicado en una colina del norte de la ciudad, reúne cientos de especies de plantas nativas y exóticas, con su colección de orquídeas como gran protagonista. Sus senderos incluyen un mariposario y zonas donde se observan aves e iguanas.",
      "Por su ubicación elevada ofrece, además, vistas panorámicas de la ciudad. Es un plan tranquilo de media mañana, ideal para amantes de la naturaleza y la fotografía.",
    ],
    address: "Urbanización Las Orquídeas, norte de Guayaquil",
    mapsQuery: "Jardín Botánico de Guayaquil, Ecuador",
    howToGet: [
      "Taxi o app: a unos 20–30 min del centro, según el tráfico.",
      "Auto propio: hay parqueo en el lugar.",
      "Lleva repelente y agua; el recorrido es al aire libre.",
    ],
    zone: "Las Orquídeas",
    duration: "1–2 h",
    categories: ["Naturaleza"],
    point: [-2.08, -79.90936],
    photo: "/guia/orquidea.jpg",
    source: {
      label: "Horarios y contacto del Jardín Botánico",
      url: "https://www.orquideasecuador.org.ec/jard%C3%ADnbot%C3%A1nico",
    },
  },
  {
    slug: "cerro-blanco",
    name: "Bosque Protector Cerro Blanco",
    tagline: "Bosque seco a minutos de la ciudad",
    summary:
      "Reserva una caminata guiada para observar aves y conocer el bosque seco tropical de la Costa.",
    paragraphs: [
      "El Bosque Protector Cerro Blanco es una reserva de bosque seco tropical a pocos kilómetros de la ciudad, por la vía a la Costa. Protege una gran diversidad de flora y fauna, incluido el papagayo de Guayaquil (guacamayo verde mayor), emblema de la ciudad y especie en peligro.",
      "Cuenta con senderos de distintos niveles que se recorren con guías locales, ideales para el avistamiento de aves y para desconectarse de la ciudad por unas horas. Conviene ir temprano en la mañana y consultar disponibilidad antes de la visita.",
    ],
    address: "Km 16 de la vía a la Costa, Guayaquil",
    mapsQuery: "Bosque Protector Cerro Blanco, Guayaquil, Ecuador",
    howToGet: [
      "Auto propio o taxi/app: por la vía a la Costa, a unos 20–30 min del centro.",
      "Reserva con al menos dos días de anticipación. Consulta qué sendero se adapta a tu grupo.",
      "Lleva zapatos de trekking, agua, gorra y repelente.",
    ],
    zone: "Vía a la Costa",
    duration: "Medio día",
    categories: ["Naturaleza"],
    point: [-2.18542, -80.01776],
    photo: "/guia/cerro-blanco.jpg",
    source: {
      label: "Reservas y horarios de Cerro Blanco",
      url: "https://bosquecerroblanco.org/?page_id=899",
    },
  },
  {
    slug: "urdesa",
    name: "Urdesa",
    tagline: "El barrio gastronómico clásico",
    summary:
      "Elige un cangrejal para compartir en grupo o busca una heladería en la avenida Víctor Emilio Estrada.",
    paragraphs: [
      "Urdesa es uno de los barrios residenciales tradicionales de Guayaquil y, para muchos, su zona gastronómica por excelencia. Su eje es la avenida Víctor Emilio Estrada, repleta de restaurantes, cafés, heladerías y tiendas que se animan especialmente por las noches.",
      "Aquí están varios de los cangrejales más conocidos de la ciudad, donde se vive uno de los rituales guayacos por excelencia: la cangrejada. Es el lugar para cenar después de un día de turismo por el centro.",
    ],
    address: "Av. Víctor Emilio Estrada, Urdesa, al noroeste del centro",
    mapsQuery: "Av. Víctor Emilio Estrada, Urdesa, Guayaquil, Ecuador",
    howToGet: [
      "Taxi o app: a unos 10–15 min del centro; pide “Urdesa, Víctor Emilio Estrada”.",
      "La avenida principal se recorre bien a pie una vez ahí.",
      "Reserva en los cangrejales más populares los fines de semana.",
    ],
    zone: "Urdesa Central",
    duration: "1–2 h",
    categories: ["Gastronomía"],
    point: [-2.16913, -79.91005],
    photo: "/guia/cangrejada.jpg",
  },
];

export function getPlace(slug: string): Place | undefined {
  return places.find((p) => p.slug === slug);
}
