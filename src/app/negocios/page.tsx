import Link from "next/link";
import { ArrowUpRight, Disc3 } from "lucide-react";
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
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <Link href="#editor" className="pill">
            Registrar mi local gratis
          </Link>
          <Link href="/servicios" className="chip">
            Menú QR, reservas y más
          </Link>
          <Link href="/hecho-en-guayaquil#registrar" className="chip">
            Registrar un emprendimiento
          </Link>
          <Link href="/empleo#registrar" className="chip">
            Publicar una vacante
          </Link>
          <Link href="/espacios" className="chip">
            Comprar espacio destacado
          </Link>
          <Link href="/invitaciones" className="link-more">
            Crear invitación
          </Link>
        </div>
        <Link
          href="/negocios/cartelera"
          className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl bg-[#293dd9] p-5 text-white sm:p-6"
        >
          <Disc3 size={48} className="text-[#e4fc61]" />
          <div className="min-w-[12rem] flex-1">
            <h2 className="text-2xl">Cartelera semanal · $15</h2>
            <p className="mt-1 text-sm">
              Una historia para Instagram y un PDF con enlaces para WhatsApp.
              Hasta cuatro funciones por local.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#e4fc61] px-4 py-3 text-sm font-bold text-[#171735]">
            Crear muestra gratis <ArrowUpRight size={17} />
          </span>
        </Link>
        <h2 className="mb-3 mt-6 text-xl">Otras opciones de publicidad</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(products)
            .filter(([key]) => !["premium", "featured"].includes(key))
            .map(([, [name, price]]) => (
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
