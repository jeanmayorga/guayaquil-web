import { FollowFilm } from "./Favorites";
import Link from "next/link";
import { Play, ArrowLeft } from "lucide-react";
import { type Premiere, releaseDate } from "@/lib/city/premieres";
import { bookingUrl, vipBookingUrl, fullCinema } from "@/lib/city/cinema-links";
import { formatName } from "@/lib/city/cinema";
import { venuePath } from "@/lib/city/cinema-venues";
import { Schema, cinemaGraph } from "./Schema";
import { Poster } from "./Poster";

export function PremiereDetails({ film }: { film: Premiere }) {
  const info = film.shows[0];
  return (
    <div className="wrap py-4">
      <Schema
        graph={cinemaGraph(film.path, film.name, [], {
          ...film,
          minutes: info?.minutes,
          synopsis: info?.synopsis,
        })}
      />
      <Link className="link-more mb-4 text-sm" href="/cine/estrenos">
        <ArrowLeft size={16} />
        Próximos estrenos
      </Link>
      <section className="grid grid-cols-[25%_1fr] items-center gap-4 rounded-3xl bg-[#0b3441] p-4 text-white md:grid-cols-[125px_1fr]">
        <Poster title={film.name} srcOverride={film.poster} priority />
        <div>
          <p className="text-sm font-bold text-[#ffdb96]">Estreno en Ecuador</p>
          <h1 className="my-1 text-2xl font-extrabold leading-tight sm:text-4xl">
            {film.name}
          </h1>
          <time dateTime={film.opening}>{releaseDate(film.opening)}</time>
          <p className="mt-2 text-sm">
            {[
              film.genre,
              info?.minutes && info.minutes + " min",
              info?.age === 0
                ? "Todo público"
                : info?.age && info.age > 0
                  ? info.age + "+"
                  : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {film.trailer && (
            <a
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 font-bold"
              href={"https://www.youtube.com/watch?v=" + film.trailer}
            >
              <Play size={15} />
              Ver tráiler ↗
            </a>
          )}
        </div>
      </section>
      <div className="mt-4">
        <FollowFilm path={film.path} name={film.name} />
      </div>
      {info?.synopsis && <p className="mt-5 max-w-2xl">{info.synopsis}</p>}
      <h2 className="mb-2 mt-6 text-2xl font-extrabold">
        Preventa en Guayaquil
      </h2>
      {!info ? (
        <p>Por ahora no hay funciones verificadas para el estreno.</p>
      ) : (
        <>
          <p className="mb-3">
            Funciones del {releaseDate(film.opening)}. Confirma la tarifa y la
            disponibilidad en Supercines.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[...Map.groupBy(film.shows, (s) => s.cinema)].map(
              ([venue, times]) => (
                <article key={venue} className="paper p-4">
                  <h3>
                    <Link
                      className="link-more"
                      href={venuePath(venue)}
                      prefetch={false}
                    >
                      {fullCinema(venue)}
                    </Link>
                  </h3>
                  {times.map((s) => (
                    <div
                      key={s.super?.sessionId}
                      className="mt-3 border-t pt-3"
                    >
                      <p className="mb-2 text-sm">
                        {formatName(s)}
                        {s.super?.screen && " · Sala " + s.super.screen}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {[bookingUrl(s), vipBookingUrl(s)].map(
                          (url, i) =>
                            url && (
                              <a
                                target="_blank"
                                rel="noopener noreferrer"
                                data-action="cine_buy"
                                data-title={film.name}
                                data-cinema={venue}
                                className="chip"
                                key={url}
                                href={url}
                              >
                                {s.time.slice(11, 16)} ·{" "}
                                {i
                                  ? "VIP"
                                  : s.super?.alsoVip
                                    ? "Estándar"
                                    : "Comprar"}{" "}
                                ↗
                              </a>
                            ),
                        )}
                      </div>
                    </div>
                  ))}
                </article>
              ),
            )}
          </div>
        </>
      )}
      <p className="mt-5 text-sm text-muted-foreground">
        Fecha anunciada por{" "}
        <a href="https://www.supercines.com/" className="link-more">
          Supercines ↗
        </a>
        . Puede variar.
      </p>
      <Link className="link-more mt-4" href="/cine">
        Ver películas de hoy →
      </Link>
    </div>
  );
}
