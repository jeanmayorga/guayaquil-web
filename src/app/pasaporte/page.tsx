import { Hero, LocalNav, Trail, localMeta } from "@/components/Local";
import { routes, stopIds } from "@/lib/local/passport";
import { cityData } from "@/lib/city/data";
import { sponsors } from "@/lib/local/sponsors";
import { Passport } from "./Passport";
const path = "/pasaporte",
  title = "Pasaporte de Guayaquil",
  description =
    "Recorre Guayaquil a tu ritmo. Visita museos, parques, huecas y mercados, descubre murales e historia local y completa seis rutas con sellos digitales.";
export const metadata = localMeta(
  path,
  title + " · Seis rutas por la ciudad",
  description,
  "/block2.jpg",
);
export const revalidate = 300;
export default async function Page() {
  const { ads } = await cityData();
  const support = Object.fromEntries(
    routes.map((r) => [r.id, sponsors(ads, "gye-ruta-" + r.id)]),
  );
  return (
    <div className="wrap pb-10 pt-3">
      <Trail
        steps={[[path, title]]}
        description={description}
        items={routes.map((r) => [path + "#" + r.id, r.name])}
      />
      <Hero
        title={title}
        tag={"6 rutas · " + stopIds.length + " paradas"}
        intro="Elige una ruta y toca el sello junto a cada lugar que visites. Completa todas sus paradas para ganar la insignia de esa ruta. Puedes empezar por cualquier barrio."
      >
        <a
          href="#avance"
          className="mt-5 inline-flex rounded-full bg-[#ffdc89] px-5 py-3 font-bold text-[#19352f]"
        >
          Elegir mi ruta ↓
        </a>
      </Hero>
      <LocalNav current={path} />
      <Passport support={support} />
      <p className="my-6 text-sm text-muted-foreground">
        El pasaporte es gratuito. Consulta horarios, accesibilidad y precios de
        cada lugar antes de salir. Las rutas agrupan lugares por tema y puedes
        completarlas en distintos días.
      </p>
    </div>
  );
}
