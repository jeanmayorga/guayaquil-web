import Image from "next/image";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  Clock3,
  MapPin,
  Navigation,
} from "lucide-react";
import Link from "next/link";

import { Container } from "@/components/container";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/components/json-ld";
import { PhotoCredits } from "../../sobre-guayaquil/PhotoCredits";
import { getPlace, places } from "../../sobre-guayaquil/places";

interface Props {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return places.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { slug } = await props.params;
  const place = getPlace(slug);
  if (!place) return {};

  const title = `${place.name} | Qué ver y cómo llegar`;
  return {
    title: { absolute: title },
    description: place.summary,
    keywords: [
      place.name,
      `${place.name} Guayaquil`,
      `cómo llegar a ${place.name}`,
      "turismo Guayaquil",
      "qué visitar en Guayaquil",
    ],
    alternates: { canonical: `/lugares/${place.slug}` },
    openGraph: {
      images: [place.photo],
      siteName: "Guayaquil App",
      title,
      description: place.summary,
      url: `https://www.guayaquil.app/lugares/${place.slug}`,
      type: "article",
    },
  };
}

export default async function PlacePage(props: Props) {
  const { slug } = await props.params;
  const place = getPlace(slug);
  if (!place) notFound();

  const query = encodeURIComponent(place.mapsQuery);
  const mapEmbed = `https://maps.google.com/maps?q=${query}&z=15&output=embed`;
  const island = place.slug === "isla-santay";
  const directions = island
    ? `https://www.google.com/maps/search/?api=1&query=${query}`
    : `https://www.google.com/maps/dir/?api=1&destination=${query}`;
  const url = `https://www.guayaquil.app/lugares/${place.slug}`;

  const attractionLd = {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: place.name,
    description: place.summary,
    url,
    image: new URL(place.photo, url).href,
    geo: {
      "@type": "GeoCoordinates",
      latitude: place.point[0],
      longitude: place.point[1],
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: place.address,
      addressLocality: place.locality ?? "Guayaquil",
      addressCountry: "EC",
    },
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Guía de la ciudad",
        item: "https://www.guayaquil.app/sobre-guayaquil",
      },
      { "@type": "ListItem", position: 2, name: place.name, item: url },
    ],
  };

  return (
    <Container>
      <JsonLd data={attractionLd} />
      <JsonLd data={breadcrumbLd} />
      <article className="mx-auto max-w-3xl">
        <Link
          href="/sobre-guayaquil"
          className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Guía de la ciudad
        </Link>

        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
          {place.name}
        </h1>
        <p className="text-lg text-muted-foreground">{place.tagline}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm font-semibold">
          <span className="flex items-center gap-1.5">
            <MapPin className="sea" size={17} aria-hidden />
            {place.zone}
          </span>
          <span className="flex items-center gap-1.5">
            <Clock3 className="sea" size={17} aria-hidden />
            Visita sugerida de {place.duration}
          </span>
          <a href="#como-llegar" className="link-more">
            <Navigation size={16} aria-hidden />
            Cómo llegar
          </a>
        </div>
        <div className="info-banner">
          <Image
            src={place.photo}
            alt=""
            fill
            preload
            sizes="(max-width:900px) 91vw,820px"
            className="object-cover"
          />
        </div>
        <div className="mt-8 flex flex-col gap-4">
          {place.paragraphs.map((p, i) => (
            <p key={i} className="leading-relaxed text-muted-foreground">
              {p}
            </p>
          ))}
        </div>

        {place.source && (
          <a href={place.source.url} className="link-more mt-5">
            {place.source.label} <ArrowUpRight size={17} aria-hidden />
          </a>
        )}
        <section id="como-llegar" className="mt-12 scroll-mt-6">
          <h2 className="text-2xl font-semibold tracking-tight">Cómo llegar</h2>

          <p className="mt-2 flex items-start gap-2 text-muted-foreground">
            <MapPin
              aria-hidden
              className="mt-1 h-4 w-4 flex-none text-cyan-500"
            />
            {place.address}
          </p>

          <iframe
            title={`Mapa de ${place.name}`}
            src={mapEmbed}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="mt-4 h-72 w-full rounded-2xl border border-border"
          />

          <ul className="mt-5 list-disc space-y-2 pl-5 text-muted-foreground marker:text-[var(--sea)]">
            {place.howToGet.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>

          <Button asChild className="mt-6 rounded-full">
            <a href={directions} target="_blank" rel="noopener noreferrer">
              <Navigation aria-hidden className="mr-2 h-4 w-4" />
              {island
                ? "Ver muelle en Google Maps"
                : "Cómo llegar en Google Maps"}
            </a>
          </Button>
        </section>

        <div className="mt-12 rounded-2xl border border-border bg-muted/40 p-6">
          <h2 className="text-xl font-semibold tracking-tight">
            ¿Qué hacer en Guayaquil?
          </h2>
          <p className="mt-1 mb-4 text-muted-foreground">
            <Link
              href={"/armar-plan?idea=lugar-" + place.slug}
              className="link-more"
            >
              Agregar este lugar a mi ruta →
            </Link>
          </p>
          <Button asChild variant="outline" className="rounded-full">
            <Link href="/eventos">Ver eventos</Link>
          </Button>
        </div>
        <PhotoCredits image={place.photo} />
      </article>
    </Container>
  );
}
