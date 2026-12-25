import { FollowFilm } from "../Favorites";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { premieres } from "@/lib/city/premiere-data";
import { releaseDate } from "@/lib/city/premieres";
import { cinemaMeta } from "../metadata";
import { Schema, cinemaGraph } from "../Schema";
import { Poster } from "../Poster";

// Supercines puede no responder en el entorno de compilación. Las consultas
// de cada complejo ya se guardan en caché por fecha en premiere-data.
export const dynamic = "force-dynamic";
export const metadata = cinemaMeta(
  "/cine/estrenos",
  "Estrenos de cine en Guayaquil | Fechas y preventas",
  "Descubre qué películas llegan a Guayaquil, mira los tráilers y guarda tus favoritas para recibir avisos de preventa y estreno.",
);
export default async function Estrenos() {
  const films = await premieres();
  return (
    <div className="wrap py-5">
      <Schema
        graph={cinemaGraph("/cine/estrenos", "Próximos estrenos", films)}
      />
      <Link href="/cine" className="link-more text-sm">
        <ArrowLeft size={16} />
        Cartelera de hoy
      </Link>
      <h1 className="page-title mt-4">Próximos estrenos en Ecuador</h1>
      <p className="my-3 text-sm">
        Fechas anunciadas por{" "}
        <a
          className="link-more"
          href="https://www.supercines.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Supercines ↗
        </a>{" "}
        para sus cines de Guayaquil. Guarda una película y activa los avisos de
        preventa y estreno en Mis planes.
      </p>
      {!films.length && (
        <p className="paper p-5">
          No hay estrenos confirmados para mostrar en este momento.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {films.map((film, i) => (
          <article
            key={film.path}
            className="paper grid gap-3 p-3 hover:border-[var(--sea)]"
          >
            <Link
              href={film.path}
              prefetch={false}
              data-action="cine_open"
              data-title={film.name}
              className="grid grid-cols-[24%_minmax(0,1fr)] items-center gap-4"
            >
              <Poster
                title={film.name}
                srcOverride={film.poster}
                priority={i === 0}
              />
              <div>
                <time dateTime={film.opening} className="sea text-sm font-bold">
                  {releaseDate(film.opening)}
                </time>
                <h2 className="my-1 text-xl font-extrabold leading-tight">
                  {film.name}
                </h2>
                <p className="text-sm text-muted-foreground">{film.genre}</p>
                <span className="link-more mt-2 text-sm">
                  {film.shows.length ? "Ver preventa" : "Ver estreno"}
                  <ArrowRight size={16} />
                </span>
              </div>
            </Link>
            <FollowFilm name={film.name} path={film.path} compact />
          </article>
        ))}
      </div>
    </div>
  );
}
