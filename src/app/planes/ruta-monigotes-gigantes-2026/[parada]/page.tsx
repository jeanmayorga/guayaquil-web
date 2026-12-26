import Link from "next/link";
import { NewYearLink } from "@/components/NewYearLink";
import { GuideSave } from "@/components/GuideSave";
import { Nearby } from "../Nearby";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Navigation,
  Map as MapIcon,
} from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { PhotoCredit, PressPhoto } from "@/components/PressPhoto";
import {
  monigotesStops,
  monigotesPath,
  monigotesStatus,
  stopPath,
  stopUrl,
  directions,
  monigotesSources,
} from "@/lib/city/monigotes";
import { formatKm, walk } from "@/lib/city/monigotes-walk";
import { distance } from "@/app/events/venues";
import { localNow } from "@/app/events/calendar";
import { guideGraph, notes } from "../guide";

export const revalidate = 300;
export const dynamicParams = false;
export function generateStaticParams() {
  return monigotesStops.map((s) => ({ parada: s.slug }));
}
type Props = { params: Promise<{ parada: string }> };
async function getStop({ params }: Props) {
  const { parada } = await params;
  return monigotesStops.find((s) => s.slug === parada) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const stop = await getStop(props);
  const title = "Monigotes de " + stop.name + " en Guayaquil | 2026";
  const description =
    stop.address +
    ", Guayaquil. Ubicación en el mapa, cómo llegar a pie y qué otras figuras ver cerca de esta parada de la Ruta de los Monigotes Gigantes.";
  const url = stopPath(stop);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "article",
      images: stop.photos?.map((p) => ({ url: p.src, alt: p.label })) ?? [
        "/portada.jpg",
      ],
    },
  };
}
export default async function StopPage(props: Props) {
  const stop = await getStop(props);
  const i = monigotesStops.indexOf(stop);
  const now = localNow();
  const status = monigotesStatus(now.slice(0, 10));
  const short = walk(true).stops.includes(stop);
  const neighbors = monigotesStops.filter((_, n) => Math.abs(n - i) === 1);
  const photo = stop.photos?.[0];
  return (
    <article className="wrap max-w-4xl pb-12 pt-3">
      <JsonLd data={guideGraph(stop)} />
      <Link href={monigotesPath} className="link-more mb-4 min-h-11 text-sm">
        <ArrowLeft size={16} /> Ruta de los Monigotes Gigantes
      </Link>
      <div className={"grid gap-5 " + (photo ? "md:grid-cols-[1fr_36%]" : "")}>
        <div>
          <p className="eyebrow">Guayaquil · 2026 · Parada {i + 1} de 11</p>
          <h1 className="my-3 text-balance text-3xl font-extrabold leading-tight sm:text-4xl">
            {stop.name}
          </h1>
          <p className="flex items-start gap-2 text-lg font-bold">
            <MapPin className="sea mt-1 shrink-0" size={20} />
            {stop.address}
          </p>
          {status === "season" ? (
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={directions(stop)}
                className="pill"
                data-action="monigote_maps"
                rel="noopener noreferrer"
                target="_blank"
              >
                <Navigation size={17} />
                Cómo llegar
              </a>
              <Link className="chip" href={stopUrl(stop.id)}>
                <MapIcon size={17} />
                Ver en el mapa
              </Link>
            </div>
          ) : (
            <p className="mt-4 rounded-xl bg-muted p-3 font-bold">
              {status === "archive"
                ? "La edición 2026 terminó. Esta ubicación es histórica."
                : status === "upcoming"
                  ? "La inauguración está prevista para el 21 de diciembre."
                  : "Confirma si la figura sigue en exhibición antes de salir."}
            </p>
          )}
        </div>
        {photo && (
          <figure>
            <div className="relative aspect-[2/1] overflow-hidden rounded-2xl md:aspect-[4/3]">
              <PressPhoto photo={photo} />
            </div>
            <figcaption className="mt-1 text-xs text-muted-foreground">
              {photo.label} · <PhotoCredit photo={photo} />
            </figcaption>
          </figure>
        )}
      </div>
      <h2 className="mt-7 text-xl font-extrabold">Cómo ubicar esta parada</h2>
      <p className="mt-2 max-w-2xl leading-relaxed">{notes[stop.id]}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        Punto aproximado en el suroeste de Guayaquil.{" "}
        <Link className="link-more" href={monigotesPath + "#informacion"}>
          Fechas y acceso
        </Link>
      </p>
      {short && (
        <Link
          className="link-more mt-3 min-h-11"
          href={stopUrl(stop.id) + "&ruta=corta"}
        >
          Ver esta parada en la ruta corta <ArrowRight size={16} />
        </Link>
      )}
      <h2 className="mb-3 mt-7 text-xl font-extrabold">Sigue el recorrido</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {neighbors.map((s) => (
          <Link
            key={s.id}
            className="paper p-4 hover:border-[var(--sea)]"
            href={stopPath(s)}
          >
            <span className="sea flex items-center justify-between gap-2 text-sm font-bold">
              Parada {monigotesStops.indexOf(s) + 1} ·{" "}
              {formatKm(distance(stop.point, s.point))} en línea recta{" "}
              <ArrowRight size={17} />
            </span>
            <strong className="mt-2 block">{s.name}</strong>
            <span className="text-sm text-muted-foreground">{s.address}</span>
          </Link>
        ))}
      </div>
      {status !== "archive" && (
        <GuideSave id={"guia-monigotes-2026-" + stop.id} name={stop.name} />
      )}
      <NewYearLink now={now} />
      <Nearby now={now} stop={stop} />
      <p className="mt-6 text-sm text-muted-foreground">
        Fuentes de la ruta ·{" "}
        <a className="underline" href={monigotesSources.municipio}>
          Alcaldía de Guayaquil
        </a>{" "}
        y{" "}
        <a className="underline" href={monigotesSources.recorrido}>
          Teleamazonas
        </a>
      </p>
    </article>
  );
}
