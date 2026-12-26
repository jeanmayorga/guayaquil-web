import { monigotesPath, monigotesStops, stopPath } from "@/lib/city/monigotes";
import { newYearPath } from "@/lib/city/new-year";
import { movieSave, cinemaSave } from "@/lib/city/movie-favorites";
import { cinemaPages } from "@/lib/city/cinema-venues";
import { premieres } from "@/lib/city/premiere-data";
import { movieLabel } from "@/lib/city/movie-identity";
import { catalog } from "@/lib/city/data";
import { itemKey, followKeys } from "@/lib/city/social";
import { Container } from "@/components/container";
import { upcomingCards } from "../events/listing";
import { Plans } from "./Plans";
export const metadata = {
  title: "Mis planes",
  alternates: { canonical: "/mis-planes" },
  openGraph: { url: "/mis-planes", images: ["/portada.jpg"] },
  robots: { index: false, follow: true },
};
// Resolver los favoritos con la misma cartelera y estrenos que las fichas.
export const dynamic = "force-dynamic";
export default async function Page() {
  const [events, { ideas, shows }, soon] = await Promise.all([
    upcomingCards(),
    catalog(),
    premieres(),
  ]);
  const related: Record<string, string[]> = {};
  const extras: { id: string; name: string; href: string; follow?: string }[] =
    [];
  extras.push(
    {
      id: "guia-monigotes-2026",
      href: monigotesPath,
      name: "Ruta de los Monigotes Gigantes 2026",
    },
    ...monigotesStops.map((stop) => ({
      id: "guia-monigotes-2026-" + stop.id,
      href: stopPath(stop),
      name: "Monigotes · " + stop.name,
    })),
    {
      id: "guia-fin-de-ano-2026",
      href: newYearPath,
      name: "Fin de año 2026 en Guayaquil",
    },
  );
  for (const [path, rows] of Map.groupBy(shows, (s) => s.publicPath)) {
    if (path)
      extras.push({ id: movieSave(path), href: path, name: movieLabel(rows) });
  }
  for (const film of soon)
    if (!extras.some((e) => e.href === film.path))
      extras.push({
        id: movieSave(film.path),
        href: film.path,
        name: film.name,
      });
  for (const page of cinemaPages)
    if (page.venue)
      extras.push({
        id: cinemaSave(page.venue),
        href: page.path,
        name: page.name,
      });

  for (const i of ideas) {
    if (i.id.startsWith("evento-")) {
      const k = itemKey(i);
      related[k] = followKeys(i);
      related["id:" + k] ??= [i.id, i.start!];
    } else
      extras.push({
        id: i.id,
        follow: i.kind ? followKeys(i)[0] : undefined,
        name: i.name + (i.start ? " · " + i.start.slice(11, 16) : ""),
        href: i.href,
      });
  }
  return (
    <Container>
      <p className="eyebrow mb-3">Tu agenda personal</p>
      <h1 className="page-title">Mis planes</h1>
      <p className="mt-3 text-muted-foreground">
        Tus favoritos se guardan en este navegador, sin crear una cuenta.
      </p>
      <Plans events={events} related={related} extras={extras} />
    </Container>
  );
}
