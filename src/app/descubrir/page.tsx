import {
  newYearPath,
  newYearSeason,
  openNewYearGuide,
} from "@/lib/city/new-year";
import { redirect } from "next/navigation";
import { isRouteQuery, routeResult, showMonigotes } from "@/lib/city/monigotes";
import { localNow } from "../events/calendar";
import { PhotoCredits } from "../sobre-guayaquil/PhotoCredits";
import { catalog } from "@/lib/city/data";
import { Explorer } from "./Explorer";
import { CityNav } from "./CityNav";
export const metadata = {
  title: "Descubre planes en Guayaquil",
  alternates: { canonical: "/descubrir" },
};
type Query = { orden?: string; tema?: string; q?: string };
export default async function Discover({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const p = await searchParams;
  const query = typeof p.q === "string" ? p.q.slice(0, 120) : "";
  if (!p.tema && !p.orden && isRouteQuery(query) && showMonigotes(localNow())) {
    const result = routeResult(query);
    if (result) redirect(result.href);
  }
  if (
    !p.tema &&
    !p.orden &&
    newYearSeason(localNow()) &&
    openNewYearGuide(query)
  )
    redirect(newYearPath);
  const data = await catalog();
  return (
    <div className="wrap pt-6">
      <CityNav current="descubrir" />
      <Explorer
        key={JSON.stringify([p.tema, p.q, p.orden])}
        order={p.orden === "popular" || p.orden === "personal" ? p.orden : ""}
        ideas={data.ideas}
        top={data.top}
        now={data.now}
        ads={data.ads}
        initial={typeof p.tema === "string" ? p.tema : ""}
        query={query}
      />
      <PhotoCredits />
    </div>
  );
}
