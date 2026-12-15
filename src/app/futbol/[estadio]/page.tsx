import Image from "next/image";
import Link from "next/link";
import {
  EventDetail,
  eventMetadata,
} from "../../events/components/EventDetail";
import {
  ArrowLeft,
  ArrowUpRight,
  MapPin,
  Navigation,
  Ticket,
} from "lucide-react";
import { Container } from "@/components/container";
import { JsonLd } from "@/components/json-ld";
import { recentResults } from "@/lib/ligapro";
import { localNow } from "../../events/calendar";
import { upcomingCards } from "../../events/listing";
import { venue } from "../../events/discover";
import { Cards } from "../../events/components/EventItem";
import { SavePlan } from "../../events/components/SavePlan";
import { NearViewport } from "../../events/components/NearViewport";
import { clubs, photo, isMatch } from "../clubs";
import { Fixtures, PhotoCredit, Results } from "../Fixtures";

export const revalidate = 300;
export const dynamicParams = true;
type Props = { params: Promise<{ estadio: string }> };
export const generateStaticParams = () =>
  clubs.map((c) => ({ estadio: c.slug }));
async function stadium({ params }: Props) {
  const { estadio } = await params;
  return clubs.find((c) => c.slug === estadio);
}
export async function generateMetadata(props: Props) {
  const club = await stadium(props);
  if (!club) return eventMetadata("/futbol/" + (await props.params).estadio);
  const title = club.stadium + " · Partidos y entradas de " + club.team;
  const url = "/futbol/" + club.slug;
  const description =
    "Próximos partidos en el " +
    club.stadium +
    " de Guayaquil. Horarios, entradas, accesos y ubicación en " +
    club.address +
    ".";
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images: [photo(club)] },
  };
}
export default async function Page(props: Props) {
  const club = await stadium(props);
  if (!club)
    return <EventDetail lookup={"/futbol/" + (await props.params).estadio} />;
  const now = localNow();
  const [events, results] = await Promise.all([
    upcomingCards(now),
    recentResults(),
  ]);
  const here = events.filter((e) => venue(e) === club.stadium);
  const other = here.filter((e) => !isMatch(e.slug));
  const destination = encodeURIComponent(club.stadium + ", Guayaquil, Ecuador");
  return (
    <Container>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "StadiumOrArena",
          name: club.stadium,
          address: club.address + ", Guayaquil, Ecuador",
          geo: {
            "@type": "GeoCoordinates",
            latitude: club.point[0],
            longitude: club.point[1],
          },
          url: "https://www.guayaquil.app/futbol/" + club.slug,
          image: "https://www.guayaquil.app" + photo(club),
        }}
      />
      <Link className="link-more mb-6" href="/futbol">
        <ArrowLeft size={16} /> Fútbol en Guayaquil
      </Link>
      <div className="mb-10 grid items-center gap-6 lg:grid-cols-2 lg:gap-12">
        <figure>
          <div className="relative aspect-video overflow-hidden rounded-3xl bg-muted">
            <Image
              src={photo(club)}
              alt={club.stadium}
              fill
              preload
              sizes="(min-width:1024px) 46vw,91vw"
              className="object-cover"
            />
          </div>
          <figcaption>
            <PhotoCredit club={club} />
          </figcaption>
        </figure>
        <div>
          <p className="eyebrow mb-3">{club.team}</p>
          <h1 className="page-title">{club.stadium}</h1>
          <a
            className="mt-4 flex items-center gap-2 hover:underline"
            href="#mapa"
          >
            <MapPin className="sea shrink-0" size={20} />
            {club.address}
          </a>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              className="pill"
              data-provider={club.team}
              href={club.ticketUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Ticket size={18} />
              {club.ticketLabel}
              <ArrowUpRight size={16} />
            </a>
            <SavePlan slug={club.key} name={club.team} team />
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            El club confirma la disponibilidad y los precios por partido. Puedes
            activar los avisos de tu equipo en{" "}
            <Link
              className="sea font-bold hover:underline"
              href="/mis-planes#avisos"
            >
              Mis planes
            </Link>
            .
          </p>
        </div>
      </div>
      <Fixtures games={here.filter((e) => isMatch(e.slug))} />
      {!!other.length && (
        <section className="mt-10">
          <h2 className="section-title mb-5">Otros eventos en el estadio</h2>
          <Cards now={now} rows={other} />
        </section>
      )}
      <section
        className="mt-12 grid items-start gap-6 lg:grid-cols-2 lg:gap-12"
        id="mapa"
      >
        <div>
          <h2 className="section-title mb-4">Cómo llegar</h2>
          <p>{club.access}</p>
          <p className="my-3">{club.transport}</p>
          <p>
            Si vas en auto, consulta los parqueaderos habilitados para esa
            fecha. Sigue la puerta indicada en tu boleto. El mapa señala el
            estadio.
          </p>
          <a
            href="https://atm.gob.ec/movilidad/metrovia/"
            target="_blank"
            rel="noopener noreferrer"
            className="link-more mt-4"
          >
            Rutas de Metrovía <ArrowUpRight size={16} />
          </a>
        </div>
        <div>
          <NearViewport className="block h-64 w-full rounded-2xl bg-muted">
            <iframe
              title={"Mapa de " + club.stadium}
              loading="lazy"
              className="h-64 w-full rounded-2xl border"
              src={
                "https://maps.google.com/maps?q=" +
                club.point.join(",") +
                "&z=16&output=embed"
              }
            />
          </NearViewport>
          <a
            className="link-more mt-3"
            target="_blank"
            rel="noopener noreferrer"
            href={
              "https://www.google.com/maps/dir/?api=1&destination=" +
              destination
            }
          >
            <Navigation size={16} /> Ver ruta en Google Maps
          </a>
        </div>
      </section>
      <Results games={results.filter((g) => g.stadium === club).slice(0, 3)} />
    </Container>
  );
}
