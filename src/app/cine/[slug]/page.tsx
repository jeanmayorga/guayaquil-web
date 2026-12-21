import { premieres } from "@/lib/city/premiere-data";
import { releaseDate } from "@/lib/city/premieres";
import { PremiereDetails } from "../Premiere";
import { writer } from "@/scripts/writer";
import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import { cinema } from "@/lib/city/data";
import { movieKey, movieName } from "@/lib/city/movie-identity";
import { movieRoutes } from "@/lib/public-routes";
import { withQuery, type Query } from "@/lib/urls";
import { Cartelera } from "../Cartelera";
import { cinemaPage, inScope } from "@/lib/city/cinema-venues";
import { cinemaMeta, filmMeta } from "../metadata";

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
  const release = (await premieres()).find((f) => f.path === path);
  if (release) return { path, shows, rows, title: release.name, release };
  const { data: title, error } = await writer.rpc("past_movie_title", {
    address: path,
  });
  if (error && error.code !== "PGRST202") throw error;
  if (!title) notFound();
  const key = movieKey(String(title));
  const active = shows.find(
    (s) =>
      movieKey(s.title) === key ||
      (s.sourceTitle && movieKey(s.sourceTitle) === key),
  );
  const canonical =
    active?.publicPath ?? (await movieRoutes([String(title)]))[String(title)];
  return { path: canonical || path, shows, rows, title: String(title) };
});
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const scope = cinemaPage(slug);
  if (scope)
    return cinemaMeta(
      scope.path,
      scope.name + " | Cartelera y horarios de hoy en Guayaquil",
      "Revisa las películas de hoy en " +
        scope.name +
        ", Guayaquil. Compara horarios, idiomas y formatos. " +
        (scope.venue
          ? "Encuentra el mapa, entradas y dónde comer cerca."
          : "Elige tu complejo y consulta entradas."),
    );
  const { path, rows, title, release } = await resolve(slug);
  if (release)
    return cinemaMeta(
      path,
      title + " | Estreno en Ecuador y preventa en Guayaquil",
      "Consulta el estreno de " +
        title +
        " en Ecuador el " +
        releaseDate(release.opening) +
        ". " +
        (release.shows.length
          ? "Ver horarios en preventa en Guayaquil."
          : "Recibe un aviso cuando haya funciones."),
      release.poster,
    );
  return filmMeta(path, title, rows);
}
export default async function Movie({ params, searchParams }: Props) {
  const { slug } = await params;
  const page = cinemaPage(slug);
  if (page) {
    const [all, query] = await Promise.all([cinema(), searchParams]);
    return (
      <Cartelera
        scope={page}
        shows={all.filter((s) => inScope(page, s.cinema))}
        filters={{
          ...query,
          pelicula: undefined,
          cadena: page.brand.toLowerCase(),
          sala: page.venue ?? query.sala,
          vista: undefined,
        }}
      />
    );
  }
  const [{ path, shows, rows, title, release }, filters] = await Promise.all([
    resolve(slug),
    searchParams,
  ]);
  if (path !== "/cine/" + slug)
    permanentRedirect(withQuery(path, filters, "pelicula"));
  if (release) return <PremiereDetails film={release} />;
  if (!rows.length)
    return (
      <section className="wrap py-8">
        <h1 className="page-title">{movieName(title)}</h1>
        <p className="my-4">
          Hoy no tenemos funciones confirmadas en Guayaquil.
        </p>
        <Link className="pill" href="/cine">
          Ver películas de hoy
        </Link>
      </section>
    );
  return <Cartelera shows={shows} filters={{ ...filters, pelicula: title }} />;
}
