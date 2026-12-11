import { Container } from "@/components/container";
import { Title } from "@/components/title";
import { cardData, upcoming } from "./actions";
import { localNow } from "./calendar";
import { EventsTimeline } from "./components/EventsTimeline";

export const revalidate = 300;

export default async function Page() {
  const now = localNow();
  const events = await upcoming(now);
  return (
    <Container>
      <Title title="Eventos" subtitle="Descubre qué hacer en Guayaquil" />
      <EventsTimeline initial={events.map(cardData)} now={now} />
    </Container>
  );
}
