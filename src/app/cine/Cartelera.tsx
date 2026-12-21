import { Related, FollowFilm, FavoriteVenues } from "./Favorites";
import Link from "next/link";
import { ArrowLeft, Play } from "lucide-react";
import { type Query } from "@/lib/urls";
import { formatName, movieUrl, showKey, type Showing } from "@/lib/city/cinema";
import { bookingUrl, vipBookingUrl } from "@/lib/city/cinema-links";
import { getFilters, priceFor, type Film } from "@/lib/city/cinema-search";
import { movieLabel } from "@/lib/city/movie-identity";
import { localNow } from "../events/calendar";
import { Compare } from "./Compare";
import { Listing } from "./Listing";
import { FilmPicker } from "./FilmPicker";
import { cinemaGraph, Schema } from "./Schema";
import { posterUrl } from "@/lib/city/cinema-links";
import { findFilms } from "@/lib/city/cinema-search";
import { Poster } from "./Poster";
import { Venues, VenueDetails } from "./Venues";
import { type CinemaPage, chainPath } from "@/lib/city/cinema-venues";
const genres: Record<string, string> = {
  ANIMADA: "Animación",
  Animacion: "Animación",
  ACCION: "Acción",
  Accion: "Acción",
  "Ciencia Fi": "Ciencia ficción",
  HEROE: "Superhéroes",
};
function details({ genre, minutes, age }: Showing) {
  const rating =
    age == null
      ? ""
      : age === 0
        ? "Todo público"
        : age < 0
          ? "Menores de " + -age + " con supervisión"
          : age + "+";
  const duration = minutes
    ? [
        minutes >= 60 ? Math.floor(minutes / 60) + " h" : "",
        minutes % 60 ? (minutes % 60) + " min" : "",
      ]
        .filter(Boolean)
        .join(" ")
    : "";
  return [
    genre && (genres[genre] || genre[0] + genre.slice(1).toLowerCase()),
    duration,
    rating,
  ]
    .filter(Boolean)
    .join(" · ");
}
function session(s: Showing) {
  return {
    cinema: s.cinema,
    time: s.time,
    format: formatName(s),
    cents: priceFor(s),
  };
}
function card(rows: Showing[]): Film {
  const first = rows[0];
  return {
    title: first.title,
    label: movieLabel(rows),
    alias: rows.find((s) => s.sourceTitle)?.sourceTitle,
    info: details(first),
    poster: first.poster,
    filmId: first.filmId,
    href: movieUrl(first),
    times: rows.map(session),
  };
}
export function Cartelera({
  shows,
  filters,
  scope,
}: {
  scope?: CinemaPage;
  shows: Showing[];
  filters: Query;
}) {
  const now = localNow();
  const date = new Intl.DateTimeFormat("es-EC", {
    timeZone: "America/Guayaquil",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(now + "-05:00"));
  const initial = getFilters(filters);
  const groups = Map.groupBy(shows, (s) => s.title);
  const rows =
    groups.get(typeof filters.pelicula === "string" ? filters.pelicula : "") ??
    (initial.timeline
      ? [...groups.values()].sort((a, b) => b.length - a.length)[0]
      : undefined);
  const film = rows?.[0];
  const label = rows ? movieLabel(rows) : "";
  const films = rows ? [] : [...groups.values()].map(card);
  const suggestions = [...groups.values()].flatMap((g) =>
    g[0].publicPath && g.some((s) => s.time >= now)
      ? [
          {
            path: g[0].publicPath,
            name: movieLabel(g),
            genre: g[0].genre,
            venues: [...new Set(g.map((s) => s.cinema))],
          },
        ]
      : [],
  );
  const synopsis = rows?.find((s) => s.synopsis)?.synopsis;
  const trailer = rows?.find((s) => s.trailerId)?.trailerId;
  return (
    <div className="wrap pb-6 pt-2 sm:pt-5">
      {film?.publicPath ? (
        <Schema
          graph={cinemaGraph(film.publicPath, label, [], {
            name: label,
            path: film.publicPath,
            poster: film.poster ?? posterUrl(film.filmId),
            synopsis,
            minutes: film.minutes,
            genre: film.genre && (genres[film.genre] || film.genre),
          })}
        />
      ) : (
        !rows && (
          <Schema
            graph={cinemaGraph(
              scope?.path ?? "/cine",
              scope?.name ?? "Cine en Guayaquil",
              findFilms(films, initial, now).flatMap((f) =>
                f.href.startsWith("/cine/")
                  ? [{ name: f.label, path: f.href }]
                  : [],
              ),
              undefined,
              scope,
            )}
          />
        )
      )}
      {rows && film ? (
        <div className="grid min-w-0 gap-3">
          <Link href="/cine" className="link-more w-fit text-sm">
            <ArrowLeft size={16} />
            Cartelera de hoy
          </Link>
          <section className="flex items-center gap-3 rounded-2xl bg-[#0b3441] p-3 text-white sm:gap-5 sm:p-5">
            <div className="w-14 shrink-0 sm:w-20">
              <Poster
                srcOverride={film.poster}
                id={film.filmId}
                title={label}
                priority
              />
            </div>
            <div className="min-w-0">
              <p className="mb-1 text-xs font-bold text-[#ffdb96]">
                Guayaquil · {date}
              </p>
              <FilmPicker
                films={[...groups.values()].map((items) => ({
                  title: items[0].title,
                  name: movieLabel(items),
                  href: movieUrl(items[0]),
                }))}
                title={film.title}
                label={label}
              />
              <p className="mt-1 text-xs text-white/90 sm:text-sm">
                {details(film)}
              </p>
            </div>
          </section>
          {film.publicPath && (
            <FollowFilm path={film.publicPath} name={label} />
          )}
          <Compare
            key={JSON.stringify([film.title, initial])}
            title={label}
            path={movieUrl(film)}
            now={now}
            initial={initial}
            rows={rows.map((s) => ({
              ...session(s),
              id: showKey(s),
              minutes: s.minutes,
              url: bookingUrl(s),
              vipUrl: vipBookingUrl(s),
              screen: s.super?.screen,
            }))}
          />
          <section className="paper grid gap-2 p-4">
            <h2 className="text-xl font-extrabold">Sobre {label}</h2>
            <p className="text-sm text-muted-foreground">{details(film)}</p>
            {synopsis && <p>{synopsis}</p>}
            {trailer && (
              <a
                className="link-more w-fit"
                target="_blank"
                rel="noopener noreferrer"
                href={"https://www.youtube.com/watch?v=" + trailer}
              >
                <Play size={16} />
                Ver tráiler
              </a>
            )}
          </section>
        </div>
      ) : (
        <>
          {scope && (
            <nav
              aria-label="Migas de pan"
              className="mb-2 flex flex-wrap gap-3 text-sm"
            >
              <Link className="link-more" href="/cine">
                ← Cine en Guayaquil
              </Link>
              {scope.venue && (
                <Link className="link-more" href={chainPath(scope.brand)}>
                  {scope.brand}
                </Link>
              )}
            </nav>
          )}
          <div className="flex flex-wrap items-baseline justify-between gap-x-2">
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight sm:text-4xl">
              {scope ? scope.name : "Cine en Guayaquil"}
            </h1>
            <p className="text-sm font-bold text-muted-foreground">
              {scope ? "Cartelera de hoy" : "Hoy"} · {date}
            </p>
          </div>
          {!scope?.brand || scope.venue ? (
            <FavoriteVenues venue={scope?.venue} />
          ) : null}
          <Listing
            scope={scope}
            key={JSON.stringify(initial)}
            now={now}
            initial={initial}
            films={films}
          />
        </>
      )}
      <Related
        items={suggestions}
        current={
          film?.publicPath
            ? {
                path: film.publicPath,
                name: label,
                genre: film.genre,
                venues: [],
              }
            : undefined
        }
      />
      {scope?.venue && <VenueDetails page={scope} rows={shows} now={now} />}
      <Link className="link-more mt-5" href="/cine/estrenos" prefetch={false}>
        Próximos estrenos y preventas →
      </Link>
      <Venues page={scope} />
      <footer className="mt-6 space-y-3 text-sm text-muted-foreground">
        <p>
          Horarios de Guayaquil. Confirma disponibilidad y tarifa final en cada
          boletería. Supercines requiere iniciar sesión para cotizar.
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-3">
          <Link className="link-more" href="/hoy">
            Cena y cine
          </Link>
          <Link className="link-more" href="/armar-plan">
            Mi ruta
          </Link>
          <a
            className="link-more"
            href="https://www.multicines.com.ec/?cityId=12"
            target="_blank"
            rel="noopener noreferrer"
          >
            Multicines ↗
          </a>
          <a
            className="link-more"
            href="https://www.supercines.com/busqueda-horarios"
            target="_blank"
            rel="noopener noreferrer"
          >
            Supercines ↗
          </a>
        </div>
      </footer>
    </div>
  );
}
