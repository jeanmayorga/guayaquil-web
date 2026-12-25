import { cityData, approvedDining } from "@/lib/city/data";
import { upcomingCards } from "@/app/events/listing";
import { eventIdeas, directory } from "@/lib/city/catalog";
import { localNow } from "@/app/events/calendar";
export async function cityGuide() {
  const now = localNow();
  const [rows, city] = await Promise.all([upcomingCards(now), cityData()]);
  return {
    events: eventIdeas(rows, now),
    spots: [...directory(), ...approvedDining(city)].map((i) => ({
      ...i,
      promo: i.until && i.until < now.slice(0, 10) ? undefined : i.promo,
    })),
    now,
  };
}
