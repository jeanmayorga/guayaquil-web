import { slugify } from "@/lib/utils";
import { cinemaName, fullCinema } from "./cinema-links";
import { cinemaPoints } from "./locations";

type Place = {
  area: string;
  street: string;
  mall?: string;
  city?: string;
  aliases?: string;
};

// La clave es la de la cartelera. Los nombres de los centros comerciales
// y los sectores también sirven para buscar sin conocer la cadena.
const places: Record<string, Place> = {
  "Mall Del Sol": {
    area: "Norte",
    street: "Av. Juan Tanca Marengo",
    aliases: "Joaquín Orrantia aeropuerto",
  },
  "Mall Del Sur": { area: "Sur", street: "Av. 25 de Julio y Ernesto Albán" },
  "San Marino": {
    area: "Kennedy",
    street: "Av. Francisco de Orellana",
    aliases: "Norte San Marino Shopping",
  },
  "Mall Del Rio Gye": {
    area: "Alborada",
    street: "Av. Francisco de Orellana",
    aliases: "Norte",
  },
  "City Mall": {
    area: "Norte",
    street: "Benjamín Carrión y Felipe Pezo",
    aliases: "Alborada",
  },
  "Mall Del Norte": {
    area: "Los Vergeles",
    street: "Av. Francisco de Orellana",
    aliases: "Norte",
  },
  "Village Plaza": {
    area: "La Puntilla",
    street: "Vía a Samborondón, km 1,5",
    city: "Samborondón",
  },
  "Supercines Ceibos": {
    mall: "Riocentro Los Ceibos",
    area: "Vía a la Costa",
    street: "Av. del Bombero, km 6",
  },
  "Supercines El Dorado": {
    mall: "Riocentro El Dorado",
    area: "Daule",
    street: "Vía a La Aurora, km 10",
    city: "Daule",
  },
  "Supercines Entre Ríos": {
    mall: "Riocentro Entre Ríos",
    area: "La Puntilla",
    street: "Vía a Samborondón, km 1,5",
    city: "Samborondón",
  },
  "Supercines Norte": {
    mall: "Riocentro Norte",
    area: "El Cóndor",
    street: "Av. Francisco de Orellana",
    aliases: "Rodolfo Baquerizo Alborada",
  },
  "Supercines Orellana": {
    area: "Norte",
    street: "Av. Francisco de Orellana",
    aliases: "Kennedy",
  },
  "Supercines Sur": {
    mall: "Riocentro Sur",
    area: "Sur",
    street: "Av. 25 de Julio",
  },
  "Supercines 9 de Octubre": {
    area: "Centro",
    street: "García Avilés y 9 de Octubre",
  },
};

export function cinemaPlace(venue: string) {
  const place = places[venue];
  const name = place?.mall ?? cinemaName(venue).replace(/^Supercines /, "");
  const city = place?.city ?? "Guayaquil";
  const destination = [fullCinema(venue), city, "Ecuador"].join(", ");
  return {
    name,
    area: place?.area ?? city,
    street: place?.street,
    directions:
      "https://www.google.com/maps/dir/?api=1&destination=" +
      encodeURIComponent(destination),
  };
}

const index = new Map(
  Object.keys(cinemaPoints).map((venue) => {
    const { name, area, street } = cinemaPlace(venue);
    const normalized = slugify(
      [
        fullCinema(venue),
        name,
        area,
        street,
        places[venue]?.city ?? "Guayaquil",
        places[venue]?.aliases,
      ].join(" "),
    );
    return [venue, normalized.replaceAll("-", "")];
  }),
);

export function matchesCinema(venue: string, terms: string[]) {
  const haystack =
    index.get(venue) ?? slugify(fullCinema(venue)).replaceAll("-", "");
  return terms.every((term) => haystack.includes(term));
}
