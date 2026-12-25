import { notFound, permanentRedirect } from "next/navigation";
import { publicRoutes } from "@/lib/public-routes";
import { withQuery, type Query } from "@/lib/urls";

export default async function Handle({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Query>;
}) {
  const section = (await params).section.replace(/^%40/, "@");
  if (!/^@[a-z0-9]+(-[a-z0-9]+)*$/.test(section)) notFound();
  const match = (await publicRoutes()).find((r) => r.handle === "/" + section);
  if (!match) notFound();
  permanentRedirect(withQuery(match.path, await searchParams));
}
