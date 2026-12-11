import { getEvent } from "@/app/events/services";
import { Container } from "@/components/container";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/components/json-ld";
import { ArrowRight, CalendarIcon, MapPin } from "lucide-react";
import { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { es } from "date-fns/locale/es";
import { saleLabel, ticketAvailability } from "../sales";
import { eventDate } from "../calendar";
import Link from "next/link";
import { Suspense } from "react";
import { TodayBadge, DurationBadge, EndedBadge } from "../components/EventItem";
import { upcoming } from "../actions";

// Estático en build (generateStaticParams) + ISR: refresca el contenido y
// genera on-demand los eventos nuevos del cron sin necesidad de redeploy.
export const revalidate = 3600;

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
  const ended = +eventDate(endAt) < Date.now();
  const canBuy = !status && !ended && Boolean(event.url);
  const hasCharges = event.tickets?.some(t => t.charges);
  const multiDay = (startAt || "").slice(0, 10) !== (endAt || "").slice(0, 10);

  const url = `https://www.guayaquil.app/events/${event.slug}`;
  const eventLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.name,
    startDate: `${event.start_date}T${event.start_time}-05:00`,
    endDate: `${event.end_date}T${event.end_time}-05:00`,
    eventStatus: event.sale_status === "postponed"
      ? "https://schema.org/EventPostponed" : "https://schema.org/EventScheduled",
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
            addressLocality: "Guayaquil",
            addressCountry: "EC",
          },
        }
      : undefined,
    offers: !ended && event.sale_status !== "exchange" && event.sale_status !== "postponed" && event.tickets?.length
      ? event.tickets.map((t) => ({
          "@type": "Offer",
          name: t.name,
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

  return (
    <>
      <JsonLd data={eventLd} />
      <JsonLd data={breadcrumbLd} />
      <Container>
        <section className="mx-auto max-w-2xl mb-8">
          <Link href="/events" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground">
            <ArrowRight className="size-4 rotate-180" /> Todos los próximos eventos
          </Link>
          <Image
            src={event.cover_image}
            alt={event.name}
            height={390}
            width={450}
            sizes="(min-width: 720px) 672px, 100vw"
            className="w-full rounded-3xl mb-8"
            style={{ viewTransitionName: `event-image-${event.slug}` }}
          />
          <div>
            <div className="mb-4 flex flex-wrap gap-2">
              <Suspense>
                <TodayBadge startAt={startAt} endAt={endAt} />
                <DurationBadge startAt={startAt} endAt={endAt} />
                <EndedBadge endAt={endAt} />
              </Suspense>
            </div>

            <h1
              className="mb-5 text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl"
              style={{ viewTransitionName: `event-name-${event.slug}` }}
            >
              {event.name}
            </h1>

            <div className="mb-8 flex flex-col gap-3">
              {startAt && (
                <div className="flex items-start gap-3">
                  <CalendarIcon className="mt-0.5 h-5 w-5 flex-none text-cyan-500" />
                  <div className="text-sm">
                    <span className="block font-medium text-foreground first-letter:uppercase">
                      {format(startAt, "EEEE d 'de' LLLL 'de' yyyy", {
                        locale: es,
                      })}
                    </span>
                    <span className="text-muted-foreground">
                      {multiDay
                        ? `Hasta el ${format(endAt, "d 'de' LLLL", {
                            locale: es,
                          })} · ${format(startAt, "HH:mm", { locale: es })}`
                        : format(startAt, "HH:mm", { locale: es })}
                    </span>
                  </div>
                </div>
              )}
              {event.location_name && (
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 flex-none text-cyan-500" />
                  <span className="text-sm text-muted-foreground">
                    {event.location_name}
                  </span>
                </div>
              )}
            </div>

            {status && !ended && (
              <p className="mb-6 rounded-xl border bg-muted px-4 py-3 text-sm font-medium">
                {status}{event.sale_status === "sold_out" && " · No hay entradas disponibles."}
              </p>
            )}
            {event.url && !ended && event.sale_status !== "sold_out" && (
              <Button asChild size="lg" className="mb-8 w-full rounded-full sm:w-auto">
                <a href={event.url} target="_blank" rel="noopener noreferrer">
                  {event.sale_status === "exchange" ? "Consultar canje" :
                  canBuy && event.tickets?.length ? "Comprar entradas" : "Consultar al organizador"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
            )}

            {event.description && (
              <section className="mb-10">
                <h2 className="mb-3 text-lg font-semibold tracking-tight">
                  Descripción
                </h2>
                <div
                  className="text-sm leading-relaxed text-muted-foreground [&_p]:mb-4"
                  dangerouslySetInnerHTML={{
                    __html: event.description
                      .replace(/<p\b([^>]*)>/g, "<p>")
                      .replace(/<\/?span[^>]*>/g, ""),
                  }}
                />
              </section>
            )}

            {canBuy && event.tickets && event.tickets.length > 0 && (
              <section className="mb-10">
                <h2 className="mb-3 text-lg font-semibold tracking-tight">Entradas</h2>
                {hasCharges && (
                  <p className="mb-4 text-sm text-muted-foreground">
                    Los precios base y los cargos se muestran por separado. Confirma el total en TicketShow.
                  </p>
                )}
                <div className="flex flex-col gap-2">
                  {event.tickets.map((ticket, index) => {
                    const content = (
                      <>
                        <span className="flex min-w-0 flex-col">
                          <span className="font-medium">{ticket.name || ticket.title}</span>
                          {ticket.description && (
                            <span className="text-xs text-muted-foreground">{ticket.description}</span>
                          )}
                        </span>
                        <span className="ml-auto flex shrink-0 flex-col text-right">
                          <span className="font-medium">{ticket.soldOut ? "Agotado" : "$" + Number(ticket.price).toFixed(2)}</span>
                          {!ticket.soldOut && ticket.charges && (
                            <span className="text-xs text-muted-foreground">{ticket.charges}</span>
                          )}
                        </span>
                      </>
                    );
                    const classes = "flex items-center gap-3 rounded-2xl border bg-card px-4 py-4";
                    return ticket.soldOut ? (
                      <div key={index} className={classes + " text-muted-foreground"}>{content}</div>
                    ) : (
                      <a key={index} href={event.url} target="_blank" rel="noopener noreferrer"
                        className={classes + " transition-colors hover:border-cyan-500"}>
                        {content}
                        <ArrowRight className="hidden size-4 shrink-0 text-muted-foreground sm:block" />
                      </a>
                    );
                  })}
                </div>
              </section>
            )}

            {event.location_name && (
              <section className="mb-10">
                <h2 className="mb-3 text-lg font-semibold tracking-tight">
                  Ubicación
                </h2>
                <iframe
                  title={`Mapa de ${event.location_name}`}
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(
                    event.location_name
                  )}&z=15&output=embed`}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="h-64 w-full rounded-2xl border border-border"
                />
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                    event.location_name
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-cyan-600 hover:underline dark:text-cyan-400"
                >
                  Cómo llegar
                  <ArrowRight className="h-4 w-4" />
                </a>
              </section>
            )}
          </div>
        </section>
      </Container>
    </>
  );
}
