import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Clapperboard,
  MapPin,
  Play,
  Plus,
  Search,
  Ticket,
} from "lucide-react";
import { cinema } from "@/lib/city/data";
import {
  theatres,
  cartelera,
  type Showing,
  formatName,
  movieUrl,
  showKey,
  upcoming,
} from "@/lib/city/cinema";
import { bookingUrl, cinemaName } from "@/lib/city/cinema-links";
import { localNow } from "../events/calendar";
import { CityNav } from "../descubrir/CityNav";
import { Poster } from "./Poster";

export const metadata = {
  title: "Cartelera de cine en Guayaquil",
  alternates: { canonical: "/cine" },
};
type Filters = { pelicula?: string; sala?: string; q?: string; desde?: string };
const dollars = (cents: number) =>
  "$" + (cents / 100).toFixed(2).replace(".", ",");
const countCinemas = (n: number) => n + (n === 1 ? " cine" : " cines");
const genres: Record<string, string> = {
  ANIMADA: "Animación",
  ACCION: "Acción",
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
  sala,
  desde,
}: {
  rows: Showing[];
  sala: string;
  desde: string;
}) {
  const film = rows[0];
  const cinemas = [...new Set(rows.map((s) => cinemaName(s.cinema)))];
  const params = new URLSearchParams();
  if (sala) params.set("sala", sala);
  if (desde) params.set("desde", desde);
  const lowest = Math.min(
    ...rows.flatMap((s) => (s.priceCents ? [s.priceCents] : [])),
  );
  return (
    <article className="paper min-w-0 transition-colors hover:border-[var(--sea)]">
      <Link
        prefetch={false}
        href={
          movieUrl(film.title) + (params.size ? "&" + params.toString() : "")
        }
        className="group grid h-full grid-cols-[30%_1fr] items-start gap-x-4 gap-y-3 rounded-[20px] p-4 sm:gap-x-5 sm:p-5"
      >
        <Poster id={film.filmId} title={film.title} />
        <div className="min-w-0">
          <h2 className="break-words text-xl font-extrabold leading-tight sm:text-2xl">
            {film.title}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {details(film)}
          </p>
          <p className="sea mt-3 flex items-center gap-1 text-sm font-bold">
            <MapPin size={15} aria-hidden />
            {countCinemas(cinemas.length)}
          </p>
          <p className="mt-1 text-sm leading-snug">{cinemas.join(" · ")}</p>
          <p className="mt-3 text-sm">
            Próxima a las <strong>{film.time.slice(11, 16)}</strong>
            {cinemas.length > 1 && " en " + cinemaName(film.cinema)}
          </p>
        </div>
        <div className="col-span-2 mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-sm">
          <span className="font-bold">
            {Number.isFinite(lowest)
              ? "Desde " + dollars(lowest)
              : "Consultar precio"}
          </span>
          <span className="link-more group-hover:underline">
            Ver cines y horarios <ArrowRight size={16} aria-hidden />
          </span>
        </div>
      </Link>
    </article>
  );
}

function CinemaTimes({ rows }: { rows: Showing[] }) {
  const film = rows[0],
    name = cinemaName(film.cinema);
  const groups = Map.groupBy(
    rows,
    (s) =>
      formatName(s) +
      " · " +
      (s.priceCents ? "Desde " + dollars(s.priceCents) : "Consultar precio"),
  );
  return (
    <article className="paper grid min-w-0 grid-cols-1 items-center gap-x-4 gap-y-3 p-4 sm:grid-cols-[1fr_auto] sm:p-5">
      <h3 className="flex items-center gap-2 text-xl font-extrabold">
        <MapPin size={20} className="sea" aria-hidden />
        {name}
      </h3>
      <div className="grid gap-3 sm:col-start-1">
        {[...groups].map(([label, shows]) => (
          <div
            key={label}
            className="flex flex-wrap items-center gap-x-3 gap-y-1.5"
          >
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            <div className="flex flex-wrap gap-2">
              {shows.map((s) => {
                const time = s.time.slice(11, 16);
                const add =
                  "Añadir a mi ruta · " +
                  s.title +
                  " · " +
                  name +
                  " · " +
                  formatName(s) +
                  " · " +
                  time;
                return (
                  <Link
                    key={showKey(s)}
                    href={"/armar-plan?idea=" + showKey(s)}
                    prefetch={false}
                    aria-label={add}
                    title={add}
                    className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-transparent bg-secondary px-3 font-bold tabular-nums hover:border-[var(--sea)]"
                  >
                    {time}
                    <Plus size={15} aria-hidden className="sea" />
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <a
        className="pill sm:col-start-2 sm:row-start-1 sm:row-span-2"
        target="_blank"
        rel="noopener noreferrer"
        href={bookingUrl(film)}
        aria-label={
          (film.filmId ? "Comprar entradas" : "Abrir Multicines") +
          " · " +
          film.title +
          " · " +
          name
        }
      >
        <Ticket size={17} aria-hidden />
        {film.filmId ? "Comprar entradas" : "Abrir Multicines"}{" "}
        <ArrowUpRight size={16} aria-hidden />
      </a>
    </article>
  );
}

function FilmDetails({
  rows,
  date,
  filtered,
}: {
  rows: Showing[];
  date: string;
  filtered: boolean;
}) {
  const film = rows[0];
  const locations = Map.groupBy(rows, (s) => s.cinema);
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[32%_1fr] lg:gap-8">
      <section className="grid min-w-0 grid-cols-[32%_1fr] items-center gap-4 rounded-3xl bg-[#0b3441] p-5 text-white sm:grid-cols-[145px_1fr] sm:p-6 lg:grid-cols-1">
        <div className="sm:max-lg:row-span-2 lg:mx-auto lg:w-[70%]">
          <Poster id={film.filmId} title={film.title} priority />
        </div>
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-extrabold leading-tight sm:text-3xl">
            {film.title}
          </h1>
          <p className="mt-2 text-sm font-medium text-[#ffdb96]">
            {details(film)}
          </p>
        </div>
        <div className="max-sm:col-span-2">
          {film.synopsis && (
            <p className="text-sm leading-relaxed text-white/90">
              {film.synopsis}
            </p>
          )}
          {film.trailerId && (
            <a
              className="mt-3 inline-flex items-center gap-2 text-sm font-bold hover:underline"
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
        <p className="eyebrow">Multicines · {date}</p>
        <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
          Hoy en {countCinemas(locations.size)}
        </h2>
        <p className="my-3 text-sm text-muted-foreground">
          Elige la hora en Multicines al comprar. Para sumar una función a tu
          ruta, toca +.
        </p>
        {filtered && (
          <Link
            prefetch={false}
            className="link-more mb-4 text-sm"
            href={movieUrl(film.title)}
          >
            Ver todos los cines y horarios <ArrowRight size={16} />
          </Link>
        )}
        <div className="grid gap-3">
          {[...locations].map(([name, times]) => (
            <CinemaTimes key={name} rows={times} />
          ))}
        </div>
      </section>
    </div>
  );
}

export default async function Cine({
  searchParams,
}: {
  searchParams: Promise<Filters>;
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
  const sala = typeof filters.sala === "string" ? filters.sala : "",
    query = title || (typeof filters.q === "string" ? filters.q : ""),
    desde = typeof filters.desde === "string" ? filters.desde : "";
  const movies = cartelera(shows, now, filters);
  const films = [...movies.values()].map((groups) =>
    [...groups.values()].flat().sort((a, b) => a.time.localeCompare(b.time)),
  );
  const rows = films.flat(),
    count = new Set(rows.map((s) => s.cinema)).size;
  const search = (
    <form
      key={JSON.stringify([query, sala, desde])}
      className="my-5 grid grid-cols-2 gap-2 rounded-2xl bg-[#0b3441] p-3 sm:p-4 lg:grid-cols-[2fr_1fr_1fr_auto]"
    >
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
          ...new Set(shows.filter((s) => upcoming(s, now)).map((s) => s.title)),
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
        {Object.keys(theatres).map((n) => (
          <option key={n} value={n}>
            {cinemaName(n)}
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
      {movies.size === 1 ? (
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3 text-sm">
          <Link href="/cine" className="link-more">
            <ArrowLeft size={17} />
            Todas las películas
          </Link>
          <details className="group open:w-full">
            <summary className="sea cursor-pointer font-bold">
              Editar búsqueda
            </summary>
            {search}
          </details>
          {(sala || desde) && (
            <div className="basis-full font-bold">
              <span>
                1 película · {countCinemas(count)} · {rows.length}{" "}
                {rows.length === 1 ? "función" : "funciones"}
              </span>
              {desde && " desde las " + desde}
            </div>
          )}
        </div>
      ) : (
        <>
          <header className="flex items-center justify-between gap-2">
            <div>
              <p className="eyebrow mb-2">Multicines · {date}</p>
              <h1 className="page-title">Cartelera de hoy</h1>
            </div>
            <Clapperboard
              size={64}
              className="sea hidden -rotate-12 sm:block"
              aria-hidden
            />
          </header>
          {search}
          <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <b>
              {movies.size} películas · {countCinemas(count)} · {rows.length}{" "}
              {rows.length === 1 ? "función" : "funciones"}
            </b>
            {(query || sala || desde) && (
              <Link href="/cine" className="link-more">
                Ver todas
              </Link>
            )}
          </div>
        </>
      )}
      {!movies.size ? (
        <p className="paper p-6">
          No encontramos funciones próximas para esta selección. Prueba otro
          horario o consulta la cartelera oficial.
        </p>
      ) : movies.size === 1 ? (
        <FilmDetails
          rows={rows}
          date={date}
          filtered={Boolean(sala || desde)}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {films.map((list) => (
            <FilmCard
              key={list[0].title}
              rows={list}
              sala={sala}
              desde={desde}
            />
          ))}
        </div>
      )}
      <footer className="mt-6 space-y-3 text-sm text-muted-foreground">
        <p>
          Horarios de Guayaquil. Precios de referencia por persona, sujetos a
          disponibilidad y al tipo de asiento. La compra se completa en
          Multicines.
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
            href="https://www.supercines.com/"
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
