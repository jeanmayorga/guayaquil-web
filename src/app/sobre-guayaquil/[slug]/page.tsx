import { notFound, permanentRedirect } from "next/navigation";
import { getPlace } from "../places";
import { withQuery, type Query } from "@/lib/urls";
export default async function LegacyPlace({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Query>;
}) {
  const place = getPlace((await params).slug);
  if (!place) notFound();
  permanentRedirect(withQuery("/lugares/" + place.slug, await searchParams));
}
