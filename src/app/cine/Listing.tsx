"use client";
import { FollowFilm } from "./Favorites";
import { useSaved } from "../events/components/SavePlan";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { fullCinema } from "@/lib/city/cinema-links";
import {
  dollars,
  filmHref,
  findFilms,
  type Film,
  type Filters,
} from "@/lib/city/cinema-search";
import { useAgendaClock } from "../events/components/useAgendaClock";
import type { Origin } from "../hoy/Origin";
import { Poster } from "./Poster";
import { QuickFilters } from "./Filters";
import { distance } from "../events/venues";
import { cinemaPoints } from "@/lib/city/locations";

import { inScope, type CinemaPage } from "@/lib/city/cinema-venues";
export function Listing({
  scope,
  films,
  initial,
  now,
}: {
  scope?: CinemaPage;
  films: Film[];
  initial: Filters;
  now: string;
}) {
  const [filters, set] = useState(initial);
  const [origin, setOrigin] = useState<Origin>();
  const reset = {
    chain: scope?.brand.toLowerCase() ?? "",
    venue: scope?.venue ?? "",
  };
  const clock = useAgendaClock(now);
  const matches = findFilms(
    films,
    filters,
    clock > now ? clock : now,
    origin?.point,
    useSaved(),
  );
  const reported = new Set(films.flatMap((f) => f.times.map((s) => s.cinema)));
  const missing = Object.keys(cinemaPoints).filter(
    (name) => (!scope || inScope(scope, name)) && !reported.has(name),
  );
  const dayEnded =
    films.length > 0 &&
    films.every((f) => f.times.every((s) => s.time < clock));
  if (dayEnded)
    return (
      <section className="my-4">
        <h2 className="text-xl font-extrabold">Estas funciones ya empezaron</h2>
        <p className="my-2 text-sm text-muted-foreground">
          Consulta las películas de hoy o revisa los{" "}
          <Link className="link-more" href="/cine/estrenos">
            próximos estrenos
          </Link>
          .
        </p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {films.map((film) => (
            <li
              key={film.href}
              className="paper flex flex-wrap items-center justify-between gap-2 px-4 py-3"
            >
              <Link
                className="link-more min-w-0 break-words"
                prefetch={false}
                href={film.href}
                data-action="cine_open"
                data-title={film.title}
              >
                {film.label}
              </Link>
              <FollowFilm name={film.label} path={film.href} compact />
            </li>
          ))}
        </ul>
      </section>
    );
  const change = (v: Partial<Filters>) => set((old) => ({ ...old, ...v }));
  return (
    <>
      <div className="my-3">
        <label className="relative mb-2 block">
          <Search
            className="absolute left-3 top-3.5 text-muted-foreground"
            size={19}
          />
          <input
            type="search"
            aria-label="Buscar película o cine"
            placeholder="Buscar película, cine o sector"
            className="field-input !pl-10 !text-base"
            maxLength={160}
            value={filters.query}
            onChange={(e) => change({ query: e.target.value })}
          />
        </label>
        <QuickFilters
          venues={scope ? [...reported] : undefined}
          locked={!!scope?.venue}
          filters={filters}
          change={change}
          origin={origin}
          setOrigin={setOrigin}
          prices={films.some((f) => f.times.some((s) => s.cents))}
        >
          {!scope && (
            <select
              aria-label="Cadena"
              className="field-input"
              value={filters.chain}
              onChange={(e) => change({ chain: e.target.value, venue: "" })}
            >
              <option value="">Todas las cadenas</option>
              <option value="supercines">Supercines</option>
              <option value="multicines">Multicines</option>
            </select>
          )}
        </QuickFilters>
        {(filters.chain !== reset.chain ||
          filters.venue !== reset.venue ||
          (filters.from && filters.from !== "19:00") ||
          filters.cheap ||
          origin) && (
          <button
            className="link-more mt-2 text-sm"
            onClick={() => {
              setOrigin(undefined);
              change({ ...reset, from: "", cheap: false });
            }}
          >
            Quitar filtros adicionales{" "}
            {filters.venue ? "· " + fullCinema(filters.venue) : filters.chain}
          </button>
        )}
      </div>
      <span aria-live="polite" className="sr-only">
        {matches.length} {matches.length === 1 ? "película" : "películas"}
      </span>
      {missing.length > 0 && (
        <p className="mb-3 rounded-xl bg-muted p-3 text-sm" role="status">
          Aún no tenemos horarios confirmados para{" "}
          {missing.map(fullCinema).join(", ")}.
        </p>
      )}
      {!matches.length && (
        <div className="paper p-5">
          <p>No encontramos próximas funciones para esta selección.</p>
          <button
            className="link-more mt-2"
            onClick={() => {
              setOrigin(undefined);
              change({
                ...reset,
                query: "",
                sub: false,
                cheap: false,
                from: "",
              });
            }}
          >
            Quitar filtros
          </button>
        </div>
      )}
      <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-4 xl:grid-cols-3">
        {matches.map((film, i) => {
          const next = film.times[0],
            href = filmHref(film, filters);
          return (
            <article
              key={film.title}
              className="paper grid grid-cols-[22%_minmax(0,1fr)] items-center gap-3 p-3 sm:gap-4 sm:p-4"
            >
              <Link
                href={href}
                data-action="cine_open"
                data-title={film.title}
                prefetch={false}
                aria-label={"Ver horarios de " + film.label}
              >
                <Poster
                  id={film.filmId}
                  srcOverride={film.poster}
                  title={film.label}
                  priority={!i}
                />
              </Link>
              <div className="min-w-0">
                <h2 className="break-words text-xl font-extrabold leading-tight">
                  <Link
                    href={href}
                    data-action="cine_open"
                    data-title={film.title}
                    prefetch={false}
                  >
                    {film.label}
                  </Link>
                </h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {film.info}
                </p>
                <Link
                  className="my-1 flex min-h-11 items-center gap-2 text-[13px]"
                  prefetch={false}
                  href={filmHref(film, filters, next)}
                  data-action="cine_choose"
                  data-title={film.title}
                  data-cinema={fullCinema(next.cinema)}
                >
                  <strong className="shrink-0 rounded-xl bg-[#e2f4ed] px-2 py-2 text-base font-extrabold tabular-nums text-[#0c6156]">
                    {next.time.slice(11, 16)}
                  </strong>
                  <span className="min-w-0">
                    <b>{fullCinema(next.cinema)}</b>
                    {origin &&
                      " · " +
                        distance(
                          origin.point,
                          cinemaPoints[next.cinema],
                        ).toFixed(1) +
                        " km"}
                    <span className="block text-xs text-muted-foreground">
                      {next.format}
                      {next.cents && " · General desde " + dollars(next.cents)}
                    </span>
                  </span>
                </Link>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    prefetch={false}
                    href={href}
                    data-action="cine_open"
                    data-title={film.title}
                    className="link-more min-h-11 text-sm"
                  >
                    Ver horarios <ArrowRight size={16} />
                  </Link>
                  <FollowFilm name={film.label} path={film.href} compact />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
