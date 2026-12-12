import { isMatch } from "../futbol/clubs";
import { unstable_cache } from "next/cache";
import { readUpcomingCards, upcomingOrganizers } from "./actions";
import { localNow, visibleUntil } from "./calendar";

export const listingTag = "agenda-cards-v1";

export const organizerIndex = unstable_cache(
  upcomingOrganizers,
  ["organizers-v1"],
  {
    revalidate: 300,
    tags: [listingTag],
  },
);

// Inicio, agenda, fichas y Mis planes leen la misma lista pública.
// Las preferencias del visitante nunca se incorporan a la clave ni al contenido.
const cachedCards = unstable_cache(() => readUpcomingCards(), [listingTag], {
  revalidate: 300,
  tags: [listingTag],
});

export async function upcomingCards(now = localNow()) {
  return (await cachedCards()).filter((row) =>
    isMatch(row.slug) ? row.start_at > now : visibleUntil(row) >= now,
  );
}
