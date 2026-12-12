import { applyPins, cityData } from "@/lib/city/data";
import { Container } from "@/components/container";

import { upcomingCards } from "./listing";
import { localNow } from "./calendar";
import { EventsTimeline } from "./components/EventsTimeline";

export const revalidate = 300;

export default async function Page() {
  const now = localNow();
  const [rows, { pins }] = await Promise.all([upcomingCards(now), cityData()]);
  const events = applyPins(rows, pins);
  return (
    <Container>
      <p className="eyebrow mb-3">Guayaquil y alrededores</p>
      <h1 className="page-title mb-7">Agenda de eventos</h1>
      <EventsTimeline initial={events} now={now} />
    </Container>
  );
}
