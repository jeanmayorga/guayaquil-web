import { Related, FollowFilm, FavoriteVenues } from "./Favorites";
import Link from "next/link";
import { ArrowLeft, Play } from "lucide-react";
import { type Query } from "@/lib/urls";
import { formatName, movieUrl, showKey, type Showing } from "@/lib/city/cinema";
import { bookingUrl, vipBookingUrl, posterUrl } from "@/lib/city/cinema-links";
import {
  getFilters,
  findFilms,
  priceFor,
  type Film,
} from "@/lib/city/cinema-search";
import {
  movieLabel,
  commonRuntime,
  movieGenre,
} from "@/lib/city/movie-identity";
import { localNow } from "../events/calendar";
import { monigotesPath, showMonigotes } from "@/lib/city/monigotes";
import { ChainLogo } from "./CinemaIdentity";
import { Compare } from "./Compare";
import { Listing } from "./Listing";
import { FilmPicker } from "./FilmPicker";
import { cinemaGraph, Schema } from "./Schema";

import { Poster } from "./Poster";
import { Venues, VenueDetails } from "./Venues";
import { type CinemaPage, chainPath } from "@/lib/city/cinema-venues";
function details(rows: Showing[]) {
  const { genre, age } = rows[0];
  const minutes = commonRuntime(rows);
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
  return [movieGenre(genre), duration, rating].filter(Boolean).join(" · ");
}
function session(s: Showing) {
  return {
    cinema: s.cinema,
    time: s.time,
    format: formatName(s),
    cents: priceFor(s),
    session: s.super?.sessionId,
  };
}
function card(rows: Showing[]): Film {
  const first = rows[0];
  return {
    title: first.title,
    label: movieLabel(rows),
    alias: rows.find((s) => s.sourceTitle)?.sourceTitle,
    info: details(rows),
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
  const groups = Map.groupBy(shows, (s) => s.publicPath ?? s.title);
  const rows =
    [...groups.values()].find((items) => items[0].title === filters.pelicula) ??
    (initial.timeline
      ? [...groups.values()].sort((a, b) => b.length - a.length)[0]
      : undefined);
  const film = rows?.[0];
  const label = rows ? movieLabel(rows) : "";
  const films = rows ? [] : [...groups.values()].map(card);
  const ended =
    films.length > 0 && films.every((f) => f.times.every((s) => s.time < now));
  const suggestions = [...groups.values()].flatMap((g) =>
    g[0].publicPath && g.some((s) => s.time >= now)
      ? [
          {
            path: g[0].publicPath,
            name: movieLabel(g),
            genre: movieGenre(g[0].genre),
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
            minutes: commonRuntime(rows!),
            genre: movieGenre(film.genre),
          })}
        />
      ) : (
        !rows && (
          <Schema
            graph={cinemaGraph(
              scope?.path ?? "/cine",
              scope?.name ?? "Cine en Guayaquil",
              (ended ? films : findFilms(films, initial, now)).flatMap((f) =>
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
        <div className="grid min-w-0 grid-cols-1 gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link href="/cine" className="link-more w-fit text-sm">
              <ArrowLeft size={16} />
              Cartelera de hoy
            </Link>
            {film.publicPath && (
              <FollowFilm current path={film.publicPath} name={label} />
            )}
          </div>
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
                {details(rows)}
              </p>
            </div>
          </section>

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
          {film.publicPath === "/cine/avengers-doomsday" &&
            showMonigotes(now) && (
              <Link
                href={monigotesPath}
                className="paper block p-4 hover:underline"
              >
                <p className="eyebrow mb-1">De la pantalla a las calles</p>
                <h2 className="text-xl font-extrabold">
                  ¿Dónde ver el monigote de Doctor Doom?
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Capitán Nájera y calle 15 · Consulta las 11 paradas de la ruta
                  de monigotes.
                </p>
              </Link>
            )}
          <section className="paper grid gap-2 p-4">
            <h2 className="text-xl font-extrabold">Sobre {label}</h2>
            <p className="text-sm text-muted-foreground">{details(rows)}</p>
            {!commonRuntime(rows) && rows.some((s) => s.minutes) && (
              <p className="text-sm">
                La duración publicada varía según el cine. Revisa la hora de
                salida al elegir una función.
              </p>
            )}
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
          <div className="flex flex-wrap items-center justify-between gap-x-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              {scope && <ChainLogo brand={scope.brand} />}
              <h1 className="text-[28px] font-extrabold leading-tight tracking-tight sm:text-4xl">
                {scope
                  ? "Cartelera de " + scope.name
                  : "Cartelera de cine en Guayaquil"}
              </h1>
            </div>
            <div className="flex items-center gap-4 text-sm font-bold">
              <p
                className={
                  (scope ? "" : "hidden sm:block ") + "text-muted-foreground"
                }
              >
                Hoy · {date}
              </p>
              <Link
                href="/cine/estrenos"
                prefetch={false}
                className="link-more min-h-9"
              >
                Estrenos →
              </Link>
            </div>
          </div>
          {!scope || scope.venue ? (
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
                genre: movieGenre(film.genre),
                venues: [],
              }
            : undefined
        }
      />
      {scope?.venue && <VenueDetails page={scope} rows={shows} now={now} />}
      {film && (
        <Link className="link-more mt-5" href="/cine/estrenos" prefetch={false}>
          Próximos estrenos y preventas →
        </Link>
      )}
      <Venues page={scope} />
      <footer className="mt-6 space-y-3 text-sm text-muted-foreground">
        <p>
          Horarios de Guayaquil para hoy, {date}. Confirma disponibilidad y
          tarifa final en cada boletería. Supercines requiere iniciar sesión
          para cotizar.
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
