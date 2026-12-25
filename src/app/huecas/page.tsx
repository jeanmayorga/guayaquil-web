import { Hero, LocalNav, localMeta, Trail } from "@/components/Local";
import { cityData, approvedDining } from "@/lib/city/data";
import { foodPath, withHuecas } from "@/lib/local/food";
import { Food, Suggest } from "./Food";
const title = "Huecas de Guayaquil",
  description =
    "Encuentra encebollados, bolones, cangrejos y secos en Guayaquil. Explora el mapa de huecas y mercados por plato, recomienda un lugar y vota por tu favorito.";
const image = "/guia/ceviche.jpg";
export const metadata = localMeta("/huecas", title, description, image);
export const revalidate = 300;
export default async function Page() {
  const stops = withHuecas(approvedDining(await cityData()));
  return (
    <div className="wrap pb-10 pt-3">
      <Trail
        steps={[["/huecas", title]]}
        items={stops.map((r) => [foodPath(r), r.name])}
        description={description}
      />
      <Hero
        title={title}
        tag="Gastronomía · Guayaquil"
        intro="Desde un tigrillo en La Garzota hasta un encebollado en el sur. Busca tu plato, explora los mercados y cuéntanos qué cocina de barrio falta en la guía."
        image={image}
      />
      <LocalNav current="/huecas" />
      <Food items={stops} />
      <Suggest />
    </div>
  );
}
