import { revalidatePath, revalidateTag } from "next/cache";
import { listingTag } from "./listing";

export function refreshAgenda(slug?: string) {
  revalidateTag(listingTag, { expire: 0 });
  revalidatePath("/");
  revalidatePath("/mis-planes");
  revalidatePath("/futbol");
  revalidatePath("/futbol/[estadio]", "page");
  revalidatePath("/eventos", "layout");
  if (slug) revalidatePath("/events/" + encodeURIComponent(slug));
  revalidatePath("/eventos/[slug]", "page");
  revalidatePath("/planes/[slug]", "page");
  revalidatePath("/sitemap.xml");
}
