import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { localNow } from "../../events/calendar";
import {
  monigotesPath,
  monigotesSources,
  monigotesStatus,
  monigotesMapUrl,
} from "@/lib/city/monigotes";
import { StopMap } from "./StopMap";

export const revalidate = 300;

const title = "Ruta de los Monigotes Gigantes 2026 en Guayaquil";
const description =
  "Ubica a Doctor Doom, Avatar, Jurassic World, el Encebollado Guayaco y más figuras de la ruta de monigotes 2026 con direcciones y mapa.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: monigotesPath },
  openGraph: {
    title,
    description,
    url: monigotesPath,
    type: "article",
    images: ["/portada.jpg"],
    locale: "es_EC",
  },
};

export default function MonigotesPage() {
  const status = monigotesStatus(localNow().slice(0, 10));

  return (
    <article className="wrap py-8">
      <Link href="/eventos" className="link-more mb-5">
        <ArrowLeft size={16} aria-hidden /> Agenda de Guayaquil
      </Link>
      <p className="eyebrow mb-3">Fin de año · Suroeste de Guayaquil</p>
      <h1 className="page-title max-w-4xl">{title}</h1>
      <p className="my-5 max-w-3xl text-lg text-muted-foreground">
        Este año, las calles del suburbio se llenaron de personajes de cine,
        videojuegos, cultura popular y gastronomía. Consulta 11 ubicaciones
        publicadas tras la inauguración del 21 de diciembre, incluida la
        escenografía de Avengers con Doctor Doom.
      </p>
      <div className="paper mb-7 grid gap-3 p-5 sm:grid-cols-2">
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

      <StopMap />

      <section className="paper mt-7 p-5">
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
          Información consultada el 24 de diciembre de 2026. Las ubicaciones
          corresponden a las referencias publicadas, no a puntos GPS ni a una
          ruta peatonal verificada.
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
    </article>
  );
}
