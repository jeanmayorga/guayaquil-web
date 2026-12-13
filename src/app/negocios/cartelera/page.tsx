import { weeklyCatalog } from "@/lib/weekly/catalog";
import { Studio } from "./Studio";
export const metadata = {
  title: "Crea la cartelera semanal de tu local",
  description:
    "Reúne tus fechas en una historia de Instagram y un PDF con enlaces a las entradas. Prueba los diseños gratis.",
  alternates: { canonical: "/negocios/cartelera" },
};
export const revalidate = 300;
export default async function Page() {
  const catalog = await weeklyCatalog();
  return (
    <div className="wrap google-auto-adsense-exclude pt-4 md:pt-7">
      <Studio catalog={catalog} />
    </div>
  );
}
