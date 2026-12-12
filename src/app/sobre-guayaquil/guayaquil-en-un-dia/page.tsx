import Image from "next/image";
import { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Clock, Route } from "lucide-react";

import { Container } from "@/components/container";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/components/json-ld";

export const metadata: Metadata = {
  title: {
    absolute: "Guayaquil en un día: itinerario para tu primera visita",
  },
  description:
    "Itinerario de un día por Guayaquil: Parque de las Iguanas, Malecón 2000, calle Panamá, Las Peñas, Cerro Santa Ana y cena en Urdesa. Con tiempos y consejos.",
  keywords: [
    "Guayaquil en un día",
    "itinerario Guayaquil",
    "qué hacer en Guayaquil en un día",
    "ruta turística Guayaquil",
    "un día en Guayaquil",
  ],
  alternates: { canonical: "/sobre-guayaquil/guayaquil-en-un-dia" },
  openGraph: {
    images: ["/block1.webp"],
    siteName: "Guayaquil App",
    title: "Guayaquil en un día: itinerario para tu primera visita",
    description:
      "Una ruta a pie por lo esencial de Guayaquil, del Parque de las Iguanas al atardecer en Puerto Santa Ana.",
    url: "https://www.guayaquil.app/sobre-guayaquil/guayaquil-en-un-dia",
    type: "article",
  },
};

const walk = new URLSearchParams({
  api: "1",
  travelmode: "walking",
  origin: "Parque Seminario, Guayaquil",
  waypoints: [
    "Hemiciclo de la Rotonda, Guayaquil",
    "Museo Nacional del Cacao, Guayaquil",
    "Las Peñas, Guayaquil",
  ].join("|"),
  destination: "Puerto Santa Ana, Guayaquil",
});

const stops = [
  {
    time: "8:30",
    title: "Desayuno guayaco",
    body: "Busca una hueca en el centro y pide un bolón con café, un tigrillo con huevo o un encebollado con chifles.",
    link: { href: "/sobre-guayaquil/gastronomia", label: "Guía gastronómica" },
  },
  {
    time: "9:30",
    title: "Parque Seminario y la Catedral",
    body: "Mira las copas de los árboles del Parque Seminario para encontrar iguanas. Al otro lado de la calle Chimborazo está la Catedral Metropolitana.",
    link: {
      href: "/sobre-guayaquil/parque-seminario-iguanas",
      label: "Parque Seminario",
    },
  },
  {
    time: "10:30",
    title: "Malecón 2000",
    body: "Camina hacia el río y sigue el Malecón hacia el norte. Pasa por la Torre Morisca y La Rotonda antes de descansar en los jardines junto al Guayas.",
    link: { href: "/sobre-guayaquil/malecon-2000", label: "Malecón 2000" },
  },
  {
    time: "13:00",
    title: "Almuerzo en la calle Panamá",
    body: "Sal del Malecón por Imbabura. En la calle Panamá puedes sentarte a almorzar y tomar un café. Si te queda tiempo, entra al Museo Nacional del Cacao.",
    link: {
      href: "/sobre-guayaquil/calle-panama",
      label: "Calle Panamá",
    },
  },
  {
    time: "15:00",
    title: "Las Peñas y el Cerro Santa Ana",
    body: "Camina por la calle Numa Pompilio Llona entre galerías y casas de colores. Si prefieres evitar los 444 escalones hasta el faro, sigue hacia Puerto Santa Ana por la parte baja del barrio.",
    link: {
      href: "/sobre-guayaquil/las-penas-cerro-santa-ana",
      label: "Las Peñas",
    },
  },
  {
    time: "17:30",
    title: "Atardecer en Puerto Santa Ana",
    body: "Termina la tarde en el paseo de Puerto Santa Ana. Elige una mesa junto al río para tomar un café o pide un helado para llevar.",
    link: {
      href: "/sobre-guayaquil/puerto-santa-ana",
      label: "Puerto Santa Ana",
    },
  },
  {
    time: "20:00",
    title: "Cena en Urdesa",
    body: "Toma un taxi a la avenida Víctor Emilio Estrada. Si quieres compartir una cangrejada, llama antes para confirmar disponibilidad y reservar mesa.",
    link: { href: "/sobre-guayaquil/urdesa", label: "Urdesa" },
  },
];

export default function GuayaquilEnUnDiaPage() {
  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: "Guayaquil en un día: itinerario para tu primera visita",
    description:
      "Ruta de un día por lo esencial de Guayaquil, con tiempos y consejos.",
    inLanguage: "es-EC",
    url: "https://www.guayaquil.app/sobre-guayaquil/guayaquil-en-un-dia",
    author: { "@type": "Organization", name: "Guayaquil.app" },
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
      {
        "@type": "ListItem",
        position: 2,
        name: "Guayaquil en un día",
        item: "https://www.guayaquil.app/sobre-guayaquil/guayaquil-en-un-dia",
      },
    ],
  };

  return (
    <Container>
      <JsonLd data={articleLd} />
      <JsonLd data={breadcrumbLd} />
      <article className="mx-auto max-w-3xl">
        <Link
          href="/sobre-guayaquil"
          className="mb-6 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Guía de la ciudad
        </Link>

        <span className="flex items-center gap-2 text-sm font-medium text-cyan-600 dark:text-cyan-400">
          <Clock className="h-4 w-4" />
          Itinerario
        </span>
        <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
          Guayaquil en un día
        </h1>
        <div className="info-banner">
          <Image
            src="/block1.webp"
            alt="Capilla y casas de colores en el cerro Santa Ana"
            fill
            preload
            sizes="(max-width:850px) 95vw,820px"
            className="object-cover"
          />
        </div>
        <p className="mt-3 text-lg leading-relaxed text-muted-foreground">
          Empieza en el Parque de las Iguanas y camina hasta Puerto Santa Ana,
          con una pausa para almorzar en la calle Panamá. Para la cena en
          Urdesa, toma un taxi. Los horarios son orientativos.
        </p>
        <a
          className="pill mt-5"
          target="_blank"
          rel="noopener noreferrer"
          href={"https://www.google.com/maps/dir/?" + walk}
        >
          <Route size={18} aria-hidden /> Abrir ruta a pie en Google Maps
        </a>

        <ol className="mt-10 flex flex-col gap-0">
          {stops.map((stop, i) => (
            <li key={stop.time} className="relative flex gap-5 pb-8">
              {i < stops.length - 1 && (
                <span
                  className="absolute left-[27px] top-10 h-full w-px bg-border"
                  aria-hidden
                />
              )}
              <span className="z-10 flex h-14 w-14 flex-none items-center justify-center rounded-full border border-border bg-card text-sm font-semibold text-cyan-600 dark:text-cyan-400">
                {stop.time}
              </span>
              <div className="pt-1">
                <h2 className="text-lg font-semibold tracking-tight">
                  {stop.title}
                </h2>
                <p className="mt-1 leading-relaxed text-muted-foreground">
                  {stop.body}
                </p>
                <Link
                  href={stop.link.href}
                  className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-cyan-600 hover:underline dark:text-cyan-400"
                >
                  {stop.link.label}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </li>
          ))}
        </ol>

        <h2 className="mt-6 mb-2 text-2xl font-semibold tracking-tight">
          Consejos para la ruta
        </h2>
        <ul className="ml-5 list-disc space-y-2 leading-relaxed text-muted-foreground">
          <li>
            Guayaquil es calurosa todo el año: lleva agua, gorra y protector
            solar, y camina por la sombra del malecón.
          </li>
          <li>
            El ascenso al Cerro Santa Ana es mejor a media tarde, cuando baja el
            sol; lleva calzado cómodo.
          </li>
          <li>
            Para moverte fuera del centro usa apps de transporte o taxis
            registrados.
          </li>
          <li>
            ¿Tienes un segundo día? Suma la{" "}
            <Link
              href="/sobre-guayaquil/isla-santay"
              className="font-medium text-cyan-600 underline dark:text-cyan-400"
            >
              Isla Santay
            </Link>{" "}
            con acceso confirmado, el{" "}
            <Link
              href="/sobre-guayaquil/parque-historico"
              className="font-medium text-cyan-600 underline dark:text-cyan-400"
            >
              Parque Histórico
            </Link>{" "}
            o el{" "}
            <Link
              href="/sobre-guayaquil/cerro-blanco"
              className="font-medium text-cyan-600 underline dark:text-cyan-400"
            >
              Bosque Protector Cerro Blanco
            </Link>
            .
          </li>
        </ul>

        <div className="mt-12 rounded-2xl border border-border bg-muted/40 p-6">
          <h2 className="text-xl font-semibold tracking-tight">
            ¿Y esta noche qué hay?
          </h2>
          <p className="mt-1 mb-4 text-muted-foreground">
            Revisa la agenda de conciertos, obras y shows de la ciudad.
          </p>
          <Button asChild className="rounded-full">
            <Link href="/events">
              Ver eventos
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </article>
    </Container>
  );
}
