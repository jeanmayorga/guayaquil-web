import { getEvent } from "@/app/events/services";
import { Container } from "@/components/container";

import { JsonLd } from "@/components/json-ld";
import { ArrowRight, CalendarIcon, MapPin } from "lucide-react";
import { Metadata } from "next";

import { notFound } from "next/navigation";
import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import { saleLabel, ticketAvailability } from "../sales";
import { eventDate } from "../calendar";
import Link from "next/link";

import { Cards } from "../components/EventItem";
import { Poster } from "../components/Poster";
import { CountdownText } from "../components/CountdownText";
import {
  classify,
  categories,
  priceLabel,
  providers,
  locationOf,
} from "../discover";
import { cardData, upcoming } from "../actions";

// Estático en build (generateStaticParams) + ISR: refresca el contenido y
// genera on-demand los eventos nuevos del cron sin necesidad de redeploy.
export const revalidate = 300;

interface Props {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const slug = params.slug;
  const response = await getEvent({ slug, log: "generateMetadata" });
  const event = response.event;

  if (!event) {
    return notFound();
  }

  const description =
    (event.description || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 200) || `${event.name} en Guayaquil.`;
  const url = `https://www.guayaquil.app/events/${event.slug}`;

  return {
    title: event.name,
    applicationName: "Guayaquil",
    description,
    keywords: [
      event?.name,
      event.location_name,
      "eventos Guayaquil",
      "shows Guayaquil",
      "conciertos Guayaquil",
      "teatro Guayaquil",
    ],
    authors: [{ name: "Jean Paul Mayorga", url: "https://jeanmayorga.com" }],
    alternates: { canonical: `/events/${event.slug}` },
    openGraph: {
      title: event.name,
      description,
      url,
      type: "article",
      images: event.cover_image
        ? [{ url: event.cover_image, alt: event.name }]
        : undefined,
    },
  };
}

export async function generateStaticParams() {
  const events = await upcoming();
  return events.map((event) => ({ slug: event.slug }));
}

export default async function Page(props: Props) {
  const params = await props.params;
  const slug = params.slug;
  const response = await getEvent({ slug, log: "Page" });
  const event = response.event;

  if (!event) {
    return notFound();
  }

  const startAt = event.start_at;
  const endAt = event.end_at;
  const status = saleLabel(event.sale_status);
  const postponed = event.sale_status === "postponed";
  const ended = !postponed && +eventDate(endAt) < Date.now();
  const canBuy = !status && !ended && Boolean(event.url);
  const hasCharges = event.tickets?.some((t) => t.charges);
  const multiDay = (startAt || "").slice(0, 10) !== (endAt || "").slice(0, 10);

  const url = `https://www.guayaquil.app/events/${event.slug}`;
  const eventLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.name,
    startDate: startAt + "-05:00",
    endDate: endAt === startAt ? undefined : endAt + "-05:00",
    eventStatus:
      event.sale_status === "postponed"
        ? "https://schema.org/EventPostponed"
        : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url,
    image: event.cover_image ? [event.cover_image] : undefined,
    description: (event.description || "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
    location: event.location_name
      ? {
          "@type": "Place",
          name: event.location_name,
          address: {
            "@type": "PostalAddress",
            streetAddress: event.location_name,
            addressLocality: locationOf(event),
            addressCountry: "EC",
          },
        }
      : undefined,
    offers:
      event.url &&
      !ended &&
      event.sale_status !== "exchange" &&
      event.sale_status !== "postponed" &&
      event.tickets?.length
        ? event.tickets.map((t) => ({
            "@type": "Offer",
            name: t.name || t.title,
            price: t.price,
            priceCurrency: "USD",
            url: event.url,
            availability: ticketAvailability(event.sale_status, t.soldOut),
          }))
        : undefined,
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Eventos",
        item: "https://www.guayaquil.app/events",
      },
      { "@type": "ListItem", position: 2, name: event.name, item: url },
    ],
  };

  const topics = classify(event.name);
  const related = (await upcoming())
    .filter(
      (e) =>
        e.id !== event.id &&
        e.sale_status !== "postponed" &&
        e.sale_status !== "sold_out",
    )
    .sort((a, b) => {
      const score = (name: string) =>
        Number(classify(name).some((k) => topics.includes(k)));
      return score(b.name) - score(a.name);
    })
    .slice(0, 4)
    .map(cardData);
  const provider = providers[event.slug.split("-")[0]] || "Organizador";
  const attrs = {
    "data-provider": provider,
    "data-event": event.slug,
    href: event.url,
    target: "_blank",
    rel: "noopener noreferrer",
  };
  const address = encodeURIComponent(event.location_name);
  return (
    <>
      <JsonLd data={eventLd} />
      <JsonLd data={breadcrumbLd} />
      <Container>
        <Link className="link-more mb-6" href="/events">
          <ArrowRight size={17} className="rotate-180" /> Agenda de eventos
        </Link>
        <div className="grid gap-8 lg:grid-cols-[1.12fr_1fr] lg:gap-12">
          <div className="relative isolate aspect-video self-start overflow-hidden rounded-3xl bg-[#0b303c]">
            <Poster src={event.cover_image} alt={event.name} detail />
          </div>
          <section className="google-auto-adsense-exclude">
            <div className="eyebrow mb-4 flex-wrap">
              {topics.map((k) => (
                <Link
                  className="hover:underline"
                  key={k}
                  href={"/events?categoria=" + k}
                >
                  {categories[k]}
                </Link>
              ))}
              <span>
                {topics.length ? "· " : ""}
                {provider}
              </span>
            </div>
            <h1 className="mb-6 text-balance text-4xl md:text-5xl">
              {event.name}
            </h1>
            <div className="flex gap-3">
              <CalendarIcon className="sea shrink-0" size={21} />
              {postponed ? (
                <p>Nueva fecha por confirmar</p>
              ) : (
                <div>
                  <p className="font-bold first-letter:uppercase">
                    {format(eventDate(startAt), "EEEE d 'de' MMMM 'de' yyyy", {
                      locale: es,
                    })}
                  </p>
                  <p className="text-muted-foreground">
                    {format(eventDate(startAt), "HH:mm")}
                    {multiDay &&
                      " · Hasta el " +
                        format(eventDate(endAt), "d 'de' MMMM", { locale: es })}
                  </p>
                </div>
              )}
            </div>
            {!ended &&
              !postponed &&
              +eventDate(startAt) - Date.now() < 86400000 && (
                <div className="mt-3">
                  <CountdownText startAt={startAt} endAt={endAt} />
                </div>
              )}
            {event.location_name && (
              <a href="#mapa" className="mt-4 flex gap-3 hover:underline">
                <MapPin className="sea shrink-0" size={21} />
                {event.location_name}
              </a>
            )}
            <div className="paper mt-6 p-5">
              <p className="mb-1 text-xl font-bold">
                {ended ? "Evento finalizado" : priceLabel(event)}
              </p>
              {!ended && event.sale_status === "sold_out" && (
                <p>No hay entradas disponibles.</p>
              )}
              {hasCharges && canBuy && (
                <p className="text-sm text-muted-foreground">
                  Confirma el total con cargos en {provider}.
                </p>
              )}
              {event.url && !ended && event.sale_status !== "sold_out" && (
                <a {...attrs} className="pill mt-4">
                  {postponed
                    ? "Ver comunicado"
                    : event.sale_status === "exchange"
                      ? "Consultar canje"
                      : event.tickets?.length
                        ? "Comprar entradas"
                        : "Consultar en " + provider}
                  <ArrowRight size={18} />
                </a>
              )}
            </div>
          </section>
        </div>
        <div className="mt-10 grid items-start gap-10 lg:grid-cols-[1.12fr_1fr] lg:gap-12">
          <div className="space-y-9">
            {event.description && (
              <section>
                <h2 className="mb-4 text-3xl">Sobre el evento</h2>
                <div
                  className="break-words leading-relaxed text-muted-foreground [&_p]:mb-3"
                  dangerouslySetInnerHTML={{ __html: event.description }}
                />
              </section>
            )}
            {canBuy && event.tickets && event.tickets.length > 0 && (
              <section className="google-auto-adsense-exclude">
                <h2 className="mb-3 text-3xl">Entradas</h2>
                {hasCharges && (
                  <p className="mb-4 text-sm text-muted-foreground">
                    Los precios base y los cargos se muestran por separado.
                    Confirma el total en {provider}.
                  </p>
                )}
                <div className="space-y-2">
                  {event.tickets.map((ticket, index) => {
                    const content = (
                      <>
                        <span className="min-w-0 flex-1 break-words">
                          <b>{ticket.name || ticket.title || "Entrada"}</b>
                          {ticket.description && (
                            <small className="block text-muted-foreground">
                              {ticket.description}
                            </small>
                          )}
                        </span>
                        <span className="text-right font-bold">
                          {ticket.soldOut
                            ? "Agotado"
                            : Number(ticket.price) === 0
                              ? "Gratis"
                              : "$" + Number(ticket.price).toFixed(2)}
                          {!ticket.soldOut && ticket.charges && (
                            <small className="block font-normal text-muted-foreground">
                              {ticket.charges}
                            </small>
                          )}
                        </span>
                      </>
                    );
                    const style =
                      "flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4";
                    return ticket.soldOut ? (
                      <div
                        key={index}
                        className={style + " text-muted-foreground"}
                      >
                        {content}
                      </div>
                    ) : (
                      <a
                        key={index}
                        {...attrs}
                        className={style + " hover:border-[var(--sea)]"}
                      >
                        {content}
                        <ArrowRight className="sea hidden sm:block" size={18} />
                      </a>
                    );
                  })}
                </div>
              </section>
            )}
            {!event.description && !(canBuy && event.tickets?.length) && (
              <Link href="/planes/lugares" className="link-more">
                Explorar otras funciones por escenario <ArrowRight size={17} />
              </Link>
            )}
          </div>
          {event.location_name && (
            <section id="mapa">
              <h2 className="mb-4 text-3xl">Cómo llegar</h2>
              <iframe
                title={"Mapa de " + event.location_name}
                src={
                  "https://maps.google.com/maps?q=" +
                  address +
                  "&z=15&output=embed"
                }
                loading="lazy"
                className="h-64 w-full rounded-2xl border"
              />
              <a
                className="link-more mt-3"
                target="_blank"
                rel="noopener noreferrer"
                href={
                  "https://www.google.com/maps/dir/?api=1&destination=" +
                  address
                }
              >
                Ver ruta en Google Maps <ArrowRight size={18} />
              </a>
            </section>
          )}
        </div>
        {!!related.length && (
          <section className="mt-14">
            <h2 className="section-title mb-6">También te puede interesar</h2>
            <Cards rows={related} />
          </section>
        )}
      </Container>
    </>
  );
}
