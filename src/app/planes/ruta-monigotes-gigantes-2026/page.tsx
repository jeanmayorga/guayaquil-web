import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { localNow } from "../../events/calendar";
import {
  coverPhoto,
  monigotesStops,
  monigotesPath,
  monigotesSources,
  monigotesStatus,
  monigotesMapUrl,
} from "@/lib/city/monigotes";
import { StopMap } from "./StopMap";

export const revalidate = 300;

const title = "Ruta de los Monigotes Gigantes 2026 en Guayaquil";
const description =
  "Mapa de las 11 paradas de monigotes gigantes de Guayaquil. Busca por personaje o calle, mira fotos y sigue el recorrido completo o corto a pie.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: monigotesPath },
  openGraph: {
    title,
    description,
    url: monigotesPath,
    type: "article",
    images: [{ url: coverPhoto.src, alt: coverPhoto.label }],
    locale: "es_EC",
  },
};

export default async function MonigotesPage({
  searchParams,
}: {
  searchParams: Promise<{
    parada?: string;
    q?: string;
    vista?: string;
    ruta?: string;
  }>;
}) {
  const { parada, q, vista, ruta } = await searchParams;
  const initial = monigotesStops.find((s) => s.id === parada)?.id;
  const query = !initial && typeof q === "string" ? q.slice(0, 100) : "";
  const compact =
    ruta === "corta" &&
    (!initial || monigotesStops.slice(3, 9).some((s) => s.id === initial));
  const status = monigotesStatus(localNow().slice(0, 10));

  return (
    <article className="wrap pb-10 pt-2 sm:pt-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div className="w-full">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
            <p className="eyebrow max-sm:!text-[10px]">
              Suroeste de Guayaquil · 2026
            </p>
            <a
              href="#informacion"
              className="link-more min-h-8 text-xs sm:text-sm"
            >
              <CalendarDays size={15} aria-hidden />
              Fechas y acceso
            </a>
          </div>
          <h1 className="text-balance text-[1.85rem] font-extrabold leading-[1.04] sm:text-4xl lg:text-5xl">
            Ruta de los Monigotes Gigantes
          </h1>
        </div>
        <a href="#informacion" className="link-more text-sm">
          <CalendarDays size={16} aria-hidden />
          Fechas y acceso
        </a>
      </div>
      {status !== "season" && (
        <p className="mb-4 rounded-xl bg-muted p-3 font-semibold">
          {status === "archive"
            ? "Edición 2026 finalizada. Las ubicaciones son históricas."
            : status === "verify"
              ? "Confirma la exhibición antes de salir. Las fechas de cierre publicadas difieren."
              : "La exhibición se inaugura el 21 de diciembre."}
        </p>
      )}
      <StopMap
        key={JSON.stringify([initial, query, vista, ruta])}
        photos={vista === "fotos"}
        compact={compact}
        initial={initial}
        query={query}
      />
      <div
        id="informacion"
        className="paper my-6 grid scroll-mt-4 gap-5 p-5 sm:grid-cols-2"
      >
        <div>
          <h2 className="flex items-center gap-2 font-extrabold">
            <CalendarDays size={19} aria-hidden /> Fechas y horarios
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {status === "archive"
              ? "Esta guía corresponde a la edición 2026, cuyo periodo anunciado ya terminó."
              : status === "verify"
                ? "Las fuentes publicaron cierres distintos. Confirma que cada exhibición siga disponible."
                : status === "upcoming"
                  ? "La inauguración anunciada corresponde al 21 de diciembre de 2026."
                  : "Inaugurada el 21 de diciembre. No hay un horario diario único confirmado."}{" "}
            La Alcaldía anunció el 16 de enero de 2027 como cierre. Teleamazonas
            informó el 10 de enero. Consulta las novedades antes de salir.
          </p>
        </div>
        <div>
          <h2 className="flex items-center gap-2 font-extrabold">
            <MapPin size={19} aria-hidden /> Acceso al recorrido
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Exhibiciones en las calles, sin tarifa general anunciada. Algunos
            espacios y servicios pueden cobrar por separado. Verifica el clima,
            el acceso y los horarios de cada parada.
          </p>
        </div>
      </div>

      <section id="futurama" className="paper mt-7 scroll-mt-4 p-5">
        <h2 className="text-xl font-extrabold">
          Futurama · Exhibición independiente
        </h2>
        <p className="mt-2 text-muted-foreground">
          En calle 18 y Francisco Segura, Teleamazonas reportó una exhibición
          aparte con Bender y otros personajes, por $1 por persona. No es la
          tarifa de toda la ruta.
        </p>
        <a
          href={monigotesMapUrl("Calle 18 y Francisco Segura")}
          target="_blank"
          rel="noopener noreferrer"
          className="link-more mt-3"
        >
          Ver ubicación <ArrowRight size={16} aria-hidden />
        </a>
      </section>
      <section className="mt-8 border-t pt-5">
        <h2 className="text-xl font-extrabold">También en cartelera</h2>
        <Link href="/cine/avengers-doomsday" className="link-more mt-3">
          Ver horarios de Avengers: Doomsday{" "}
          <ArrowRight size={16} aria-hidden />
        </Link>
      </section>
      <section className="mt-8 border-t pt-5 text-sm text-muted-foreground">
        <h2 className="font-bold text-foreground">Fuentes y actualización</h2>
        <p className="mt-2">
          Información revisada el 25 de diciembre de 2026. Los puntos son
          aproximados. Usamos los cruces y el centro de las cuadras publicadas.
          Los recorridos sugeridos siguen calles de{" "}
          <a
            className="link-more"
            href="https://www.openstreetmap.org/copyright"
          >
            OpenStreetMap
          </a>
          , sin verificación en terreno. Calculamos el tiempo a 4 km/h desde la
          primera parada, sin esperas ni desvíos.
        </p>
        <ul className="mt-2 space-y-2">
          <li>
            <a className="link-more" href={monigotesSources.municipio}>
              Inauguración y tres ubicaciones según la Alcaldía de Guayaquil
            </a>
          </li>
          <li>
            <a className="link-more" href={monigotesSources.recorrido}>
              Recorrido y exhibición de Futurama según Teleamazonas
            </a>
          </li>
        </ul>
      </section>
      <Link href="/eventos" className="link-more mt-5">
        Ver agenda de Guayaquil <ArrowRight size={16} aria-hidden />
      </Link>
    </article>
  );
}
