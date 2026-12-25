import { applyPins, cityData } from "@/lib/city/data";
import { Container } from "@/components/container";
import Link from "next/link";
import { monigotesPath, showMonigotes } from "@/lib/city/monigotes";

import { upcomingCards } from "../events/listing";
import { localNow } from "../events/calendar";
import { EventsTimeline } from "../events/components/EventsTimeline";

export const revalidate = 300;

export default async function Page() {
  const now = localNow();
  const [rows, { pins }] = await Promise.all([upcomingCards(now), cityData()]);
  const events = applyPins(rows, pins);
  return (
    <Container>
      <p className="eyebrow mb-3">Guayaquil y alrededores</p>
      <h1 className="page-title mb-7">Agenda de eventos</h1>
      {showMonigotes(now) && (
        <Link
          href={monigotesPath}
          className="paper mb-5 block p-4 hover:underline"
        >
          <p className="eyebrow mb-1">Especial de fin de año</p>
          <h2 className="text-xl font-extrabold">
            Ruta de los Monigotes Gigantes 2026
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Encuentra a Doctor Doom, Avatar y más en el mapa de las 11 paradas.
          </p>
        </Link>
      )}
      <EventsTimeline initial={events} now={now} />
    </Container>
  );
}
