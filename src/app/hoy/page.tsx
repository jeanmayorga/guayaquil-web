import { catalog } from "@/lib/city/data";
import { bookingUrl } from "@/lib/city/cinema-links";
import { showKey } from "@/lib/city/cinema";
import { CityNav } from "../descubrir/CityNav";
import { Today } from "./Today";
export const metadata = {
  title: "¿Qué hacemos hoy? Planes cerca de mí en Guayaquil",
  alternates: { canonical: "/hoy" },
};
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ver?: string; tipo?: string; funcion?: string }>;
}) {
  const [{ ideas, now, shows }, p] = await Promise.all([
    catalog(),
    searchParams,
  ]);
  const byId = new Map(shows.map((s) => [showKey(s), s]));
  const places = ideas.filter(
    (i) =>
      !byId.has(i.id) && (!i.start || i.start.startsWith(now.slice(0, 10))),
  );
  const films = ideas.flatMap((i) => {
    const show = byId.get(i.id);
    if (!show) return [];
    const { id, name, zone, point, price, address, info, href } = i;
    return [
      {
        id,
        name,
        zone,
        point,
        price,
        address,
        info,
        href,
        start: show.time,
        duration: show.minutes,
        buy: bookingUrl(show),
      },
    ];
  });
  return (
    <div className="wrap pt-6">
      <CityNav current="hoy" />
      <Today
        key={JSON.stringify(p)}
        now={now}
        places={places}
        films={films}
        selected={typeof p.funcion === "string" ? p.funcion : ""}
        dining={p.tipo === "comer"}
        view={p.ver === "cerca" || p.ver === "promos" ? p.ver : "plan"}
      />
    </div>
  );
}
