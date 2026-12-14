import Link from "next/link";
import { MailOpen, ArrowUpRight } from "lucide-react";
import { Studio } from "./Studio";
export const metadata = {
  title: "Invitaciones digitales con confirmación de asistencia",
  description:
    "Diseña tu invitación para WhatsApp con foto, música, mapa y una lista privada de invitados.",
  alternates: { canonical: "/invitaciones" },
};
export default function Invitations() {
  return (
    <section className="wrap google-auto-adsense-exclude pb-16 pt-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <span className="eyebrow">
          <MailOpen size={17} />
          Invitaciones digitales
        </span>
        <Link href="/espacios#pedidos" className="link-more text-sm">
          Mis compras e invitados <ArrowUpRight size={15} />
        </Link>
      </div>
      <h1 className="page-title">Diseña tu invitación</h1>
      <p className="mb-7 mt-3 max-w-2xl text-muted-foreground">
        Personalízala gratis. Al publicarla tendrás un enlace para WhatsApp y
        una lista privada de confirmaciones.
      </p>
      <Studio />
      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-secondary p-6">
        <div>
          <h2 className="text-xl">¿Tu evento es abierto al público?</h2>
          <p className="mt-2">
            Regístralo en la agenda o destaca tu negocio en la guía.
          </p>
        </div>
        <Link className="pill" href="/espacios">
          Comprar un espacio <ArrowUpRight size={17} />
        </Link>
      </div>
    </section>
  );
}
