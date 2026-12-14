import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  GalleryVerticalEnd,
  ScanLine,
  Ticket,
  Utensils,
} from "lucide-react";
import { products, money } from "@/lib/shop/model";
import { servicePath } from "@/lib/shop/services";
import { details } from "./catalog";
export const metadata = {
  title: "Servicios para restaurantes y organizadores",
  description:
    "Crea un afiche, una cartelera, un menú QR o una página de eventos. Recibe pedidos y reservas en Guayaquil.",
  alternates: { canonical: "/servicios" },
};
export default function Services() {
  return (
    <div className="wrap pb-16 pt-8 google-auto-adsense-exclude">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="eyebrow">Guayaquil.app</p>
        <Link className="link-more" href="/espacios#pedidos">
          Mis compras y descargas ↗
        </Link>
      </div>
      <h1 className="page-title mb-4 mt-5">Servicios para tu negocio</h1>
      <p className="max-w-2xl text-lg">
        Prepara el material de tu próximo evento o abre una página para tu
        local. Prueba los diseños gratis antes de pagar.
      </p>
      <div className="mb-6 mt-8 grid gap-4 md:grid-cols-6">
        {(["poster", "weekly", "menu", "profile", "booking"] as const).map(
          (sku, i) => {
            const [intro, cta, bg, color] = details[sku],
              Icon = [
                Ticket,
                GalleryVerticalEnd,
                ScanLine,
                CalendarDays,
                Utensils,
              ][i],
              product =
                sku === "weekly"
                  ? { cents: 1500, name: "Cartelera semanal" }
                  : products[sku];
            return (
              <Link
                className={
                  "group relative isolate flex min-h-[300px] flex-col overflow-hidden rounded-[28px] p-6 md:p-7 " +
                  (i < 2 ? "md:col-span-3" : "md:col-span-2")
                }
                style={{ background: bg, color }}
                key={sku}
                href={
                  sku === "weekly" ? "/negocios/cartelera" : servicePath(sku)
                }
              >
                <div className="mb-10 flex items-center justify-between">
                  <b className="display text-3xl">
                    {money(product.cents)}
                    <span className="ml-1 text-sm tracking-normal">
                      {i < 2 ? "pago único" : "/ mes"}
                    </span>
                  </b>
                  <div className="relative mr-3 rotate-[10deg] rounded-2xl border-2 border-current bg-white/70 p-3 shadow-[5px_5px_currentColor] transition-transform group-hover:rotate-0">
                    <Icon size={31} />
                  </div>
                </div>
                <h2 className="mb-2 text-2xl">{product.name}</h2>
                <p className="mb-7 max-w-md">{intro}</p>
                <span className="mt-auto inline-flex w-fit items-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-bold">
                  {cta}
                  <ArrowUpRight size={17} />
                </span>
              </Link>
            );
          },
        )}
      </div>
      <p className="text-sm">
        Precios en USD con IVA incluido. Los planes mensuales se renuevan con un
        nuevo pago por PayPhone. Sin débito automático.
      </p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link className="chip" href="/negocios#editor">
          Registrar mi restaurante
        </Link>
        <Link className="chip" href="/publicar">
          Publicar evento
        </Link>
        <Link className="chip" href="/espacios">
          Destacar en la guía
        </Link>
        <Link className="chip" href="/invitaciones">
          Invitaciones digitales
        </Link>
      </div>
    </div>
  );
}
