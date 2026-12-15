import { notFound, permanentRedirect } from "next/navigation";
import { z } from "zod";
import { publicRoutes } from "@/lib/public-routes";
import { withQuery, type Query } from "@/lib/urls";
import { readService, ServicePage } from "../../servicios/PublicPage";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "En Guayaquil",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Query>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const route = (await publicRoutes()).find(
    (r) => r.kind === "service" && r.key === id.toLowerCase(),
  );
  if (route) permanentRedirect(withQuery(route.path, await searchParams));
  return <ServicePage data={await readService(id)} />;
}
