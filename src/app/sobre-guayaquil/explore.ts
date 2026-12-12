import { slugify } from "@/lib/utils";
import type { Category, Place } from "./places";

export const categories = {
  paseos: "Paseos",
  historia: "Historia",
  naturaleza: "Naturaleza",
  gastronomia: "Gastronomía",
} as const satisfies Record<string, Category>;

// Solo los datos de la tarjeta y del mapa llegan al navegador.
export function placeCard({
  slug,
  name,
  summary,
  photo,
  categories,
  zone,
  duration,
  point,
  mapsQuery,
  tagline,
}: Place) {
  return {
    slug,
    name,
    summary,
    photo,
    categories,
    zone,
    duration,
    point,
    keywords:
      "-" +
      slugify(
        [name, slug, zone, summary, mapsQuery, tagline, ...categories].join(
          " ",
        ),
      ),
  };
}
export type PlaceCard = ReturnType<typeof placeCard>;

export function filterPlaces(
  cards: PlaceCard[],
  category: keyof typeof categories | "",
  query: string,
) {
  const words = slugify(query).split("-");
  return cards.filter(
    (card) =>
      (!category || card.categories.includes(categories[category])) &&
      words.every((word) => card.keywords.includes("-" + word)),
  );
}
