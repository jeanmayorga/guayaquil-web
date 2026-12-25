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
  const [data, p] = await Promise.all([catalog(), searchParams]);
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
        query={typeof p.q === "string" ? p.q.slice(0, 120) : ""}
      />
      <PhotoCredits />
    </div>
  );
}
