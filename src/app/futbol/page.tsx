import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, MapPin, Trophy } from "lucide-react";
import { Container } from "@/components/container";
import { recentResults } from "@/lib/ligapro";
import { upcomingCards } from "../events/listing";
import { SavePlan } from "../events/components/SavePlan";
import { clubs, isMatch, photo } from "./clubs";
import { Fixtures, Results } from "./Fixtures";

export const revalidate = 300;
const title = "Fútbol en Guayaquil";
const description =
  "Partidos de LigaPro, horarios y entradas de Barcelona SC, Emelec y Guayaquil City. Consulta la ubicación de cada estadio y cómo llegar.";
export const metadata = {
  title: title + " · Partidos, estadios y entradas",
  description,
  alternates: { canonical: "/futbol" },
  openGraph: { url: "/futbol", title, description, images: [photo(clubs[0])] },
};

export default async function Page() {
  const [events, results] = await Promise.all([
    upcomingCards(),
    recentResults(),
  ]);
  const games = events.filter((e) => isMatch(e.slug));
  return (
    <Container>
      <p className="eyebrow mb-3">
        <Trophy size={16} /> LigaPro
      </p>
      <h1 className="page-title">{title}</h1>
      <p className="mb-8 mt-3 text-lg text-muted-foreground">
        Horarios, entradas y cómo llegar a los estadios de la ciudad.
      </p>
      <Fixtures games={games} />
      <section className="mt-10">
        <h2 className="section-title mb-5">Equipos y estadios</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {clubs.map((club, i) => (
            <div
              className="paper flex flex-col overflow-hidden"
              key={club.slug}
            >
              <Link className="group flex-1" href={"/futbol/" + club.slug}>
                <div className="relative aspect-[1.9] overflow-hidden bg-muted">
                  <Image
                    fill
                    sizes="(max-width:767px) 91vw, (max-width:1340px) 30vw, 393px"
                    src={photo(club)}
                    alt=""
                    loading={i === 0 && !games.length ? "eager" : "lazy"}
                    className="object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"
                  />
                </div>
                <div className="p-5 pb-4">
                  <h3 className="flex items-center justify-between text-2xl group-hover:underline">
                    {club.team}
                    <ArrowUpRight size={22} className="sea" />
                  </h3>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <MapPin size={15} className="shrink-0" />
                    {club.stadium}
                  </p>
                </div>
              </Link>
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-5">
                <SavePlan slug={club.key} name={club.team} team />
                <a
                  href={club.ticketUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-provider={club.team}
                  aria-label={"Consultar entradas de " + club.team}
                  className="link-more"
                >
                  Entradas <ArrowUpRight size={16} />
                </a>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Los clubes anuncian la venta y las localidades de cada partido.
          Gestiona los avisos de los equipos que sigues en{" "}
          <Link
            className="sea font-bold hover:underline"
            href="/mis-planes#avisos"
          >
            Mis planes
          </Link>
          .
        </p>
      </section>
      <Results games={results.slice(0, 5)} />
    </Container>
  );
}
