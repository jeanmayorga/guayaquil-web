import Link from "next/link";
import { ArrowUpRight, CalendarDays, Store, MailOpen } from "lucide-react";
import { Storefront } from "./Storefront";
export const metadata = {
  title: "Publica y destaca en Guayaquil",
  description:
    "Registra tu evento o restaurante gratis y compra un espacio destacado en la guía. Administra tus invitaciones y pagos.",
  alternates: { canonical: "/espacios" },
};
const options = [
  {
    label: "Eventos",
    heading: "Destaca tu evento",
    info: "En Descubrir durante 7 días o hasta que empiece el evento, lo que ocurra primero.",
    price: "$10",
    href: "/publicar",
    cta: "Registrar evento",
    icon: CalendarDays,
    color: "bg-[#ffe3a1] text-[#502512]",
  },
  {
    label: "Negocios",
    heading: "Destaca tu local",
    info: "En Dónde comer y Descubrir durante 30 días para restaurantes, cafés, bares y más.",
    price: "$15",
    href: "/negocios#editor",
    cta: "Registrar negocio",
    icon: Store,
    color: "bg-[#c7eee3] text-[#063934]",
  },
  {
    label: "Invitaciones",
    heading: "Invita por WhatsApp",
    info: "Diseña gratis. Publica con lista de asistencia y añade música y pases QR con Premium.",
    price: "Desde $9,99",
    href: "/invitaciones",
    cta: "Crear invitación",
    icon: MailOpen,
    color: "bg-[#e7ddff] text-[#332453]",
  },
];
export default function Spaces() {
  return (
    <div className="wrap google-auto-adsense-exclude pb-16 pt-7">
      <div className="flex items-center justify-between gap-3">
        <p className="eyebrow">Guayaquil.app</p>
        <a className="link-more text-sm" href="#pedidos">
          Mis compras e invitados ↓
        </a>
      </div>
      <h1 className="page-title mb-3 mt-4">Tu espacio en Guayaquil</h1>
      <p className="max-w-2xl text-lg text-muted-foreground">
        Registrar tu evento o tu local es gratis. Cuando el equipo apruebe tu
        ficha, puedes pagar para destacarla.
      </p>
      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {options.map((o) => (
          <section
            key={o.label}
            className={o.color + " flex flex-col items-start rounded-3xl p-6"}
          >
            <div className="flex w-full items-center justify-between gap-3">
              <o.icon size={32} />
              <b className="display text-2xl">{o.price}</b>
            </div>
            <h2 className="mb-2 mt-8 text-2xl">{o.heading}</h2>
            <p className="mb-6 flex-1">{o.info}</p>
            <Link
              className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-3 text-sm font-bold hover:underline"
              href={o.href}
            >
              {o.cta}
              <ArrowUpRight size={16} />
            </Link>
          </section>
        ))}
      </div>
      <Link
        href="/servicios"
        className="paper mt-5 flex flex-wrap items-center justify-between gap-3 p-5"
      >
        <b>Afiches, carteleras, menús QR, páginas y reservas</b>
        <span className="link-more">Ver los cinco servicios →</span>
      </Link>
      <Link
        href="/negocios?patrocinar=gye-barrios#editor"
        className="paper my-4 flex flex-wrap items-center justify-between gap-3 p-5"
      >
        <b>Patrocina un barrio, una sección o una ruta</b>
        <span className="link-more">$100 por 30 días · PayPhone →</span>
      </Link>
      <Storefront />
      <p className="mt-8 text-sm">
        ¿Buscas tus carteleras de $15?{" "}
        <Link href="/negocios/cartelera#pedidos" className="link-more">
          Mis carteleras
        </Link>
      </p>
    </div>
  );
}
