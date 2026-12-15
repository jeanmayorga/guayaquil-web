import { cache } from "react";
import { unstable_cache } from "next/cache";
import { writer } from "@/scripts/writer";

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
  const { data, error } = await writer.rpc("public_directory_routes");
  if (error) {
    if (error.code === "PGRST202") return []; // versión anterior
    throw error;
  }
  return data;
});

export const movieRoutes = unstable_cache(
  async (titles: string[]): Promise<Record<string, string>> => {
    if (!titles.length) return {};
    const { data, error } = await writer.rpc("movie_routes", { titles });
    if (error) {
      console.warn("Cartelera con enlaces clásicos", error.code);
      return {};
    }
    return data;
  },
  ["movie-routes-v1"],
  { revalidate: 86400 },
);
