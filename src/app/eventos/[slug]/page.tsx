import { upcomingIndex } from "../../events/actions";
import {
  EventDetail,
  eventMetadata,
} from "../../events/components/EventDetail";

export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };
export async function generateStaticParams() {
  const paths = new Set((await upcomingIndex()).map((e) => e.public_path));
  return [...paths].flatMap((path) =>
    path?.startsWith("/eventos/") ? [{ slug: path.slice(9) }] : [],
  );
}
export async function generateMetadata({ params }: Props) {
  return eventMetadata("/eventos/" + (await params).slug);
}
export default async function Page({ params }: Props) {
  return <EventDetail lookup={"/eventos/" + (await params).slug} />;
}
