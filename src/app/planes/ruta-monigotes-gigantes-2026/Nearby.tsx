import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { directory, eventIdeas } from "@/lib/city/catalog";
import { applyPins, cityData, approvedDining } from "@/lib/city/data";
import { formatKm } from "@/lib/city/monigotes-walk";
import type { Stop } from "@/lib/city/monigotes";
import { upcomingCards } from "@/app/events/listing";
import { sessionLabel } from "@/app/events/sessions";
import { nearRoute } from "./route-ideas";

export async function Nearby({ now, stop }: { now: string; stop?: Stop }) {
  const [events, city] = await Promise.all([
    upcomingCards(now).catch(() => []),
    cityData().catch(() => null),
  ]);
  const ideas = nearRoute(
    [
      ...eventIdeas(applyPins(events, city?.pins ?? {}), now),
      ...directory(),
      ...(city ? approvedDining(city) : []),
    ],
    stop,
  );
  return (
    <section className="mt-8">
      <h2 className="text-2xl font-extrabold">
        Cerca de {stop ? "esta parada" : "la ruta"}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Distancias en línea recta desde{" "}
        {stop ? "esta ubicación" : "la parada más cercana"}. Revisa los horarios
        antes de salir.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {ideas.map((i) => (
          <Link
            className="paper group flex flex-col gap-1.5 p-4 hover:border-[var(--sea)]"
            data-action="monigote_nearby_plan"
            key={i.href}
            href={i.href}
            prefetch={false}
          >
            <span className="sea flex items-center justify-between gap-2 text-sm font-bold">
              {i.label} · {formatKm(i.km)}
              <ArrowUpRight aria-hidden size={17} />
            </span>
            <strong className="text-lg leading-tight group-hover:underline">
              {i.name}
            </strong>
            <span className="text-sm text-muted-foreground">
              {i.start ? sessionLabel(i.start) + " · " : ""}
              {i.name.endsWith(" · " + i.zone) ? i.address : i.zone}
            </span>
          </Link>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/eventos" className="chip">
          Más eventos
        </Link>
        <Link href="/comer" className="chip">
          Restaurantes
        </Link>
        <Link href="/planes/gratis" className="chip">
          Planes gratis
        </Link>
      </div>
    </section>
  );
}
