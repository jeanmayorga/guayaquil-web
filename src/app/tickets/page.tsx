import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  MapPin,
  Ticket,
  TicketCheck,
} from "lucide-react";
import {
  type Offer,
  countLabel,
  ticketEvents,
  usd,
} from "@/lib/tickets/catalog";
import { supabase } from "@/lib/supabase";
import { upcomingCards } from "../events/listing";
import { localNow } from "../events/calendar";
import { sessionLabel } from "../events/sessions";
import { Poster } from "../events/components/Poster";
import { TicketArt } from "./TicketArt";
import { InquiryForm } from "./InquiryForm";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Tickets en venta",
  description:
    "Consulta entradas de otras personas para eventos en Guayaquil o envía tus tickets al equipo para revisión.",
  alternates: { canonical: "/tickets" },
};

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ evento?: string }>;
}) {
  const now = localNow();
  const [{ evento }, rows, { data, error }] = await Promise.all([
    searchParams,
    upcomingCards(now),
    supabase.rpc("ticket_offers"),
  ]);
  const events = ticketEvents(rows, now);
  const selected = events.find((e) => e.slug === evento);
  const offers = ((data ?? []) as Offer[]).flatMap((offer) => {
    const event = events.find((e) => e.slug === offer.slug);
    return event &&
      event.times.includes(offer.starts_at) &&
      (!selected || event === selected)
      ? [{ event, offer }]
      : [];
  });
  const sell =
    "/tickets/vender" +
    (selected ? "?evento=" + encodeURIComponent(selected.slug) : "");
  return (
    <div className="wrap google-auto-adsense-exclude pt-3">
      <div className="flex items-center justify-between overflow-hidden rounded-3xl bg-[#ffebc2] px-6 py-8 text-[#0b303c] sm:px-10 lg:px-14 lg:py-12">
        <div>
          <p className="eyebrow !text-[#075851]">
            <Ticket size={17} /> Comunidad de Guayaquil
          </p>
          <h1 className="page-title mt-4">Tickets en venta</h1>
          <p className="mt-4 max-w-lg text-pretty leading-relaxed sm:text-lg">
            Encuentra entradas de otras personas. Nuestro equipo revisa cada
            anuncio, recibe las consultas y coordina la venta.
          </p>
          <Link href={sell} className="pill mt-6 min-h-12 text-left">
            Tengo tickets y quiero venderlos{" "}
            <ArrowRight className="shrink-0" size={18} />
          </Link>
        </div>
        <TicketArt className="hidden w-[35%] max-w-[390px] shrink-0 md:block" />
      </div>
      <section className="mt-9">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="section-title">
            {selected?.name || "Tickets disponibles"}
          </h2>
          {selected && (
            <Link href="/tickets" className="link-more">
              Ver todos los tickets <ArrowRight size={16} />
            </Link>
          )}
        </div>
        {error ? (
          <div role="alert" className="paper p-6">
            No se pudieron cargar los tickets.{" "}
            <a className="link-more" href="/tickets">
              Reintentar
            </a>
          </div>
        ) : !offers.length ? (
          <div className="paper grid justify-items-center gap-3 p-8 text-center sm:p-12">
            <TicketCheck size={36} className="sea" />
            <p className="text-lg font-bold">
              {selected
                ? "Todavía no hay anuncios para este evento."
                : "Por ahora no hay tickets publicados."}
            </p>
            <Link
              href={selected ? "/events/" + selected.slug : "/events"}
              className="link-more"
            >
              {selected ? "Ver ficha del evento" : "Explorar la agenda"}{" "}
              <ArrowRight size={16} />
            </Link>
          </div>
        ) : (
          <div className="grid items-start gap-5 lg:grid-cols-2">
            {offers.map(({ event, offer }) => (
              <article key={offer.id} className="paper min-w-0 p-5 sm:p-6">
                <div className="flex items-center gap-4">
                  <div className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl sm:w-28">
                    <Poster src={event.cover} />
                  </div>
                  <div className="min-w-0 break-words">
                    <h3 className="text-xl sm:text-2xl">
                      <Link
                        className="hover:underline"
                        href={
                          "/events/" +
                          event.slug +
                          "?funcion=" +
                          encodeURIComponent(offer.starts_at)
                        }
                      >
                        {event.name}
                      </Link>
                    </h3>
                    <p className="mt-2 flex items-center gap-1.5 text-sm">
                      <CalendarDays className="sea shrink-0" size={16} />
                      {sessionLabel(offer.starts_at)}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin className="sea shrink-0" size={16} />
                      {event.venue}
                    </p>
                  </div>
                </div>
                <div className="my-5 flex flex-wrap items-center justify-between gap-2 border-t border-dashed pt-4">
                  <span className="min-w-0 break-words font-bold">
                    {countLabel(offer.quantity)} · {offer.sector}
                  </span>
                  <span>
                    <b className="text-xl">{usd(offer.cents)}</b> c/u
                  </span>
                </div>
                <InquiryForm offer={offer} />
              </article>
            ))}
          </div>
        )}
        <p className="mt-4 text-sm text-muted-foreground">
          Los anuncios son de particulares. La revisión no garantiza la validez
          de las entradas. Confirma la transferencia con la boletería antes de
          pagar.
        </p>
      </section>
    </div>
  );
}
