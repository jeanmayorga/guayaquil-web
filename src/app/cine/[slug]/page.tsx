import { writer } from "@/scripts/writer";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import { cinema } from "@/lib/city/data";
import { movieKey, movieName } from "@/lib/city/movie-identity";
import { movieRoutes } from "@/lib/public-routes";
import { withQuery, type Query } from "@/lib/urls";
import { Cartelera } from "../Cartelera";
import { filmMeta } from "../metadata";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Query>;
};
const resolve = cache(async (slug: string) => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 100) notFound();
  const path = "/cine/" + slug;
  const shows = await cinema();
  const rows = shows.filter((s) => s.publicPath === path);
  if (rows.length) return { path, shows, rows, title: rows[0].title };
  const { data: title, error } = await writer.rpc("past_movie_title", {
    address: path,
  });
  if (error && error.code !== "PGRST202") throw error;
  if (!title) notFound();
  const active = shows.find(
    (s) => movieKey(s.title) === movieKey(String(title)),
  );
  const canonical =
    active?.publicPath ?? (await movieRoutes([String(title)]))[String(title)];
  return { path: canonical || path, shows, rows, title: String(title) };
});
export async function generateMetadata({ params }: Props) {
  const { path, rows, title } = await resolve((await params).slug);
  return filmMeta(path, title, rows);
}
export default async function Movie({ params, searchParams }: Props) {
  const { slug } = await params;
  const [{ path, shows, rows, title }, filters] = await Promise.all([
    resolve(slug),
    searchParams,
  ]);
  if (path !== "/cine/" + slug)
    permanentRedirect(withQuery(path, filters, "pelicula"));
  if (!rows.length)
    return (
      <main className="wrap py-8">
        <h1 className="page-title">{movieName(title)}</h1>
        <p className="my-4">
          Hoy no tenemos funciones confirmadas en Guayaquil.
        </p>
        <Link className="pill" href="/cine">
          Ver películas de hoy
        </Link>
      </main>
    );
  return <Cartelera shows={shows} filters={{ ...filters, pelicula: title }} />;
}
