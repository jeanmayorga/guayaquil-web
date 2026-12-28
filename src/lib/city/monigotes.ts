import type { Point } from "@/app/events/venues";
export const monigotesPath = "/planes/ruta-monigotes-gigantes-2026";
export const monigotesSources = {
  visita: "https://guayaquil.gob.ec/ruta-monigotes-gigantes-turismo-guayaquil/",
  taller:
    "https://guayaquil.gob.ec/ruta-monigotes-gigantes-tradicion-turismo-suroeste-guayaquil/",
  municipio:
    "https://guayaquil.gob.ec/figuras-cine-television-galeria-arte-popular-suroeste-guayaquil/",
  recorrido:
    "https://www.teleamazonas.com/actualidad/noticias/guayaquil/guayaquil-inaugura-ruta-monigotes-gigantes-19-figuras-suburbio-136565/",
};
export function monigotesStatus(day: string) {
  if (day < "2026-12-21") return "upcoming";
  if (day <= "2027-01-10") return "season";
  if (day <= "2027-01-16") return "verify";
  return "archive";
}

// Fechas locales; se retira el aviso de agenda al llegar al cierre más temprano publicado.
export function showMonigotes(now: string) {
  return monigotesStatus(now.slice(0, 10)) === "season";
}

// Cruces de OpenStreetMap (25/12/2026). Décima = Santa Elena, 15 = Augusto
// Dillon, 16 = Balzar y 20 = Genaro Cucalón. En tramos, usamos el punto medio.
export type Stop = {
  id: string;
  slug: string;
  name: string;
  address: string;
  point: Point;
  aliases?: string;
  photos?: Photo[];
};
export type Photo = {
  src: string;
  thumbnail?: string;
  label: string;
  credit: string;
  source: string;
  workshop?: boolean;
};
const press = "https://guayaquil.gob.ec/wp-content/uploads/2026/12/";
function municipalPhoto(file: string, label: string, workshop = false): Photo {
  return {
    src: press + file,
    thumbnail: press + file.replace(/768x51[12]/, "300x200"),
    label,
    credit: "Alcaldía de Guayaquil",
    source: workshop ? monigotesSources.taller : monigotesSources.municipio,
    workshop,
  };
}
function visitPhoto(file: string, label: string): Photo {
  return {
    ...municipalPhoto(file + "-768x512.jpg", label),
    source: monigotesSources.visita,
  };
}
function openingPhoto(number: number, label: string): Photo {
  return municipalPhoto(
    `RUTA-MONIGOTES-GIGANTES-0${number}-768x512.jpg`,
    label,
  );
}
export const coverPhoto = openingPhoto(1, "Doctor Doom");
export const monigotesStops: Stop[] = [
  {
    id: "encebollado",
    slug: "encebollado-jurassic-world-decima",
    name: "Encebollado Guayaco y Jurassic World",
    address: "Calle Décima y Ayacucho",
    point: [-2.193915, -79.907433],
    aliases: "10 Santa Elena dinosaurios Jurassic Park",
    photos: [
      openingPhoto(2, "Encebollado Guayaco"),
      visitPhoto("3-11", "Encebollado Guayaco · visitantes"),
    ],
  },
  {
    id: "avatar",
    slug: "avatar-ghost-rider-wall-e-alcedo",
    name: "Avatar, Ghost Rider y WALL·E",
    address: "Alcedo y calle 15",
    point: [-2.19165, -79.911138],
    aliases: "Augusto Dillon Walle motorista fantasma",
    photos: [
      openingPhoto(7, "Avatar"),
      visitPhoto("1-12", "Avatar · exhibición"),
      openingPhoto(4, "Ghost Rider"),
    ],
  },
  {
    id: "jorgito",
    slug: "jorgito-el-guayaco-pedro-pablo-gomez",
    name: "Jorgito el Guayaco",
    address: "Pedro Pablo Gómez y calle 16",
    point: [-2.192147, -79.912265],
    aliases: "Balzar",
  },
  {
    id: "toy-story",
    slug: "yoshi-toy-story-cocardo-ayacucho",
    name: "Yoshi, Toy Story 5 y Cocardo",
    address: "Ayacucho y calle 16",
    point: [-2.192821, -79.912467],
    aliases: "Balzar Mario Bros Frutinovela Buzz Lightyear",
    photos: [
      municipalPhoto(
        "ELABORACION-MONIGOTES-GIGANTES-02-768x511.jpg",
        "Toy Story · en el taller",
        true,
      ),
    ],
  },
  {
    id: "street-fighter",
    slug: "street-fighter-tasmania-huancavilca",
    name: "Street Fighter y Tasmania",
    address: "Huancavilca y calle 16",
    point: [-2.193419, -79.912633],
    aliases: "Balzar Taz",
  },
  {
    id: "roblox",
    slug: "roblox-calle-16",
    name: "Roblox",
    address: "Calle 16 entre Capitán Nájera y Medardo Ángel Silva",
    point: [-2.194081, -79.912821],
    aliases: "Balzar",
  },
  {
    id: "coyote",
    slug: "coyote-correcaminos-scary-movie-calle-16",
    name: "El Coyote y el Correcaminos, Scary Movie",
    address: "Capitán Nájera y calle 16",
    point: [-2.19445, -79.912924],
    aliases: "Balzar corre caminos",
  },
  {
    id: "rugrats",
    slug: "carlitos-rugrats-febres-cordero",
    name: "Carlitos (Rugrats)",
    address: "Febres Cordero entre calles 15 y 16",
    point: [-2.195449, -79.91276],
    aliases: "Augusto Dillon Balzar",
    photos: [
      {
        src: "https://www.eluniverso.com/resizer/v2/IG2PW4CPBNBAZAWWLA6KTMZE2Q.jpg?auth=5ae06384e4d045454c78dd87e6583e24ac3a0fc197b350beb377a7a2ef91d070&width=893&height=670&quality=75&smart=true",
        label: "Carlitos (Rugrats) · en el taller",
        credit: "Carlos Barros / El Universo",
        source:
          "https://www.eluniverso.com/comunidad/guayaquil/no-queremos-que-muera-la-tradicion-los-monigotes-gigantes-en-guayaquil-enfrentan-retrasos-por-lluvias-y-falta-de-recursos-nota/",
        workshop: true,
      },
    ],
  },
  {
    id: "doom",
    slug: "doctor-doom-avengers-calle-15",
    name: "Avengers: Doomsday (Doctor Doom)",
    address: "Capitán Nájera y calle 15",
    point: [-2.194683, -79.912043],
    aliases: "Augusto Dillon Vengadores Dr Doom Marvel",
    photos: [coverPhoto, visitPhoto("5-7", "Doctor Doom · exhibición")],
  },
  {
    id: "gollum",
    slug: "american-gothic-orko-gollum-medardo-angel-silva",
    name: "American Gothic, Orko y Gollum",
    address: "Medardo Ángel Silva entre calles 15 y 16",
    point: [-2.193835, -79.912267],
    aliases: "Augusto Dillon Balzar señor anillos masters of the universe",
    photos: [
      {
        src: "https://imagenes.primicias.ec/files/webp_original/uploads/2026/12/14/6b20933972142.jpeg",
        label: "American Gothic · en el taller",
        credit: "PRIMICIAS",
        source:
          "https://www.primicias.ec/sociedad/monigotes-artesanos-lluvias-elnino-ventas-anos-viejos-guayaquil-139454/",
        workshop: true,
      },
    ],
  },
  {
    id: "koopa",
    slug: "castillo-koopa-calle-20",
    name: "Castillo Koopa",
    address: "Capitán Nájera y calle 20",
    point: [-2.193653, -79.916025],
    aliases: "Genaro Cucalón Mario Bros Bowser",
  },
];

export function stopPath(stop: Stop) {
  return monigotesPath + "/" + stop.slug;
}

export const independent = {
  id: "futurama",
  name: "Futurama",
  address: "Calle 18 y Francisco Segura",
  aliases: "Bender Leela Zoidberg Mordelón",
};
export function monigotesMapUrl(address: string) {
  return (
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(address + ", Guayaquil, Ecuador")
  );
}
export function directions(stop: Stop) {
  return (
    "https://www.google.com/maps/dir/?api=1&destination=" +
    stop.point.join(",") +
    "&travelmode=walking"
  );
}
export function stopUrl(id: string) {
  return (
    monigotesPath +
    (id === independent.id ? "#futurama" : "?parada=" + encodeURIComponent(id))
  );
}

const ignore = new Set(
  "el la en de del las los a al y un una donde ver queda esta estan hay quiero encontrar calle calles ruta monigote monigotes gigante gigantes guayaquil 2026 cerca mi por mapa fotos como llegar direccion ubicacion ano anos viejo viejos suburbio suroeste".split(
    " ",
  ),
);
function words(value: string) {
  return (
    value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .match(/[a-z0-9]+/g) ?? []
  );
}
export function findStops(query: string) {
  const terms = words(query).filter((word) => !ignore.has(word));
  const matches = (s: Pick<Stop, "name" | "address" | "aliases">) => {
    const tokens = words([s.name, s.address, s.aliases].join(" "));
    return terms.every((term) =>
      tokens.some((token) =>
        /^\d+$/.test(term) ? token === term : token.startsWith(term),
      ),
    );
  };
  return {
    stops: monigotesStops.filter(matches),
    extra: terms.length > 0 && matches(independent),
  };
}

// Resultado destacado del buscador general. Evitar sugerencias para consultas
// vacías o palabras de relleno como "el", "calle" o "de".
export function isRouteQuery(query: string) {
  return /\b(monigotes?|anos? viejos?)\b/.test(words(query).join(" "));
}

export function routeResult(query: string) {
  const tokens = words(query);
  const explicit =
    tokens.some((t) => t.startsWith("monigo")) ||
    /\banos? viejos?\b/.test(tokens.join(" "));
  if (
    !explicit &&
    !tokens.some((t) => !ignore.has(t) && (t.length >= 3 || /^\d{2}$/.test(t)))
  )
    return;
  const { stops, extra } = findStops(query);
  const match = extra ? independent : stops.length === 1 ? stops[0] : undefined;
  if (match) return { ...match, href: stopUrl(match.id) };
  if (!explicit && !stops.length) return;
  const filter = stops.length > 0 && stops.length < monigotesStops.length;
  return {
    id: "",
    name: "Ruta de los Monigotes Gigantes",
    address: filter
      ? "Ver " + stops.length + " paradas en el mapa"
      : "Ver mapa y fotos · 11 paradas",
    href: monigotesPath + (filter ? "?q=" + encodeURIComponent(query) : ""),
  };
}
