import { revalidatePath, revalidateTag } from "next/cache";
import { listingTag } from "./listing";

export function refreshAgenda(slug?: string) {
  revalidateTag(listingTag, { expire: 0 });
  revalidatePath("/");
  revalidatePath("/mis-planes");
  revalidatePath("/futbol");
  revalidatePath("/futbol/[estadio]", "page");
  revalidatePath("/events", "layout");
  if (slug) revalidatePath("/events/" + slug);
  revalidatePath("/planes/[slug]", "page");
  revalidatePath("/sitemap.xml");
}
