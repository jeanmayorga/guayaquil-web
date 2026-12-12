import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Clapperboard,
  Play,
  Search,
} from "lucide-react";
import { cinema } from "@/lib/city/data";
import {
  cartelera,
  type CinemaFilters,
  type Showing,
  formatName,
  matchingShows,
  movieUrl,
  selectedChain,
  showKey,
  upcoming,
} from "@/lib/city/cinema";
import {
  bookingUrl,
  chain,
  cinemaName,
  fullCinema,
  vipBookingUrl,
} from "@/lib/city/cinema-links";
import { localNow } from "../events/calendar";
import { CityNav } from "../descubrir/CityNav";
import { Compare } from "./Compare";

import { cinemaPoints, superVenues } from "@/lib/city/locations";
import { Poster } from "./Poster";

export const metadata = {
  title: "Cartelera de cine en Guayaquil",
  alternates: { canonical: "/cine" },
};
const chains = ["Supercines", "Multicines"] as const;
function cinemaUrl(filters: CinemaFilters) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters))
    if (value) params.set(name, value);
  return params.size ? "/cine?" + params.toString() : "/cine";
}
const dollars = (cents: number) =>
  "$" + (cents / 100).toFixed(2).replace(".", ",");
const countCinemas = (n: number) => n + (n === 1 ? " cine" : " cines");
const countShows = (n: number) => n + (n === 1 ? " función" : " funciones");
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
function FilmCard({
  rows,
  filters,
}: {
  rows: Showing[];
  filters: CinemaFilters;
}) {
  const film = rows[0];
  const byChain = Map.groupBy(rows, (s) => chain(s.cinema));
  const title =
    byChain.size === 1 ? (film.sourceTitle ?? film.title) : film.title;
  return (
    <article className="paper min-w-0 transition-colors hover:border-[var(--sea)]">
      <Link
        data-action="cine_open"
        data-title={film.title}
        prefetch={false}
        href={cinemaUrl({ pelicula: film.title, ...filters })}
        className="group grid h-full grid-cols-[30%_1fr] items-start gap-x-4 gap-y-3 rounded-[20px] p-4 sm:gap-x-5 sm:p-5 lg:grid-rows-[1fr_auto]"
      >
        <div className="lg:row-span-2">
          <Poster srcOverride={film.poster} id={film.filmId} title={title} />
        </div>
        <div className="min-w-0">
          <h2 className="break-words text-xl font-extrabold leading-tight sm:text-2xl">
            {title}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {details(film)}
          </p>
          <span className="link-more mt-3 text-sm group-hover:underline">
            Ver {countShows(rows.length)} <ArrowRight size={16} aria-hidden />
          </span>
        </div>
        <div className="grid gap-2 text-sm max-lg:col-span-2">
          {chains.map((name) => {
            const sessions = byChain.get(name);
            if (!sessions) return null;
            const first = sessions[0];
            const venues = new Set(sessions.map((s) => s.cinema));
            const lowest = Math.min(
              ...sessions.map((s) => s.priceCents ?? Infinity),
            );
            return (
              <div key={name} className="border-t pt-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <strong>
                    {name}{" "}
                    <span className="font-normal text-muted-foreground">
                      · {countCinemas(venues.size)}
                    </span>
                  </strong>
                  {Number.isFinite(lowest) ? (
                    <b className="sea">Desde {dollars(lowest)}</b>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      {name === "Supercines"
                        ? "Precio al iniciar sesión"
                        : "Consultar precio"}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-muted-foreground">
                  Próxima{" "}
                  <b className="text-foreground tabular-nums">
                    {first.time.slice(11, 16)}
                  </b>
                  {" · "}
                  {cinemaName(first.cinema).replace(/^Supercines /, "")}
                </p>
              </div>
            );
          })}
        </div>
      </Link>
    </article>
  );
}

function FilmDetails({
  rows,
  date,
  filters,
  now,
}: {
  rows: Showing[];
  date: string;
  filters: CinemaFilters;
  now: string;
}) {
  const film = rows[0];
  const locations = Map.groupBy(rows, (s) => s.cinema);
  const available = new Set(rows.map((s) => chain(s.cinema)));
  const title =
    available.size === 1 ? (film.sourceTitle ?? film.title) : film.title;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[32%_1fr] lg:gap-8">
      <section className="grid min-w-0 grid-cols-[25%_1fr] items-center gap-x-4 gap-y-2 rounded-3xl bg-[#0b3441] p-4 text-white sm:grid-cols-[145px_1fr] sm:gap-y-4 sm:p-6 lg:grid-cols-1">
        <div className="row-span-2 self-start lg:row-auto lg:mx-auto lg:w-[70%]">
          <Poster
            srcOverride={film.poster}
            id={film.filmId}
            title={title}
            priority
          />
        </div>
        <div className="min-w-0">
          <h1 className="break-words text-xl font-extrabold leading-tight sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 text-sm font-medium text-[#ffdb96]">
            {details(film)}
          </p>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm sm:block">
          {film.synopsis && (
            <>
              <details className="open:basis-full sm:hidden">
                <summary className="font-bold">Sinopsis</summary>
                <p className="mt-2 leading-relaxed text-white/90">
                  {film.synopsis}
                </p>
              </details>
              <p className="hidden leading-relaxed text-white/90 sm:block">
                {film.synopsis}
              </p>
            </>
          )}
          {film.trailerId && (
            <a
              className="inline-flex items-center gap-1 font-bold hover:underline sm:mt-3"
              target="_blank"
              rel="noopener noreferrer"
              href={"https://www.youtube.com/watch?v=" + film.trailerId}
            >
              <Play size={15} fill="currentColor" aria-hidden />
              Ver tráiler <ArrowUpRight size={15} aria-hidden />
            </a>
          )}
        </div>
      </section>
      <section className="min-w-0">
        <p className="eyebrow">
          {filters.cadena ? chain(film.cinema) : "Guayaquil"} · {date}
        </p>
        <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
          {countShows(rows.length)} en {countCinemas(locations.size)}
        </h2>
        <p className="my-2 text-sm text-muted-foreground">
          {filters.desde && "Desde las " + filters.desde + ". "}
          {available.has("Supercines") &&
            "Supercines muestra el precio al iniciar sesión. "}
          {available.has("Multicines") &&
            "En Multicines, confirma la hora al comprar."}
        </p>
        {(filters.cadena || filters.sala || filters.desde) && (
          <Link
            prefetch={false}
            className="link-more mb-4 text-sm"
            href={movieUrl(film.title)}
          >
            Ver todos los cines y horarios <ArrowRight size={16} />
          </Link>
        )}
        <Compare
          title={film.title}
          key={JSON.stringify([film.title, ...locations.keys()])}
          now={now}
          rows={rows.map((s) => ({
            id: showKey(s),
            cinema: s.cinema,
            time: s.time,
            price: s.priceCents,
            previous: s.previousPrice,
            special: s.specialCents,
            format: formatName(s),
            url: bookingUrl(s),
            vipUrl: vipBookingUrl(s),
            screen: s.super?.screen,
          }))}
        />
      </section>
    </div>
  );
}

export default async function Cine({
  searchParams,
}: {
  searchParams: Promise<CinemaFilters>;
}) {
  const [shows, filters] = await Promise.all([cinema(), searchParams]);
  const now = localNow();
  const date = new Intl.DateTimeFormat("es-EC", {
    timeZone: "America/Guayaquil",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(now + "-05:00"));
  const title = typeof filters.pelicula === "string" ? filters.pelicula : "";
  const cadena = selectedChain(filters.cadena);
  const venues = Object.keys(cinemaPoints).filter(
    (name) => !cadena || chain(name).toLowerCase() === cadena,
  );
  const sala =
    typeof filters.sala === "string" && venues.includes(filters.sala)
      ? filters.sala
      : "";
  const q = typeof filters.q === "string" ? filters.q.slice(0, 160) : "";
  const query = title || q;
  const desde =
    typeof filters.desde === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(filters.desde)
      ? filters.desde
      : "";
  const selection = { q, cadena, sala, desde };
  const movies = cartelera(shows, now, { ...selection, pelicula: title });
  const isDetail = !!title && movies.size === 1;
  const options = isDetail
    ? []
    : matchingShows(shows, now, { q: query, desde });
  const missingSuper = Object.values(superVenues).filter(
    (venue) => !shows.some((s) => s.cinema === venue),
  );
  const films = [...movies.values()].map((groups) =>
    [...groups.values()].flat().sort((a, b) => a.time.localeCompare(b.time)),
  );
  const rows = films.flat(),
    count = new Set(rows.map((s) => s.cinema)).size;
  const search = (
    <form
      key={JSON.stringify([query, cadena, sala, desde])}
      className="my-4 grid grid-cols-2 gap-2 rounded-2xl bg-[#0b3441] p-3 sm:p-4 lg:grid-cols-[2fr_1.35fr_1fr_auto]"
    >
      {cadena && <input type="hidden" name="cadena" value={cadena} />}
      <input
        className="field-input max-lg:col-span-2"
        type="search"
        name="q"
        placeholder="Busca una película"
        aria-label="Película"
        defaultValue={query}
        maxLength={160}
        list="titulos"
      />
      <datalist id="titulos">
        {[
          ...new Set(
            shows
              .filter((s) => upcoming(s, now) && venues.includes(s.cinema))
              .map((s) => (cadena ? (s.sourceTitle ?? s.title) : s.title)),
          ),
        ].map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <select
        name="sala"
        aria-label="Complejo"
        className="field-input max-[375px]:col-span-2"
        defaultValue={sala}
      >
        <option value="">Todos los cines</option>
        {venues.map((n) => (
          <option key={n} value={n}>
            {cadena ? cinemaName(n).replace(/^Supercines /, "") : fullCinema(n)}
          </option>
        ))}
      </select>
      <label className="flex min-w-0 items-center gap-2 text-sm font-bold max-[375px]:col-span-2">
        <span className="text-white">Desde</span>
        <input
          type="time"
          name="desde"
          className="field-input min-w-0"
          defaultValue={desde}
        />
      </label>
      <button className="pill bg-[#ffdb96] text-[#0b3441] max-lg:col-span-2">
        <Search size={17} aria-hidden />
        Buscar
      </button>
    </form>
  );
  return (
    <div className="wrap pt-6">
      <CityNav current="cine" />
      {isDetail ? (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3 text-sm">
          <Link href={cinemaUrl(selection)} className="link-more">
            <ArrowLeft size={17} />
            Volver a la cartelera
          </Link>
          <details className="group open:w-full">
            <summary className="sea cursor-pointer font-bold">
              Editar búsqueda
            </summary>
            {search}
          </details>
        </div>
      ) : (
        <>
          <header className="flex items-center justify-between gap-2">
            <div>
              <p className="eyebrow mb-2">Guayaquil · {date}</p>
              <h1 className="page-title">Cartelera de hoy</h1>
              <p className="mt-2 text-sm">
                Compara horarios y precios por película.{" "}
                <Link href="/hoy" className="link-more">
                  Combinar cena y cine →
                </Link>
              </p>
            </div>
            <Clapperboard
              size={64}
              className="sea hidden -rotate-12 sm:block"
              aria-hidden
            />
          </header>
          <nav
            aria-label="Filtrar por cadena"
            className="mt-5 grid grid-cols-3 gap-1.5 sm:flex sm:gap-2"
          >
            {["Todas", ...chains].map((name) => {
              const value = selectedChain(name);
              const total = value
                ? options.filter((s) => chain(s.cinema) === name).length
                : options.length;
              return (
                <Link
                  key={name}
                  prefetch={false}
                  scroll={false}
                  aria-current={cadena === value ? "page" : undefined}
                  href={cinemaUrl({ cadena: value, desde, q: query })}
                  className={
                    "chip justify-center max-sm:flex-col max-sm:!gap-0.5 max-sm:!rounded-xl max-sm:!px-1 max-sm:!text-[13px] " +
                    (cadena === value ? "selected" : "")
                  }
                >
                  {name}
                  <span className="text-xs font-medium tabular-nums opacity-85">
                    {countShows(total)}
                  </span>
                </Link>
              );
            })}
          </nav>
          {search}
          <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <b>
              {movies.size} {movies.size === 1 ? "película" : "películas"} ·{" "}
              {countCinemas(count)} · {countShows(rows.length)}
            </b>
            {(cadena || query || sala || desde) && (
              <Link href="/cine" className="link-more">
                Limpiar filtros
              </Link>
            )}
          </div>
        </>
      )}
      {missingSuper.length > 0 && cadena !== "multicines" && (
        <p role="status" className="mb-4 rounded-xl bg-muted p-4 text-sm">
          {missingSuper.length === Object.keys(superVenues).length
            ? "No pudimos confirmar los horarios de Supercines para hoy."
            : "Supercines sin horarios confirmados en " +
              missingSuper
                .map((n) => n.replace(/^Supercines /, ""))
                .join(", ") +
              "."}{" "}
          <a
            href="https://www.supercines.com/busqueda-horarios"
            className="link-more"
            target="_blank"
            rel="noopener noreferrer"
          >
            Revisar en Supercines ↗
          </a>
        </p>
      )}
      {!movies.size ? (
        <p className="paper p-6">
          No encontramos funciones próximas para esta selección. Prueba otro
          horario o consulta la cartelera oficial.
        </p>
      ) : isDetail ? (
        <FilmDetails rows={rows} date={date} now={now} filters={selection} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {films.map((list) => (
            <FilmCard key={list[0].title} rows={list} filters={selection} />
          ))}
        </div>
      )}
      <footer className="mt-6 space-y-3 text-sm text-muted-foreground">
        <p>
          Horarios de Guayaquil. Precios de referencia por persona, sujetos a
          disponibilidad y al tipo de asiento. La compra se completa en la web
          de cada cadena. Las referencias anteriores corresponden a la misma
          función de hoy.
        </p>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <a
            className="link-more"
            href="https://www.multicines.com.ec/?cityId=12"
            target="_blank"
            rel="noopener noreferrer"
          >
            Cartelera de Multicines ↗
          </a>
          <a
            className="link-more"
            href="https://www.supercines.com/busqueda-horarios"
            target="_blank"
            rel="noopener noreferrer"
          >
            Consultar Supercines ↗
          </a>
        </div>
      </footer>
    </div>
  );
}
