import { writer } from "@/scripts/writer";
import { cache } from "react";
import { notFound } from "next/navigation";
import { cinema } from "@/lib/city/data";
import type { Query } from "@/lib/urls";
import { Cartelera } from "../Cartelera";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Query>;
};
const resolve = cache(async (slug: string) => {
  const path = "/cine/" + slug;
  const shows = await cinema();
  const film = shows.find((s) => s.publicPath === path);
  if (film) return { path, shows, film };
  // El título puede salir de la cartelera después de imprimirse un enlace.
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) notFound();
  const { data: title, error } = await writer.rpc("past_movie_title", {
    address: path,
  });
  if (error && error.code !== "PGRST202") throw error;
  if (!title) notFound();
  return { path, shows, film: { title: String(title), synopsis: undefined } };
});
export async function generateMetadata({ params }: Props) {
  const { film, path } = await resolve((await params).slug);
  const title = film.title + " · Horarios en Guayaquil";
  return {
    title,
    description: film.synopsis,
    alternates: { canonical: path },
    openGraph: { title, url: path },
  };
}
export default async function Movie({ params, searchParams }: Props) {
  const { shows, film } = await resolve((await params).slug);
  return (
    <Cartelera
      shows={shows}
      filters={{ ...(await searchParams), pelicula: film.title }}
    />
  );
}
