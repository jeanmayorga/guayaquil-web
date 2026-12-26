import { applyPins, cityData } from "@/lib/city/data";
import { Container } from "@/components/container";
import { NewYearLink } from "@/components/NewYearLink";
import { MonigotesBanner } from "@/components/MonigotesBanner";
import { showMonigotes } from "@/lib/city/monigotes";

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
      {showMonigotes(now) && <MonigotesBanner />}
      <NewYearLink now={now} />
      <EventsTimeline initial={events} now={now} />
    </Container>
  );
}
