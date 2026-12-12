import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, MapPin } from "lucide-react";
import { GuideCards } from "@/components/GuideCards";
import { upcomingCards } from "../../events/listing";
import { visibleUntil, localNow, period } from "../../events/calendar";
import { venue, defaults, matches } from "../../events/discover";
import { Cards } from "../../events/components/EventItem";
import { pages, type Plan } from "../pages";
import { slugify } from "@/lib/utils";
import type { EventCard } from "../../events/types";

export const revalidate = 300;
export const dynamicParams = false;
type Props = { params: Promise<{ slug: Plan }> };
export function generateStaticParams() {
  return Object.keys(pages).map((slug) => ({ slug }));
}
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  if (!Object.hasOwn(pages, slug)) notFound();
  const { title, intro: description } = pages[slug];
  const url = "/planes/" + slug;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { url, title, description, images: ["/portada.jpg"] },
  };
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  if (!Object.hasOwn(pages, slug)) notFound();
  const { title, intro } = pages[slug];
  const now = localNow();
  const rows = (await upcomingCards(now)).filter(
    (e) => e.sale_status !== "postponed",
  );
  const { start, until } = period(
    slug === "hoy" ? "today" : slug === "fin-de-semana" ? "weekend" : "all",
    now,
  );
  const result = rows.filter(
    (e) =>
      visibleUntil(e) >= start &&
      (!until || e.start_at <= until) &&
      matches(e, {
        ...defaults,
        categoria: slug === "conciertos" ? "musica" : "",
        precio: slug === "gratis" ? "gratis" : "",
      }),
  );
  const groups = new Map<string, EventCard[]>();
  for (const e of result) {
    const key = slugify(venue(e));
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(e);
  }
  return (
    <div className="wrap pt-8">
      <p className="eyebrow mb-3">Explora la ciudad</p>
      <h1 className="page-title max-w-4xl">{title}</h1>
      <p className="my-5 max-w-2xl text-lg text-muted-foreground">{intro}</p>
      <nav aria-label="Otras agendas" className="mb-9 flex flex-wrap gap-2">
        {[
          ["hoy", "Hoy"],
          ["fin-de-semana", "Fin de semana"],
          ["gratis", "Gratis"],
          ["conciertos", "Conciertos"],
          ["lugares", "Lugares"],
        ].map(([key, name]) => (
          <Link
            href={"/planes/" + key}
            key={key}
            className={"chip" + (key === slug ? " selected" : "")}
          >
            {name}
          </Link>
        ))}
        <Link href="/events" className="link-more mx-2">
          Ver agenda <ArrowRight size={17} />
        </Link>
      </nav>
      {!result.length ? (
        <div className="paper p-6">
          <h2 className="text-2xl">
            {slug === "gratis"
              ? "Aún no hay eventos con entrada libre confirmada"
              : "Por ahora no hay funciones en esta selección"}
          </h2>
          <p className="mt-2 text-muted-foreground">
            Puedes explorar los paseos de la guía o consultar{" "}
            <Link className="link-more" href="/events">
              otras fechas
            </Link>
            .
          </p>
        </div>
      ) : slug === "lugares" ? (
        <div className="space-y-12">
          {[...groups]
            .sort((a, b) => b[1].length - a[1].length)
            .map(([key, events]) => (
              <section key={key}>
                <h2 className="mb-5 flex items-center gap-2 text-2xl">
                  <MapPin className="sea" />
                  <Link
                    className="hover:underline"
                    href={
                      "/events?vista=mapa&q=" +
                      encodeURIComponent(venue(events[0]))
                    }
                  >
                    {venue(events[0])}
                  </Link>
                </h2>
                <Cards now={now} rows={events} />
              </section>
            ))}
        </div>
      ) : (
        <section>
          <h2 className="sr-only">Eventos de esta selección</h2>
          <Cards now={now} rows={result} />
        </section>
      )}
      <section className="mt-12">
        <h2 className="section-title mb-5">
          {slug === "gratis"
            ? "Paseos de acceso libre"
            : "Más ideas para salir"}
        </h2>
        <div className="mb-5 flex flex-wrap gap-3">
          <Link className="chip" href="/descubrir?tema=gratis">
            Todos los planes gratis
          </Link>
          <Link className="chip" href="/descubrir?tema=museos">
            Museos y exposiciones
          </Link>
          <Link className="chip" href="/descubrir?tema=municipio">
            Agenda municipal
          </Link>
          <Link className="chip" href="/descubrir?tema=ferias">
            Ferias y mercados
          </Link>
        </div>
        <GuideCards
          rows={
            slug === "gratis"
              ? [
                  [
                    "las-penas-cerro-santa-ana",
                    "Calle Numa Pompilio Llona",
                    "/block2.jpg",
                  ],
                  ["puerto-santa-ana", "Paseo junto al río", "/block3.webp"],
                  [
                    "parque-seminario-iguanas",
                    "Parque Seminario",
                    "/block5.jpg",
                  ],
                ]
              : undefined
          }
        />
      </section>
      {!result.length && !!rows.length && (
        <section className="mt-12">
          <h2 className="section-title mb-5">Próximos eventos en la ciudad</h2>
          <Cards now={now} rows={rows.slice(0, 4)} />
        </section>
      )}
    </div>
  );
}
