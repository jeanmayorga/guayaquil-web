import { unstable_cache } from "next/cache";
import { localNow } from "@/app/events/calendar";
import { getEvents } from "@/app/events/actions";
import { listingTag } from "@/app/events/listing";
import { catalogRows } from "./rows";
import type { EventType } from "@/app/events/types";

export async function loadCatalog() {
  const now = localNow(),
    all: EventType[] = [];
  for (let page = 1; ; page++) {
    const batch = await getEvents({ now, limit: 200, page });
    all.push(...batch);
    if (batch.length < 200) break;
  }
  return catalogRows(all, now);
}
export const weeklyCatalog = unstable_cache(
  loadCatalog,
  ["weekly-catalog-v1"],
  { tags: [listingTag], revalidate: 300 },
);
