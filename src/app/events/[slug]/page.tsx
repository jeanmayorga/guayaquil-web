import { notFound, permanentRedirect } from "next/navigation";
import { withQuery, eventPath, type Query } from "@/lib/urls";
import { getEvent } from "../services";
import { EventDetail } from "../components/EventDetail";

export default async function LegacyEvent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Query>;
}) {
  const { slug } = await params;
  const { event } = await getEvent(slug);
  if (!event) notFound();
  const path = eventPath(event);
  if (!path.startsWith("/events/"))
    permanentRedirect(withQuery(path, await searchParams));
  return <EventDetail lookup={slug} legacy />;
}
