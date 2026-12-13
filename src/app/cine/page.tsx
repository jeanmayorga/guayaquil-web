import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChartGantt,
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
import { FilmPicker } from "./FilmPicker";

import { cinemaPoints, superVenues } from "@/lib/city/locations";
import { Poster } from "./Poster";

export const metadata = {
  title: "Cartelera de cine en Guayaquil",
  alternates: { canonical: "/cine" },
};
const chains = ["Supercines", "Multicines"] as const;
type PageFilters = CinemaFilters & { vista?: string };
function cinemaUrl(filters: PageFilters) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(filters))
    if (value) params.set(name, value);
  return params.size ? "/cine?" + params.toString() : "/cine";
}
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
  const title = displayTitle(rows);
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
            <ChartGantt size={17} aria-hidden /> Ver horarios{" "}
            <ArrowRight size={15} aria-hidden />
          </span>
        </div>
        <div className="grid gap-2 text-sm max-lg:col-span-2">
          {chains.map((name) => {
            const sessions = byChain.get(name);
            if (!sessions) return null;
            const first = sessions[0];
            const venues = new Set(sessions.map((s) => s.cinema));
            return (
              <div key={name} className="border-t pt-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <strong>
                    {name}{" "}
                    <span className="font-normal text-muted-foreground">
                      · {countCinemas(venues.size)}
                    </span>
                  </strong>
                  <span className="text-xs font-bold text-muted-foreground">
                    {countShows(sessions.length)}
                  </span>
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
  films,
}: {
  rows: Showing[];
  date: string;
  filters: CinemaFilters;
  now: string;
  films: { title: string; name: string; href: string }[];
}) {
  const film = rows.find((s) => upcoming(s, now)) ?? rows[0];
  const title = displayTitle(rows);
  return (
    <div className="grid min-w-0 gap-4 sm:gap-5">
      <section className="grid min-w-0 grid-cols-[74px_minmax(0,1fr)] items-center gap-4 rounded-3xl bg-[#0b3441] p-4 text-white sm:grid-cols-[86px_minmax(0,1fr)_auto] sm:gap-5 sm:px-6">
        <Poster
          srcOverride={film.poster}
          id={film.filmId}
          title={title}
          priority
        />
        <div className="min-w-0">
          <p className="mb-1 text-xs font-semibold text-[#ffdb96]">
            {filters.sala
              ? fullCinema(filters.sala)
              : filters.cadena
                ? chain(film.cinema)
                : "Guayaquil"}{" "}
            · {date}
          </p>
          <FilmPicker films={films} title={film.title} label={title} />
          <p className="mt-1.5 text-sm text-white/85">{details(film)}</p>
        </div>
        {(film.synopsis || film.trailerId) && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm max-sm:col-span-2 sm:max-w-xs sm:flex-col sm:items-start">
            {film.synopsis && (
              <details className="open:basis-full">
                <summary className="font-bold">Sinopsis</summary>
                <p className="mt-2 leading-relaxed text-white/90">
                  {film.synopsis}
                </p>
              </details>
            )}
            {film.trailerId && (
              <a
                className="inline-flex items-center gap-1 font-bold hover:underline"
                target="_blank"
                rel="noopener noreferrer"
                href={"https://www.youtube.com/watch?v=" + film.trailerId}
              >
                <Play size={15} fill="currentColor" aria-hidden /> Ver tráiler{" "}
                <ArrowUpRight size={15} aria-hidden />
              </a>
            )}
          </div>
        )}
      </section>
      {(filters.cadena || filters.sala || filters.desde) && (
        <Link
          prefetch={false}
          className="link-more w-fit text-sm"
          href={movieUrl(film.title)}
        >
          Ver todos los cines y horarios <ArrowRight size={16} />
        </Link>
      )}
      <Compare
        title={title}
        key={JSON.stringify([
          film.title,
          filters.cadena,
          filters.sala,
          filters.desde,
        ])}
        now={now}
        from={filters.desde ?? ""}
        rows={rows.map((s) => ({
          id: showKey(s),
          cinema: s.cinema,
          time: s.time,
          minutes: s.minutes,
          format: formatName(s),
          url: bookingUrl(s),
          vipUrl: vipBookingUrl(s),
          screen: s.super?.screen,
        }))}
      />
    </div>
  );
}

function displayTitle(rows: Showing[]) {
  const first = rows[0];
  return rows.every((s) => s.super)
    ? (first.sourceTitle ?? first.title)
    : first.title;
}

export default async function Cine({
  searchParams,
}: {
  searchParams: Promise<PageFilters>;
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
  const films = [...movies.values()].map((groups) =>
    [...groups.values()].flat().sort((a, b) => a.time.localeCompare(b.time)),
  );
  const rows = films.flat();
  const count = new Set(rows.map((s) => s.cinema)).size;
  const requested = !!title || filters.vista === "timeline";
  const today = requested
    ? matchingShows(shows, now.slice(0, 10) + "T00:00:00", { cadena, sala })
    : [];
  const byFilm = Map.groupBy(today, (s) => s.title);
  const featured = films.reduce<Showing[]>(
    (best, list) => (list.length > best.length ? list : best),
    [],
  );
  const selected =
    title ||
    featured[0]?.title ||
    (!q && !desde ? today.at(-1)?.title : undefined);
  const filmRows = selected && byFilm.get(selected);
  const choices = [...byFilm]
    .map(([name, sessions]) => ({
      title: name,
      name: displayTitle(sessions),
      href: cinemaUrl({ pelicula: name, cadena, sala, desde }),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
  const options = filmRows
    ? []
    : matchingShows(shows, now, { q: query, desde });
  const missingSuper = Object.values(superVenues).filter(
    (venue) => !shows.some((s) => s.cinema === venue),
  );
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
      {filmRows ? (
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
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow mb-2">Guayaquil · {date}</p>
              <h1 className="page-title">Cartelera de hoy</h1>
              <p className="mt-2 text-sm">
                Elige una película y compara los horarios de cada cine.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <Link
                className="pill shrink-0 max-sm:!px-3"
                href={cinemaUrl({
                  ...(films.length ? selection : {}),
                  vista: "timeline",
                })}
                prefetch={false}
              >
                <ChartGantt size={18} aria-hidden /> Línea de tiempo
              </Link>
              <Link href="/hoy" className="link-more">
                Cena y cine →
              </Link>
            </div>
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
      {filmRows ? (
        <FilmDetails
          rows={filmRows}
          date={date}
          now={now}
          filters={selection}
          films={choices}
        />
      ) : !movies.size ? (
        <p className="paper p-6">
          No encontramos funciones próximas para esta selección. Prueba otro
          horario o consulta la cartelera oficial.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {films.map((list) => (
            <FilmCard key={list[0].title} rows={list} filters={selection} />
          ))}
        </div>
      )}
      <footer className="mt-6 space-y-3 text-sm text-muted-foreground">
        <p>
          Horarios de Guayaquil. Confirma la disponibilidad en la web de cada
          cine.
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
