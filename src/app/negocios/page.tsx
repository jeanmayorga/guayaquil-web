import { BusinessPortal } from "./BusinessPortal";
import { upcomingCards } from "../events/listing";
import { products } from "@/lib/city/input";
export const metadata = {
  title: "Negocios y publicidad en Guayaquil",
  alternates: { canonical: "/negocios" },
};
export const revalidate = 300;
export default async function Page() {
  const rows = await upcomingCards();
  return (
    <div className="wrap pt-6">
      <section className="rounded-3xl bg-secondary p-6 sm:p-10">
        <p className="eyebrow mb-3">Para negocios y organizadores</p>
        <h1 className="page-title">Haz que te encuentren</h1>
        <p className="my-4 max-w-xl">
          Envía tu ficha gratis o solicita una campaña. El equipo revisará tus
          datos antes de publicar.
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(products).map(([name, price]) => (
            <div className="paper p-4" key={name}>
              <h2 className="text-lg">{name}</h2>
              <p className="sea font-bold">{price}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm">
          Valores de referencia en USD. La solicitud no genera cobros. El equipo
          confirmará las condiciones contigo.
        </p>
      </section>
      <BusinessPortal
        events={rows
          .filter((r) => r.sale_status !== "postponed")
          .map((r) => ({ id: r.slug, name: r.name }))}
      />
    </div>
  );
}
