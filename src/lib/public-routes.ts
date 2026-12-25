import { publicName } from "./urls";
import { movieKey } from "./city/movie-identity";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { publicPreview, writer } from "@/scripts/writer";

type Route = {
  related?: { title: string; path: string }[] | null;
  kind: "business" | "service" | "board";
  key: string;
  path: string;
  handle?: string | null;
};

// Datos de navegación exclusivamente. Cada página vuelve a comprobar que el
// recurso siga publicado en el catálogo correspondiente.
export const publicRoutes = cache(async (): Promise<Route[]> => {
  if (publicPreview) return [];
  const { data, error } = await writer.rpc("public_directory_routes");
  if (error) {
    if (error.code === "PGRST202") return []; // versión anterior
    throw error;
  }
  return data;
});

const reserveMovies = unstable_cache(
  async (titles: string[]): Promise<Record<string, string>> => {
    if (!titles.length) return {};
    // Las vistas previas sin token no pueden reservar rutas en la base de producción.
    if (publicPreview) {
      const groups = Map.groupBy(titles, publicName);
      return Object.fromEntries(
        [...groups].flatMap(([slug, names]) =>
          slug && names.length === 1 ? [[names[0], "/cine/" + slug]] : [],
        ),
      );
    }
    const { data, error } = await writer.rpc("movie_routes", { titles });
    if (error) {
      console.warn("Cartelera con enlaces clásicos", error.code);
      return {};
    }
    return data;
  },
  ["movie-routes-v2"],
  { revalidate: 86400 },
);

export async function movieRoutes(titles: string[]) {
  const keys = [...new Set(titles.map(movieKey))].sort();
  const paths = await reserveMovies(keys);
  return Object.fromEntries(
    titles.flatMap((t) =>
      Object.hasOwn(paths, movieKey(t)) ? [[t, paths[movieKey(t)]]] : [],
    ),
  ) as Record<string, string>;
}
