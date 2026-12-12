import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { localNow } from "../../events/calendar";
import { upcomingCards } from "../../events/listing";
import { ticketEvents } from "@/lib/tickets/catalog";
import { Seller } from "./Seller";

export const metadata = {
  title: "Vender mis tickets",
  description:
    "Envía tus entradas al equipo de Guayaquil.app para revisión y coordinación de la venta.",
  alternates: { canonical: "/tickets/vender" },
};

export default async function SellPage({
  searchParams,
}: {
  searchParams: Promise<{ evento?: string; funcion?: string }>;
}) {
  const { evento, funcion } = await searchParams;
  const now = localNow();
  const events = ticketEvents(await upcomingCards(now), now);
  return (
    <div className="wrap google-auto-adsense-exclude mx-auto max-w-6xl pt-4 md:pt-7">
      <Link href="/tickets" className="link-more mb-5">
        <ArrowLeft size={17} /> Tickets en venta
      </Link>
      <h1 className="page-title">Vende tus tickets</h1>
      <p className="mb-7 mt-3 max-w-2xl text-pretty text-muted-foreground sm:text-lg">
        El equipo revisa tu anuncio y coordina la venta por WhatsApp.
      </p>
      <Seller events={events} initialSlug={evento} initialTime={funcion} />
    </div>
  );
}
